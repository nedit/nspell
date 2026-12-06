import { useState, useCallback, useEffect } from 'react';
import { Toaster } from '@project/components/ui/sonner';
import Header from '@/components/Header';
import Toolbar from '@/components/Toolbar';
import TemplatesDialog from '@/components/TemplatesDialog';
import Editor from '@/components/Editor';
import StatsBar from '@/components/StatsBar';
import IssuesSidebar from '@/components/IssuesSidebar';
import ParaphrasePanel from '@/components/ParaphrasePanel';
import ThreePanelLayout from '@/components/layout/ThreePanelLayout';
import LeftPanel from '@/components/layout/LeftPanel';
import SpellDebugPanel from '@/components/SpellDebugPanel';
import { useTheme } from '@/hooks/useTheme';
import { useAutoSave } from '@/hooks/useAutoSave';
import { useHistory } from '@/hooks/useHistory';
import { translateText } from '@/lib/translation';
import { clearCache } from '@/lib/languagetool';
import { applyReplacementCase } from '@/lib/spellcheck';
import { dictionary } from '@/lib/dictionary';
import type { AutoFixEntry, Issue } from '@/types';
import { toast } from 'sonner';
import { prefetchGreekInBackground } from '@/lib/dict-el';
import { prefetchEnglishInBackground } from '@/lib/dict-en';

type CategoryToggles = { spelling: boolean; grammar: boolean; style: boolean; autocorrect: boolean };

const TOGGLES_KEY = 'gragazin-category-toggles';
const AUTO_SPELL_KEY = 'gragazin-auto-spell';

function loadToggles(): CategoryToggles {
  try {
    const raw = localStorage.getItem(TOGGLES_KEY);
    if (raw) return { spelling: true, grammar: true, style: true, autocorrect: true, ...JSON.parse(raw) };
  } catch {}
  return { spelling: true, grammar: true, style: true, autocorrect: true };
}

