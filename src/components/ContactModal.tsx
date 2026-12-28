import React, { useState } from 'react';
import { X, Send, CheckCircle2, Phone, MapPin, AlertCircle } from 'lucide-react';
import { useSite } from '../lib/content';
import { Dialog } from './Dialog';

const EMPTY = { name: '', phone: '', email: '', municipality: 'thimi', ward: '', topic: 'development', message: '', consent: false, website: '' };
const ERRORS: Record<string, [string, string]> = {
  name: ['पूरा नाम लेख्नुहोस्।', 'Enter your full name.'],
  phone: ['सही फोन नम्बर लेख्नुहोस्।', 'Enter a valid phone number.'],
  email: ['इमेल ठेगाना मिलेन।', 'This email address is not valid.'],
  ward: ['वडा नम्बर छोटो लेख्नुहोस्।', 'Keep the ward number short.'],
  message: ['सन्देश १० देखि ४००० अक्षरसम्म हुनुपर्छ।', 'Write between 10 and 4000 characters.'],
  consent: ['सन्देश पठाउन सहमति आवश्यक छ।', 'We need your consent to save the message.'],
};

export const ContactModal = ({ onClose }: { onClose: () => void }) => {
  const { content, language, t, pick } = useSite();
  const { contact } = content.settings;
  const [formData, setFormData] = useState(EMPTY);
  const [reference, setReference] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrors({});
    setFailure('');
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...formData, language }) });
      const body = await res.json().catch(() => ({}));
      // Success is shown only when the server confirms that the message was saved.
      if (res.status === 201 && body.stored === true) return setReference(body.reference);
      if (body.errors) {
        const list = Object.fromEntries(body.errors.map((x: { path: string }) => [x.path, t(...(ERRORS[x.path] ?? ['यो विवरण जाँच्नुहोस्।', 'Check this field.']))]));
        setErrors(list);
        requestAnimationFrame(() => document.getElementById(`contact-${body.errors[0].path}`)?.focus());
        return setFailure(t('केही विवरण मिलाउनुहोस्। सन्देश पठाइएको छैन।', 'Please correct the marked fields. Nothing was sent.'));
      }
      setFailure(res.status === 429 ? t('धेरै सन्देश पठाइयो। एक घण्टापछि फेरि प्रयास गर्नुहोस् वा फोन गर्नुहोस्। यो सन्देश पठाइएको छैन।', 'Too many messages were sent. Try again in an hour, or call. This message was not sent.')
        : t('सन्देश सुरक्षित भएन। तपाईंले लेखेको विवरण यहीँ छ; फेरि प्रयास गर्नुहोस् वा फोन गर्नुहोस्।', 'The message was not saved. Your text is still here; try again, or call.'));
    } catch {
      setFailure(t('इन्टरनेट जडान भएन। सन्देश पठाइएको छैन; तपाईंले लेखेको विवरण यहीँ छ।', 'There is no connection. The message was not sent; your text is still here.'));
    } finally {
      setIsSubmitting(false);
    }
  };
  const field = (name: string) => ({ id: `contact-${name}`, 'aria-invalid': !!errors[name] || undefined, 'aria-describedby': errors[name] ? `contact-${name}-error` : undefined });
  const problem = (name: string) => errors[name] && <p id={`contact-${name}-error`} className="mt-1 text-xs text-red-700">{errors[name]}</p>;

  return (
    <Dialog label={t('राय, सुझाव वा समस्या पठाउनुहोस्', 'Send feedback or a concern')} onClose={onClose} className="max-w-2xl">
        {/* Header with blue branding */}
        <div className="bg-gradient-to-r from-sky-700 via-sky-600 to-blue-700 px-6 py-5 text-white flex items-center justify-between">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs bg-white/20 text-white font-medium mb-1 backdrop-blur-xs">
              {language === 'ne' ? 'प्रत्यक्ष जनसम्पर्क' : 'Direct Citizen Engagement'}
            </span>
            <h3 className="text-xl font-bold">
              {language === 'ne' ? 'सांसदलाई राय, सुझाव वा समस्या पठाउनुहोस्' : 'Submit Feedback or Grievance to MP'}
            </h3>
            <p className="text-xs text-sky-100 mt-0.5">
              {language === 'ne'
                ? 'सन्देश कार्यालयले हेर्ने सूचीमा सुरक्षित हुन्छ'
                : 'Your message is saved to a list that the office reads'}
            </p>
          </div>
          <button
            type="button"
            aria-label={t('बन्द गर्नुहोस्', 'Close')}
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6">
          {reference ? (
            <div className="py-10 text-center space-y-4" role="status">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mx-auto border border-emerald-200">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-bold text-slate-900">
                {language === 'ne' ? 'सन्देश सुरक्षित भयो' : 'Your message was saved'}
              </h4>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {language === 'ne'
                  ? `सन्दर्भ नम्बर: ${reference}। सन्देश कार्यालयको सूचीमा राखिएको छ। इमेल वा एसएमएस पठाइएको छैन। जरुरी भए प्रकाशित नम्बरमा फोन गर्नुहोस्।`
                  : `Reference: ${reference}. It is stored in the office’s message list. No email or SMS was sent. If it is urgent, call the published number.`}
              </p>
              <div className="pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-medium rounded-xl text-sm transition-all"
                >
                  {language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    {language === 'ne' ? 'पूरा नाम *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    {...field('name')}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={language === 'ne' ? 'उदा: राम बहादुर श्रेष्ठ' : 'e.g. Ram Bahadur Shrestha'}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-hidden"
                  />
                  {problem('name')}
                </div>

                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    {language === 'ne' ? 'सम्पर्क नम्बर (फोन) *' : 'Phone Number *'}
                  </label>
                  <input
                    type="tel"
                    required
                    {...field('phone')}
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-hidden"
                  />
                  {problem('phone')}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    {language === 'ne' ? 'इमेल (वैकल्पिक)' : 'Email (Optional)'}
                  </label>
                  <input
                    type="email"
                    {...field('email')}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="example@mail.com"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-hidden"
                  />
                  {problem('email')}
                </div>

                <div>
                  <label htmlFor="contact-ward" className="block text-xs font-semibold text-slate-700 mb-1">
                    {language === 'ne' ? 'वडा नं.' : 'Ward No.'}
                  </label>
                  <input
                    type="text"
                    {...field('ward')}
                    value={formData.ward}
                    onChange={(e) => setFormData({ ...formData, ward: e.target.value })}
                    placeholder={language === 'ne' ? 'वडा नं. ४' : 'Ward 4'}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-hidden"
                  />
                  {problem('ward')}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-municipality" className="block text-xs font-semibold text-slate-700 mb-1">
                    {language === 'ne' ? 'पालिका छान्नुहोस्' : 'Select Municipality'}
                  </label>
                  <select
                    {...field('municipality')}
                    value={formData.municipality}
                    onChange={(e) => setFormData({ ...formData, municipality: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-hidden bg-white"
                  >
                    <option value="thimi">{t('मध्यपुर थिमि', 'Madhyapur Thimi')}</option>
                    <option value="suryabinayak">{t('सूर्यविनायक', 'Suryabinayak')}</option>
                    <option value="other">{t('अन्य', 'Other')}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-topic" className="block text-xs font-semibold text-slate-700 mb-1">
                    {language === 'ne' ? 'विषय प्रकार' : 'Issue / Category'}
                  </label>
                  <select
                    {...field('topic')}
                    value={formData.topic}
                    onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-hidden bg-white"
                  >
                    <option value="development">{t('विकास निर्माण तथा योजना', 'Development and projects')}</option>
                    <option value="land">{t('भूमि तथा अव्यवस्थित बसोबास', 'Land and settlement')}</option>
                    <option value="parliament">{t('संसद्मा उठाउनुपर्ने प्रश्न', 'Question for Parliament')}</option>
                    <option value="education-health">{t('शिक्षा र स्वास्थ्य समस्या', 'Education and health')}</option>
                    <option value="appointment">{t('भेटघाट अनुरोध', 'Appointment request')}</option>
                    <option value="other">{t('अन्य गुनासो वा सुझाव', 'Other complaint or suggestion')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'ne' ? 'तपाईंको सन्देश / समस्याको पूर्ण विवरण *' : 'Detailed Message / Grievance *'}
                </label>
                <textarea
                  required
                  rows={4}
                  {...field('message')}
                    value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder={
                    language === 'ne'
                      ? 'कृपया समस्या वा सुझावको स्पष्ट विवरण लेख्नुहोस् (स्थान, मिति, सम्बन्धित निकाय)...'
                      : 'Please describe the issue or suggestion clearly including location and context...'
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-hidden"
                />
                {problem('message')}
              </div>

              {/* Hidden from people. Automated form fillers complete it. */}
              <div className="sr-only" aria-hidden="true"><label>Website<input type="text" tabIndex={-1} autoComplete="off" value={formData.website} onChange={(e) => setFormData({ ...formData, website: e.target.value })} /></label></div>

              <div>
                <label className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                  <input type="checkbox" className="mt-1" {...field('consent')} checked={formData.consent} onChange={(e) => setFormData({ ...formData, consent: e.target.checked })} />
                  <span>{t('यो सन्देशको जवाफका लागि मेरो नाम, सम्पर्क र सन्देश सुरक्षित राख्न सहमत छु। *', 'I agree that my name, contact details and message are stored so that the office can respond. *')}</span>
                </label>
                {problem('consent')}
              </div>
              {failure && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{failure}</p>}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <AlertCircle className="w-3.5 h-3.5 text-sky-600" />
                  <span>{t('नागरिकता नम्बर वा बैंक विवरण नलेख्नुहोस्', 'Do not include ID numbers or bank details')}</span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800"
                  >
                    {language === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl text-sm font-semibold bg-sky-600 hover:bg-sky-700 text-white shadow-md shadow-sky-600/20 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmitting ? t('पठाउँदै…', 'Sending…') : t('सन्देश पठाउनुहोस्', 'Send message')}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Quick contact strip */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 bg-slate-50/80 -mx-6 -mb-6 p-4 px-6 rounded-b-2xl">
            <div className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-sky-600" />
              <a href={`tel:${contact.phone.replace(/[^+0-9]/g, '')}`}>{pick(contact.staff)} · {contact.phone}</a>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-sky-600" />
              <span>{pick(contact.location)}</span>
            </div>
          </div>
        </div>
    </Dialog>
  );
};
