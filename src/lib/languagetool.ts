// LOCAL-FIRST + FREE-API-FALLBACK spell & grammar checker
// Phase 1: Local dictionaries (personal → tech → Greek → GB English → learned/verified)
// Phase 2: Free LanguageTool API fallback for locally-unknown words only

import { LT_LANG_MAP, type Issue, type IssueType } from '@/types';
import { checkText as ruleCheck } from '@/lib/checker';
import { internalSpellCheck, clearSpellCache, normalizeWord, getSuggestions } from '@/lib/spellcheck';
import type { WordToken } from '@/lib/spellcheck';
import { dictionary } from '@/lib/dictionary';
import { preloadGreekFor, greekDictStats } from '@/lib/dict-el';
import { preloadEnglishFor, englishDictStats } from '@/lib/dict-en';

// ─── Debug event system ───
export interface SpellDebugLog {
  ts: number;
  phase: 'local' | 'api' | 'result' | 'error';
  message: string;
  data?: Record<string, unknown>;
}

const debugLogs: SpellDebugLog[] = [];
const DEBUG_MAX = 200;
let debugListeners: Array<() => void> = [];

function debugLog(phase: SpellDebugLog['phase'], message: string, data?: Record<string, unknown>) {
  debugLogs.push({ ts: Date.now(), phase, message, data });
  if (debugLogs.length > DEBUG_MAX) debugLogs.splice(0, debugLogs.length - DEBUG_MAX);
  for (const fn of debugListeners) fn();
}

export function getDebugLogs(): SpellDebugLog[] { return [...debugLogs]; }
export function clearDebugLogs() { debugLogs.length = 0; for (const fn of debugListeners) fn(); }
export function subscribeDebug(fn: () => void) {
  debugListeners.push(fn);
  return () => { debugListeners = debugListeners.filter(f => f !== fn); };
}

// ─── Paragraph cache ───
const PARAGRAPH_CACHE_LIMIT = 200;

function hashStr(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h.toString(36);
}

const paraCache = new Map<string, { issues: Issue[]; unknownTokens: WordToken[] }>();
const resolvedParaCache = new Map<string, Issue[]>();

// Rule 12: cache entries are only valid for the CURRENT dictionary state
function dictSignature(): string {
  const s = dictionary.getStats();
  return `${dictionary.getWordCount()}.${dictionary.getCorrectionCount()}.${s.verifiedWords}.${greekDictStats().letters}.${englishDictStats().letters}`;
}

function paraCacheKey(lang: string, para: string): string {
  return `${lang}:${dictSignature()}:${hashStr(para)}`;
}

function evictParaCache() {
  while (paraCache.size > PARAGRAPH_CACHE_LIMIT) {
    paraCache.delete(paraCache.keys().next().value!);
  }
  while (resolvedParaCache.size > PARAGRAPH_CACHE_LIMIT) {
    resolvedParaCache.delete(resolvedParaCache.keys().next().value!);
  }
}

// ─── API word-level cache ───
interface ApiCacheEntry {
  status: 'ok' | 'misspelled' | 'error';
  suggestions: string[];
  ts: number;
}
const apiWordCache = new Map<string, ApiCacheEntry>();
const API_CACHE_TTL = 10 * 60 * 1000;
const API_ERROR_TTL = 15 * 1000; // Retry transient errors quickly
const API_CACHE_LIMIT = 2000;

function setApiCache(key: string, entry: ApiCacheEntry) {
  if (apiWordCache.size >= API_CACHE_LIMIT && !apiWordCache.has(key)) {
    apiWordCache.delete(apiWordCache.keys().next().value!);
  }
  apiWordCache.set(key, entry);
}

function apiCacheKey(lang: string, word: string): string {
  return `${lang}:${normalizeWord(word)}`;
}

// ─── Dictionary & noise filter ───
function applyDictionaryFilter(issues: Issue[]): Issue[] {
  return issues.filter(i => {
    if (dictionary.hasIgnoredRule(i.ruleId)) return false;
    if (i.type === 'spelling' && !i.ruleId.startsWith('learned-correction-')) {
      if (dictionary.hasWord(normalizeWord(i.word))) return false;
    }
    return true;
  });
}

