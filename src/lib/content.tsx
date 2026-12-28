import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Bi, Language, SiteContent } from '../../shared/types';
import { setLocked } from './router';

const Context = createContext<{ content: SiteContent; language: Language; preview: boolean } | null>(null);
export function useSite() {
  const site = useContext(Context);
  if (!site) throw new Error('useSite must be used inside ContentProvider');
  const { language } = site;
  return {
    ...site,
    t: (ne: string, en: string) => (language === 'ne' ? ne : en),
    pick: (value: Bi) => value[language],
    num: (value: number | string) => localDigits(String(value), language),
  };
}

export const localDigits = (text: string, language: Language) => (language === 'ne' ? text.replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)]) : text);

const NE_MONTHS = ['जनवरी', 'फेब्रुअरी', 'मार्च', 'अप्रिल', 'मे', 'जुन', 'जुलाई', 'अगस्ट', 'सेप्टेम्बर', 'अक्टोबर', 'नोभेम्बर', 'डिसेम्बर'];
/** Browsers differ in their Nepali date data, so the Nepali form is written here. */
export function formatDate(date: Date, language: Language, timeZone = 'UTC', shortMonth = false) {
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(date).map((p) => [p.type, p.value]));
  if (language === 'ne') return `${localDigits(part.day, 'ne')} ${NE_MONTHS[Number(part.month) - 1]} ${localDigits(part.year, 'ne')}`;
  return new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: shortMonth ? 'short' : 'long', year: 'numeric' }).format(date);
}
export const formatDay = (iso: string, language: Language) => (iso ? formatDate(new Date(`${iso}T00:00:00Z`), language) : '');

const wantsPreview = new URLSearchParams(window.location.search).get('preview') === '1';
const embedded = () => {
  const node = document.getElementById('site-content');
  try { return node?.textContent ? (JSON.parse(node.textContent) as SiteContent) : null; } catch { return null; }
};

export function ContentProvider({ language, children }: { language: Language; children: ReactNode }) {
  const [content, setContent] = useState<SiteContent | null>(() => (wantsPreview ? null : embedded()));
  const [error, setError] = useState('');
  const load = () => {
    setError('');
    fetch(wantsPreview ? '/api/admin/preview' : '/api/content')
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || `Status ${res.status}`);
        setContent(body);
      })
      .catch((e) => setError(e.message));
  };
  useEffect(() => { if (!content) load(); }, []);
  if (!content) {
    return <div className="site-loading" role="status">{error
      ? <><p>{language === 'ne' ? 'सामग्री लोड हुन सकेन।' : 'The content could not be loaded.'}</p><small>{error}</small><button className="reference-button" onClick={load}>{language === 'ne' ? 'फेरि प्रयास गर्नुहोस्' : 'Try again'}</button></>
      : <p>{language === 'ne' ? 'लोड हुँदैछ…' : 'Loading…'}</p>}</div>;
  }
  setLocked(!!content.locked);
  return <Context.Provider value={{ content, language, preview: wantsPreview }}>{wantsPreview && <div className="preview-bar" role="status">{language === 'ne' ? 'पूर्वावलोकन: अप्रकाशित मस्यौदासहित' : 'Preview: includes unpublished drafts'}</div>}{children}</Context.Provider>;
}
