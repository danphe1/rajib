import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Menu, X, ChevronDown, ChevronRight } from 'lucide-react';
import type { PageView } from '../../shared/types';
import { TIMELINE_CATEGORIES } from '../../shared/schema';
import { useSite } from '../lib/content';
import { href, navigate } from '../lib/router';

type Props = { currentPage: PageView | null; onOpenContact: () => void };
export function Navbar({ currentPage, onOpenContact }: Props) {
  const { content, language, t, pick } = useSite();
  const [mobile, setMobile] = useState(false);
  const [dropdown, setDropdown] = useState<string | null>(null);
  const nav = useRef<HTMLElement>(null);
  const close = () => { setMobile(false); setDropdown(null); };
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node)) setDropdown(null); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  // Plain clicks stay in the page. Ctrl-click and middle-click still open a new tab.
  const go = (url: string) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); navigate(url); close(); };
  const Item = ({ url, children }: { url: string; children: string }) => <a href={url} onClick={go(url)}>{children}</a>;
  const links: { id: PageView; ne: string; en: string; sub?: [string, string][] }[] = [
    { id: 'agendas', ne: 'एजेन्डा', en: 'Agendas' },
    { id: 'bills', ne: 'संसदीय अभिलेख', en: 'Parliamentary Records' },
    { id: 'stories', ne: 'कथाहरू', en: 'Stories' },
    { id: 'media', ne: 'मिडिया', en: 'Media', sub: [[href('media', { type: 'news' }), t('समाचार र अन्तर्वार्ता', 'News and interviews')], [href('media', { type: 'parliament' }), t('संसदीय सामग्री', 'Parliamentary items')]] },
    { id: 'timeline', ne: 'समयरेखा', en: 'Timeline', sub: TIMELINE_CATEGORIES.map((c) => [href('timeline', { category: c.value }), c[language]]) },
    { id: 'constituency', ne: 'निर्वाचन क्षेत्र', en: 'Constituency', sub: [[href('constituency', {}, 'municipalities'), t('नगरपालिका र वडा नक्सा', 'Municipalities and ward maps')], [href('constituency', {}, 'overview'), t('एक नजरमा', 'At a glance')], [href('constituency', {}, 'gallery'), t('ग्यालरी', 'Gallery')]] },
  ];
  return <header className={`reference-nav ${currentPage === 'home' ? 'home-nav' : ''}`} ref={nav} onKeyDown={(e) => { if (e.key === 'Escape') setDropdown(null); }}><div className="reference-container navbar-row">
    <a className="reference-brand" href={href('home')} onClick={go(href('home'))} aria-label={t('राजिव खत्री, गृहपृष्ठ', 'Rajib Khatry, home')}><img src="/art/rsp-logo.svg" className="brand-bell" alt="" />{pick(content.settings.profile.name)}</a>
    <button className="mobile-menu-button" aria-label={t('मेनु', 'Menu')} aria-expanded={mobile} aria-controls="main-menu" onClick={() => setMobile(!mobile)}>{mobile ? <X /> : <Menu />}</button>
    <nav id="main-menu" className={`reference-menu ${mobile ? 'is-open' : ''}`} aria-label={t('मुख्य मेनु', 'Main menu')}>{links.map((link) => <div className="nav-item" key={link.id}>
      {link.sub
        ? <button className={currentPage === link.id ? 'active' : ''} aria-expanded={dropdown === link.id} onClick={() => setDropdown(dropdown === link.id ? null : link.id)}>{link[language]}<ChevronDown size={15} aria-hidden="true" /></button>
        : <a className={`nav-link ${currentPage === link.id ? 'active' : ''}`} aria-current={currentPage === link.id ? 'page' : undefined} href={href(link.id)} onClick={go(href(link.id))}>{link[language]}</a>}
      {link.sub && dropdown === link.id && <div className="nav-dropdown"><Item url={href(link.id)}>{link[language]}</Item>{link.sub.map(([url, label]) => <Item key={url} url={url}>{label}</Item>)}</div>}
    </div>)}<button className="reference-button nav-contact" onClick={() => { close(); onOpenContact(); }}>{t('सम्पर्क गर्नुहोस्', 'Contact')}<ChevronRight size={17} aria-hidden="true" /></button></nav>
  </div></header>;
}
