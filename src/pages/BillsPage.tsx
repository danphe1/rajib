import { useState } from 'react';
import { Search, BookOpen, CheckCircle2, Clock, ExternalLink, Calendar, X } from 'lucide-react';
import { optionLabel, RECORD_STATUSES, RECORD_TYPES } from '../../shared/schema';
import type { Item, RecordItem } from '../../shared/types';
import { IllustratedRuralBanner } from '../components/ArtworkAssets';
import { Dialog } from '../components/Dialog';
import { ParliamentProfile } from '../components/ParliamentProfile';
import { Verified } from '../components/Verified';
import { useSite } from '../lib/content';

export const BillsPage = ({ onOpenContact }: { onOpenContact: () => void }) => {
  const { content, language, pick } = useSite();
  const records = content.collections.records;
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBillForModal, setSelectedBillForModal] = useState<Item<RecordItem> | null>(null);

  // A type with no records gets no filter button, so the page never suggests bills that do not exist.
  const statuses = [{ value: 'all', ne: 'सबै अभिलेख', en: 'All records' }, ...RECORD_TYPES.filter((r) => records.some((x) => x.type === r.value))];
  const query = searchQuery.trim().toLowerCase();
  const filteredBills = records.filter((r) => (selectedType === 'all' || r.type === selectedType) &&
    [r.title.ne, r.title.en, r.summary.ne, r.summary.en].some((x) => x.toLowerCase().includes(query)));

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Illustrated Inner-Page Banner */}
      <IllustratedRuralBanner title={language === 'ne' ? 'संसदीय अभिलेख' : 'Parliamentary records'} language={language} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Page Title & Context Header */}
        <div className="max-w-3xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-semibold mb-3 border border-sky-200">
            <BookOpen className="w-3.5 h-3.5 text-sky-600" />
            <span>{language === 'ne' ? 'संघीय संसद्को अभिलेख' : 'Federal Parliament record'}</span>
          </div>
          
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            {language === 'ne'
              ? 'राजिव खत्रीका समिति जिम्मेवारी र सदन वक्तव्य। यस सूचीले उनले विधेयक प्रस्ताव वा पारित गरेको दाबी गर्दैन।'
              : 'Committee responsibilities and House speeches listed in Rajib’s official parliamentary profile. These records do not imply authorship or passage of bills.'}
          </p>
        </div>

        <ParliamentProfile/>
        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl p-5 border border-sky-100 shadow-xs mb-8 flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              aria-label={language === 'ne' ? 'अभिलेख खोज्नुहोस्' : 'Search records'}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'ne'
                  ? 'अभिलेखको नाम वा विषय खोज्नुहोस्...'
                  : 'Search by record title or topic...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {statuses.map((st) => (
              <button
                key={st.value}
                aria-pressed={selectedType === st.value}
                onClick={() => setSelectedType(st.value)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                  selectedType === st.value
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {language === 'ne' ? st.ne : st.en}
              </button>
            ))}
          </div>
        </div>

        {/* Bills Grid / Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBills.map((bill) => (
            <div
              key={bill.id}
              className="bg-white rounded-2xl border border-sky-100 hover:border-sky-300 shadow-xs hover:shadow-lg transition-all duration-300 p-6 flex flex-col justify-between group"
            >
              <div>
                {/* Header with bill number & status badge */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md inline-block">
                    {optionLabel(RECORD_TYPES, bill.type, language)}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                      bill.status === 'passed'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : bill.status === 'current'
                        ? 'bg-sky-100 text-sky-800 border border-sky-200'
                        : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                    }`}
                  >
                    {bill.status === 'passed' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-sky-600" />
                    )}
                    <span>{optionLabel(RECORD_STATUSES, bill.status, language)}</span>
                  </span>
                </div>


                {/* Bill Title */}
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-sky-600 transition-colors leading-snug mb-2.5">
                  {pick(bill.title)}
                </h3>

                {/* Summary */}
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4 line-clamp-3">
                  {pick(bill.summary)}
                </p>

                {/* Key Provisions preview */}
                <div className="space-y-1.5 pt-3 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    {language === 'ne' ? 'विवरण:' : 'Details:'}
                  </span>
                  {bill.points[language].slice(0, 2).map((pt, idx) => (
                    <div key={idx} className="text-xs text-slate-600 flex items-start gap-1.5">
                      <span className="text-sky-500 font-bold">•</span>
                      <span className="line-clamp-1">{pt}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1 text-slate-400">
                  <Calendar className="w-3.5 h-3.5 text-sky-500" />
                  <span>{pick(bill.dateLabel)}</span>
                </span>
                <button
                  onClick={() => setSelectedBillForModal(bill)}
                  className="font-semibold text-sky-600 hover:text-sky-700 cursor-pointer inline-flex items-center gap-1"
                >
                  <span>{language === 'ne' ? 'पूर्ण विवरण हेर्नुहोस्' : 'View Full Details'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detail Modal for Selected Bill */}
      {selectedBillForModal && (
        <Dialog label={pick(selectedBillForModal.title)} onClose={() => setSelectedBillForModal(null)} className="max-w-2xl">
            <div className="bg-slate-900 text-white p-6 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300">
                    {optionLabel(RECORD_TYPES, selectedBillForModal.type, language)}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white">
                  {pick(selectedBillForModal.title)}
                </h3>
              </div>
              <button
                onClick={() => setSelectedBillForModal(null)}
                aria-label={language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close'}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6"><a href={selectedBillForModal.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-sky-600 underline">{language === 'ne' ? 'आधिकारिक अभिलेख' : 'Official record'}</a>
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  {language === 'ne' ? 'सारांश' : 'Summary'}
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {pick(selectedBillForModal.summary)}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {language === 'ne' ? 'अभिलेखमा उल्लेखित विवरण' : 'Recorded details'}
                </h4>
                <div className="space-y-2">
                  {selectedBillForModal.points[language].map(
                    (pt, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-sky-50/70 border border-sky-100 flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                        <span className="text-xs sm:text-sm text-slate-700 font-medium">{pt}</span>
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  <span className="font-semibold block text-slate-900">
                    {language === 'ne' ? 'स्थिति' : 'Status'}: {optionLabel(RECORD_STATUSES, selectedBillForModal.status, language)}
                  </span>
                  <span>{pick(selectedBillForModal.dateLabel)}</span><br /><Verified item={selectedBillForModal} />
                </div>
                <button
                  onClick={() => {
                    setSelectedBillForModal(null);
                    onOpenContact();
                  }}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                >
                  {language === 'ne' ? 'यसबारे सम्पर्क गर्नुहोस्' : 'Contact about this record'}
                </button>
              </div>
            </div>
        </Dialog>
      )}
    </div>
  );
};