function filterUseless(issues: Issue[]): Issue[] {
  return issues.filter(i => {
    if (i.type === 'spelling') return true;
    if (i.suggestions.length === 0 && !i.message.trim()) return false;
    return true;
  });
}

// ─── Split text into paragraphs with offsets ───
interface Paragraph { text: string; offset: number; }

function splitParagraphs(text: string): Paragraph[] {
  const result: Paragraph[] = [];
  const regex = /[^\n]+/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    const t = m[0];
    if (t.trim()) result.push({ text: t, offset: m.index });
  }
  return result;
}

// ─── Detect language for a word (Greek vs selected/English) ───
function detectWordLang(word: string, docLanguage: string): string {
  if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(word)) return 'el-GR';
  if (docLanguage && docLanguage !== 'auto' && docLanguage !== 'el' && docLanguage !== 'en') {
    return LT_LANG_MAP[docLanguage] || 'en-GB';
  }
  return 'en-GB';
}

// ─── Call free LanguageTool API for a batch of words ───
async function checkWordsViaApi(
  words: Array<{ word: string; lang: string }>,
  signal?: AbortSignal,
): Promise<Map<string, ApiCacheEntry>> {
  const results = new Map<string, ApiCacheEntry>();
  if (words.length === 0) return results;

  // Group by language
  const byLang = new Map<string, string[]>();
  const now = Date.now();
  for (const { word, lang } of words) {
    const key = apiCacheKey(lang, word);
    const cached = apiWordCache.get(key);
    if (cached) {
      const ttl = cached.status === 'error' ? API_ERROR_TTL : API_CACHE_TTL;
      if ((now - cached.ts) < ttl) {
        results.set(key, cached);
        continue;
      }
    }
    if (!byLang.has(lang)) byLang.set(lang, []);
    byLang.get(lang)!.push(word);
  }

  for (const [lang, wordList] of byLang) {
    if (signal?.aborted) break;

    // Deduplicate by normalized key while keeping original casing & final 'ς' for LanguageTool
    const seenNorm = new Map<string, string>();
    for (const w of wordList) {
      const clean = w.trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      const norm = normalizeWord(clean);
      if (norm && !seenNorm.has(norm)) seenNorm.set(norm, clean);
    }
    const uniqueWords = [...seenNorm.keys()];
    const displayWords = [...seenNorm.values()];
    const spans: Array<{ start: number; end: number; norm: string }> = [];
    let cursor = 0;
    for (let idx = 0; idx < uniqueWords.length; idx++) {
      const disp = displayWords[idx];
      if (idx > 0) cursor += 2; // ', '
      spans.push({ start: cursor, end: cursor + disp.length, norm: uniqueWords[idx] });
      cursor += disp.length;
    }
    const text = displayWords.join(', ');

    debugLog('api', `API request: ${uniqueWords.length} words [${lang}]`, {
      words: displayWords.slice(0, 10),
      total: uniqueWords.length,
    });

    try {
      const body = new URLSearchParams({
        text,
        language: lang,
        enabledOnly: 'false',
      });

      const resp = await fetch('https://api.languagetool.org/v2/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
        signal,
      });

      if (!resp.ok) {
        debugLog('error', `API HTTP ${resp.status} ${resp.statusText} for [${lang}]`, {
          status: resp.status,
          wordCount: uniqueWords.length,
        });
        for (const w of uniqueWords) {
          const key = apiCacheKey(lang, w);
          const entry: ApiCacheEntry = { status: 'error', suggestions: [], ts: Date.now() };
          setApiCache(key, entry);
          results.set(key, entry);
        }
        continue;
      }

      const data = await resp.json();
      const flaggedRanges = new Set<string>();

      debugLog('api', `API response: ${data.matches?.length || 0} matches for [${lang}]`);

      if (data.matches && Array.isArray(data.matches)) {
        for (const match of data.matches) {
          if (!match.rule?.issueType || match.rule.issueType !== 'misspelling') continue;
          const mStart = Number(match.offset) || 0;
          const mEnd = mStart + (Number(match.length) || 0);
          const span = spans.find(s => mStart < s.end && mEnd > s.start);
          const flaggedWord = span?.norm || normalizeWord(text.slice(mStart, mEnd));
          if (!flaggedWord) continue;
          const suggestions = (match.replacements || [])
            .slice(0, 5)
            .map((r: { value: string }) => r.value);
          const key = apiCacheKey(lang, flaggedWord);
          const entry: ApiCacheEntry = { status: 'misspelled', suggestions, ts: Date.now() };
          setApiCache(key, entry);
          results.set(key, entry);
          flaggedRanges.add(flaggedWord);
          debugLog('api', `API flagged: "${flaggedWord}" → [${suggestions.join(', ')}]`);
        }
      }

      // Words NOT flagged are OK — batch save to localStorage
      const verifiedBatch: Array<{ word: string; lang: string }> = [];
      for (const norm of uniqueWords) {
        if (!flaggedRanges.has(norm)) {
          const key = apiCacheKey(lang, norm);
          const entry: ApiCacheEntry = { status: 'ok', suggestions: [], ts: Date.now() };
          setApiCache(key, entry);
          results.set(key, entry);
          verifiedBatch.push({ word: norm, lang });
        }
      }
      if (verifiedBatch.length > 0) {
        dictionary.markVerifiedBatch(verifiedBatch);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg !== 'The operation was aborted' && msg !== 'AbortError') {
        debugLog('error', `API network error [${lang}]: ${msg}`, { wordCount: uniqueWords.length });
      }
      for (const w of uniqueWords) {
        const key = apiCacheKey(lang, w);
        const entry: ApiCacheEntry = { status: 'error', suggestions: [], ts: Date.now() };
        setApiCache(key, entry);
        results.set(key, entry);
      }
    }
  }

  return results;
}

