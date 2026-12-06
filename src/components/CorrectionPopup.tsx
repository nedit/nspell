import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Check, EyeOff, BookPlus, BookMinus, WandSparkles } from 'lucide-react';
import type { Issue } from '@/types';
import { Button } from '@project/components/ui/button';
import { dictionary } from '@/lib/dictionary';
import { explainIssueWithAI } from '@/lib/ai';
import { toast } from 'sonner';

interface Props {
  issue: Issue;
  position: { x: number; y: number };
  onApply: (issue: Issue, suggestion: string) => void;
  onIgnore: (id: string) => void;
  onIgnoreAll: (ruleId: string) => void;
  onAddToDictionary: (word: string) => void;
  onRemoveFromDictionary: (word: string) => void;
  onClose: () => void;
}

const TYPE_META = {
  spelling:     { label: 'Spelling',     cls: 'badge-spelling' },
  grammar:      { label: 'Grammar',      cls: 'badge-grammar' },
  style:        { label: 'Style',        cls: 'badge-style' },
  clarity:      { label: 'Clarity',      cls: 'badge-clarity' },
  punctuation:  { label: 'Punctuation',  cls: 'badge-punctuation' },
  autocorrect:  { label: 'Correct',      cls: 'badge-autocorrect' },
  unverified:   { label: 'Unverified',   cls: 'badge-unverified' },
};

export default function CorrectionPopup({ issue, position, onApply, onIgnore, onIgnoreAll, onAddToDictionary, onRemoveFromDictionary, onClose }: Props) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [aiExplain, setAiExplain] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const meta = TYPE_META[issue.type] || TYPE_META.grammar;
  const hasSuggestions = issue.suggestions.length > 0;
  const isInDict = dictionary.hasWord(issue.word);

  const W = 300, H_EST = 280;
  const left = Math.min(Math.max(8, position.x - 4), window.innerWidth - W - 8);
  const top = position.y + H_EST > window.innerHeight - 16
    ? position.y - H_EST - 8 : position.y + 18;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (e.key === 'Enter' && hasSuggestions) {
        e.preventDefault();
        onApply(issue, issue.suggestions[selectedIdx] ?? issue.suggestions[0]);
        return;
      }
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx(i => Math.min(i + 1, issue.suggestions.length - 1)); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setSelectedIdx(i => Math.max(i - 1, 0)); }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [selectedIdx, issue, hasSuggestions, onApply, onClose]);

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    const timer = setTimeout(() => document.addEventListener('mousedown', handler), 0);
    return () => { clearTimeout(timer); document.removeEventListener('mousedown', handler); };
  }, [onClose]);

  const explainWithAI = useCallback(async () => {
    setAiLoading(true);
    try {
      const explanation = await explainIssueWithAI(issue.message, issue.word, issue.context);
      setAiExplain(explanation || 'Could not explain.');
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'NO_API_KEY') {
        toast.error('Προσθέστε ένα Gemini (ή άλλο AI) API key στις ρυθμίσεις 🔑');
      } else {
        toast.error(err instanceof Error ? err.message : 'AI error — check your key');
      }
    } finally {
      setAiLoading(false);
    }
  }, [issue]);

  return (
    <div ref={ref} style={{ position: 'fixed', left, top, width: W, zIndex: 9999 }}
      className="correction-popup bg-popover border border-border rounded-xl shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${meta.cls}`}>{meta.label}</span>
        <Button variant="ghost" size="icon" className="h-6 w-6 -mr-1" onClick={onClose}><X className="h-3.5 w-3.5" /></Button>
      </div>

      {/* Message + context */}
      <div className="px-3 pb-2">
        <p className="text-xs font-medium text-foreground leading-snug mb-1">{issue.shortMessage || issue.message}</p>
        {issue.word && (
          <p className="text-xs text-muted-foreground">
            Word: <span className="font-mono font-semibold text-foreground">«{issue.word}»</span>
          </p>
        )}
      </div>

      {/* Suggestions */}
      {hasSuggestions && (
        <div className="px-2 pb-2 space-y-0.5">
          {issue.suggestions.map((s, i) => (
            <button key={s + i} onClick={() => onApply(issue, s)}
              className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-left text-sm font-medium transition-colors
                ${i === selectedIdx
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted text-foreground'}`}>
              <Check className="h-3.5 w-3.5 flex-shrink-0 opacity-70" />
              <span className="truncate">{s}</span>
              {i === 0 && <span className="ml-auto text-[10px] opacity-60 font-normal">↵</span>}
            </button>
          ))}
        </div>
      )}

      {/* AI Explain */}
      {aiExplain && (
        <div className="mx-3 mb-2 p-2.5 bg-muted rounded-lg text-xs text-foreground leading-relaxed">
          {aiExplain}
        </div>
      )}

      {/* Actions */}
      <div className="border-t border-border px-2 py-1.5 flex flex-wrap gap-0.5">
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground flex-1"
          onClick={() => onIgnore(issue.id)}>
          <EyeOff className="h-3 w-3" /> Ignore
        </Button>
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground flex-1"
          onClick={() => { onIgnoreAll(issue.ruleId); onClose(); }}>
          Ignore All
        </Button>
        {(issue.type === 'spelling' || issue.type === 'unverified') && !isInDict && (
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground flex-1"
            onClick={() => { onAddToDictionary(issue.word); onClose(); }}>
            <BookPlus className="h-3 w-3" /> Add to Dict
          </Button>
        )}
        {(issue.type === 'spelling' || issue.type === 'unverified') && isInDict && (
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-destructive/70 hover:text-destructive flex-1"
            onClick={() => { onRemoveFromDictionary(issue.word); onClose(); }}>
            <BookMinus className="h-3 w-3" /> Remove
          </Button>
        )}
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
          disabled={aiLoading} onClick={explainWithAI}>
          <WandSparkles className="h-3 w-3" />
          {aiLoading ? '…' : 'AI'}
        </Button>
      </div>

      {/* Keyboard hint */}
      <div className="px-3 pb-2 text-[10px] text-muted-foreground/60 flex gap-3">
        <span>↑↓ navigate</span><span>↵ apply</span><span>Esc close</span>
      </div>
    </div>
  );
}
