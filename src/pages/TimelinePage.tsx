import {ArrowLeft,ArrowRight} from 'lucide-react';
import {useEffect,useState} from 'react';
import {TIMELINE_CATEGORIES} from '../../shared/schema';
import {IllustratedRuralBanner} from '../components/ArtworkAssets';
import {Img} from '../components/Img';
import {Verified} from '../components/Verified';
import {useSite} from '../lib/content';
import {href,navigate,useLocation} from '../lib/router';
export function TimelinePage(){
 const {content,language,t,pick}=useSite();const location=useLocation();
 const asked=new URLSearchParams(location.split('?')[1]).get('category');const category=TIMELINE_CATEGORIES.some(c=>c.value===asked)?asked!:'personal';
 const [index,setIndex]=useState(0);useEffect(()=>setIndex(0),[category]);
 const events=content.collections.timeline.filter(e=>e.category===category);const event=events[index]??events[0];
 return <div><IllustratedRuralBanner title={language==='ne'?'समयरेखा':'Timeline'} language={language}/><div className="reference-container reference-timeline"><div className="reference-tabs" role="tablist" aria-label={t('समयरेखाका प्रकार','Timeline categories')}>{TIMELINE_CATEGORIES.map(({value:id,ne,en})=><button role="tab" aria-selected={category===id} className={category===id?'active':''} key={id} onClick={()=>navigate(href('timeline',{category:id}),{keepScroll:true})}>{language==='ne'?ne:en}</button>)}</div>{events.length?<><div className="timeline-date-nav"><button aria-label={t('अघिल्लो','Previous milestone')} disabled={index===0} onClick={()=>setIndex(index-1)}><ArrowLeft size={18}/></button><div>{events.map((item,i)=><button key={item.id} className={i===index?'active':''} aria-pressed={i===index} onClick={()=>setIndex(i)}><span/>{pick(item.dateLabel)}</button>)}</div><button aria-label={t('अर्को','Next milestone')} disabled={index===events.length-1} onClick={()=>setIndex(index+1)}><ArrowRight size={18}/></button></div><article className="timeline-milestone"><div className="timeline-photo-collage">{[...event.images].sort((a,b)=>Number(b.main)-Number(a.main)).map((photo,i)=><figure key={i}><Img src={photo.src} alt=""/><figcaption>{pick(photo.caption)} · {photo.credit}</figcaption></figure>)}</div><div className="timeline-milestone-copy"><strong className="milestone-year">{pick(event.year)}</strong><span className="milestone-date">{pick(event.dateLabel)}</span><h2>{pick(event.title)}</h2><p>{pick(event.description)}</p><p className="milestone-source"><a className="text-link" href={event.sourceUrl} target="_blank" rel="noreferrer">{t('स्रोत हेर्नुहोस्','View source')}</a> <Verified item={event}/></p></div></article></>:<p className="timeline-empty">{language==='ne'?'यस श्रेणीमा थप प्रमाणित अभिलेख उपलब्ध भएपछि समावेश गरिनेछ।':'Further verified records will be added to this category when available.'}</p>}</div></div>;
}