export default function App() {
  const { isDark, toggle: toggleTheme } = useTheme();
  const [text, setTextRaw] = useState('');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [autoFixes, setAutoFixes] = useState<AutoFixEntry[]>([]);
  const [categoryToggles, setCategoryToggles] = useState<CategoryToggles>(loadToggles);

  const toggleCategory = useCallback((cat: keyof CategoryToggles) => {
    setCategoryToggles(prev => {
      const next = { ...prev, [cat]: !prev[cat] };
      localStorage.setItem(TOGGLES_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // Filter issues by enabled categories
  const visibleIssues = issues.filter(i => {
    if (i.type === 'spelling') return categoryToggles.spelling;
    if (i.type === 'grammar' || i.type === 'punctuation') return categoryToggles.grammar;
    if (i.type === 'style' || i.type === 'clarity') return categoryToggles.style;
    if (i.type === 'autocorrect') return categoryToggles.autocorrect;
    return true;
  });
  const [ignoredIds, setIgnoredIds] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [language, setLanguage] = useState('el');
  const [isLoading, setIsLoading] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [checkKey, setCheckKey] = useState(0);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [rightView, setRightView] = useState<'issues' | 'paraphrase'>('issues');
  const [paraphraseSelection, setParaphraseSelection] = useState<{ start: number; end: number; text: string } | null>(null);
  const [autoSpell, setAutoSpell] = useState<boolean>(() => localStorage.getItem(AUTO_SPELL_KEY) === 'true');

  const toggleAutoSpell = useCallback(() => {
    setAutoSpell(prev => {
      const next = !prev;
      localStorage.setItem(AUTO_SPELL_KEY, String(next));
      toast.info(
        next
          ? 'Auto Spell ON — live incremental checking active'
          : 'Auto Spell OFF — manual check mode',
        { duration: 1800 },
      );
      return next;
    });
  }, []);

  const { savedAt, isDirty, loadDraft } = useAutoSave(text);
  const { commit, commitDebounced, undo, redo, canUndo, canRedo } = useHistory();

  // Set text + add to history immediately (for programmatic changes)
  const setProgrammatic = useCallback((t: string) => {
    setTextRaw(t);
    commit(t);
  }, [commit]);

  // Set text + debounced history entry (for user typing)
  const setTyping = useCallback((t: string) => {
    setTextRaw(t);
    commitDebounced(t);
  }, [commitDebounced]);

  // Warm up the Greek dictionary in the background (idle time only)
  useEffect(() => { prefetchGreekInBackground(); prefetchEnglishInBackground(); }, []);

  // Restore draft on first mount
  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setTextRaw(draft);
      commit(draft);
      toast.success('📝 Πρόχειρο αποκαταστάθηκε', { duration: 2000 });
    }
  }, []); // eslint-disable-line

  // Keyboard shortcuts: Ctrl+Z (undo), Ctrl+Y / Ctrl+Shift+Z (redo)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || (target.tagName === 'TEXTAREA' && !target.classList.contains('editor-textarea')))) {
        return;
      }
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && !e.shiftKey && e.key === 'z') {
        e.preventDefault();
        const prev = undo();
        if (prev !== null) { setTextRaw(prev); setIssues([]); clearCache(); setCheckKey(k => k + 1); }
      } else if (ctrl && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        const next = redo();
        if (next !== null) { setTextRaw(next); setIssues([]); clearCache(); setCheckKey(k => k + 1); }
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [undo, redo]);

  const handleUndo = useCallback(() => {
    const prev = undo();
    if (prev !== null) { setTextRaw(prev); setIssues([]); clearCache(); setCheckKey(k => k + 1); }
  }, [undo]);

  const handleRedo = useCallback(() => {
    const next = redo();
    if (next !== null) { setTextRaw(next); setIssues([]); clearCache(); setCheckKey(k => k + 1); }
  }, [redo]);

  const handleFileOpen = useCallback((content: string) => {
    setProgrammatic(content);
    setIssues([]); setAutoFixes([]); clearCache(); setCheckKey(k => k + 1);
  }, [setProgrammatic]);

  const handleIgnore = useCallback((id: string) => {
    setIgnoredIds(prev => new Set([...prev, id]));
    setSelectedId(null);
  }, []);

  const handleIgnoreAll = useCallback((ruleId?: string) => {
    if (ruleId) {
      dictionary.ignoreRule(ruleId); clearCache();
      setIssues(prev => prev.filter(i => i.ruleId !== ruleId));
    }
    setSelectedId(null);
  }, []);

  const isLearnableWordPair = (issue: Issue, suggestion: string) =>
    (issue.type === 'spelling' || issue.type === 'unverified') &&
    Boolean(issue.word && suggestion) &&
    !/\s/.test(issue.word) && !/\s/.test(suggestion) &&
    /\p{L}/u.test(suggestion) &&
    issue.word.toLowerCase() !== suggestion.toLowerCase();

  const handleBulkFix = useCallback(() => {
    const fixable = [...visibleIssues].filter(i => i.suggestions.length > 0).sort((a, b) => b.start - a.start);
    if (!fixable.length) { toast.info('No auto-corrections available'); return; }
    let next = text;
    // Collect clean word-level spelling corrections for auto-learning
    const corrections: Array<{ wrong: string; correct: string }> = [];
    for (const issue of fixable) {
      const replacement = applyReplacementCase(issue.word, issue.suggestions[0]);
      next = next.slice(0, issue.start) + replacement + next.slice(issue.end);
      if (isLearnableWordPair(issue, replacement)) {
        corrections.push({ wrong: issue.word, correct: replacement });
      }
    }
    // Bulk learn all corrections + add all correction words to dictionary
    if (corrections.length > 0) {
      dictionary.learnCorrections(corrections);
    }
    // Also add any remaining spelling words to dictionary
    const spellingWords = [...new Set(visibleIssues.filter(i => i.type === 'spelling' && i.suggestions.length === 0).map(i => i.word))];
    if (spellingWords.length > 0) {
      dictionary.addWords(spellingWords);
    }
    setProgrammatic(next);
    setIssues([]); clearCache();
    setCheckKey(k => k + 1);
    const learnedCount = corrections.length + spellingWords.length;
    toast.success(`✨ ${fixable.length} fixed · ${learnedCount} learned`);
  }, [visibleIssues, text, setProgrammatic]);

  const handleBulkAutoCorrect = useCallback(() => {
    const fixable = [...visibleIssues]
      .filter(i => i.type === 'autocorrect' && i.suggestions.length > 0)
      .sort((a, b) => a.start - b.start);
    if (!fixable.length) { toast.info('No auto-corrections available'); return; }

    let next = text;
    let delta = 0;
    const nowTs = Date.now();
    const entries: AutoFixEntry[] = [];

    for (let idx = 0; idx < fixable.length; idx++) {
      const issue = fixable[idx];
      const replacement = applyReplacementCase(issue.word, issue.suggestions[0]);
      const curStart = issue.start + delta;
      const curEnd = issue.end + delta;
      next = next.slice(0, curStart) + replacement + next.slice(curEnd);
      const diff = replacement.length - (issue.end - issue.start);
      delta += diff;
      entries.push({
        id: `auto-${curStart}-${nowTs}-${idx}`,
        original: issue.word || text.slice(issue.start, issue.end),
        replacement,
        reason: issue.shortMessage || issue.message,
        start: curStart,
        end: curStart + replacement.length,
        ts: nowTs,
      });
    }

    setProgrammatic(next);
    setAutoFixes(prev => [...entries.reverse(), ...prev].slice(0, 12));
    setIssues([]);
    clearCache();
    setCheckKey(k => k + 1);
    toast.success(`✨ Auto-Corrected ${fixable.length} item${fixable.length !== 1 ? 's' : ''}`);
  }, [visibleIssues, text, setProgrammatic]);

  const handleLearnAll = useCallback(() => {
    const fixable = visibleIssues.filter(i => i.suggestions.length > 0);
    const corrections: Array<{ wrong: string; correct: string }> = [];
    for (const issue of fixable) {
      const replacement = applyReplacementCase(issue.word, issue.suggestions[0]);
      if (isLearnableWordPair(issue, replacement)) {
        corrections.push({ wrong: issue.word, correct: replacement });
      }
    }
    if (!corrections.length) { toast.info('No word corrections to learn'); return; }
    dictionary.learnCorrections(corrections);
    clearCache();
    toast.success(`📚 Learned ${corrections.length} correction${corrections.length !== 1 ? 's' : ''}`);
  }, [visibleIssues]);

  const handleTranslate = async (targetLang: string) => {
    if (!text.trim()) { toast.error('Δεν υπάρχει κείμενο για μετάφραση'); return; }
    const fromLang = language === 'auto' ? 'el' : language;
    setTranslating(true);
    try {
      const translated = await translateText(text, fromLang, targetLang);
      setProgrammatic(translated);
      setIssues([]); clearCache();
      setCheckKey(k => k + 1);
      toast.success('🌐 Μετάφραση ολοκληρώθηκε');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Σφάλμα μετάφρασης');
    } finally { setTranslating(false); }
  };

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang); clearCache();
    // Don't auto-check — user will click Spell Check when ready
  };

  const leftPanel = (
    <LeftPanel language={language} onLanguageChange={handleLanguageChange}
      onTranslate={handleTranslate} translating={translating}
      onCollapse={() => setLeftCollapsed(true)} />
  );

  const centerPanel = (
    <div className="flex flex-col h-full min-h-0">
      <Toolbar
        text={text}
        onTextChange={t => { setProgrammatic(t); setIssues([]); setAutoFixes([]); clearCache(); }}
        onCheck={() => { clearCache(); setCheckKey(k => k + 1); }}
        autoSpell={autoSpell}
        onToggleAutoSpell={toggleAutoSpell}
        isLoading={isLoading} language={language}
        onLanguageChange={handleLanguageChange}
        focusMode={focusMode}
        onVoiceTranscript={t => {
          const sep = text.trim() && !text.endsWith('\n') ? ' ' : '';
          const next = text + sep + t;
          setProgrammatic(next);
          clearCache();
          setCheckKey(k => k + 1);
        }}
        canUndo={canUndo} canRedo={canRedo}
        onUndo={handleUndo} onRedo={handleRedo}
        onFileOpen={handleFileOpen}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenParaphrase={() => {
          const textarea = document.querySelector('.editor-textarea') as HTMLTextAreaElement | null;
          if (textarea && textarea.selectionStart !== textarea.selectionEnd) {
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            setParaphraseSelection({ start, end, text: textarea.value.substring(start, end) });
          } else {
            setParaphraseSelection(null);
          }
          setRightView('paraphrase');
          setRightCollapsed(false);
        }}
      />
      <Editor
        text={text} setText={setTyping}
        issues={visibleIssues} onIssuesChange={setIssues}
        autoCorrectEnabled={categoryToggles.autocorrect}
        autoFixes={autoFixes}
        onAutoFixesChange={setAutoFixes}
        ignoredIds={ignoredIds} selectedId={selectedId}
        onSelectIssue={setSelectedId} onIgnore={handleIgnore} onIgnoreAll={handleIgnoreAll}
        language={language} isLoading={isLoading} setIsLoading={setIsLoading}
        checkKey={checkKey} autoSpell={autoSpell} focusMode={focusMode}
        onOpenTemplates={() => setTemplatesOpen(true)}
      />
      <StatsBar
        text={text}
        issues={visibleIssues}
        autoFixCount={categoryToggles.autocorrect ? autoFixes.length : 0}
        savedAt={savedAt}
        isDirty={isDirty}
      />
    </div>
  );

  const handleReplaceRange = useCallback((start: number, end: number, newText: string) => {
    const next = text.slice(0, start) + newText + text.slice(end);
    setProgrammatic(next);
    setIssues([]); clearCache();
  }, [text, setProgrammatic]);

  const handleReplaceAll = useCallback((newText: string) => {
    setProgrammatic(newText);
    setIssues([]); clearCache();
  }, [setProgrammatic]);

  const rightPanel = rightView === 'paraphrase' ? (
    <ParaphrasePanel
      text={text}
      initialSelection={paraphraseSelection}
      onReplaceRange={handleReplaceRange}
      onReplaceAll={handleReplaceAll}
      onCollapse={() => { setRightView('issues'); }}
    />
  ) : (
    <IssuesSidebar issues={visibleIssues}
      autoFixes={categoryToggles.autocorrect ? autoFixes : []}
      onClearAutoFixes={() => setAutoFixes([])}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onApply={(issue, rawSuggestion) => {
        const suggestion = applyReplacementCase(issue.word, rawSuggestion);
        const next = text.slice(0, issue.start) + suggestion + text.slice(issue.end);
        setProgrammatic(next);
        if (issue.type === 'autocorrect') {
          const nowTs = Date.now();
          setAutoFixes(prev => [{
            id: `sb-${issue.start}-${nowTs}`,
            original: issue.word || text.slice(issue.start, issue.end),
            replacement: suggestion,
            reason: issue.shortMessage || issue.message,
            start: issue.start,
            end: issue.start + suggestion.length,
            ts: nowTs,
          }, ...prev].slice(0, 12));
        }
        const diff = suggestion.length - (issue.end - issue.start);
        setIssues(prev => prev.filter(i => i.id !== issue.id).map(i => i.start > issue.start ? { ...i, start: i.start + diff, end: i.end + diff, id: `${i.ruleId}@${i.start + diff}` } : i));
        // Auto-learn: remember clean word-level corrections for smarter future suggestions
        if (isLearnableWordPair(issue, suggestion)) {
          dictionary.learnCorrection(issue.word, suggestion);
          clearCache();
        }
      }}
      onIgnore={handleIgnore}
      onIgnoreAll={(ruleId) => {
        dictionary.ignoreRule(ruleId); clearCache();
        setIssues(prev => prev.filter(i => i.ruleId !== ruleId));
        setSelectedId(null);
      }}
      onAddToDictionary={(word) => {
        dictionary.addWord(word); dictionary.bumpFreq(word); clearCache();
        setIssues(prev => prev.filter(i => i.word.toLowerCase() !== word.toLowerCase()));
        toast.success(`«${word}» → dictionary · learned`);
      }}
      onBulkAddToDictionary={() => {
        const spellingWords = [...new Set(visibleIssues.filter(i => i.type === 'spelling').map(i => i.word))];
        dictionary.addWords(spellingWords);
        spellingWords.forEach(w => dictionary.bumpFreq(w));
        clearCache();
        setIssues(prev => prev.filter(i => i.type !== 'spelling'));
        toast.success(`${spellingWords.length} words learned`);
      }}
      onBulkFix={handleBulkFix}
      onBulkAutoCorrect={handleBulkAutoCorrect}
      onLearnAll={handleLearnAll}
      onCollapse={() => setRightCollapsed(true)} />
  );

  return (
    <div className="min-h-screen max-h-screen flex flex-col overflow-hidden bg-background">
      <Toaster richColors position="bottom-right" />
      <TemplatesDialog
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
        onUseTemplate={content => { setProgrammatic(content); setIssues([]); setAutoFixes([]); clearCache(); setCheckKey(k => k + 1); }}
        currentText={text}
      />
      <Header
        issueCount={visibleIssues.length} leftCollapsed={leftCollapsed}
        onToggleLeft={() => setLeftCollapsed(c => !c)}
        focusMode={focusMode} onToggleFocus={() => setFocusMode(f => !f)}
        isDark={isDark} toggleTheme={toggleTheme}
        categoryToggles={categoryToggles} onToggleCategory={toggleCategory}
      />
      <ThreePanelLayout left={leftPanel} center={centerPanel} right={rightPanel}
        leftCollapsed={leftCollapsed} rightCollapsed={rightCollapsed}
        onToggleLeft={() => setLeftCollapsed(c => !c)}
        onToggleRight={() => setRightCollapsed(c => !c)}
        focusMode={focusMode} />
      <SpellDebugPanel />
    </div>
  );
}