// ─── Check a single paragraph (local phase only) ───
interface LocalCheckResult {
  issues: Issue[];
  unknownTokens: WordToken[];
}

function checkParagraphLocal(para: Paragraph, language: string): LocalCheckResult {
  const key = paraCacheKey(language, para.text);

  if (paraCache.has(key)) {
    const cached = paraCache.get(key)!;
    return {
      issues: cached.issues.map(i => ({
        ...i,
        start: i.start + para.offset,
        end: i.end + para.offset,
        id: `${i.ruleId}@${i.start + para.offset}`,
      })),
      unknownTokens: cached.unknownTokens.map(t => ({
        ...t,
        start: t.start + para.offset,
        end: t.end + para.offset,
      })),
    };
  }

  const grammarIssues = ruleCheck(para.text, new Set<string>()).map<Issue>(i => ({
    id: i.id,
    type: i.type as IssueType,
    message: i.message,
    shortMessage: i.message,
    suggestions: i.suggestions,
    start: i.start,
    end: i.end,
    context: '',
    ruleId: i.id,
    status: 'active',
    word: para.text.slice(i.start, i.end),
  }));

  const { issues: spellIssues, unknownTokens } = internalSpellCheck(para.text, language);

  const TYPE_PRIORITY: Record<IssueType, number> = {
    spelling: 0,
    grammar: 1,
    punctuation: 2,
    autocorrect: 3,
    style: 4,
    clarity: 5,
    unverified: 6,
  };
  const allIssues = [...grammarIssues, ...spellIssues].sort(
    (a, b) => a.start - b.start || (TYPE_PRIORITY[a.type] ?? 9) - (TYPE_PRIORITY[b.type] ?? 9) || b.end - a.end,
  );
  const deduped: Issue[] = [];
  let lastEnd = -1;
  for (const issue of allIssues) {
    if (issue.start >= lastEnd) {
      deduped.push(issue);
      lastEnd = issue.end;
    }
  }

  // Never send tokens to API if Phase 1 rules/accent/local spell already flagged them
  const filteredUnknown = unknownTokens.filter(
    t => !deduped.some(issue => t.start < issue.end && t.end > issue.start),
  );

  evictParaCache();
  paraCache.set(key, { issues: deduped, unknownTokens: filteredUnknown });

  return {
    issues: deduped.map(i => ({
      ...i,
      start: i.start + para.offset,
      end: i.end + para.offset,
      id: `${i.ruleId}@${i.start + para.offset}`,
    })),
    unknownTokens: filteredUnknown.map(t => ({
      ...t,
      start: t.start + para.offset,
      end: t.end + para.offset,
    })),
  };
}

