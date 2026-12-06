import { useState, useMemo, useEffect } from 'react';
import type { AutoFixEntry, Issue, IssueType } from '@/types';
import { ScrollArea } from '@project/components/ui/scroll-area';
import { Button } from '@project/components/ui/button';
import { Badge } from '@project/components/ui/badge';
import { CheckCircle2, BookPlus, EyeOff, X, PanelRightClose, Sparkles, Brain, Zap, GraduationCap, Wand2 } from 'lucide-react';
import { cn } from '@project/components/lib/utils';
import { dictionary } from '@/lib/dictionary';

const ALL_TYPES: IssueType[] = ['spelling', 'grammar', 'autocorrect', 'punctuation', 'style', 'clarity', 'unverified'];

const TYPE_META: Record<IssueType, { label: string; short: string; colorVar: string; dot: string }> = {
  spelling:    { label: 'Spelling',    short: 'Sp', colorVar: '--hl-spelling-border',    dot: 'bg-red-500' },
  grammar:     { label: 'Grammar',     short: 'Gr', colorVar: '--hl-grammar-border',     dot: 'bg-yellow-500' },
  autocorrect: { label: 'AutoCorrect', short: 'AC', colorVar: '--hl-autocorrect-border', dot: 'bg-emerald-500' },
  punctuation: { label: 'Punctuation', short: 'Pu', colorVar: '--hl-punctuation-border', dot: 'bg-yellow-500' },
  style:       { label: 'Style',       short: 'St', colorVar: '--hl-style-border',       dot: 'bg-purple-500' },
  clarity:     { label: 'Clarity',     short: 'Cl', colorVar: '--hl-clarity-border',      dot: 'bg-blue-500' },
  unverified:  { label: 'Unverified',  short: 'Un', colorVar: '--hl-unverified-border',   dot: 'bg-amber-400' },
};

interface Props {
  issues: Issue[];
  autoFixes?: AutoFixEntry[];
  onClearAutoFixes?: () => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onApply: (issue: Issue, suggestion: string) => void;
  onIgnore: (id: string) => void;
  onIgnoreAll: (ruleId: string) => void;
  onAddToDictionary: (word: string) => void;
  onBulkAddToDictionary: () => void;
  onBulkFix: () => void;
  onBulkAutoCorrect?: () => void;
  onLearnAll: () => void;
  onCollapse: () => void;
}

