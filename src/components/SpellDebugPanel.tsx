import { useState, useEffect, useCallback } from 'react';
import { Bug, ChevronUp, ChevronDown, Trash2, Copy, Check, RefreshCw } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Badge } from '@project/components/ui/badge';
import { ScrollArea } from '@project/components/ui/scroll-area';
import { cn } from '@project/components/lib/utils';
import { getDebugLogs, clearDebugLogs, subscribeDebug, type SpellDebugLog } from '@/lib/languagetool';
import { dictionary } from '@/lib/dictionary';
import { toast } from 'sonner';

const PHASE_COLORS: Record<SpellDebugLog['phase'], string> = {
  local: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
  api: 'bg-amber-500/20 text-amber-700 dark:text-amber-300',
  result: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300',
  error: 'bg-red-500/20 text-red-700 dark:text-red-300',
};

const VERIFICATION_LEGEND = [
  { emoji: '🟢', label: 'OK' },
  { emoji: '🔴', label: 'Error' },
  { emoji: '🟡', label: 'Unverified' },
];

export default function SpellDebugPanel() {
  const [expanded, setExpanded] = useState(false);
  const [logs, setLogs] = useState<SpellDebugLog[]>([]);
  const [copied, setCopied] = useState(false);
  const [, setDictTick] = useState(0);

  const refresh = useCallback(() => {
    setLogs(getDebugLogs());
  }, []);

  useEffect(() => {
    refresh();
    const unsubDebug = subscribeDebug(refresh);
    const unsubDict = dictionary.subscribe(() => setDictTick(t => t + 1));
    return () => { unsubDebug(); unsubDict(); };
  }, [refresh]);

  const handleCopy = () => {
    const stats = dictionary.getStats();
    const text = [
      `=== Spell Debug Report ===`,
      `Time: ${new Date().toISOString()}`,
      `Dict: ${stats.words} words, ${stats.corrections} corrections, ${stats.verifiedWords} verified`,
      `---`,
      ...logs.map(l => `[${new Date(l.ts).toLocaleTimeString()}] [${l.phase}] ${l.message}${l.data ? ' ' + JSON.stringify(l.data) : ''}`),
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Debug log copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const errorCount = logs.filter(l => l.phase === 'error').length;
  const apiCount = logs.filter(l => l.phase === 'api').length;
  const stats = dictionary.getStats();

  return (
    <div
      className={cn(
        'border-t border-border bg-muted/20 shrink-0 transition-all duration-200 flex flex-col',
        expanded ? 'h-[230px]' : 'h-8',
      )}
    >
      {/* Header bar — confined to left toolbar */}
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="w-full h-8 px-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors shrink-0"
      >
        <Bug className="h-3 w-3 shrink-0" />
        <span className="font-mono font-semibold truncate">Spell Debug</span>
        {logs.length > 0 && (
          <Badge variant="secondary" className="text-[9px] h-4 px-1 font-mono shrink-0">
            {logs.length}
          </Badge>
        )}
        {errorCount > 0 && (
          <Badge variant="destructive" className="text-[9px] h-4 px-1 font-mono shrink-0">
            {errorCount}
          </Badge>
        )}
        {apiCount > 0 && (
          <Badge className="text-[9px] h-4 px-1 font-mono bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30 shrink-0">
            {apiCount}
          </Badge>
        )}
        <span className="ml-auto shrink-0">
          {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
        </span>
      </button>

      {/* Expanded log area */}
      {expanded && (
        <div className="flex flex-col flex-1 min-h-0 border-t border-border/60 bg-card/70">
          {/* Compact counters + actions */}
          <div className="flex items-center justify-between gap-1 px-2 py-1 border-b border-border/60">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" className="h-5 text-[9px] gap-1 px-1.5" onClick={() => { clearDebugLogs(); refresh(); }}>
                <Trash2 className="h-2.5 w-2.5" /> Clear
              </Button>
              <Button variant="ghost" size="sm" className="h-5 text-[9px] gap-1 px-1.5" onClick={handleCopy}>
                {copied ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="ghost" size="sm" className="h-5 text-[9px] px-1" onClick={refresh} title="Refresh">
                <RefreshCw className="h-2.5 w-2.5" />
              </Button>
            </div>
            <span className="text-[9px] font-mono text-muted-foreground/80 truncate">
              {stats.words}w · {stats.corrections}c · {stats.verifiedWords}v
            </span>
          </div>

          {/* Compact legend */}
          <div className="flex items-center gap-2 px-2 py-1 border-b border-border/50 text-[9px] text-muted-foreground flex-wrap">
            {VERIFICATION_LEGEND.map(v => (
              <span key={v.emoji} className="flex items-center gap-0.5">
                <span>{v.emoji}</span>
                <span>{v.label}</span>
              </span>
            ))}
          </div>

          {/* Log entries */}
          <ScrollArea className="flex-1 min-h-0 px-2">
            {logs.length === 0 ? (
              <div className="py-5 text-center text-[10px] text-muted-foreground leading-relaxed px-2">
                No debug logs yet.<br />Run <strong>Spell Check</strong> to inspect checks.
              </div>
            ) : (
              <div className="py-1 space-y-1 font-mono text-[9px] leading-snug">
                {logs.map((log, i) => (
                  <div key={i} className="flex flex-col gap-0.5 py-0.5 border-b border-border/30 last:border-0">
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground/60 shrink-0">
                        {new Date(log.ts).toLocaleTimeString('en-GB', { hour12: false })}
                      </span>
                      <span className={cn('px-1 rounded text-[8px] font-bold uppercase shrink-0', PHASE_COLORS[log.phase])}>
                        {log.phase}
                      </span>
                    </div>
                    <div className="text-foreground/85 break-words">
                      {log.message}
                      {log.data && (
                        <span className="text-muted-foreground/70 ml-1 break-all">
                          {JSON.stringify(log.data)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
