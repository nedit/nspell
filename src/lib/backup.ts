// Full user backup: everything the user has taught the app.
// The 827k-word Greek dictionary (public/dict-el/*.txt) is static and
// is NOT included — only the user's own additions.

import { dictionary } from './dictionary';
import { userTechDict } from './techdict';
import { clearCache } from './languagetool';

const TEMPLATES_KEY = 'gragazin-user-templates';

export interface BackupSummary {
  words: number; corrections: number; ignoredRules: number;
  verified: number; techWords: number; templates: number;
}

function readTemplates(): unknown[] {
  try { const v = JSON.parse(localStorage.getItem(TEMPLATES_KEY) || '[]'); return Array.isArray(v) ? v : []; }
  catch { return []; }
}

export function summary(): BackupSummary {
  const s = dictionary.getStats();
  return {
    words: s.words, corrections: s.corrections, ignoredRules: s.ignoredRules,
    verified: s.verifiedWords, techWords: userTechDict.getCount(), templates: readTemplates().length,
  };
}

export function buildBackup(): string {
  return JSON.stringify({
    app: 'hi-26', version: 4, exportedAt: new Date().toISOString(),
    dictionary: JSON.parse(dictionary.exportJSON()),
    techWords: userTechDict.getWords(),
    templates: readTemplates(),
  }, null, 2);
}

export function downloadBackup(): BackupSummary {
  const blob = new Blob([buildBackup()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `spellcheck-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return summary();
}

/** Merge a backup file into current data (never deletes what you have). */
export function restoreBackup(json: string): { added: BackupSummary; total: BackupSummary } {
  const data = JSON.parse(json);
  const before = summary();
  // v4 full backup, or older dictionary-only export (v3 / plain array)
  const dict = data && data.version === 4 ? data.dictionary : data;
  if (!dict) throw new Error('Invalid backup file');
  dictionary.importJSON(JSON.stringify(dict));

  if (Array.isArray(data.techWords)) userTechDict.importJSON(JSON.stringify(data.techWords));

  if (Array.isArray(data.templates) && data.templates.length) {
    const current = readTemplates();
    const key = (t: unknown) => (t && typeof t === 'object' && 'id' in t) ? String((t as { id: unknown }).id) : JSON.stringify(t);
    const seen = new Set(current.map(key));
    const merged = [...current, ...data.templates.filter((t: unknown) => !seen.has(key(t)))];
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(merged));
  }

  clearCache(); // Rule 12: next check uses the restored dictionaries
  const after = summary();
  const added = Object.fromEntries(
    Object.entries(after).map(([k, v]) => [k, v - before[k as keyof BackupSummary]]),
  ) as unknown as BackupSummary;
  return { added, total: after };
}
