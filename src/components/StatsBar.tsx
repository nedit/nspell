import { useMemo, useState, useEffect } from 'react';
import type { Issue } from '@/types';
import { CloudOff, CheckCircle2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@project/components/ui/tooltip';

interface Props {
  text: string; issues: Issue[];
  autoFixCount?: number;
  savedAt: Date | null; isDirty: boolean;
}

function readability(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words < 15) return null;
  const sentences = Math.max(1, text.split(/[.!?]+/).filter(s => s.trim()).length);
  const avg = words / sentences;
  if (avg < 13) return { label: 'Εύκολο', filled: 5, color: 'hsl(142 60% 45%)' };
  if (avg < 22) return { label: 'Μέτριο', filled: 3, color: 'hsl(40 80% 45%)' };
  return { label: 'Σύνθετο', filled: 1, color: 'hsl(var(--hl-spelling-border))' };
}

function elapsed(date: Date) {
  const s = Math.floor((Date.now() - date.getTime()) / 1000);
  if (s < 8) return 'μόλις τώρα';
  if (s < 60) return `πριν ${s}δ`;
  return `πριν ${Math.floor(s / 60)}λ`;
}

export default function StatsBar({ text, issues, autoFixCount = 0, savedAt, isDirty }: Props) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!savedAt || isDirty) return;
    const id = setInterval(() => setTick(t => t + 1), 30000);
    return () => clearInterval(id);
  }, [savedAt, isDirty]);

  const words = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
  const chars = text.length;
  const readMin = Math.max(1, Math.ceil(words / 200));
  const rdbl = useMemo(() => readability(text), [text]);

  const counts = useMemo(() => {
    const c = { spelling: 0, grammar: 0, style: 0, clarity: 0, punctuation: 0, autocorrect: 0, unverified: 0 };
    for (const issue of issues) {
      if (issue.type in c) c[issue.type]++;
    }
    return c;
  }, [issues]);

  const { spelling, grammar, style, clarity, punctuation, autocorrect, unverified } = counts;

  return (
    <TooltipProvider>
    <div className="flex items-center gap-2.5 px-4 py-1.5 border-t border-border bg-muted/5 text-[11px] text-muted-foreground select-none shrink-0 flex-wrap">
      {/* Terms of Use */}
      <Tooltip>
        <TooltipTrigger asChild>
          <a
            href="https://grmagazin.blogspot.com/p/privacy-policy-terms-of-use.html"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors underline underline-offset-2 decoration-muted-foreground/30 hover:decoration-primary"
          >
            Terms of Use
          </a>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed whitespace-normal text-center">
          ⚖️🛡️ Read the Terms of Use, Privacy Policy and compliance with international legislation on Fair Use and digital security in detail. Here the rules are clear, the technology is local and the future is space-ready! 🚀🛰️💼 👇 See the official Legal Shield of our platform here: Privacy Policy
        </TooltipContent>
      </Tooltip>

      <Dot />

      {/* Writing stats */}
      <span><span className="font-semibold text-foreground/60">{words.toLocaleString('el')}</span> λέξεις</span>
      <Dot />
      <span>{chars.toLocaleString('el')} χαρ.</span>
      {words > 0 && <><Dot /><span>~{readMin} λεπτ. ανάγνωση</span></>}
      {rdbl && (
        <>
          <Dot />
          <span className="flex items-center gap-1">
            {[1,2,3,4,5].map(d => (
              <span key={d} style={{ background: d <= rdbl.filled ? rdbl.color : 'hsl(var(--border))' }}
                className="inline-block w-1.5 h-1.5 rounded-full" />
            ))}
            <span className="ml-0.5" style={{ color: rdbl.color }}>{rdbl.label}</span>
          </span>
        </>
      )}

      <div className="flex-1" />

      {/* Sponsor link in footer middle */}
      <a
        href="https://grmagazin.blogspot.com/p/donate.html"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:underline underline-offset-2 transition-colors px-2 py-0.5 rounded-full hover:bg-rose-500/10"
      >
        ❤️ Support this App
      </a>

      <div className="flex-1" />

      {/* Issue counts */}
      {spelling    > 0 && <span className="font-semibold" style={{ color: 'hsl(var(--hl-spelling-border))' }}>{spelling} spell</span>}
      {grammar     > 0 && <span className="font-semibold" style={{ color: 'hsl(var(--hl-grammar-border))' }}>{grammar} gram</span>}
      {autocorrect > 0 && <span className="font-semibold" style={{ color: 'hsl(var(--hl-autocorrect-border))' }}>{autocorrect} correct</span>}
      {autoFixCount > 0 && <span className="font-semibold text-emerald-600 dark:text-emerald-400">✓ {autoFixCount} fixed</span>}
      {punctuation > 0 && <span className="font-semibold" style={{ color: 'hsl(var(--hl-punctuation-border))' }}>{punctuation} punct</span>}
      {style       > 0 && <span className="font-semibold" style={{ color: 'hsl(var(--hl-style-border))' }}>{style} style</span>}
      {clarity     > 0 && <span className="font-semibold" style={{ color: 'hsl(var(--hl-clarity-border))' }}>{clarity} clarity</span>}
      {unverified  > 0 && <span className="font-semibold" style={{ color: 'hsl(var(--hl-unverified-border))' }}>🟡 {unverified} unverified</span>}
      {issues.filter(i => i.type !== 'unverified').length === 0 && text.trim() && (
        <span className="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-3 w-3" /> Καθαρό
        </span>
      )}

      {/* Save status */}
      {isDirty && <span className="flex items-center gap-1 opacity-40"><CloudOff className="h-3 w-3" />αποθηκεύεται…</span>}
      {savedAt && !isDirty && <span className="opacity-40">💾 {elapsed(savedAt)}</span>}
    </div>
    </TooltipProvider>
  );
}

function Dot() { return <span className="opacity-25">·</span>; }
