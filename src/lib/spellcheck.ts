// Internal spell checker — edit-distance suggestions, GB English + Greek
// No external API calls — everything runs in-browser
// Exports "locally unknown" words for API fallback in languagetool.ts

import { EN_GB_WORDS, US_TO_GB } from './wordlist-en-gb';
import { EL_WORDS } from './wordlist-el';
import { isTechWord, userTechDict } from './techdict';
import { greekDictHas, greekAccentMatches, greekBucketsFor } from './dict-el';
import { englishDictHas, englishBucketsFor } from './dict-en';
import { dictionary } from './dictionary';
import type { Issue } from '@/types';

// ─── Unicode-aware word normalisation ───
// Handles NFC, Greek tonos, final-sigma ς↔σ, case, surrounding punctuation
export function normalizeWord(raw: string): string {
  let w = raw.trim();
  // Strip leading/trailing punctuation (keep apostrophes inside)
  w = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  // NFC normalise
  w = w.normalize('NFC');
  // Lower-case
  w = w.toLowerCase();
  // Greek: convert final sigma ς → σ for lookup, and strip combining tonos
  w = w.replace(/ς/g, 'σ');
  // Strip combining acute accent (U+0301) that may appear after NFC on polytonic text
  w = w.replace(/\u0301/g, '');
  return w;
}

const stripAcc = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ─── Detect if a word is Greek (contains Greek Unicode characters) ───
function isGreekWord(word: string): boolean {
  return /[\u0370-\u03FF\u1F00-\u1FFF]/.test(word);
}

// ─── Common English contractions (normalised lowercase, straight apostrophe) ───
const EN_CONTRACTIONS = new Set([
  "i'm", "i've", "i'll", "i'd",
  "you're", "you've", "you'll", "you'd",
  "he's", "he'll", "he'd", "she's", "she'll", "she'd",
  "it's", "it'll", "it'd",
  "we're", "we've", "we'll", "we'd",
  "they're", "they've", "they'll", "they'd",
  "that's", "that'll", "that'd", "there's", "there'll", "here's",
  "what's", "what'll", "who's", "who'll", "who'd", "where's", "when's", "why's", "how's",
  "can't", "cannot", "won't", "shan't", "don't", "doesn't", "didn't",
  "isn't", "aren't", "wasn't", "weren't",
  "haven't", "hasn't", "hadn't", "wouldn't", "couldn't", "shouldn't",
  "mustn't", "needn't", "mightn't", "let's", "o'clock", "ma'am", "y'all",
]);

// ─── Damerau-Levenshtein (OSA), reusable buffers + early exit ───
// Stops as soon as every cell in a row exceeds `max` → most dictionary
// words are rejected after 2-3 characters instead of a full matrix.
let rowA = new Int32Array(64), rowB = new Int32Array(64), rowC = new Int32Array(64);
function editDistance(a: string, b: string, max = 99): number {
  const la = a.length, lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;
  if (Math.abs(la - lb) > max) return max + 1;
  if (lb + 1 > rowA.length) { rowA = new Int32Array(lb + 1); rowB = new Int32Array(lb + 1); rowC = new Int32Array(lb + 1); }
  let prev2 = rowA, prev = rowB, cur = rowC;
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    cur[0] = i;
    let rowMin = i;
    const ai = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const bj = b.charCodeAt(j - 1);
      const cost = ai === bj ? 0 : 1;
      let v = prev[j - 1] + cost;
      const del = prev[j] + 1; if (del < v) v = del;
      const ins = cur[j - 1] + 1; if (ins < v) v = ins;
      if (i > 1 && j > 1 && ai === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === bj) {
        const tr = prev2[j - 2] + cost; if (tr < v) v = tr;
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    const t = prev2; prev2 = prev; prev = cur; cur = t;
  }
  return prev[lb];
}

// ─── Precompute word list by first letter for fast lookup ───
const wordsByFirstLetter = new Map<string, string[]>();

