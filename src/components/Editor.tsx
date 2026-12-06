import { useState, useRef, useCallback, useEffect } from 'react';
import { checkDocument, clearCache } from '@/lib/languagetool';
import { applyReplacementCase, autoCapitalizeSentences } from '@/lib/spellcheck';
import { dictionary } from '@/lib/dictionary';
import type { Issue } from '@/types';
import HighlightLayer from './HighlightLayer';
import CorrectionPopup from './CorrectionPopup';
import WelcomeScreen, { SAMPLE_TEXT } from './WelcomeScreen';
import { toast } from 'sonner';

interface Props {
  text: string; setText: (t: string) => void;
  issues: Issue[]; onIssuesChange: (i: Issue[]) => void;
  ignoredIds: Set<string>;
  selectedId: string | null; onSelectIssue: (id: string | null) => void;
  onIgnore: (id: string) => void; onIgnoreAll: (ruleId: string) => void;
  language: string; isLoading: boolean; setIsLoading: (v: boolean) => void;
  checkKey: number; focusMode?: boolean;
  onOpenTemplates?: () => void;
}

export default function Editor({
  text, setText, issues, onIssuesChange, ignoredIds,
  selectedId, onSelectIssue, onIgnore, onIgnoreAll,
  language, isLoading, setIsLoading, checkKey, focusMode, onOpenTemplates,
}: Props) {
  const [popupIssue, setPopupIssue] = useState<Issue | null>(null);
  const [popupPos, setPopupPos] = useState({ x: 0, y: 0 });
  const [showWelcome, setShowWelcome] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastCheckKey = useRef(0);

  useEffect(() => { if (text) setShowWelcome(false); }, [text]);

  const runCheck = useCallback(async (raw: string, lang: string) => {
    if (!raw.trim()) { onIssuesChange([]); return; }
    // Rule 10: smart auto-capitalisation (length-preserving, never an "error")
    const cap = autoCapitalizeSentences(raw);
    const t = cap.text;
    if (cap.count > 0) {
      setText(t);
      toast.message(`✨ Αυτόματη κεφαλαιοποίηση: ${cap.count} αρχή(ές) πρότασης`);
    }
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    setIsLoading(true);

    const textarea = document.querySelector('.editor-textarea') as HTMLTextAreaElement | null;
    const selStart = textarea?.selectionStart ?? 0;
    const selEnd = textarea?.selectionEnd ?? 0;
    const hasSelection = selStart !== selEnd;
    const textToCheck = hasSelection ? t.slice(selStart, selEnd) : t;
    const offset = hasSelection ? selStart : 0;

    try {
      const result = await checkDocument(textToCheck, lang, abortRef.current.signal);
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
      if (err instanceof Error && err.name !== 'AbortError')
        toast.error('Offline — using local rules');
    } finally { setIsLoading(false); }
  }, [ignoredIds, onIssuesChange, setIsLoading, setText]);

  // Manual check only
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
    setText(e.target.value);
  };

  const syncScroll = () => {
    if (textareaRef.current && overlayRef.current)
      overlayRef.current.scrollTop = textareaRef.current.scrollTop;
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
    // Auto-learn correction + frequency just like sidebar apply
    if (issue.word && suggestion && issue.word.toLowerCase() !== suggestion.toLowerCase()) {
      dictionary.learnCorrection(issue.word, suggestion);
      clearCache();
    }
    // Adjust remaining issues offsets
    const diff = suggestion.length - (issue.end - issue.start);
    if (diff !== 0) {
      onIssuesChange(issues
        .filter(i => i.id !== issue.id)
        .map(i => i.start > issue.start ? { ...i, start: i.start + diff, end: i.end + diff } : i)
      );
    } else {
      onIssuesChange(issues.filter(i => i.id !== issue.id));
    }
  };

  const handleAddToDictionary = (word: string) => {
    dictionary.addWord(word);
    dictionary.bumpFreq(word);
    clearCache();
    onIssuesChange(issues.filter(i => i.word.toLowerCase() !== word.toLowerCase()));
    toast.success(`«${word}» → dictionary · learned`);
  };

  const handleRemoveFromDictionary = (word: string) => {
    dictionary.removeWord(word); clearCache();
    toast.info(`«${word}» removed from dictionary`);
  };

  const handleIgnoreAll = (ruleId: string) => {
    dictionary.ignoreRule(ruleId); clearCache();
    onIssuesChange(issues.filter(i => i.ruleId !== ruleId));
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
        <HighlightLayer ref={overlayRef} text={text} issues={issues} selectedId={selectedId} />
        <textarea
          ref={textareaRef} value={text} onChange={handleChange}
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