function IssueCard({ issue, selected, onSelect, onApply, onIgnore, onIgnoreAll, onAddToDictionary }: {
  issue: Issue; selected: boolean;
  onSelect: () => void;
  onApply: (suggestion: string) => void;
  onIgnore: () => void;
  onIgnoreAll: () => void;
  onAddToDictionary: () => void;
}) {
  const meta = TYPE_META[issue.type] || TYPE_META.grammar;

  return (
    <div
      onClick={onSelect}
      className={cn(
        'rounded-xl border px-3 py-2.5 transition-all cursor-pointer group',
        selected
          ? 'border-primary/50 bg-primary/5 shadow-sm ring-1 ring-primary/20'
          : 'border-border/40 hover:border-border/80 bg-card hover:bg-muted/20'
      )}
    >
      {/* Word + type dot */}
      <div className="flex items-center gap-2 mb-1.5">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: `hsl(var(${meta.colorVar}))` }} />
        <span className="text-sm font-bold text-foreground truncate" style={{ color: `hsl(var(${meta.colorVar}))` }}>
          {issue.word || issue.shortMessage}
        </span>
        <span className="ml-auto text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/60">
          {meta.label}
        </span>
      </div>

      {/* Suggestion buttons — THE MAIN EVENT */}
      {issue.suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {issue.suggestions.map((s, i) => (
            <button
              key={s + i}
              onClick={(e) => { e.stopPropagation(); onApply(s); }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                'bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground',
                'hover:shadow-md hover:scale-[1.03] active:scale-95',
                i === 0 && 'ring-1 ring-primary/30'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Short message if no suggestions */}
      {issue.suggestions.length === 0 && issue.message && (
        <p className="text-[11px] text-muted-foreground leading-snug mb-2 pl-4">
          {issue.shortMessage || issue.message}
        </p>
      )}

      {/* Inline mini actions — always visible, no expand needed */}
      <div className="flex items-center gap-0.5 pl-3">
        <button onClick={(e) => { e.stopPropagation(); onIgnore(); }}
          className="flex items-center gap-1 text-[10px] text-muted-foreground/60 hover:text-muted-foreground px-1.5 py-0.5 rounded-md hover:bg-muted/60 transition-colors">
          <EyeOff className="h-2.5 w-2.5" /> Ignore
        </button>
        <button onClick={(e) => { e.stopPropagation(); onIgnoreAll(); }}
          className="flex items-center gap-1 text-[10px] text-muted-foreground/60 hover:text-muted-foreground px-1.5 py-0.5 rounded-md hover:bg-muted/60 transition-colors">
          <X className="h-2.5 w-2.5" /> Ignore All
        </button>
        {(issue.type === 'spelling' || issue.type === 'unverified') && (
          <button onClick={(e) => { e.stopPropagation(); onAddToDictionary(); }}
            className="flex items-center gap-1 text-[10px] text-muted-foreground/60 hover:text-muted-foreground px-1.5 py-0.5 rounded-md hover:bg-muted/60 transition-colors">
            <BookPlus className="h-2.5 w-2.5" /> Add to Dict
          </button>
        )}
      </div>
    </div>
  );
}

const WRITING_TIPS = [
  'Use active voice instead of passive where possible.',
  'Avoid filler phrases like "it is undeniable that…".',
  'One paragraph = one central idea.',
  'Read your text aloud — errors stand out easily.',
];

export default function IssuesSidebar({
  issues, autoFixes = [], onClearAutoFixes, selectedId, onSelect, onApply,
  onIgnore, onIgnoreAll, onAddToDictionary, onBulkAddToDictionary, onBulkFix, onBulkAutoCorrect, onLearnAll, onCollapse,
}: Props) {
  const [filter, setFilter] = useState<Set<IssueType>>(new Set(ALL_TYPES));
  const [, setDictTick] = useState(0);
  useEffect(() => dictionary.subscribe(() => setDictTick(t => t + 1)), []);

  const fixableCount = useMemo(() => issues.filter(i => i.suggestions.length > 0).length, [issues]);
  const autocorrectCount = useMemo(() => issues.filter(i => i.type === 'autocorrect' && i.suggestions.length > 0).length, [issues]);
  const learnableCount = useMemo(
    () => issues.filter(i =>
      (i.type === 'spelling' || i.type === 'unverified') &&
      i.suggestions.length > 0 &&
      i.word && !/\s/.test(i.word) && !/\s/.test(i.suggestions[0]) && /\p{L}/u.test(i.suggestions[0])
    ).length,
    [issues],
  );
  const spellingWords = useMemo(() => new Set(issues.filter(i => i.type === 'spelling').map(i => i.word)), [issues]);

  const filtered = useMemo(() => issues.filter(i => filter.has(i.type)), [issues, filter]);

  const typeCounts = useMemo(() => {
    const c: Record<string, number> = {};
    ALL_TYPES.forEach(t => { c[t] = issues.filter(i => i.type === t).length; });
    return c;
  }, [issues]);

  const toggleFilter = (t: IssueType) =>
    setFilter(prev => { const s = new Set(prev); s.has(t) ? s.delete(t) : s.add(t); return s; });

  return (
    <div className="flex flex-col h-full bg-card">
      {/* Header */}
      <div className="px-3 pt-2.5 pb-2 border-b border-border shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <div className="flex-1">
            <h2 className="text-sm font-bold text-foreground">{issues.length === 0 ? 'No Issues' : `${issues.length} Issues`}</h2>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={onCollapse}>
            <PanelRightClose className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Type filter toggles — inline buttons, not dropdown */}
        {issues.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            <button
              onClick={() => setFilter(new Set(ALL_TYPES))}
              className={cn(
                'px-2 py-1 rounded-lg text-[10px] font-bold transition-all',
                filter.size === ALL_TYPES.length
                  ? 'bg-foreground text-background'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted'
              )}
            >
              All {issues.length}
            </button>
            {ALL_TYPES.map(t => {
              const count = typeCounts[t];
              if (count === 0) return null;
              const meta = TYPE_META[t];
              const active = filter.has(t);
              return (
                <button
                  key={t}
                  onClick={() => toggleFilter(t)}
                  className={cn(
                    'px-2 py-1 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1',
                    active
                      ? 'text-foreground'
                      : 'bg-muted/30 text-muted-foreground/40 line-through hover:bg-muted/50'
                  )}
                  style={active ? { background: `hsl(var(${meta.colorVar}) / 0.15)`, color: `hsl(var(${meta.colorVar}))` } : undefined}
                >
                  {meta.label} {count}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Issue list — flat, no groups, just cards */}
      <ScrollArea className="flex-1">
        {autoFixes.length > 0 && (
          <div className="mx-2 mt-2 rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-2.5">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Wand2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                Auto-Corrected ({autoFixes.length})
              </span>
              {onClearAutoFixes && (
                <button
                  onClick={onClearAutoFixes}
                  title="Clear auto-correct log"
                  className="ml-auto text-emerald-700/60 hover:text-emerald-800 dark:text-emerald-300/60 dark:hover:text-emerald-200 p-0.5 rounded"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
              {autoFixes.map(fix => (
                <div key={fix.id} className="flex items-center gap-1.5 text-[11px] leading-tight">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono font-semibold shrink-0">
                    {fix.original} → {fix.replacement}
                  </span>
                  <span className="text-muted-foreground truncate">{fix.reason}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {issues.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center px-4">
            <CheckCircle2 className="h-12 w-12 mb-3 text-emerald-500/20" />
            <p className="text-sm font-semibold text-muted-foreground/70 mb-1">All Clean!</p>
            <p className="text-[11px] text-muted-foreground/40 mb-4">No issues detected</p>

            {/* Smart learning stats */}
            {(dictionary.getWordCount() > 0 || dictionary.getCorrectionCount() > 0) && (
              <div className="w-full rounded-xl border border-border/50 bg-muted/20 p-3 mb-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground/70 mb-2">
                  <Brain className="h-3.5 w-3.5 text-primary" /> Smart Dictionary
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div className="rounded-lg bg-muted/40 p-2 text-center">
                    <span className="block text-lg font-bold text-foreground">{dictionary.getWordCount()}</span>
                    <span className="text-muted-foreground">words</span>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2 text-center">
                    <span className="block text-lg font-bold text-foreground">{dictionary.getCorrectionCount()}</span>
                    <span className="text-muted-foreground">learned</span>
                  </div>
                </div>
              </div>
            )}

            <div className="w-full space-y-1.5">
              {WRITING_TIPS.map((tip, i) => (
                <div key={i} className="text-left px-3 py-2 rounded-lg bg-muted/30">
                  <p className="text-[11px] text-muted-foreground/50 leading-relaxed">💡 {tip}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-2 space-y-1.5">
            {filtered.map(i => (
              <IssueCard
                key={i.id}
                issue={i}
                selected={selectedId === i.id}
                onSelect={() => onSelect(selectedId === i.id ? null : i.id)}
                onApply={s => onApply(i, s)}
                onIgnore={() => onIgnore(i.id)}
                onIgnoreAll={() => onIgnoreAll(i.ruleId)}
                onAddToDictionary={() => onAddToDictionary(i.word)}
              />
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Footer — smart bulk actions */}
      {issues.length > 0 && (
        <div className="p-2 border-t border-border space-y-1.5 shrink-0">
          {autocorrectCount > 0 && onBulkAutoCorrect && (
            <Button
              size="sm"
              className="w-full h-8 text-xs font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
              onClick={onBulkAutoCorrect}
            >
              <Wand2 className="h-3.5 w-3.5" /> Auto-Correct
              <Badge variant="secondary" className="bg-white/20 text-white text-[10px] px-1.5">
                {autocorrectCount}
              </Badge>
            </Button>
          )}
          {fixableCount > 0 && (
            <Button className="w-full h-9 text-xs font-bold gap-2 shadow-sm" onClick={onBulkFix}>
              <Sparkles className="h-3.5 w-3.5" /> Fix All + Learn
              <Badge variant="secondary" className="bg-primary-foreground/20 text-primary-foreground text-[10px] px-1.5">
                {fixableCount}
              </Badge>
            </Button>
          )}
          {learnableCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="w-full h-8 text-[11px] font-semibold gap-1.5 border-emerald-500/40 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/30 dark:hover:text-emerald-300"
              onClick={onLearnAll}
              title="Learn all word corrections without changing the text"
            >
              <GraduationCap className="h-3.5 w-3.5" /> Learn All
              <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 text-[10px] px-1.5">
                {learnableCount}
              </Badge>
            </Button>
          )}
          {spellingWords.size > 0 && (
            <Button variant="outline" size="sm" className="w-full h-7 text-[10px] gap-1.5" onClick={onBulkAddToDictionary}>
              <BookPlus className="h-3 w-3" /> Add all to dictionary ({spellingWords.size})
            </Button>
          )}
          {/* Smart learning stats */}
          <div className="flex items-center justify-center gap-3 text-[9px] text-muted-foreground/50 pt-0.5">
            <span className="flex items-center gap-1">
              <Brain className="h-2.5 w-2.5" /> {dictionary.getWordCount()} words
            </span>
            <span className="flex items-center gap-1">
              <Zap className="h-2.5 w-2.5" /> {dictionary.getCorrectionCount()} learned
            </span>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="px-3 py-1.5 border-t border-border flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground shrink-0">
        {ALL_TYPES.map(t => (
          <span key={t} className="flex items-center gap-1">
            <span className="w-2.5 h-1.5 rounded-full inline-block"
              style={{ background: `hsl(var(--hl-${t}-border))` }} />
            {TYPE_META[t].label}
          </span>
        ))}
      </div>
    </div>
  );
}