// ─── Create issue for a confirmed misspelling ───
function createSpellingIssue(
  token: WordToken, text: string, suggestions: string[],
): Issue {
  const norm = normalizeWord(token.word);
  return {
    id: `spell-${token.start}`,
    type: 'spelling',
    message: `Unknown word: "${token.word}"`,
    shortMessage: `Spelling: ${token.word}`,
    suggestions,
    start: token.start,
    end: token.end,
    context: text.slice(Math.max(0, token.start - 20), token.end + 20),
    ruleId: `unknown-word-${norm}`,
    status: 'active',
    word: token.word,
  };
}

// ─── Create issue for a word that could not be verified (API unavailable) ───
function createUnverifiedIssue(
  token: WordToken, text: string, suggestions: string[] = [],
): Issue {
  const norm = normalizeWord(token.word);
  return {
    id: `unverified-${token.start}`,
    type: 'unverified',
    message: `Could not verify: "${token.word}" — API unavailable`,
    shortMessage: `Unverified: ${token.word}`,
    suggestions,
    start: token.start,
    end: token.end,
    context: text.slice(Math.max(0, token.start - 20), token.end + 20),
    ruleId: `unverified-${norm}`,
    status: 'active',
    word: token.word,
  };
}

export interface CheckDocumentOptions {
  /** Only run Phase 1 local rules + cached API entries; skip network requests (used while actively typing). */
  localOnly?: boolean;
  /** Suppress noisy debug logs during background live checks. */
  silent?: boolean;
  /** Optional caret position; active word touching caret is deferred during live typing. */
  skipCaretPos?: number;
}

function shiftIssue(i: Issue, offset: number): Issue {
  return offset === 0
    ? { ...i }
    : { ...i, start: i.start + offset, end: i.end + offset, id: `${i.ruleId}@${i.start + offset}` };
}

