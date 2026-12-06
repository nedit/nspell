// Full UK English dictionary (~168k word forms, expanded from Hunspell en-GB),
// split per first letter in /public/dict-en/<letter>.txt, front-coded like dict-el.
// Words are stored lowercase.

const loaded = new Map<string, { set: Set<string>; list: string[]; byLen: Map<number, string[]> }>();
const pending = new Map<string, Promise<void>>();
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

function decode(data: string): string[] {
  const out: string[] = [];
  let prev = '';
  let i = 0;
  while (i < data.length) {
    const shared = data.charCodeAt(i) - 48;
    let j = i + 1;
    while (j < data.length) {
      const c = data.charCodeAt(j);
      if (c >= 48 && c <= 90) break;
      j++;
    }
    prev = prev.slice(0, shared) + data.slice(i + 1, j);
    out.push(prev);
    i = j;
  }
  return out;
}

function loadLetter(letter: string): Promise<void> {
  if (loaded.has(letter) || !LETTERS.includes(letter)) return Promise.resolve();
  let p = pending.get(letter);
  if (!p) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    p = fetch(`${import.meta.env.BASE_URL}dict-en/${letter}.txt`, { cache: 'force-cache', signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error(`English dictionary ${letter} HTTP ${r.status}`); return r.text(); })
      .then(t => {
        const list = decode(t);
        const byLen = new Map<number, string[]>();
        for (let idx = 0; idx < list.length; idx++) {
          const w = list[idx];
          let b = byLen.get(w.length);
          if (!b) byLen.set(w.length, b = []);
          b.push(w);
        }
        loaded.set(letter, { set: new Set(list), list, byLen });
      })
      .catch(err => console.warn(err))
      .finally(() => { clearTimeout(timer); pending.delete(letter); });
    pending.set(letter, p);
  }
  return p;
}

/** Load the letters needed for the Latin words in `text`. */
export async function preloadEnglishFor(text: string): Promise<string[]> {
  const letters = new Set<string>();
  for (const m of text.matchAll(/\b[A-Za-z][A-Za-z'’-]*/g)) {
    const l = m[0][0].toLowerCase();
    if (!loaded.has(l)) letters.add(l);
  }
  await Promise.all([...letters].map(loadLetter));
  return [...letters];
}

export function englishDictHas(norm: string): boolean {
  return loaded.get(norm[0])?.set.has(norm) ?? false;
}

export function englishWordsByLetter(letter: string): string[] {
  return loaded.get(letter)?.list ?? [];
}

/** Zero-copy candidate buckets within [len - maxDist, len + maxDist], closest length first. */
export function englishBucketsFor(letter: string, targetLen: number, maxDist = 3): string[][] {
  const e = loaded.get(letter);
  if (!e) return [];
  const buckets: string[][] = [];
  const exact = e.byLen.get(targetLen);
  if (exact) buckets.push(exact);
  for (let d = 1; d <= maxDist; d++) {
    if (targetLen - d >= 1) {
      const shorter = e.byLen.get(targetLen - d);
      if (shorter) buckets.push(shorter);
    }
    const longer = e.byLen.get(targetLen + d);
    if (longer) buckets.push(longer);
  }
  return buckets;
}

let prefetchStarted = false;
export function prefetchEnglishInBackground(): void {
  if (prefetchStarted) return;
  prefetchStarted = true;
  const idle: (cb: () => void) => void =
    (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback
    ?? ((cb) => setTimeout(cb, 200));
  const queue = [...'stcpabmdrfehilwgonuvkjyqzx'];
  const next = () => {
    const l = queue.shift();
    if (!l) return;
    if (loaded.has(l)) { next(); return; }
    idle(() => { loadLetter(l).finally(() => setTimeout(next, 60)); });
  };
  setTimeout(next, 2500);
}

export function englishDictStats(): { letters: number; words: number } {
  let words = 0;
  for (const v of loaded.values()) words += v.list.length;
  return { letters: loaded.size, words };
}