function getWordsByLetter(letter: string): string[] {
  if (wordsByFirstLetter.size === 0) {
    for (const w of EN_GB_WORDS) {
      const fl = w[0];
      let arr = wordsByFirstLetter.get(fl);
      if (!arr) wordsByFirstLetter.set(fl, arr = []);
      arr.push(w);
    }
    for (const w of dictionary.getWords()) {
      const fl = w[0];
      let arr = wordsByFirstLetter.get(fl);
      if (!arr) wordsByFirstLetter.set(fl, arr = []);
      arr.push(w);
    }
  }
  return wordsByFirstLetter.get(letter) || [];
}

// ─── Suggestion LRU cache ───
const SUGGESTION_CACHE_LIMIT = 500;
const suggestionCache = new Map<string, string[]>();

const ADJACENT_KEYS: Record<string, string> = {
  a: 'sqwz', b: 'vghn', c: 'xdfv', d: 'sfce', e: 'wrd', f: 'dgcv', g: 'fhtb',
  h: 'gjyn', i: 'uko', j: 'hkun', k: 'jlim', l: 'kop', m: 'nk', n: 'bmhj',
  o: 'iklp', p: 'ol', q: 'wa', r: 'edt', s: 'adwz', t: 'rfgy', u: 'yhji',
  v: 'cfgb', w: 'qase', x: 'zsdc', y: 'tghu', z: 'asx',
};

const MAX_CANDIDATE_EVALS = 25000;
const GREEK_ALPHA = 'αβγδεζηθικλμνξοπρστυφχψω';
const LATIN_ALPHA = 'abcdefghijklmnopqrstuvwxyz';

interface ScoredSuggestion {
  word: string;
  dist: number;
}

/** Generate all unique Damerau-Levenshtein distance-1 strings over `alphabet`. */
function generateOneEdits(base: string, alphabet: string): string[] {
  const out = new Set<string>();
  const len = base.length;
  // Deletions
  for (let i = 0; i < len; i++) {
    const w = base.slice(0, i) + base.slice(i + 1);
    if (w.length >= 2) out.add(w);
  }
  // Adjacent transpositions
  for (let i = 0; i < len - 1; i++) {
    if (base[i] !== base[i + 1]) {
      out.add(base.slice(0, i) + base[i + 1] + base[i] + base.slice(i + 2));
    }
  }
  // Single-character substitutions
  for (let i = 0; i < len; i++) {
    for (let j = 0; j < alphabet.length; j++) {
      const ch = alphabet[j];
      if (ch !== base[i]) out.add(base.slice(0, i) + ch + base.slice(i + 1));
    }
  }
  // Single-character insertions
  for (let i = 0; i <= len; i++) {
    for (let j = 0; j < alphabet.length; j++) {
      out.add(base.slice(0, i) + alphabet[j] + base.slice(i));
    }
  }
  out.delete(base);
  return [...out];
}

/**
 * Instant O(1)-per-candidate 1-edit dictionary matcher (< 0.3ms).
 * Never misses a 1-typo word even in 96k-word buckets like Greek π or α.
 */
