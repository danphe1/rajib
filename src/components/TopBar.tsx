import { useEffect, useState } from 'react';
import { MapPin, Mail } from 'lucide-react';
import type { Language } from '../../shared/types';
import { formatDate, localDigits, useSite } from '../lib/content';
import { SocialLinks } from './SocialLinks';

export function TopBar({ onLanguageChange }: { onLanguageChange: (language: Language) => void }) {
  const { content, language, t, pick } = useSite();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  const time = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kathmandu', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).format(now);
  const { contact } = content.settings;
  return <div className="reference-topbar"><div className="reference-container topbar-row">
    <div className="topbar-contact"><span><MapPin size={19} />{pick(contact.location)}</span>{contact.email ? <a href={`mailto:${contact.email}`}><Mail size={20} />{contact.email}</a> : <a href={contact.sourceUrl} target="_blank" rel="noreferrer"><Mail size={20} />{t('संसदीय परिचय', 'Parliament profile')}</a>}</div>
    <time className="topbar-clock" dateTime={now.toISOString()} title={t('नेपाली समय (UTC+05:45)', 'Nepal time (UTC+05:45)')}>{formatDate(now, language, 'Asia/Kathmandu', true)}<span>{localDigits(time, language)} NPT</span></time>
    <div className="topbar-right"><div className="language-toggle" role="group" aria-label={t('भाषा', 'Language')}>{(['ne', 'en'] as Language[]).map((l) => <button key={l} className={l === language ? 'active' : ''} aria-pressed={l === language} lang={l} aria-label={l === 'ne' ? 'NP: नेपाली' : 'EN: English'} onClick={() => onLanguageChange(l)}>{l === 'ne' ? 'NP' : 'EN'}</button>)}</div><SocialLinks size={16} /></div>
  </div></div>;
}
