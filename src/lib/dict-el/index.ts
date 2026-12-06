// Full Greek dictionary (~827k word forms), split per first letter.
// Each letter file is lazy-loaded only when the text contains a Greek
// word starting with that letter → small initial bundle, few API calls.
// Words are stored normalised: NFC, lowercase, final ς → σ.

// Static files in /public/dict-el/<name>.txt, fetched on demand (browser-cached)
const NAMES: Record<string, string> = {
  α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta',
  η: 'eta', θ: 'theta', ι: 'iota', κ: 'kappa', λ: 'lambda', μ: 'mu',
  ν: 'nu', ξ: 'xi', ο: 'omicron', π: 'pi', ρ: 'rho', σ: 'sigma',
  τ: 'tau', υ: 'upsilon', φ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega',
};

const loaded = new Map<string, {
  set: Set<string>;
  list: string[];
  byLen: Map<number, string[]>;
  byBare: Map<string, string[]>;
}>();
const pending = new Map<string, Promise<void>>();

/** Base letter without accents/diaeresis: ά → α, ϊ → ι */
export function greekBaseLetter(word: string): string {
  return (word[0] || '').normalize('NFD')[0]?.toLowerCase() || '';
}

const GREEK_ACCENT_MAP: Record<string, string> = {
  ά: 'α', έ: 'ε', ή: 'η', ί: 'ι', ΐ: 'ι', ϊ: 'ι', ό: 'ο', ύ: 'υ', ΰ: 'υ', ϋ: 'υ', ώ: 'ω',
};

function stripAccents(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const mapped = GREEK_ACCENT_MAP[ch];
    if (mapped) {
      out += mapped;
    } else if (ch >= '\u0300' && ch <= '\u036f') {
      continue;
    } else {
      out += ch;
    }
  }
  return out;
}

function decode(data: string): string[] {
  const out: string[] = [];
  let prev = '';
  let i = 0;
  while (i < data.length) {
    const shared = data.charCodeAt(i) - 48;
    let j = i + 1;
    while (j < data.length) {
      const c = data.charCodeAt(j);
      if (c >= 48 && c <= 90) break; // next prefix marker
      j++;
    }
    prev = prev.slice(0, shared) + data.slice(i + 1, j);
    out.push(prev);
    i = j;
  }
  return out;
}

function fetchWithSafeTimeout(url: string, ms = 8000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { cache: 'force-cache', signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

function loadLetter(letter: string): Promise<void> {
  if (loaded.has(letter) || !NAMES[letter]) return Promise.resolve();
  let p = pending.get(letter);
  if (!p) {
    p = fetchWithSafeTimeout(`${import.meta.env.BASE_URL}dict-el/${NAMES[letter]}.txt`)
      .then(r => {
        if (!r.ok) throw new Error(`Greek dictionary ${NAMES[letter]} HTTP ${r.status}`);
        return r.text();
      })
      .then(raw => {
        const list = decode(raw);
        // Length buckets + O(1) accent-stripped lookup
        const byLen = new Map<number, string[]>();
        const byBare = new Map<string, string[]>();
        for (let idx = 0; idx < list.length; idx++) {
          const w = list[idx];
          let b = byLen.get(w.length);
          if (!b) byLen.set(w.length, b = []);
          b.push(w);

          const bare = stripAccents(w);
          let ab = byBare.get(bare);
          if (!ab) byBare.set(bare, ab = []);
          ab.push(w);
        }
        loaded.set(letter, { set: new Set(list), list, byLen, byBare });
      }).catch(err => {
        // Offline / missing file: words stay "unknown" → API or 🟡, never a crash
        console.warn(err);
      }).finally(() => pending.delete(letter));
    pending.set(letter, p);
  }
  return p;
}

/** Load every letter needed for the Greek words in `text`. */
export async function preloadGreekFor(text: string): Promise<string[]> {
  const letters = new Set<string>();
  for (const m of text.matchAll(/[\u0370-\u03FF\u1F00-\u1FFF][\p{L}\p{M}]*/gu)) {
    const b = greekBaseLetter(m[0]);
    if (NAMES[b] && !loaded.has(b)) letters.add(b);
  }
  await Promise.all([...letters].map(loadLetter));
  return [...letters];
}

/** `norm` must already be normalised (normalizeWord). */
export function greekDictHas(norm: string): boolean {
  return loaded.get(greekBaseLetter(norm))?.set.has(norm) ?? false;
}

/** O(1) lookup for accent-only variants of a Greek word. */
export function greekAccentMatches(bare: string): string[] {
  return loaded.get(greekBaseLetter(bare))?.byBare.get(bare) ?? [];
}

/** Zero-copy candidate buckets within [len - maxDist, len + maxDist], closest length first. */
export function greekBucketsFor(norm: string, maxDist = 3, letterOverride?: string): string[][] {
  const e = loaded.get(letterOverride ?? greekBaseLetter(norm));
  if (!e) return [];
  const buckets: string[][] = [];
  const exact = e.byLen.get(norm.length);
  if (exact) buckets.push(exact);
  for (let d = 1; d <= maxDist; d++) {
    if (norm.length - d >= 1) {
      const shorter = e.byLen.get(norm.length - d);
      if (shorter) buckets.push(shorter);
    }
    const longer = e.byLen.get(norm.length + d);
    if (longer) buckets.push(longer);
  }
  return buckets;
}

/** Candidate list for suggestions (empty if that letter isn't loaded). */
export function greekWordsFor(norm: string, maxDist = 3): string[] {
  const out: string[] = [];
  for (const b of greekBucketsFor(norm, maxDist)) {
    for (const w of b) out.push(w);
  }
  return out;
}

/**
 * Background warm-up: loads the remaining letters one by one while the
 * browser is idle (most common letters first), so checks never wait.
 */
const PREFETCH_ORDER = 'απεκσμδτνφυχογβλθριξψζηω';
let prefetchStarted = false;
export function prefetchGreekInBackground(): void {
  if (prefetchStarted) return;
  prefetchStarted = true;
  const idle: (cb: () => void) => void =
    (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback
    ?? ((cb) => setTimeout(cb, 200));
  const queue = [...PREFETCH_ORDER];
  const next = () => {
    const letter = queue.shift();
    if (!letter) return;
    if (loaded.has(letter)) { next(); return; }
    idle(() => { loadLetter(letter).finally(() => setTimeout(next, 50)); });
  };
  setTimeout(next, 1500); // let the app render first
}

export function greekDictStats(): { letters: number; words: number } {
  let words = 0;
  for (const v of loaded.values()) words += v.list.length;
  return { letters: loaded.size, words };
}