function findOneEditSuggestions(lower: string, maxResults = 5): ScoredSuggestion[] {
  const bare = stripAcc(lower);
  const candidates: Array<{ word: string; dist: number; freq: number }> = [];
  const seen = new Set<string>();

  if (isGreekWord(lower)) {
    for (const candBare of generateOneEdits(bare, GREEK_ALPHA)) {
      const hits = greekAccentMatches(candBare);
      if (hits.length === 0) continue;
      for (const hit of hits) {
        if (hit === lower || seen.has(hit)) continue;
        seen.add(hit);
        const fullDist = editDistance(lower, hit, 3);
        const scoreDist = 1 + Math.max(0, fullDist - 1) * 0.25;
        candidates.push({ word: hit, dist: scoreDist, freq: dictionary.getFreq(hit) });
      }
    }
    for (const cand of getWordsByLetter(lower[0])) {
      if (seen.has(cand) || Math.abs(cand.length - lower.length) > 1) continue;
      if (editDistance(bare, stripAcc(cand), 1) <= 1) {
        seen.add(cand);
        const fullDist = editDistance(lower, cand, 3);
        candidates.push({ word: cand, dist: 1 + Math.max(0, fullDist - 1) * 0.25, freq: dictionary.getFreq(cand) });
      }
    }
  } else {
    for (const cand of generateOneEdits(lower, LATIN_ALPHA)) {
      if (seen.has(cand)) continue;
      if (englishDictHas(cand) || EN_GB_WORDS.has(cand) || dictionary.hasWord(cand)) {
        seen.add(cand);
        const penalty = cand[0] === lower[0] ? 0 : 0.15;
        candidates.push({ word: cand, dist: 1 + penalty, freq: dictionary.getFreq(cand) });
      }
    }
  }

  if (candidates.length === 0) return [];
  candidates.sort((a, b) => {
    if (a.freq !== b.freq) return b.freq - a.freq;
    if (a.dist !== b.dist) return a.dist - b.dist;
    return a.word.localeCompare(b.word);
  });

  const seenOut = new Set<string>();
  const out: ScoredSuggestion[] = [];
  for (const c of candidates) {
    const formatted = c.word.replace(/σ$/, 'ς');
    if (seenOut.has(formatted)) continue;
    seenOut.add(formatted);
    out.push({ word: formatted, dist: c.dist });
    if (out.length >= maxResults) break;
  }
  return out;
}

