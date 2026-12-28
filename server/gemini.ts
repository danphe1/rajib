import { config } from './config.ts';

export class ProviderError extends Error {}

type Part = { text?: string; thought?: boolean; inlineData?: { mimeType: string; data: string } };

/** One call to the Gemini API. The key stays in a header on the server. */
export async function generate(model: string, body: unknown, signal: AbortSignal): Promise<Part[]> {
  const res = await fetch(`${config.geminiBaseUrl}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': config.geminiKey },
    body: JSON.stringify(body),
    signal,
  });
  // The provider's message can echo the request, so only the status is kept.
  if (!res.ok) throw new ProviderError(`The AI service answered with status ${res.status}.`);
  const data: any = await res.json();
  const candidate = data?.candidates?.[0];
  if (!candidate || (candidate.finishReason && candidate.finishReason !== 'STOP')) {
    throw new ProviderError(`The AI service gave no complete answer (${candidate?.finishReason ?? data?.promptFeedback?.blockReason ?? 'empty'}).`);
  }
  return (candidate.content?.parts ?? []).filter((p: Part) => !p.thought);
}
