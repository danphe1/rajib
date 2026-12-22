import { lazy, Suspense, useEffect, useState } from 'react';
import type { Language } from '../shared/types';
import { BackToTop } from './components/BackToTop';
import { ChatAssistant } from './components/ChatAssistant';
import { ContactModal } from './components/ContactModal';
import { Footer } from './components/Footer';
import { IllustratedRuralBanner } from './components/ArtworkAssets';
import { Navbar } from './components/Navbar';
import { TopBar } from './components/TopBar';
import { ContentProvider, useSite } from './lib/content';
import { currentPage, href, navigate, useLocation } from './lib/router';
import { AgendasPage } from './pages/AgendasPage';
import { BillsPage } from './pages/BillsPage';
import { ConstituencyPage } from './pages/ConstituencyPage';
import { HomePage } from './pages/HomePage';
import { MediaPage } from './pages/MediaPage';
import { StoriesPage } from './pages/StoriesPage';
import { TimelinePage } from './pages/TimelinePage';

const Admin = lazy(() => import('./admin/Admin'));
const savedLanguage = (): Language => { try { return localStorage.getItem('rajib-language') === 'en' ? 'en' : 'ne'; } catch { return 'ne'; } };

export default function App() {
  const [language, setLanguage] = useState<Language>(savedLanguage);
  useEffect(() => {
    document.documentElement.lang = language;
    try { localStorage.setItem('rajib-language', language); } catch { /* private browsing */ }
  }, [language]);
  if (window.location.pathname.startsWith('/admin')) return <Suspense fallback={<p className="site-loading">Loading…</p>}><Admin /></Suspense>;
  return <ContentProvider language={language}><Site onLanguageChange={setLanguage} /></ContentProvider>;
}

function Site({ onLanguageChange }: { onLanguageChange: (l: Language) => void }) {
  const { content, language, t } = useSite();
  useLocation();
  const page = currentPage();
  const [contactOpen, setContactOpen] = useState(false);
  const contact = () => setContactOpen(true);

  useEffect(() => {
    const meta = content.settings.seo.pages.find((p) => p.page === page);
    document.title = meta ? meta.title[language] : t('पृष्ठ फेला परेन', 'Page not found');
    if (meta) document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description[language]);
  }, [page, language, content]);
  useEffect(() => { const id = window.location.hash.slice(1); if (id) document.getElementById(id)?.scrollIntoView(); }, []);

  return (
    <div data-page={page ?? 'missing'} className="min-h-screen flex flex-col bg-white text-slate-900 selection:bg-sky-500 selection:text-white">
      <a className="skip-link" href="#main">{t('मुख्य सामग्रीमा जानुहोस्', 'Skip to content')}</a>
      <TopBar onLanguageChange={onLanguageChange} />
      {page === 'constituency' && <IllustratedRuralBanner title={t('निर्वाचन क्षेत्र', 'Constituency')} language={language} />}
      {page === 'agendas' && <IllustratedRuralBanner title={t('एजेन्डाहरू', 'Agendas')} language={language} />}
      <Navbar currentPage={page} onOpenContact={contact} />
      <main id="main" tabIndex={-1} className="flex-1">
        {page === 'home' && <HomePage onOpenContact={contact} />}
        {page === 'agendas' && <AgendasPage onOpenContact={contact} />}
        {page === 'bills' && <BillsPage onOpenContact={contact} />}
        {page === 'media' && <MediaPage />}
        {page === 'stories' && <StoriesPage onOpenContact={contact} />}
        {page === 'timeline' && <TimelinePage />}
        {page === 'constituency' && <ConstituencyPage onOpenContact={contact} />}
        {!page && <div className="site-loading"><h1>{t('पृष्ठ फेला परेन', 'Page not found')}</h1><button className="reference-button" onClick={() => navigate(href('home'))}>{t('गृहपृष्ठमा जानुहोस्', 'Go to the home page')}</button></div>}
      </main>
      <Footer onOpenContact={contact} />
      <ChatAssistant onOpenContact={contact} />
      <BackToTop label={t('माथि जानुहोस्', 'Back to top')} />
      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </div>
  );
}