// ─── Generate scored suggestions for a misspelled word ───
function findScoredSuggestions(word: string, maxResults = 5): ScoredSuggestion[] {
  const lower = normalizeWord(word);
  if (lower.length < 2) return [];

  const learned = dictionary.getCorrection(lower);
  if (learned) return [{ word: matchCase(word, learned), dist: 0 }];

  const gbAlt = US_TO_GB[lower];
  if (gbAlt) return [{ word: matchCase(word, gbAlt), dist: 0.2 }];

  const candidates: Array<{ word: string; dist: number; freq: number }> = [];
  const maxDist = lower.length <= 4 ? 1 : lower.length <= 7 ? 2 : 3;
  const bare = stripAcc(lower);
  const seenCandidates = new Set<string>();
  let evals = 0;

  if (isGreekWord(lower)) {
    // 1. Instant O(1) Greek accent-correction matches
    for (const m of greekAccentMatches(bare)) {
      if (m !== lower && !seenCandidates.has(m)) {
        seenCandidates.add(m);
        candidates.push({ word: m, dist: 0.5, freq: dictionary.getFreq(m) });
      }
    }

    // 1b. Instant O(1) 1-edit matches (catches typos even inside 96k-word buckets like π/α)
    for (const oneEdit of findOneEditSuggestions(lower, maxResults * 2)) {
      const normCand = normalizeWord(oneEdit.word);
      if (!seenCandidates.has(normCand)) {
        seenCandidates.add(normCand);
        candidates.push({ word: normCand, dist: oneEdit.dist, freq: dictionary.getFreq(normCand) });
      }
    }

    // 2. Bounded bucket scan (for dist >= 2 typos)
    const greekScanDist = lower.length <= 4 ? 2 : maxDist;
    const buckets = greekBucketsFor(lower, greekScanDist);
    outerGreek:
    for (const bucket of buckets) {
      for (const candidate of bucket) {
        if (++evals > MAX_CANDIDATE_EVALS) break outerGreek;
        if (seenCandidates.has(candidate)) continue;
        const dist = editDistance(lower, candidate, greekScanDist);
        if (dist <= greekScanDist && dist > 0) {
          const candBare = stripAcc(candidate);
          if (candBare === bare) {
            seenCandidates.add(candidate);
            candidates.push({ word: candidate, dist: 0.5, freq: dictionary.getFreq(candidate) });
          } else {
            const bareDist = editDistance(bare, candBare, maxDist);
            if (bareDist <= maxDist) {
              seenCandidates.add(candidate);
              const scoreDist = bareDist + Math.max(0, dist - bareDist) * 0.25;
              candidates.push({ word: candidate, dist: scoreDist, freq: dictionary.getFreq(candidate) });
            }
          }
        }
      }
    }

    // 3. Personal dictionary Greek words
    for (const candidate of getWordsByLetter(lower[0])) {
      if (seenCandidates.has(candidate)) continue;
      if (Math.abs(candidate.length - lower.length) > maxDist) continue;
      const dist = editDistance(lower, candidate, maxDist);
      if (dist <= maxDist && dist > 0) {
        seenCandidates.add(candidate);
        candidates.push({ word: candidate, dist: stripAcc(candidate) === bare ? 0.5 : dist, freq: dictionary.getFreq(candidate) });
      }
    }
  } else {
    // 1. Instant O(1) 1-edit English matches
    for (const oneEdit of findOneEditSuggestions(lower, maxResults * 2)) {
      if (!seenCandidates.has(oneEdit.word)) {
        seenCandidates.add(oneEdit.word);
        candidates.push({ word: oneEdit.word, dist: oneEdit.dist, freq: dictionary.getFreq(oneEdit.word) });
      }
    }

    const searchLetters: string[] = [lower[0]];
    const adj = ADJACENT_KEYS[lower[0]];
    if (adj) for (const c of adj) searchLetters.push(c);

    outerLatin:
    for (const letter of searchLetters) {
      const firstLetterPenalty = letter === lower[0] ? 0 : 0.15;
      // Built-in UK English buckets (length-filtered, zero array copy)
      for (const bucket of englishBucketsFor(letter, lower.length, maxDist)) {
        for (const candidate of bucket) {
          if (++evals > MAX_CANDIDATE_EVALS) break outerLatin;
          if (seenCandidates.has(candidate)) continue;
          const dist = editDistance(lower, candidate, maxDist);
          if (dist <= maxDist && dist > 0) {
            seenCandidates.add(candidate);
            candidates.push({ word: candidate, dist: dist + firstLetterPenalty, freq: dictionary.getFreq(candidate) });
          }
        }
      }
      // Small fallback + personal dict list
      for (const candidate of getWordsByLetter(letter)) {
        if (seenCandidates.has(candidate)) continue;
        if (Math.abs(candidate.length - lower.length) > maxDist) continue;
        const dist = editDistance(lower, candidate, maxDist);
        if (dist <= maxDist && dist > 0) {
          seenCandidates.add(candidate);
          candidates.push({ word: candidate, dist: dist + firstLetterPenalty, freq: dictionary.getFreq(candidate) });
        }
      }
    }
  }

  candidates.sort((a, b) => {
    if (a.dist === 0.5 || b.dist === 0.5) {
      if (a.dist !== b.dist) return a.dist - b.dist;
      const acc = (s: string) => s.normalize('NFD').length - s.length;
      return acc(a.word) - acc(b.word);
    }
    if (a.freq !== b.freq) return b.freq - a.freq;
    if (a.dist !== b.dist) return a.dist - b.dist;
    return a.word.localeCompare(b.word);
  });

  const seenOut = new Set<string>();
  const results: ScoredSuggestion[] = [];
  for (const c of candidates) {
    const formatted = c.word.replace(/σ$/, 'ς');
    if (seenOut.has(formatted)) continue;
    seenOut.add(formatted);
    results.push({ word: matchCase(word, formatted), dist: c.dist });
    if (results.length >= maxResults) break;
  }

  return results;
}

// ─── Generate suggestions for a misspelled word ───
export function getSuggestions(word: string, maxResults = 5): string[] {
  const lower = normalizeWord(word);
  if (lower.length < 2) return [];

  const learned = dictionary.getCorrection(lower);
  if (learned) return [matchCase(word, learned)];

  const gbAlt = US_TO_GB[lower];
  if (gbAlt) return [matchCase(word, gbAlt)];

  const cacheKey = `${lower}:${maxResults}`;
  const cached = suggestionCache.get(cacheKey);
  if (cached) return [...cached];

  const results = findScoredSuggestions(word, maxResults).map(s => s.word);

  if (suggestionCache.size >= SUGGESTION_CACHE_LIMIT) {
    suggestionCache.delete(suggestionCache.keys().next().value!);
  }
  suggestionCache.set(cacheKey, results);
  return [...results];
}

