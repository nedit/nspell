import { useState, useRef, useCallback, useEffect, useLayoutEffect, type Dispatch, type SetStateAction } from 'react';
import { checkDocument, clearCache } from '@/lib/languagetool';
import { applyReplacementCase, autoCapitalizeSentences } from '@/lib/spellcheck';
import { dictionary } from '@/lib/dictionary';
import type { AutoFixEntry, Issue } from '@/types';
import HighlightLayer from './HighlightLayer';
import CorrectionPopup from './CorrectionPopup';
import WelcomeScreen, { SAMPLE_TEXT } from './WelcomeScreen';
import { toast } from 'sonner';

interface Props {
  text: string; setText: (t: string) => void;
  issues: Issue[]; onIssuesChange: Dispatch<SetStateAction<Issue[]>>;
  autoCorrectEnabled: boolean;
  autoFixes: AutoFixEntry[];
  onAutoFixesChange: Dispatch<SetStateAction<AutoFixEntry[]>>;
  ignoredIds: Set<string>;
  selectedId: string | null; onSelectIssue: (id: string | null) => void;
  onIgnore: (id: string) => void; onIgnoreAll: (ruleId: string) => void;
  language: string; isLoading: boolean; setIsLoading: (v: boolean) => void;
  checkKey: number; autoSpell: boolean; focusMode?: boolean;
  onOpenTemplates?: () => void;
}

type EditKind = 'typing' | 'boundary' | 'programmatic';

