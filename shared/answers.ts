import type { Item, Language, QuickReply } from './types.ts';

// His name appears in most questions, so it only decides when nothing else matches.
const NAME = /^(rajib|rajiv|राजिव|राजिब)$/;

/** Keyword match used when AI is off or fails. Longest matching keyword wins. */
export function matchReply(question: string, replies: Item<QuickReply>[]): Item<QuickReply> | undefined {
  const q = question.toLowerCase().normalize('NFC');
  let best: { reply: Item<QuickReply>; score: number } | undefined;
  for (const reply of replies) {
    const words = [...reply.keywords, reply.label.ne, reply.label.en].map((w) => w.toLowerCase().normalize('NFC')).filter((w) => w.length > 1);
    // English words must match whole words, so "mp" does not match "important".
    const score = words.reduce((sum, w) => {
      const hit = /^[\x20-\x7e]+$/.test(w) ? new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(q) : q.includes(w);
      return hit ? sum + (NAME.test(w) ? 1 : w.length) : sum;
    }, 0);
    if (score && (!best || score > best.score)) best = { reply, score };
  }
  return best?.reply;
}

export const detectLanguage = (text: string, fallback: Language): Language =>
  /[\u0900-\u097f]/.test(text) ? 'ne' : /[a-z]{2}/i.test(text) ? 'en' : fallback;
