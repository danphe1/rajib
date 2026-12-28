import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MessageCircle, RotateCw, Send, X } from 'lucide-react';
import { detectLanguage, matchReply } from '../../shared/answers';
import type { Bi, Item, Language, PageView, QuickReply } from '../../shared/types';
import { useSite } from '../lib/content';
import { askPassword, href, navigate } from '../lib/router';

type Link = { page: string; title: Bi; url: string };
type Entry =
  | { role: 'user'; text: string }
  | { role: 'button'; reply: Item<QuickReply>; side: 'user' | 'assistant' }
  | { role: 'answer'; mode: 'ai' | 'site'; reason?: string; lang: Language; text: string; links: Link[]; question?: string };

export function ChatAssistant({ onOpenContact }: { onOpenContact: () => void }) {
  const { content, language, t, pick } = useSite();
  const { replies } = content.collections;
  const { greeting, unknown } = content.settings.chat;
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  useEffect(() => { if (open) end.current?.scrollIntoView({ block: 'nearest' }); }, [entries, busy, open]);
  useEffect(() => { if (open) field.current?.focus(); }, [open]);
  useEffect(() => () => request.current?.abort(), []);

  const close = () => { setOpen(false); launcher.current?.focus(); };
  const cancel = () => { request.current?.abort(); request.current = null; setBusy(false); field.current?.focus(); };

  const ask = async (question: string, retry = false) => {
    if (!question || busy) return;
    if (retry) setEntries((list) => list.slice(0, -1));
    else setEntries((list) => [...list, { role: 'user', text: question }]);
    setInput('');
    setBusy(true);
    // The pressed button disappears, so keep the keyboard inside the panel.
    field.current?.focus();
    const controller = new AbortController();
    request.current = controller;
    const lang = detectLanguage(question, language);
    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, language }), signal: controller.signal });
      const body = await res.json();
      if (res.status === 429) {
        setEntries((list) => [...list, { role: 'answer', mode: 'site', reason: 'busy', lang, text: lang === 'ne' ? 'धेरै प्रश्न आए। केही समयपछि फेरि प्रयास गर्नुहोस्।' : 'Too many questions for now. Please try again in a few minutes.', links: [], question }]);
      } else if (!res.ok) throw new Error();
      else setEntries((list) => [...list, { role: 'answer', mode: body.mode, reason: body.reason, lang: body.language, text: body.answer, links: body.links, question: body.reason === 'error' ? question : undefined }]);
    } catch {
      if (controller.signal.aborted) return;
      const hit = matchReply(question, replies);
      setEntries((list) => [...list, { role: 'answer', mode: 'site', reason: 'offline', lang, text: (hit?.answer ?? unknown)[lang], links: hit ? [{ page: hit.page, title: hit.label, url: hit.sourceUrl }] : [], question }]);
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  };

  const Links = ({ links }: { links: Link[] }) => <div className="chat-links">{links.map((link, i) => <span key={i}>
    {link.page === 'contact'
      ? <button onClick={() => { close(); onOpenContact(); }}>{t('सम्पर्क विकल्प', 'Contact options')} <ArrowUpRight size={13} /></button>
      : <button onClick={() => { close(); navigate(href(link.page as PageView)); }}>{t('पृष्ठ', 'Page')}: {pick(link.title)} <ArrowUpRight size={13} /></button>}
    {link.url && <a href={link.url} target="_blank" rel="noreferrer">{t('मूल स्रोत', 'Source')} ↗</a>}
  </span>)}</div>;

  const label = (e: Extract<Entry, { role: 'answer' }>) => e.mode === 'ai' ? t('AI ले साइटको जानकारीबाट बनाएको उत्तर', 'AI answer from this site’s content')
    : e.reason === 'offline' ? t('जडान भएन · साइटको तयारी उत्तर', 'No connection · prepared site answer')
      : e.reason === 'busy' ? '' : e.reason === 'error' ? t('AI उपलब्ध भएन · साइटको तयारी उत्तर', 'AI was not available · prepared site answer') : t('साइटको तयारी उत्तर', 'Prepared site answer');

  return <>
    <button ref={launcher} className="chat-launcher" aria-expanded={open} aria-controls="rajib-chat" onClick={() => (content.locked ? askPassword() : setOpen(!open))}><MessageCircle size={23} aria-hidden="true" /><span>{t('कुरा गरौँ', 'Let’s chat')}</span></button>
    {open && <section id="rajib-chat" className="chat-panel" role="dialog" aria-label={t('राजिव साइट सहायक', 'Rajib site assistant')} onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <header><div><strong>{t('राजिव साइट सहायक', 'Rajib site assistant')}</strong><small>{t('प्रोफाइल, संसद् र भक्तपुर–२', 'Profile, Parliament and Bhaktapur–2')}</small></div><button onClick={close} aria-label={t('च्याट बन्द गर्नुहोस्', 'Close chat')}><X size={20} /></button></header>
      <div className="chat-conversation" role="log" aria-live="polite" tabIndex={0}>
        <p className="chat-bubble assistant">{pick(greeting)}</p>
        {entries.map((e, i) => {
          if (e.role === 'user') return <div key={i} className="chat-bubble user">{e.text}</div>;
          if (e.role === 'button') return <div key={i} className={`chat-bubble ${e.side}`}>{pick(e.side === 'user' ? e.reply.label : e.reply.answer)}{e.side === 'assistant' && <Links links={[{ page: e.reply.page, title: e.reply.label, url: e.reply.sourceUrl }]} />}</div>;
          return <div key={i} className="chat-bubble assistant" lang={e.lang}>{e.text}{e.links.length > 0 && <Links links={e.links} />}{label(e) && <small className="chat-mode">{label(e)}</small>}
            {e.question && i === entries.length - 1 && !busy && <button className="chat-retry" onClick={() => ask(e.question!, true)}><RotateCw size={13} aria-hidden="true" />{t('फेरि प्रयास गर्नुहोस्', 'Try again')}</button>}</div>;
        })}
        {busy && <div className="chat-bubble assistant chat-busy">{t('उत्तर खोज्दै…', 'Finding an answer…')}<button onClick={cancel}>{t('रद्द गर्नुहोस्', 'Cancel')}</button></div>}
        <div ref={end} />
      </div>
      <div className="chat-quick-actions">{replies.filter((r) => r.button).map((r) => <button key={r.id} disabled={busy} onClick={() => setEntries((list) => [...list, { role: 'button', reply: r, side: 'user' }, { role: 'button', reply: r, side: 'assistant' }])}>{pick(r.label)}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); ask(input.trim()); }}><input ref={field} value={input} maxLength={500} onChange={(e) => setInput(e.target.value)} placeholder={t('प्रश्न लेख्नुहोस्…', 'Type your question…')} aria-label={t('तपाईंको प्रश्न', 'Your question')} /><button type="submit" disabled={!input.trim() || busy} aria-label={t('पठाउनुहोस्', 'Send')}><Send size={18} /></button></form>
      <footer>{t('यो साइटको सहायक हो, राजिव खत्री होइन। यहाँ लेखेको कुरा कार्यालयमा पठाइँदैन; गोप्य विवरण नलेख्नुहोस्।', 'This is the site’s assistant, not Rajib Khatry. Nothing here is sent to the office. Do not type private details.')}</footer>
    </section>}
  </>;
}