const WORD_BOUNDARY_RE = /[\s.,!?;:()[\]{}"'«»…—–\-/\\]$/;
const WORD_CHAR_RE = /[\p{L}\p{N}'’_-]/u;

function diffEdit(prev: string, next: string) {
  const minLen = Math.min(prev.length, next.length);
  let prefix = 0;
  while (prefix < minLen && prev[prefix] === next[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    prev[prev.length - 1 - suffix] === next[next.length - 1 - suffix]
  ) {
    suffix++;
  }
  return {
    editStart: prefix,
    editOldEnd: prev.length - suffix,
    inserted: next.slice(prefix, next.length - suffix),
    delta: next.length - prev.length,
  };
}

function adjustIssuesForEdit(prevIssues: Issue[], prevText: string, nextText: string): Issue[] {
  if (!prevIssues.length || prevText === nextText) return prevIssues;
  const { editStart, editOldEnd, inserted, delta } = diffEdit(prevText, nextText);
  const touchedWordChar = inserted.length > 0 && WORD_CHAR_RE.test(inserted);

  const updated: Issue[] = [];
  for (const issue of prevIssues) {
    // Issue strictly before the edited span stays untouched
    if (issue.end < editStart || (issue.end === editStart && !touchedWordChar)) {
      updated.push(issue);
      continue;
    }
    // Issue strictly after the edited span shifts cleanly with delta
    if (issue.start > editOldEnd || (issue.start === editOldEnd && editOldEnd > editStart) || (issue.start === editOldEnd && !touchedWordChar)) {
      const nextStart = issue.start + delta;
      const nextEnd = issue.end + delta;
      if (nextStart >= 0 && nextEnd <= nextText.length) {
        updated.push({
          ...issue,
          start: nextStart,
          end: nextEnd,
          id: `${issue.ruleId}@${nextStart}`,
        });
      }
      continue;
    }
    // Issue overlaps or is directly touched by the user's edit — clear it until next check
  }
  return updated;
}

function adjustAutoFixesForEdit(prevFixes: AutoFixEntry[], prevText: string, nextText: string): AutoFixEntry[] {
  if (!prevFixes.length || prevText === nextText) return prevFixes;
  const { editStart, editOldEnd, delta } = diffEdit(prevText, nextText);
  const updated: AutoFixEntry[] = [];
  for (const fix of prevFixes) {
    if (fix.end <= editStart) {
      updated.push(fix);
      continue;
    }
    if (fix.start >= editOldEnd) {
      const nextStart = fix.start + delta;
      const nextEnd = fix.end + delta;
      if (nextStart >= 0 && nextEnd <= nextText.length) {
        updated.push({ ...fix, start: nextStart, end: nextEnd });
      }
    }
  }
  return updated;
}

export default function Editor({
  text, setText, issues, onIssuesChange,
  autoCorrectEnabled, autoFixes, onAutoFixesChange,
  ignoredIds, selectedId, onSelectIssue, onIgnore, onIgnoreAll,
  language, isLoading, setIsLoading, checkKey, autoSpell, focusMode, onOpenTemplates,
}: Props) {
  const [popupIssue, setPopupIssue] = useState<Issue | null>(null);
  const [popupPos, setPopupPos] = useState({ x: 0, y: 0 });
  const [showWelcome, setShowWelcome] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const liveLocalTimerRef = useRef<number | null>(null);
  const liveApiTimerRef = useRef<number | null>(null);
  const lastCheckKey = useRef(0);
  const lastCheckedRef = useRef<{ text: string; language: string } | null>(null);
  const lastTypedTextRef = useRef<string | null>(null);
  const editKindRef = useRef<EditKind>('programmatic');
  const isComposingRef = useRef(false);

  const clearLiveTimers = useCallback(() => {
    if (liveLocalTimerRef.current !== null) {
      window.clearTimeout(liveLocalTimerRef.current);
      liveLocalTimerRef.current = null;
    }
    if (liveApiTimerRef.current !== null) {
      window.clearTimeout(liveApiTimerRef.current);
      liveApiTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (text) setShowWelcome(prev => (prev ? false : prev));
  }, [text]);

  useEffect(() => () => {
    clearLiveTimers();
    abortRef.current?.abort();
  }, [clearLiveTimers]);

  const syncScroll = useCallback(() => {
    if (textareaRef.current && overlayRef.current) {
      overlayRef.current.scrollTop = textareaRef.current.scrollTop;
      overlayRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  }, []);

  // Keep overlay scroll locked with textarea after text/issue/mode changes
  useLayoutEffect(() => {
    syncScroll();
  }, [text, issues, focusMode, syncScroll]);

  const runCheck = useCallback(async (raw: string, lang: string) => {
    clearLiveTimers();
    if (!raw.trim()) {
      onIssuesChange([]);
      lastCheckedRef.current = null;
      return;
    }

    const textarea = textareaRef.current;
    const hadFocus = textarea !== null && document.activeElement === textarea;
    const selStart = textarea?.selectionStart ?? 0;
    const selEnd = textarea?.selectionEnd ?? 0;

    // Rule 10: smart auto-capitalisation (length-preserving, shown in green Auto-Corrected tracker)
    const cap = autoCorrectEnabled ? autoCapitalizeSentences(raw) : { text: raw, count: 0, changes: [] };
    const t = cap.text;
    const hasSelection = selStart !== selEnd;
    if (!hasSelection) lastCheckedRef.current = { text: t, language: lang };
    if (cap.count > 0) {
      const nowTs = Date.now();
      const capEntries: AutoFixEntry[] = cap.changes.map((c, idx) => ({
        id: `cap-${c.start}-${nowTs}-${idx}`,
        original: c.original,
        replacement: c.replacement,
        reason: c.reason,
        start: c.start,
        end: c.end,
        ts: nowTs,
      }));
      lastTypedTextRef.current = t;
      onAutoFixesChange(prev => [...capEntries, ...prev].slice(0, 12));
      setText(t);
      if (hadFocus) {
        requestAnimationFrame(() => {
          textareaRef.current?.setSelectionRange(selStart, selEnd);
        });
      }
      toast.success(`✨ Auto-Corrected ${cap.count} capital letter${cap.count > 1 ? 's' : ''}`);
    }
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);

    const textToCheck = hasSelection ? t.slice(selStart, selEnd) : t;
    const offset = hasSelection ? selStart : 0;

    try {
      const result = await checkDocument(textToCheck, lang, controller.signal);
      if (controller.signal.aborted) {
        if (!hasSelection) lastCheckedRef.current = null;
        return;
      }
      const adjusted = result
        .filter(i => !ignoredIds.has(i.id))
        .map(i => offset > 0 ? { ...i, start: i.start + offset, end: i.end + offset, id: `${i.ruleId}@${i.start + offset}` } : i);
      onIssuesChange(adjusted);
      const scope = hasSelection ? 'selection' : 'document';
      const confirmed = adjusted.filter(i => i.type !== 'unverified');
      const unverified = adjusted.length - confirmed.length;
      if (confirmed.length === 0 && unverified === 0) toast.success(`✅ No issues found in ${scope}`);
      else if (confirmed.length === 0 && unverified > 0) toast.success(`✅ No confirmed issues — 🟡 ${unverified} word(s) could not be verified`);
      else {
        const parts = [`🔍 ${confirmed.length} issue(s)`];
        if (unverified > 0) parts.push(`🟡 ${unverified} unverified`);
        toast.info(`${parts.join(' + ')} in ${scope}`);
      }
    } catch (err: unknown) {
      if (!hasSelection) lastCheckedRef.current = null;
      if (!controller.signal.aborted && err instanceof Error && err.name !== 'AbortError')
        toast.error('Offline — using local rules');
    } finally {
      if (abortRef.current === controller) setIsLoading(false);
    }
  }, [clearLiveTimers, ignoredIds, onIssuesChange, setIsLoading, setText]);

  const scheduleLiveCheck = useCallback((currentText: string, currentLang: string, kind: EditKind) => {
    clearLiveTimers();
    if (!autoSpell || isComposingRef.current) return;
    if (!currentText.trim()) {
      onIssuesChange([]);
      lastCheckedRef.current = null;
      return;
    }
    if (lastCheckedRef.current?.text === currentText && lastCheckedRef.current?.language === currentLang) {
      return;
    }

    // Calm adaptive delays:
    // - Mid-word typing: wait 1250ms so user finishes typing the word before checking
    // - Word finished (space/Enter/punctuation/paste): calm 550ms pause after stopping
    // - Programmatic toggle/load: crisp 350ms
    const localDelay = kind === 'typing' ? 1250 : kind === 'boundary' ? 550 : 350;
    const apiDelay = kind === 'typing' ? 2400 : kind === 'boundary' ? 1600 : 1200;

    liveLocalTimerRef.current = window.setTimeout(async () => {
      if (isComposingRef.current) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      let textToCheck = currentText;
      if (autoCorrectEnabled && kind === 'boundary') {
        const el = textareaRef.current;
        const hadFocus = el !== null && document.activeElement === el;
        const selStart = el?.selectionStart ?? 0;
        const selEnd = el?.selectionEnd ?? 0;
        const cap = autoCapitalizeSentences(currentText);
        // Only apply capitalization fixes not directly under the active cursor
        const safeChanges = cap.changes.filter(c => !hadFocus || Math.abs(c.end - selStart) > 1);
        if (safeChanges.length > 0) {
          let nextCap = currentText;
          for (const c of safeChanges) {
            nextCap = nextCap.slice(0, c.start) + c.replacement + nextCap.slice(c.end);
          }
          const nowTs = Date.now();
          const entries: AutoFixEntry[] = safeChanges.map((c, idx) => ({
            id: `live-cap-${c.start}-${nowTs}-${idx}`,
            original: c.original,
            replacement: c.replacement,
            reason: c.reason,
            start: c.start,
            end: c.end,
            ts: nowTs,
          }));
          textToCheck = nextCap;
          lastTypedTextRef.current = nextCap;
          onAutoFixesChange(prev => [...entries, ...prev].slice(0, 12));
          setText(nextCap);
          if (hadFocus) {
            requestAnimationFrame(() => {
              textareaRef.current?.setSelectionRange(selStart, selEnd);
            });
          }
        }
      }

      try {
        const result = await checkDocument(textToCheck, currentLang, controller.signal, {
          localOnly: true,
          silent: true,
        });
        if (controller.signal.aborted) return;
        onIssuesChange(result.filter(i => !ignoredIds.has(i.id)));
      } catch {
        // Ignore live local errors
      }
    }, localDelay);

    liveApiTimerRef.current = window.setTimeout(async () => {
      if (isComposingRef.current) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const result = await checkDocument(currentText, currentLang, controller.signal, {
          localOnly: false,
          silent: false,
        });
        if (controller.signal.aborted) return;
        lastCheckedRef.current = { text: currentText, language: currentLang };
        onIssuesChange(result.filter(i => !ignoredIds.has(i.id)));
      } catch {
        // Keep local issues on network error
      }
    }, apiDelay);
  }, [autoSpell, clearLiveTimers, ignoredIds, onIssuesChange]);

  // Live incremental checking when Auto Spell is ON (calm smart timer)
  useEffect(() => {
    const kind: EditKind = lastTypedTextRef.current === text ? editKindRef.current : 'programmatic';
    scheduleLiveCheck(text, language, kind);
    return clearLiveTimers;
  }, [text, language, scheduleLiveCheck, clearLiveTimers]);

  // Manual check trigger
  useEffect(() => {
    if (checkKey > 0 && checkKey !== lastCheckKey.current) {
      lastCheckKey.current = checkKey;
      if (text) runCheck(text, language);
    }
  }, [checkKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ctrl+Enter → manual check
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault(); clearCache(); runCheck(text, language);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [text, language, runCheck]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    const { inserted } = diffEdit(text, next);
    editKindRef.current = inserted.length > 1 || WORD_BOUNDARY_RE.test(inserted) ? 'boundary' : 'typing';
    lastTypedTextRef.current = next;

    if (popupIssue) {
      setPopupIssue(null);
      onSelectIssue(null);
    }

    // Shift existing underline & autofix offsets immediately so highlights never drift 1 char off while typing
    onIssuesChange(prev => adjustIssuesForEdit(prev, text, next));
    onAutoFixesChange(prev => adjustAutoFixesForEdit(prev, text, next));
    setText(next);
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
    clearLiveTimers();
  };

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLTextAreaElement>) => {
    isComposingRef.current = false;
    const current = e.currentTarget.value;
    lastTypedTextRef.current = current;
    editKindRef.current = 'typing';
    scheduleLiveCheck(current, language, 'typing');
  };

  const handleTextareaClick = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    requestAnimationFrame(() => {
      const pos = textareaRef.current?.selectionStart ?? -1;
      const issue = pos >= 0 ? issues.find(i => pos >= i.start && pos < i.end) : null;
      if (issue) { setPopupIssue(issue); setPopupPos({ x: e.clientX, y: e.clientY }); onSelectIssue(issue.id); }
      else { setPopupIssue(null); onSelectIssue(null); }
    });
  };

  const applyFix = (issue: Issue, rawSuggestion: string) => {
    const suggestion = applyReplacementCase(issue.word, rawSuggestion);
    const next = text.slice(0, issue.start) + suggestion + text.slice(issue.end);
    setText(next); setPopupIssue(null); onSelectIssue(null);
    // Auto-learn word-level spelling corrections only (never grammar/punctuation edits)
    if (
      (issue.type === 'spelling' || issue.type === 'unverified') &&
      issue.word && suggestion &&
      !/\s/.test(issue.word) && !/\s/.test(suggestion) &&
      /\p{L}/u.test(suggestion) &&
      issue.word.toLowerCase() !== suggestion.toLowerCase()
    ) {
      dictionary.learnCorrection(issue.word, suggestion);
      clearCache();
    }
    if (issue.type === 'autocorrect') {
      const nowTs = Date.now();
      onAutoFixesChange(prev => [{
        id: `fix-${issue.start}-${nowTs}`,
        original: issue.word || text.slice(issue.start, issue.end),
        replacement: suggestion,
        reason: issue.shortMessage || issue.message,
        start: issue.start,
        end: issue.start + suggestion.length,
        ts: nowTs,
      }, ...prev].slice(0, 12));
    }
    // Adjust remaining issues offsets
    const diff = suggestion.length - (issue.end - issue.start);
    onIssuesChange(prev => {
      const remaining = prev.filter(i => i.id !== issue.id);
      if (diff === 0) return remaining;
      return remaining.map(i => i.start > issue.start
        ? { ...i, start: i.start + diff, end: i.end + diff, id: `${i.ruleId}@${i.start + diff}` }
        : i);
    });
  };

  const handleAddToDictionary = (word: string) => {
    dictionary.addWord(word);
    dictionary.bumpFreq(word);
    clearCache();
    onIssuesChange(prev => prev.filter(i => i.word.toLowerCase() !== word.toLowerCase()));
    toast.success(`«${word}» → dictionary · learned`);
  };

  const handleRemoveFromDictionary = (word: string) => {
    dictionary.removeWord(word); clearCache();
    toast.info(`«${word}» removed from dictionary`);
  };

  const handleIgnoreAll = (ruleId: string) => {
    dictionary.ignoreRule(ruleId); clearCache();
    onIssuesChange(prev => prev.filter(i => i.ruleId !== ruleId));
    onIgnoreAll(ruleId);
  };

  const dismissWelcome = () => {
    setShowWelcome(false);
    setTimeout(() => textareaRef.current?.focus(), 60);
  };

  const loadSample = () => { setText(SAMPLE_TEXT); setShowWelcome(false); };

  return (
    <div className={`relative flex-1 min-h-0 ${focusMode ? 'flex justify-center' : ''}`}>
      <div className={`relative h-full ${focusMode ? 'w-full max-w-[740px]' : 'w-full'}`}>
        <HighlightLayer
          ref={overlayRef}
          text={text}
          issues={issues}
          autoFixes={autoCorrectEnabled ? autoFixes : []}
          selectedId={selectedId}
        />
        <textarea
          ref={textareaRef} value={text} onChange={handleChange}
          onCompositionStart={handleCompositionStart}
          onCompositionEnd={handleCompositionEnd}
          onScroll={syncScroll} onClick={handleTextareaClick}
          spellCheck={false} placeholder={showWelcome ? '' : 'Start writing here…'}
          className="editor-textarea"
        />
        <WelcomeScreen show={showWelcome && !text} onStartWriting={dismissWelcome} onLoadSample={loadSample} onOpenTemplates={onOpenTemplates} />
        {isLoading && (
          <div className="absolute bottom-4 right-4 flex items-center gap-1.5 text-[11px] text-muted-foreground bg-card/95 backdrop-blur-sm px-2.5 py-1.5 rounded-full border border-border shadow-md pointer-events-none">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Checking…
          </div>
        )}
      </div>
      {popupIssue && (
        <CorrectionPopup issue={popupIssue} position={popupPos}
          onApply={applyFix}
          onIgnore={id => { onIgnore(id); setPopupIssue(null); onSelectIssue(null); }}
          onIgnoreAll={handleIgnoreAll}
          onAddToDictionary={handleAddToDictionary}
          onRemoveFromDictionary={handleRemoveFromDictionary}
          onClose={() => { setPopupIssue(null); onSelectIssue(null); }} />
      )}
    </div>
  );
}