// ─── Main entry point: LOCAL-FIRST + INCREMENTAL + FREE-API-FALLBACK ───
export async function checkDocument(
  text: string, language: string, signal?: AbortSignal, options: CheckDocumentOptions = {},
): Promise<Issue[]> {
  if (!text.trim()) return [];
  const { localOnly = false, silent = false, skipCaretPos } = options;

  const paras = splitParagraphs(text);
  const reusedIssues: Issue[] = [];
  const dirtyParas: Paragraph[] = [];

  for (const para of paras) {
    const rKey = paraCacheKey(language, para.text);
    const resolved = resolvedParaCache.get(rKey);
    const hasCaretInside = skipCaretPos !== undefined && skipCaretPos >= para.offset && skipCaretPos <= para.offset + para.text.length;
    if (resolved && !hasCaretInside) {
      for (const issue of resolved) {
        reusedIssues.push(shiftIssue(issue, para.offset));
      }
    } else {
      dirtyParas.push(para);
    }
  }

  // Fast exit: every paragraph is already cached and resolved
  if (dirtyParas.length === 0) {
    const filtered = applyDictionaryFilter(filterUseless(reusedIssues));
    if (!silent) {
      debugLog('result', `Instant cache hit: ${paras.length}/${paras.length} paragraphs unchanged → ${filtered.length} issues`);
    }
    return filtered;
  }

  if (!silent) {
    const modeLabel = localOnly ? 'LIVE-LOCAL' : 'FULL';
    debugLog('local', `Check started (${modeLabel}): ${dirtyParas.length}/${paras.length} changed paragraph(s)`);
  }

  // Lazy-load ONLY the Greek & UK English dictionary letters needed by the changed paragraphs
  const dirtyText = dirtyParas.map(p => p.text).join('\n');
  const t0 = Date.now();
  const [newLetters] = await Promise.all([preloadGreekFor(dirtyText), preloadEnglishFor(dirtyText)]);
  if (signal?.aborted) return [];

  if (!silent) {
    const es = englishDictStats();
    debugLog('local', `English (UK) dictionary: ${es.words.toLocaleString()} words in ${es.letters}/26 letters loaded`);
    const gs = greekDictStats();
    debugLog('local', `Greek dictionary: ${gs.words.toLocaleString()} words in ${gs.letters}/24 letters loaded`
      + (newLetters.length ? ` (+${newLetters.join('')} in ${Date.now() - t0}ms)` : ''));
  }

  // ── Phase 1: Local checks on dirty paragraphs only ──
  const dirtyIssuesByPara = new Map<number, Issue[]>();
  const dirtyUnknownTokens: Array<WordToken & { paraIndex: number }> = [];

  for (let idx = 0; idx < dirtyParas.length; idx++) {
    if (signal?.aborted) break;
    const para = dirtyParas[idx];
    const { issues, unknownTokens } = checkParagraphLocal(para, language);
    const activeIssues = skipCaretPos !== undefined
      ? issues.filter(i => !(skipCaretPos > i.start && skipCaretPos <= i.end && i.type === 'spelling'))
      : issues;
    dirtyIssuesByPara.set(idx, activeIssues);
    for (const tok of unknownTokens) {
      if (skipCaretPos !== undefined && skipCaretPos >= tok.start && skipCaretPos <= tok.end) continue;
      dirtyUnknownTokens.push({ ...tok, paraIndex: idx });
    }
  }

  const totalDirtyLocal = [...dirtyIssuesByPara.values()].reduce((sum, arr) => sum + arr.length, 0);
  if (!silent) {
    debugLog('local', `Phase 1 complete: ${totalDirtyLocal} local issues in changed text, ${dirtyUnknownTokens.length} unknown tokens`);
  }

  // ── Phase 2: API fallback (or instant apiWordCache lookup in localOnly mode) ──
  const now = Date.now();
  const uncachedTokens: Array<WordToken & { paraIndex: number }> = [];
  const localSugMemo = new Map<string, string[]>();
  const getLocalSug = (word: string): string[] => {
    const norm = normalizeWord(word);
    let s = localSugMemo.get(norm);
    if (!s) {
      s = getSuggestions(word);
      localSugMemo.set(norm, s);
    }
    return s;
  };

  for (const token of dirtyUnknownTokens) {
    const pIssues = dirtyIssuesByPara.get(token.paraIndex)!;
    if (pIssues.some(i => token.start < i.end && token.end > i.start)) continue;

    const lang = detectWordLang(token.word, language);
    const key = apiCacheKey(lang, token.word);
    const cached = apiWordCache.get(key);
    const ttl = cached?.status === 'error' ? API_ERROR_TTL : API_CACHE_TTL;

    if (cached && (now - cached.ts) < ttl) {
      if (cached.status === 'misspelled') {
        const localSuggestions = getLocalSug(token.word);
        const f = token.word[0];
        const inputCapital = f !== f.toLowerCase();
        const apiSuggestions = (cached.suggestions || []).map(s =>
          inputCapital && s.length > 1 && s.slice(1) === s.slice(1).toLowerCase()
            ? s[0].toLowerCase() + s.slice(1) : s,
        );
        const merged: string[] = [];
        const sugSet = new Set<string>();
        for (const s of [...apiSuggestions, ...localSuggestions]) {
          const lower = s.toLowerCase();
          if (!sugSet.has(lower)) { sugSet.add(lower); merged.push(s); }
          if (merged.length >= 5) break;
        }
        pIssues.push(createSpellingIssue(token, text, merged));
      } else if (cached.status === 'error' && !localOnly) {
        pIssues.push(createUnverifiedIssue(token, text, getLocalSug(token.word)));
      }
      continue;
    }

    uncachedTokens.push(token);
  }

  let fullyResolved = true;
  if (uncachedTokens.length > 0 && !localOnly && !signal?.aborted) {
    const wordsToCheck: Array<{ word: string; lang: string }> = [];
    const seen = new Set<string>();
    for (const token of uncachedTokens) {
      const norm = normalizeWord(token.word);
      if (seen.has(norm)) continue;
      seen.add(norm);
      wordsToCheck.push({ word: token.word, lang: detectWordLang(token.word, language) });
    }

    if (!silent) debugLog('api', `${wordsToCheck.length} unique unknown words to check via API`);

    const BATCH_SIZE = 30;
    const allApiResults = new Map<string, ApiCacheEntry>();

    for (let i = 0; i < wordsToCheck.length; i += BATCH_SIZE) {
      if (signal?.aborted) break;
      const batch = wordsToCheck.slice(i, i + BATCH_SIZE);
      if (!silent) debugLog('api', `Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${batch.length} words`);
      const batchResults = await checkWordsViaApi(batch, signal);
      for (const [k, v] of batchResults) allApiResults.set(k, v);

      if (i + BATCH_SIZE < wordsToCheck.length && !signal?.aborted) {
        await new Promise(r => setTimeout(r, 300));
      }
    }

    let apiOk = 0, apiMisspelled = 0, apiError = 0;
    for (const token of uncachedTokens) {
      const pIssues = dirtyIssuesByPara.get(token.paraIndex)!;
      if (pIssues.some(i => token.start < i.end && token.end > i.start)) continue;
      const lang = detectWordLang(token.word, language);
      const key = apiCacheKey(lang, token.word);
      const result = allApiResults.get(key);

      if (!result || result.status === 'error') {
        apiError++;
        fullyResolved = false;
        pIssues.push(createUnverifiedIssue(token, text, getLocalSug(token.word)));
        continue;
      }

      if (result.status === 'ok') {
        apiOk++;
        continue;
      }

      apiMisspelled++;
      const localSuggestions = getLocalSug(token.word);
      const apiSuggestions = (result.suggestions || []).map(s => {
        const f = token.word[0];
        const inputCapital = f !== f.toLowerCase();
        return inputCapital && s.length > 1 && s.slice(1) === s.slice(1).toLowerCase()
          ? s[0].toLowerCase() + s.slice(1) : s;
      });
      const mergedSuggestions: string[] = [];
      const sugSet = new Set<string>();
      for (const s of [...apiSuggestions, ...localSuggestions]) {
        const lower = s.toLowerCase();
        if (!sugSet.has(lower)) {
          sugSet.add(lower);
          mergedSuggestions.push(s);
        }
        if (mergedSuggestions.length >= 5) break;
      }
      pIssues.push(createSpellingIssue(token, text, mergedSuggestions));
    }

    if (!silent) {
      debugLog('result', `Phase 2 complete: 🟢 ${apiOk} verified ok, 🔴 ${apiMisspelled} confirmed misspelled, 🟡 ${apiError} unverified (API unavailable)`);
    }
  } else if (uncachedTokens.length > 0 && localOnly) {
    // Still waiting for idle Phase 2 API pass before caching final paragraph resolution
    fullyResolved = false;
  }

  // Save fully-resolved dirty paragraphs into resolvedParaCache (relative offsets)
  if (!signal?.aborted && fullyResolved && skipCaretPos === undefined) {
    evictParaCache();
    for (let idx = 0; idx < dirtyParas.length; idx++) {
      const para = dirtyParas[idx];
      const pIssues = (dirtyIssuesByPara.get(idx) || []).slice().sort((a, b) => a.start - b.start);
      const relIssues = pIssues.map(i => shiftIssue(i, -para.offset));
      resolvedParaCache.set(paraCacheKey(language, para.text), relIssues);
    }
  }

  const allIssues: Issue[] = [...reusedIssues];
  for (const pIssues of dirtyIssuesByPara.values()) {
    allIssues.push(...pIssues);
  }
  allIssues.sort((a, b) => a.start - b.start);

  const filtered = applyDictionaryFilter(filterUseless(allIssues));
  if (!silent) {
    const unverifiedCount = filtered.filter(i => i.type === 'unverified').length;
    const confirmedCount = filtered.length - unverifiedCount;
    debugLog('result', `Final: ${confirmedCount} confirmed issues + ${unverifiedCount} unverified words (from ${allIssues.length} pre-filter)`);
  }

  return filtered;
}

export function clearCache() {
  paraCache.clear();
  resolvedParaCache.clear();
  apiWordCache.clear();
  clearSpellCache();
}
