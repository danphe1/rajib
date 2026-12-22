import { MapPin, Mail, Phone } from 'lucide-react';
import type { PageView } from '../../shared/types';
import { useSite } from '../lib/content';
import { href, navigate } from '../lib/router';
import { RspBellLogo } from './ArtworkAssets';
import { SocialLinks } from './SocialLinks';

export function Footer({ onOpenContact }: { onOpenContact: () => void }) {
  const { content, t, pick, num } = useSite();
  const { profile, contact } = content.settings;
  const Link = ({ page, className, children }: { page: PageView; className?: string; children: React.ReactNode }) => <a className={className} href={href(page)} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); navigate(href(page)); }}>{children}</a>;
  return <footer className="reference-footer"><div className="reference-container footer-grid">
    <div><Link page="home" className="reference-brand"><RspBellLogo className="brand-bell" />{pick(profile.name)}</Link><p>{pick(profile.title)}<br />{pick(profile.party)}</p><a href={profile.sourceUrl} target="_blank" rel="noreferrer" className="text-link">{t('आधिकारिक संसदीय परिचय', 'Official parliamentary profile')}</a></div>
    <div className="footer-links"><h2>{t('लिङ्कहरू', 'Links')}</h2><Link page="agendas">{t('एजेन्डा', 'Agendas')}</Link><Link page="bills">{t('संसदीय अभिलेख', 'Parliamentary records')}</Link><Link page="stories">{t('कथाहरू', 'Stories')}</Link><button onClick={onOpenContact}>{t('सम्पर्क गर्नुहोस्', 'Contact')}</button></div>
    <div><h2>{t('सम्पर्क जानकारी', 'Contact information')}</h2><p className="footer-icon"><MapPin size={19} />{pick(contact.location)}</p><p className="footer-icon"><Phone size={19} /><a href={`tel:${contact.phone.replace(/[^+0-9]/g, '')}`}>{contact.phone}<br />{pick(contact.staff)}</a></p><p className="footer-icon"><Mail size={19} />{contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : <a href={contact.sourceUrl} target="_blank" rel="noreferrer">{t('संसदीय परिचय', 'Parliament profile')}</a>}</p></div>
    <div><h2>{t('हामीलाई पछ्याउनुहोस्', 'Follow')}</h2><SocialLinks size={18} /></div>
  </div><div className="reference-container copyright">© {num(new Date().getFullYear())} {pick(profile.name)} | {t('सर्वाधिकार सुरक्षित', 'All rights reserved')}</div></footer>;
}
