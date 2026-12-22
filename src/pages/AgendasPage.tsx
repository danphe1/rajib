import { useState } from 'react';
import { Search, Filter, CheckCircle2, Clock, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { AGENDA_CATEGORIES, AGENDA_STAGES, optionLabel } from '../../shared/schema';
import { AgendaArtwork } from '../components/AgendaArtwork';
import { Verified } from '../components/Verified';
import { useSite } from '../lib/content';

export const AgendasPage = ({ onOpenContact }: { onOpenContact: () => void }) => {
  const { content, language, pick, num } = useSite();
  const agendas = content.collections.agendas;
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const categories = [{ value: 'all', ne: 'सबै एजेन्डाहरू', en: 'All Agendas' }, ...AGENDA_CATEGORIES];
  const statuses = [{ value: 'all', ne: 'सबै स्थिति', en: 'All stages' }, ...AGENDA_STAGES];
  const query = searchQuery.trim().toLowerCase();
  const filteredAgendas = agendas.filter((a) =>
    (selectedCategory === 'all' || a.category === selectedCategory) &&
    (selectedStatus === 'all' || a.stage === selectedStatus) &&
    [a.title.ne, a.title.en, a.summary.ne, a.summary.en].some((x) => x.toLowerCase().includes(query)));

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="agenda-page min-h-screen bg-white">
      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="reference-insights"><div><FileText size={38}/>{language==='ne'?'एजेन्डा अन्तर्दृष्टि':'Agenda insights'}</div>{['all','concern','active','completed'].map(stage=><div key={stage}><CheckCircle2 size={35}/><div><strong>{num(stage==='all'?agendas.length:agendas.filter(a=>a.stage===stage).length)}</strong><span>{stage==='all'?(language==='ne'?'कुल एजेन्डा':'All topics'):optionLabel(AGENDA_STAGES,stage,language)}</span></div></div>)}</div>
        {/* Page Title & Context Header */}
        <div className="max-w-3xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-semibold mb-3 border border-sky-200">
            <FileText className="w-3.5 h-3.5 text-sky-600" />
            <span>{language === 'ne' ? 'नीतिगत दस्तावेज र संसदीय प्राथमिकता' : 'Policy Briefs & Legislative Priorities'}</span>
          </div>
          
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            {language === 'ne'
              ? 'संसदीय जिम्मेवारी र प्रकाशित रिपोर्टमा आएका स्थानीय सरोकार। यी विषयलाई सम्पन्न योजना वा दर्ता प्रस्तावको दाबीका रूपमा प्रस्तुत गरिएको छैन।'
              : 'Parliamentary responsibilities and community concerns documented in published reports. These topics are not presented as completed projects or filed motions.'}
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-2xl p-5 border border-sky-100 shadow-xs mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                aria-label={language === 'ne' ? 'एजेन्डा खोज्नुहोस्' : 'Search agendas'}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  language === 'ne'
                    ? 'एजेन्डा, विषय वा शब्द खोज्नुहोस्...'
                    : 'Search agendas by keyword or theme...'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>

            <select aria-label={language === 'ne' ? 'श्रेणी' : 'Category'} value={selectedCategory} onChange={e=>setSelectedCategory(e.target.value)} className="agenda-select">{categories.map(c=><option key={c.value} value={c.value}>{language==='ne'?c.ne:c.en}</option>)}</select>
            <select aria-label={language === 'ne' ? 'स्थिति' : 'Status'} value={selectedStatus} onChange={e=>setSelectedStatus(e.target.value)} className="agenda-select">{statuses.map(st=><option key={st.value} value={st.value}>{language==='ne'?st.ne:st.en}</option>)}</select>
            <button className="reference-button" onClick={()=>{setSelectedCategory('all');setSelectedStatus('all');setSearchQuery('');}}>{language==='ne'?'रिसेट':'Reset'}</button>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-400 mr-1">
              {language === 'ne' ? 'क्षेत्रगत वर्गीकरण:' : 'Categories:'}
            </span>
            {categories.map((cat) => (
              <button
                key={cat.value}
                aria-pressed={selectedCategory === cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  selectedCategory === cat.value
                    ? 'bg-sky-100 text-sky-800 border border-sky-300 font-semibold'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {language === 'ne' ? cat.ne : cat.en}
              </button>
            ))}
          </div>
        </div>

        <p className="agenda-result-count">{language==='ne' ? `देखाउँदै ${num(filteredAgendas.length)} एजेन्डा` : `Showing ${filteredAgendas.length} agendas`}</p>
        {/* Agendas List */}
        {filteredAgendas.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 max-w-lg mx-auto">
            <Filter className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              {language === 'ne' ? 'कुनै एजेन्डा फेला परेन' : 'No Agendas Found'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {language === 'ne'
                ? 'कृपया खोज शब्द वा फिल्टर परिवर्तन गरी पुनः प्रयास गर्नुहोस्।'
                : 'Try adjusting your search criteria or filters.'}
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSelectedStatus('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 bg-sky-50 text-sky-700 text-xs font-semibold rounded-lg hover:bg-sky-100"
            >
              {language === 'ne' ? 'फिल्टर रिसेट गर्नुहोस्' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div className="agenda-card-grid">
            {filteredAgendas.map((agenda) => {
              const isExpanded = expandedId === agenda.id;
              return (
                <div
                  key={agenda.id}
                  className={`agenda-card bg-white rounded-2xl border transition-all duration-300 flex flex-col justify-between overflow-hidden ${
                    isExpanded
                      ? 'border-sky-400 shadow-md ring-1 ring-sky-300'
                      : 'border-sky-100 hover:border-sky-300 shadow-xs hover:shadow-md'
                  }`}
                >
                  <AgendaArtwork src={agenda.image} alt=""/>
                  <div className="agenda-card-copy p-6">
                    {/* Top Row: Category & Status */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-md border border-sky-100">
                        {optionLabel(AGENDA_CATEGORIES, agenda.category, language)}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                          agenda.stage === 'completed'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : agenda.stage === 'active'
                            ? 'bg-sky-100 text-sky-800 border border-sky-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {agenda.stage === 'completed' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Clock className="w-3 h-3 text-sky-600" />
                        )}
                        <span>{optionLabel(AGENDA_STAGES, agenda.stage, language)}</span>
                      </span>
                    </div>

                    {/* Agenda Title */}
                    <h3 className="text-lg font-bold text-slate-900 leading-snug mb-2">
                      {pick(agenda.title)}
                    </h3>

                    {/* Summary */}
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                      {pick(agenda.summary)}
                    </p>

                    <a href={agenda.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-sky-600 underline">{language === 'ne' ? 'मूल स्रोत' : 'Source record'}</a>
                    {/* Expandable Key Steps / Details */}
                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t border-sky-100 space-y-2 animate-in fade-in duration-200">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          {language === 'ne' ? 'विवरण:' : 'Details:'}
                        </h4>
                        <ul className="space-y-1.5">
                          {agenda.details[language].map((detail, idx) => (
                            <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 shrink-0" />
                              <span>{detail}</span>
                            </li>
                          ))}
                        </ul>

                        <Verified item={agenda} />
                        <div className="pt-3">
                          <button
                            onClick={onOpenContact}
                            className="w-full py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold rounded-lg transition-colors border border-sky-200 text-center"
                          >
                            {language === 'ne'
                              ? 'यस एजेन्डाबारे आफ्नो राय दिनुहोस्'
                              : 'Give Feedback on this Agenda'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Footer: Date & Expand Button */}
                  <div className="px-6 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">{pick(agenda.dateLabel)}</span>
                    <button
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpand(agenda.id)}
                      className="font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>
                        {isExpanded
                          ? language === 'ne'
                            ? 'छोटो बनाउनुहोस्'
                            : 'Collapse'
                          : language === 'ne'
                          ? 'पूर्ण विवरण'
                          : 'Full Details'}
                      </span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