// Rule 6: suggestions keep their dictionary form (lowercase, or proper-noun
// casing if stored that way). Case is applied at replacement time only.
function matchCase(_original: string, suggestion: string): string {
  return suggestion;
}

// ─── Check if a word has a learned correction (known-wrong) ───
export function hasLearnedCorrection(word: string): boolean {
  return dictionary.getCorrection(normalizeWord(word)) !== null;
}

// ─── Check if a word is known in ANY local dictionary ───
// Priority: Personal → Auto-Learn Corrections → Tech → Greek → GB English → API-Verified
export function isKnownWord(word: string, language = 'auto'): boolean {
  const norm = normalizeWord(word);
  if (norm.length <= 1) return true;
  if (/^\d+$/.test(norm)) return true;
  if (/^[A-Z]{2,}$/.test(word)) return true; // acronyms on original case

  // 1. Personal dictionary (user explicitly added — highest priority)
  if (dictionary.hasWord(norm)) return true;
  // 2. Auto-Learn Corrections: if the word has a learned correction,
  //    it's a known mistake — do NOT accept it as known
  if (dictionary.getCorrection(norm) !== null) return false;
  // 3. Tech words
  if (isTechWord(word) || userTechDict.has(norm)) return true;
  // 4. Greek built-in
  if (isGreekWord(norm) && (EL_WORDS.has(norm) || greekDictHas(norm))) return true;

  // 5. GB English built-in (active for English / Greek / Auto modes)
  const checkEnglish = language === 'auto' || language === 'el' || language === 'en';
  if (checkEnglish && (EN_GB_WORDS.has(norm) || englishDictHas(norm))) return true;

  // 6. API-verified words (lowest local priority — never overrides user corrections)
  if (dictionary.isVerified(norm)) return true;

  // 7. English contractions, possessives, and suffix stems
  if (checkEnglish && !isGreekWord(norm)) {
    const straight = norm.replace(/\u2019/g, "'");
    if (EN_CONTRACTIONS.has(straight)) return true;

    // Possessive 's (e.g., John's, company's, child's)
    if (straight.endsWith("'s") && straight.length > 3) {
      const stem = straight.slice(0, -2);
      if (isKnownWord(stem, language)) return true;
    }

    // Hyphenated compounds (fallback if passed whole)
    if (straight.includes('-')) {
      const parts = straight.split('-').filter(Boolean);
      if (parts.length > 1 && parts.every(p => p.length === 1 || isKnownWord(p, language))) return true;
    }

    // Common English suffixes — check base word in both built-in lists & personal dict
    for (const suffix of ['s', 'es', 'ed', 'ing', 'ly', 'er', 'est', 'ness', 'ment', 'tion', 'sion', 'able', 'ible']) {
      if (norm.endsWith(suffix) && norm.length > suffix.length + 2) {
        const base = norm.slice(0, -suffix.length);
        if (EN_GB_WORDS.has(base) || englishDictHas(base) || dictionary.hasWord(base)) return true;
        if ((suffix === 'ed' || suffix === 'ing') && (EN_GB_WORDS.has(base + 'e') || englishDictHas(base + 'e'))) return true;
        if (suffix === 'ing' && base.length > 2 && (EN_GB_WORDS.has(base.slice(0, -1)) || englishDictHas(base.slice(0, -1)))) return true;
      }
    }
    if ((norm.endsWith('ies') || norm.endsWith('ied')) && norm.length > 4) {
      const yStem = norm.slice(0, -3) + 'y';
      if (EN_GB_WORDS.has(yStem) || englishDictHas(yStem) || dictionary.hasWord(yStem)) return true;
    }
  }

  return false;
}

