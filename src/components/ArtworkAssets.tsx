import { href, navigate } from '../lib/router';

export function IllustratedRuralBanner({ title, language = 'ne' }: { title: string; language?: 'ne' | 'en' }) {
  return <div className="reference-page-banner"><div className="reference-container"><div className="reference-breadcrumb"><a href={href('home')} onClick={(e) => { e.preventDefault(); navigate(href('home')); }}>{language === 'ne' ? 'गृहपृष्ठ' : 'Home'}</a><span>›</span><span>{title}</span></div><h1>{title}</h1></div></div>;
}

export function RspBellLogo({ className = "w-8 h-8 text-sky-600" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Dynamic Soundwaves */}
      <path d="M15 45 C15 35 22 25 32 20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      <path d="M85 45 C85 35 78 25 68 20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      <path d="M8 48 C8 32 18 18 32 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
      <path d="M92 48 C92 32 82 18 68 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
      {/* Bell Ring Mount */}
      <circle cx="50" cy="18" r="8" stroke="currentColor" strokeWidth="5" fill="none" />
      {/* Bell Crown & Dome */}
      <path
        d="M36 28 C36 24 64 24 64 28 C64 42 74 62 82 70 C72 73 28 73 18 70 C26 62 36 42 36 28 Z"
        fill="currentColor"
      />
      {/* Bell Rim Base */}
      <ellipse cx="50" cy="72" rx="34" ry="7" fill="currentColor" opacity="0.9" />
      {/* Bell Clapper */}
      <ellipse cx="50" cy="80" rx="9" ry="8" fill="currentColor" />
      <path d="M50 72 L50 78" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
