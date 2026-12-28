import { useEffect, useState } from 'react';
import { Newspaper, Video, BookOpen, Calendar, ExternalLink, X, Play, User } from 'lucide-react';
import { MEDIA_TYPES, optionLabel } from '../../shared/schema';
import type { Item, MediaEntry } from '../../shared/types';
import { IllustratedRuralBanner } from '../components/ArtworkAssets';
import { Dialog } from '../components/Dialog';
import { Img } from '../components/Img';
import { Verified } from '../components/Verified';
import { useSite } from '../lib/content';
import { useLocation } from '../lib/router';

const PAGE_SIZE = 12;
export const MediaPage = () => {
  const { content, language, pick } = useSite();
  const media = content.collections.media;
  const asked = new URLSearchParams(useLocation().split('?')[1]).get('type') ?? 'all';
  const [selectedType, setSelectedType] = useState<string>(asked);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [activeItem, setActiveItem] = useState<Item<MediaEntry> | null>(null);
  useEffect(() => { setSelectedType(asked); setShown(PAGE_SIZE); }, [asked]);

  // Types without items get no filter button.
  const types = [{ value: 'all', ne: 'सबै सामग्री', en: 'All Media' }, ...MEDIA_TYPES.filter((m) => media.some((x) => x.type === m.value))];
  const filteredMedia = media.filter((item) => selectedType === 'all' || item.type === selectedType);

  return (
    <div className="min-h-screen bg-slate-50">
      <IllustratedRuralBanner title={language === 'ne' ? 'मिडिया र प्रकाशित सामग्री' : 'Media and published work'} language={language} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="max-w-3xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-semibold mb-3 border border-sky-200">
            <Newspaper className="w-3.5 h-3.5 text-sky-600" />
            <span>{language === 'ne' ? 'प्रकाशित सामग्री' : 'Published material'}</span>
          </div>
          
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            {language === 'ne'
              ? 'राजिवको संसदीय अभिलेख, अन्तर्वार्ता, समाचार र प्रकाशित फोटो सामग्रीका मूल स्रोतहरू।'
              : 'Original sources for Rajib’s parliamentary record, interviews, news coverage and published photo work.'}
          </p>
        </div>

        {/* Tab Filters */}
        <div className="flex flex-wrap items-center gap-2 mb-8 bg-white p-2 rounded-2xl border border-sky-100 shadow-xs max-w-fit">
          {types.map((type) => (
            <button
              key={type.value}
              aria-pressed={selectedType === type.value}
              onClick={() => { setSelectedType(type.value); setShown(PAGE_SIZE); }}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                selectedType === type.value
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {language === 'ne' ? type.ne : type.en}
            </button>
          ))}
        </div>

        {/* Media Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMedia.slice(0, shown).map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-sky-100 hover:border-sky-300 shadow-xs hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col justify-between group"
            >
              {/* Source photograph */}
              <div className="relative h-44 bg-slate-900 overflow-hidden flex items-center justify-center p-6 text-center">
                <Img src={item.image} alt="" sizes="(max-width: 767px) 100vw, 400px" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-sky-950/40" />

                <div className="relative z-10 space-y-2">
                  <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-xs flex items-center justify-center mx-auto text-sky-300 border border-white/20 group-hover:scale-110 transition-transform">
                    {item.type === 'parliament' ? (
                      <Video className="w-5 h-5 text-sky-400" />
                    ) : item.type === 'opinion' ? (
                      <BookOpen className="w-5 h-5 text-sky-400" />
                    ) : (
                      <Newspaper className="w-5 h-5 text-sky-400" />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-slate-300 block">{pick(item.source)}</span>
                </div>

                <div className="absolute top-3 left-3 z-20">
                  <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-sky-600 text-white shadow-xs">
                    {optionLabel(MEDIA_TYPES, item.type, language)}
                  </span>
                </div>

                <div className="absolute bottom-3 right-3 z-20 text-[11px] text-slate-300 bg-black/60 px-2 py-0.5 rounded-md backdrop-blur-xs">
                  {pick(item.source)}
                </div>
              </div>

              {/* Body */}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-sky-600 transition-colors leading-snug mb-2.5">
                    {pick(item.title)}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {pick(item.summary)}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1 text-slate-400">
                    <Calendar className="w-3.5 h-3.5 text-sky-500" />
                    <span>{pick(item.dateLabel)}</span>
                  </span>
                  <button
                    onClick={() => setActiveItem(item)}
                    className="font-semibold text-sky-600 hover:text-sky-700 cursor-pointer inline-flex items-center gap-1"
                  >
                    <span>{language === 'ne' ? 'विवरण हेर्नुहोस्' : 'View details'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {filteredMedia.length > shown && <div className="text-center mt-8"><button className="reference-button" onClick={() => setShown(shown + PAGE_SIZE)}>{language === 'ne' ? 'थप हेर्नुहोस्' : 'Show more'}</button></div>}
      </div>

      {/* Reader Modal */}
      {activeItem && (
        <Dialog label={pick(activeItem.title)} onClose={() => setActiveItem(null)} className="max-w-3xl">
            <div className="bg-slate-900 text-white p-6 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-sky-600 text-white">
                    {optionLabel(MEDIA_TYPES, activeItem.type, language)}
                  </span>
                  <span className="text-xs text-slate-400">{language === 'ne' ? 'स्रोत' : 'Source'}: {pick(activeItem.source)}</span>
                  <span className="text-xs text-slate-400">• {pick(activeItem.dateLabel)}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                  {pick(activeItem.title)}
                </h3>
              </div>
              <button
                onClick={() => setActiveItem(null)}
                aria-label={language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close'}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-4 max-h-[70vh] overflow-y-auto text-slate-800 leading-relaxed text-sm sm:text-base">
              <p className="font-semibold text-sky-950 bg-sky-50 p-4 rounded-xl border border-sky-100">
                {pick(activeItem.summary)}
              </p>

              <div className="space-y-4 pt-2 text-slate-700">{pick(activeItem.body).split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}<p className="text-xs text-slate-500">{language === 'ne' ? 'तस्बिर' : 'Image'}: {pick(activeItem.imageCredit)}</p>{activeItem.videoUrl && <p><a href={activeItem.videoUrl} target="_blank" rel="noopener noreferrer" className="text-sky-600 underline inline-flex items-center gap-1"><Play className="w-4 h-4" />{language === 'ne' ? 'भिडियो हेर्नुहोस्' : 'Watch the video'}</a></p>}<a href={activeItem.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sky-600 underline">{language === 'ne' ? 'मूल प्रकाशन खोल्नुहोस्' : 'Read the original publication'}</a><div><Verified item={activeItem} /></div></div>
              <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <User className="w-4 h-4 text-sky-600" />
                  <span>{pick(activeItem.source)}</span>
                </div>
                <button
                  onClick={() => setActiveItem(null)}
                  className="px-5 py-2 bg-sky-600 text-white text-xs font-semibold rounded-xl hover:bg-sky-700 cursor-pointer"
                >
                  {language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close'}
                </button>
              </div>
            </div>
        </Dialog>
      )}
    </div>
  );
};