// ─── Rule 10: smart sentence-start auto-capitalisation ───
// Text normalisation, NOT spelling correction. Length-preserving, so
// issue offsets stay valid. Conservative: skips anything ambiguous.
const ABBREVIATIONS = new Set([
  'π.χ', 'κ.λπ', 'κλπ', 'κ.ά', 'δηλ', 'βλ', 'σελ', 'αρ', 'κ', 'κα', 'κος', 'δρ', 'μ.χ', 'π.χ.', 'π.μ', 'μ.μ', 'χλμ', 'εκ', 'τηλ', 'οδ',
  'e.g', 'i.e', 'etc', 'vs', 'mr', 'mrs', 'ms', 'dr', 'st', 'no', 'fig', 'approx', 'cf', 'p', 'pp', 'vol',
]);

export interface AutoCapChange {
  start: number;
  end: number;
  original: string;
  replacement: string;
  reason: string;
}

export function autoCapitalizeSentences(text: string): { text: string; count: number; changes: AutoCapChange[] } {
  let out = text;
  let count = 0;
  const changes: AutoCapChange[] = [];
  const re = /(^|\n|[.!?]\s+)([\s«"“'(\[]*)(\p{Ll})/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const letterIdx = m.index + m[1].length + m[2].length;
    const isSentenceEnd = m[1].length > 1 || /[.!?]/.test(m[1]);
    if (isSentenceEnd) {
      // Sentence-ending punctuation — check the token before it
      const before = text.slice(0, m.index + 1);
      const prev = (before.match(/(\S+)$/)?.[1] || '');
      const core = prev.replace(/[.!?]+$/, '').replace(/^[«"“'(\[]+/, '').toLowerCase();
      if (/\.\.$|…$/.test(prev) || prev.endsWith('...')) continue;   // ellipsis
      if (ABBREVIATIONS.has(core) || /^\p{L}$/u.test(core)) continue; // abbreviation / initial
      if (/\./.test(core)) continue;                                   // e.g., π.χ., example.com
      if (/\d$/.test(core)) continue;                                  // 3.5, 1. lists
    }
    // Don't touch technical chunks (urls, code, etc.)
    const chunk = text.slice(letterIdx).match(/^\S+/)?.[0] || '';
    if (isTechnicalChunk(chunk)) continue;
    const ch = text[letterIdx];
    const up = ch.toUpperCase();
    if (up.length !== 1 || up === ch) continue; // must preserve length
    out = out.slice(0, letterIdx) + up + out.slice(letterIdx + 1);
    count++;
    changes.push({
      start: letterIdx,
      end: letterIdx + 1,
      original: ch,
      replacement: up,
      reason: isSentenceEnd ? 'First letter uppercase after punctuation' : 'First letter uppercase',
    });
  }
  return { text: out, count, changes };
}

// ═══════════════════════════════════════════════════════════════
// BASIC TEXT RULES — v1  (mandatory, never bypassed by any mode/UI)
// Pipeline: TOKENIZE → NORMALIZE → CLASSIFY → BASIC RULES → LOOKUP
// Only tokens classified as 'word' ever reach dictionary lookup.
// ═══════════════════════════════════════════════════════════════
export interface WordToken { word: string; start: number; end: number; }

export type TokenClass = 'word' | 'skip';

// Rule 8: whole whitespace-delimited chunks that are technical
function isTechnicalChunk(chunk: string): boolean {
  const c = chunk.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  if (!c) return false;
  if (/^(https?:\/\/|www\.|ftp:\/\/)/i.test(c)) return true;          // URL
  if (/\S+@\S+\.\S+/.test(c)) return true;                             // email
  if (/[\\/]/.test(c) && /\p{L}/u.test(c)) return true;                // path
  if (/[_=<>{}[\]|`#$%^&*+~]/.test(c)) return true;                    // code-like
  if (/\p{N}/u.test(c)) return true;                                   // numbers / alnum (HTML5, GPT-5, Windows11)
  if (/\.\p{L}/u.test(c)) return true;                                 // example.com, file.ts
  return false;
}

// Rules 1, 2, 9, plus safety rules (Rule 11/13)
export function classifyWord(word: string): TokenClass {
  const letters = word.replace(/[^\p{L}]/gu, '');
  if (letters.length < 2) return 'skip';                                // Rule 1/9: single char, no letters
  if (/^(\p{L})\1+$/u.test(letters.toLowerCase())) return 'skip';       // Rule 1: xxx, ααα
  if (word === word.toUpperCase() && word !== word.toLowerCase()) return 'skip'; // Rule 2: ΕΛΛΑΔΑ, NASA
  const hasGreek = /[\u0370-\u03FF\u1F00-\u1FFF]/.test(word);
  const hasLatin = /[A-Za-z]/.test(word);
  if (hasGreek && hasLatin) return 'skip';                              // mixed script → not safely a word
  if (/\p{Ll}\p{Lu}/u.test(word)) return 'skip';                        // camelCase / iPhone → technical
  return 'word';
}

function tokenise(text: string): WordToken[] {
  const tokens: WordToken[] = [];
  const chunkRe = /\S+/g;
  let c: RegExpExecArray | null;
  while ((c = chunkRe.exec(text)) !== null) {
    const chunk = c[0];
    if (isTechnicalChunk(chunk)) continue;                              // Rule 8
    // Rule 5/7: words inside the chunk, punctuation excluded, positions preserved
    const wordRe = /\p{L}[\p{L}\p{M}]*(?:['\u2019]\p{L}[\p{L}\p{M}]*)*/gu;
    let m: RegExpExecArray | null;
    while ((m = wordRe.exec(chunk)) !== null) {
      if (classifyWord(m[0]) !== 'word') continue;
      const start = c.index + m.index;
      tokens.push({ word: m[0], start, end: start + m[0].length });
    }
  }
  return tokens;
}

// Rule 6: suggestions are shown lowercase; capitalisation applied only on replacement
export function applyReplacementCase(original: string, suggestion: string): string {
  if (!original || !suggestion) return suggestion;
  const first = original[0];
  const startsUpper = first !== first.toLowerCase() && first === first.toUpperCase();
  if (startsUpper && suggestion[0] === suggestion[0].toLowerCase()) {
    return suggestion[0].toUpperCase() + suggestion.slice(1);
  }
  return suggestion;
}

// ─── Result of internal spell check includes locally-unknown words ───
export interface SpellCheckResult {
  issues: Issue[];                // Definite issues (US→GB, known misspellings)
  unknownTokens: WordToken[];     // Words not found locally — need API fallback
}

// ─── Main internal spell check ───
export function internalSpellCheck(text: string, language = 'auto'): SpellCheckResult {
  if (!text.trim()) return { issues: [], unknownTokens: [] };

  const tokens = tokenise(text);
  const issues: Issue[] = [];
  const unknownTokens: WordToken[] = [];
  const checkEnglish = language === 'auto' || language === 'el' || language === 'en';
  const localCache = new Map<string, Issue | 'unknown'>();

  for (const token of tokens) {
    const norm = normalizeWord(token.word);
    if (!norm || norm.length <= 1) continue; // Rule 9

    const isGreek = isGreekWord(norm);

    // US → GB spelling (definite issue, only when checking English)
    const gbAlt = checkEnglish && !isGreek ? US_TO_GB[norm] : undefined;
    if (gbAlt) {
      issues.push({
        id: `us-gb-${token.start}`,
        type: 'spelling',
        message: `American spelling — use British: "${matchCase(token.word, gbAlt)}"`,
        shortMessage: `US → GB: ${matchCase(token.word, gbAlt)}`,
        suggestions: [matchCase(token.word, gbAlt)],
        start: token.start,
        end: token.end,
        context: text.slice(Math.max(0, token.start - 20), token.end + 20),
        ruleId: `us-to-gb-${norm}`,
        status: 'active',
        word: token.word,
      });
      continue;
    }

    // Skip known words
    if (isKnownWord(token.word, language)) continue;

    // Check if we have a learned correction for this word — definite issue
    const learnedCorrection = dictionary.getCorrection(norm);
    if (learnedCorrection) {
      issues.push({
        id: `spell-${token.start}`,
        type: 'spelling',
        message: `Did you mean "${matchCase(token.word, learnedCorrection)}"?`,
        shortMessage: `Spelling: ${token.word}`,
        suggestions: [matchCase(token.word, learnedCorrection)],
        start: token.start,
        end: token.end,
        context: text.slice(Math.max(0, token.start - 20), token.end + 20),
        ruleId: `learned-correction-${norm}`,
        status: 'active',
        word: token.word,
      });
      continue;
    }

    // Memoize local resolution per word + case signature
    const memoKey = `${norm}:${token.word === token.word.toLowerCase() ? 'l' : 'u'}`;
    const memo = localCache.get(memoKey);
    if (memo === 'unknown') {
      unknownTokens.push(token);
      continue;
    } else if (memo) {
      issues.push({
        ...memo,
        id: `${memo.ruleId}@${token.start}`,
        start: token.start,
        end: token.end,
        context: text.slice(Math.max(0, token.start - 20), token.end + 20),
        word: token.word,
      });
      continue;
    }

    // Smart local resolution #1: O(1) Greek accent error against 827k dictionary
    if (isGreek) {
      const bare = stripAcc(norm);
      const accentHits = greekAccentMatches(bare).filter(m => m !== norm);
      if (accentHits.length > 0) {
        const sorted = [...accentHits]
          .sort((a, b) => {
            const fd = dictionary.getFreq(b) - dictionary.getFreq(a);
            if (fd !== 0) return fd;
            const acc = (s: string) => s.normalize('NFD').length - s.length;
            return acc(a) - acc(b);
          })
          .map(w => w.replace(/σ$/, 'ς'))
          .slice(0, 5);
        const issue: Issue = {
          id: `local-accent-${token.start}`,
          type: 'spelling',
          message: `Λάθος τόνος: «${token.word}» → «${sorted[0]}»`,
          shortMessage: `Τόνος: ${sorted[0]}`,
          suggestions: sorted,
          start: token.start,
          end: token.end,
          context: text.slice(Math.max(0, token.start - 20), token.end + 20),
          ruleId: `local-accent-${norm}`,
          status: 'active',
          word: token.word,
        };
        localCache.set(memoKey, issue);
        issues.push(issue);
        continue;
      }
    }

    // Smart local resolution #2: high-confidence 1-typo (dist <= 1.25) via O(1) edit lookup (< 0.3ms)
    // Only on lowercase 5+ char words in active local dictionaries (avoids proper nouns / foreign words)
    const isLowercase = token.word === token.word.toLowerCase();
    if (isLowercase && norm.length >= 5 && (isGreek || checkEnglish)) {
      const scored = findOneEditSuggestions(norm, 5);
      if (scored.length > 0 && scored[0].dist <= 1.25) {
        const sugs = scored.map(s => s.word);
        const issue: Issue = {
          id: `local-spell-${token.start}`,
          type: 'spelling',
          message: isGreek
            ? `Πιθανό ορθογραφικό: «${token.word}» → «${sugs[0]}»`
            : `Did you mean "${sugs[0]}"?`,
          shortMessage: `Spelling: ${sugs[0]}`,
          suggestions: sugs,
          start: token.start,
          end: token.end,
          context: text.slice(Math.max(0, token.start - 20), token.end + 20),
          ruleId: `local-spell-${norm}`,
          status: 'active',
          word: token.word,
        };
        localCache.set(memoKey, issue);
        issues.push(issue);
        continue;
      }
    }

    // Truly locally unknown — collect for LanguageTool API fallback
    localCache.set(memoKey, 'unknown');
    unknownTokens.push(token);
  }

  return { issues, unknownTokens };
}

// ─── Invalidate first-letter index & suggestion cache when dictionary changes ───
export function clearSpellCache() {
  wordsByFirstLetter.clear();
  suggestionCache.clear();
}
