import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';

interface BackToTopProps {
  label?: string;
}

export const BackToTop: React.FC<BackToTopProps> = ({ label = 'माथि जानुहोस्' }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  if (!isVisible) return null;

  return (
    <button
      onClick={scrollToTop}
      aria-label={label}
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-slate-900/90 hover:bg-sky-600 text-white text-xs font-semibold shadow-lg shadow-black/20 backdrop-blur-xs border border-slate-700/60 hover:border-sky-500 transition-all duration-300 hover:scale-105 group cursor-pointer"
    >
      <ArrowUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
      <span className="hidden md:inline">{label}</span>
    </button>
  );
};
