import { MessageSquare, X } from 'lucide-react';
import { IllustratedRuralBanner } from '../components/ArtworkAssets';
import { Dialog } from '../components/Dialog';
import { Img } from '../components/Img';
import { Verified } from '../components/Verified';
import { useSite } from '../lib/content';
import { href, navigate, useLocation } from '../lib/router';

export const StoriesPage = ({ onOpenContact }: { onOpenContact: () => void }) => {
  const { content, language, pick } = useSite();
  const stories = content.collections.stories;
  // The open story is part of the address, so it can be shared and closed with the back button.
  const slug = new URLSearchParams(useLocation().split('?')[1]).get('item');
  const selectedStory = stories.find((s) => s.slug === slug);
  const setSelectedStory = (next: string | null) => navigate(href('stories', next ? { item: next } : {}), { keepScroll: true, replace: !next });

  return (
    <div className="min-h-screen bg-slate-50">
      <IllustratedRuralBanner title={language === 'ne' ? 'कथाहरू' : 'Stories'} language={language} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="reference-stories-grid">{stories.map(story=><button className="reference-story-card" key={story.id} onClick={()=>setSelectedStory(story.slug)}><Img src={(story.images.find(i=>i.main)??story.images[0]).src} alt="" sizes="(max-width:500px) 100vw, 300px"/><span>{pick(story.title)}</span></button>)}</div>
      </div>
      {/* Story Full Modal */}
      {selectedStory && (
        <Dialog label={pick(selectedStory.title)} onClose={() => setSelectedStory(null)} className="max-w-2xl">
            <div className="relative h-48 bg-slate-900 overflow-hidden p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between z-10">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-600 text-white">
                  {pick(selectedStory.location)}
                </span>
                <button
                  onClick={() => setSelectedStory(null)}
                  aria-label={language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close'}
                  className="p-2 text-white/80 hover:text-white rounded-full bg-black/40 hover:bg-black/60 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="z-10">
                <span className="text-xs text-sky-300 font-medium">{pick(selectedStory.dateLabel)}</span>
                <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug mt-1">
                  {pick(selectedStory.title)}
                </h3>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-4 max-h-[65vh] overflow-y-auto text-slate-700 leading-relaxed text-sm sm:text-base">
              <div className="p-4 bg-sky-50 rounded-xl border border-sky-100 text-slate-800 font-medium">
                {pick(selectedStory.summary)}
              </div>

              <div className="space-y-3 pt-2">
                <div className="story-images">{selectedStory.images.map((image, i) => <figure key={i}><Img src={image.src} alt={pick(image.caption)} /><figcaption>{pick(image.caption)} · {image.credit}</figcaption></figure>)}</div>
                {pick(selectedStory.body).split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
                <a href={selectedStory.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sky-600 underline">{language === 'ne' ? 'मूल प्रकाशन पढ्नुहोस्' : 'Read the original source'}</a>
                <div><Verified item={selectedStory} /></div>
              </div>

              <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() => {
                    setSelectedStory(null);
                    onOpenContact();
                  }}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 shadow-sm"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{language === 'ne' ? 'आफ्नो वडाको कथा पठाउनुहोस्' : 'Send a story from your ward'}</span>
                </button>

                <button
                  onClick={() => setSelectedStory(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-medium rounded-xl hover:bg-slate-50 cursor-pointer"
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
