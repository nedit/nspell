const WORDS_KEY = 'lexical-dictionary-words';
const RULES_KEY = 'lexical-dictionary-rules';
const BACKUP_KEY = 'lexical-dictionary-backup';
const CORRECTIONS_KEY = 'lexical-dictionary-corrections';
const FREQ_KEY = 'lexical-dictionary-freq';
const VERIFIED_KEY = 'lexical-dictionary-verified'; // API-verified words

// ─── Correction = learned "wrong → right" pair ───
interface CorrectionMap { [wrong: string]: string }

// ─── Verified word entry (confirmed OK by API) ───
interface VerifiedEntry { lang: string; ts: number; }

class LocalDictionary {
  private words: Set<string>;
  private ignoredRules: Set<string>;
  private corrections: CorrectionMap;
  private wordFreq: Map<string, number>;
  private verified: Map<string, VerifiedEntry>; // word → { lang, timestamp }
  private listeners = new Set<() => void>();

  constructor() {
    this.words = new Set(this.load(WORDS_KEY));
    this.ignoredRules = new Set(this.load(RULES_KEY));
    this.corrections = this.loadJSON(CORRECTIONS_KEY, {});
    this.wordFreq = new Map(Object.entries(this.loadJSON(FREQ_KEY, {})));
    const rawVerified: Record<string, VerifiedEntry> = this.loadJSON(VERIFIED_KEY, {});
    this.verified = new Map(Object.entries(rawVerified));
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  private notify() {
    for (const fn of this.listeners) fn();
  }

  private normVariants(word: string): [string, string] {
    const base = word.normalize('NFC').toLowerCase().trim();
    const sigma = base.replace(/ς/g, 'σ');
    return [base, sigma];
  }

  private load(key: string): string[] {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
  }

  private loadJSON<T>(key: string, fallback: T): T {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  }

  private save(key: string, set: Set<string>) {
    localStorage.setItem(key, JSON.stringify([...set]));
  }

  private saveCorrections() {
    localStorage.setItem(CORRECTIONS_KEY, JSON.stringify(this.corrections));
  }

  private saveFreq() {
    const obj: Record<string, number> = {};
    this.wordFreq.forEach((v, k) => { obj[k] = v; });
    localStorage.setItem(FREQ_KEY, JSON.stringify(obj));
  }

  private saveVerified() {
    const obj: Record<string, VerifiedEntry> = {};
    this.verified.forEach((v, k) => { obj[k] = v; });
    localStorage.setItem(VERIFIED_KEY, JSON.stringify(obj));
  }

  // ── Core word ops ──

  hasWord(word: string) {
    const [base, sigma] = this.normVariants(word);
    if (!base) return false;
    return this.words.has(base) || this.words.has(sigma) || this.words.has(sigma.replace(/σ$/, 'ς'));
  }

  addWord(word: string) {
    const lower = word.normalize('NFC').toLowerCase().trim();
    if (!lower) return;
    this.words.add(lower);
    this.save(WORDS_KEY, this.words);
    this.notify();
  }

  removeWord(word: string) {
    const [base, sigma] = this.normVariants(word);
    this.words.delete(base);
    this.words.delete(sigma);
    this.words.delete(sigma.replace(/σ$/, 'ς'));
    this.save(WORDS_KEY, this.words);
    this.notify();
  }

  addWords(wordList: string[]) {
    let added = false;
    wordList.forEach(w => {
      const l = w.normalize('NFC').toLowerCase().trim();
      if (l) { this.words.add(l); added = true; }
    });
    if (added) {
      this.save(WORDS_KEY, this.words);
      this.notify();
    }
  }

  // ── Ignored rules ──

  hasIgnoredRule(ruleId: string) { return this.ignoredRules.has(ruleId); }

  ignoreRule(ruleId: string) {
    this.ignoredRules.add(ruleId);
    this.save(RULES_KEY, this.ignoredRules);
    this.notify();
  }

  unignoreRule(ruleId: string) {
    this.ignoredRules.delete(ruleId);
    this.save(RULES_KEY, this.ignoredRules);
    this.notify();
  }

  // ── API-verified words ──

  /** Check if a word was previously verified OK by the API */
  isVerified(word: string): boolean {
    const [base, sigma] = this.normVariants(word);
    const key = this.verified.has(base) ? base : this.verified.has(sigma) ? sigma : sigma.replace(/σ$/, 'ς');
    const entry = this.verified.get(key);
    if (!entry) return false;
    // Expire after 30 days — remove expired entry so it can be re-checked
    const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
    if ((Date.now() - entry.ts) >= THIRTY_DAYS) {
      this.verified.delete(key);
      this.saveVerified();
      return false;
    }
    return true;
  }

  /** Mark a word as verified by the API */
  markVerified(word: string, lang: string) {
    this.verified.set(word.normalize('NFC').toLowerCase().trim(), { lang, ts: Date.now() });
    this.saveVerified();
    this.notify();
  }

  /** Bulk-mark verified */
  markVerifiedBatch(words: Array<{ word: string; lang: string }>) {
    if (words.length === 0) return;
    const now = Date.now();
    for (const { word, lang } of words) {
      this.verified.set(word.normalize('NFC').toLowerCase().trim(), { lang, ts: now });
    }
    this.saveVerified();
    this.notify();
  }

  // ── Auto-Learn: record a correction (wrong → right) ──

  learnCorrection(wrongWord: string, correctWord: string, lang?: string) {
    const wl = wrongWord.normalize('NFC').toLowerCase().trim();
    const cl = correctWord.normalize('NFC').toLowerCase().trim();
    if (!wl || !cl || wl === cl) return;

    this.corrections[wl] = cl;
    this.corrections[wl.replace(/ς/g, 'σ')] = cl;
    this.saveCorrections();
    this.words.add(cl);
    this.save(WORDS_KEY, this.words);
    this.wordFreq.set(cl, (this.wordFreq.get(cl) || 0) + 1);
    this.saveFreq();

    // Also mark the correct word as verified if lang provided
    if (lang) {
      this.verified.set(cl, { lang, ts: Date.now() });
      this.saveVerified();
    }
    this.notify();
  }

  /** Bulk learn: array of {wrong, correct} pairs */
  learnCorrections(pairs: Array<{ wrong: string; correct: string; lang?: string }>) {
    let changed = false;
    for (const { wrong, correct, lang } of pairs) {
      const wl = wrong.normalize('NFC').toLowerCase().trim();
      const cl = correct.normalize('NFC').toLowerCase().trim();
      if (!wl || !cl || wl === cl) continue;
      this.corrections[wl] = cl;
      this.corrections[wl.replace(/ς/g, 'σ')] = cl;
      this.words.add(cl);
      this.wordFreq.set(cl, (this.wordFreq.get(cl) || 0) + 1);
      if (lang) this.verified.set(cl, { lang, ts: Date.now() });
      changed = true;
    }
    if (changed) {
      this.saveCorrections();
      this.save(WORDS_KEY, this.words);
      this.saveFreq();
      this.saveVerified();
      this.notify();
    }
  }

  /** Get a previously learned correction for a word, if any */
  getCorrection(word: string): string | null {
    const [base, sigma] = this.normVariants(word);
    return this.corrections[base] || this.corrections[sigma] || this.corrections[sigma.replace(/σ$/, 'ς')] || null;
  }

  /** Get all learned corrections */
  getCorrections(): CorrectionMap { return { ...this.corrections }; }
  getCorrectionCount(): number { return Object.keys(this.corrections).length; }

  // ── Word frequency (used to rank suggestions) ──

  bumpFreq(word: string) {
    const lower = word.normalize('NFC').toLowerCase().trim();
    if (!lower) return;
    this.wordFreq.set(lower, (this.wordFreq.get(lower) || 0) + 1);
    this.saveFreq();
  }

  getFreq(word: string): number {
    const [base, sigma] = this.normVariants(word);
    return this.wordFreq.get(base) || this.wordFreq.get(sigma) || this.wordFreq.get(sigma.replace(/σ$/, 'ς')) || 0;
  }

  /** Get top N most frequently used words (for paraphrase preference) */
  getPreferredWords(limit = 50): string[] {
    return [...this.wordFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([w]) => w);
  }

  // ── Getters ──

  getWords(): string[] { return [...this.words].sort(); }
  getIgnoredRules(): string[] { return [...this.ignoredRules]; }
  getWordCount(): number { return this.words.size; }

  // ── Smart stats ──
  getStats() {
    return {
      words: this.words.size,
      corrections: Object.keys(this.corrections).length,
      ignoredRules: this.ignoredRules.size,
      frequencyEntries: this.wordFreq.size,
      verifiedWords: this.verified.size,
    };
  }

  reset() {
    this.words.clear(); this.ignoredRules.clear(); this.corrections = {}; this.wordFreq.clear(); this.verified.clear();
    localStorage.removeItem(WORDS_KEY); localStorage.removeItem(RULES_KEY);
    localStorage.removeItem(CORRECTIONS_KEY); localStorage.removeItem(FREQ_KEY);
    localStorage.removeItem(VERIFIED_KEY);
    this.notify();
  }

  // ── Export / Import ──

  exportJSON(): string {
    return JSON.stringify({
      version: 3,
      exportedAt: new Date().toISOString(),
      words: [...this.words].sort(),
      ignoredRules: [...this.ignoredRules],
      corrections: this.corrections,
      wordFreq: Object.fromEntries(this.wordFreq),
      verified: Object.fromEntries(this.verified),
    }, null, 2);
  }

  importJSON(json: string): { added: number; total: number } {
    const data = JSON.parse(json);
    const wordList: string[] = data.words || data;
    if (!Array.isArray(wordList)) throw new Error('Invalid dictionary format');
    const before = this.words.size;
    wordList.forEach(w => {
      if (typeof w === 'string' && w.trim()) this.words.add(w.normalize('NFC').toLowerCase().trim());
    });
    if (data.ignoredRules && Array.isArray(data.ignoredRules)) {
      data.ignoredRules.forEach((r: string) => this.ignoredRules.add(r));
      this.save(RULES_KEY, this.ignoredRules);
    }
    if (data.corrections && typeof data.corrections === 'object') {
      Object.assign(this.corrections, data.corrections);
      this.saveCorrections();
    }
    if (data.wordFreq && typeof data.wordFreq === 'object') {
      for (const [k, v] of Object.entries(data.wordFreq)) {
        if (typeof v === 'number') this.wordFreq.set(k, (this.wordFreq.get(k) || 0) + v);
      }
      this.saveFreq();
    }
    if (data.verified && typeof data.verified === 'object') {
      for (const [k, v] of Object.entries(data.verified)) {
        if (v && typeof v === 'object') this.verified.set(k, v as VerifiedEntry);
      }
      this.saveVerified();
    }
    this.save(WORDS_KEY, this.words);
    this.notify();
    return { added: this.words.size - before, total: this.words.size };
  }

  downloadExport() {
    const json = this.exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nspell-dictionary-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ── Backup / Restore ──

  createBackup(): string {
    const backup = this.exportJSON();
    localStorage.setItem(BACKUP_KEY, backup);
    return backup;
  }

  hasBackup(): boolean {
    return !!localStorage.getItem(BACKUP_KEY);
  }

  getBackupInfo(): { date: string; wordCount: number } | null {
    try {
      const raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return { date: data.exportedAt || 'Unknown', wordCount: data.words?.length || 0 };
    } catch { return null; }
  }

  restoreBackup(): { restored: number } | null {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    this.words.clear();
    this.ignoredRules.clear();
    this.corrections = {};
    this.wordFreq.clear();
    this.verified.clear();
    const result = this.importJSON(raw);
    return { restored: result.total };
  }
}

export const dictionary = new LocalDictionary();
