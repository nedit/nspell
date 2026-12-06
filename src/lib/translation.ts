const API = 'https://api.mymemory.translated.net/get';
const CHUNK = 480;

async function translateChunk(text: string, from: string, to: string, signal?: AbortSignal): Promise<string> {
  const langpair = `${from}|${to}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const res = await fetch(`${API}?q=${encodeURIComponent(text)}&langpair=${langpair}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Translation network error (${res.status})`);
    const data = await res.json();
    if (data.responseStatus !== 200) throw new Error(data.responseDetails || 'Translation failed');
    return data.responseData.translatedText as string;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export async function translateText(text: string, from: string, to: string, signal?: AbortSignal): Promise<string> {
  if (text.length <= CHUNK) return translateChunk(text, from, to, signal);
  // Split on sentence boundaries for cleaner translation
  const sentences = text.match(/[^.!?\n]+[.!?\n]?/g) || [text];
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if ((current + s).length > CHUNK) {
      if (current) chunks.push(current.trim());
      current = s;
    } else {
      current += s;
    }
  }
  if (current) chunks.push(current.trim());

  // Process in batches of 2 to avoid MyMemory rate limiting
  const translated: string[] = [];
  for (let i = 0; i < chunks.length; i += 2) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const batch = chunks.slice(i, i + 2);
    const res = await Promise.all(batch.map(c => translateChunk(c, from, to, signal)));
    translated.push(...res);
  }
  return translated.join(' ');
}
