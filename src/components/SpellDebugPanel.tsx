import { useState, useEffect, useCallback } from 'react';
import { Bug, ChevronUp, ChevronDown, Trash2, Copy, Check } from 'lucide-react';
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
  { emoji: '🟢', label: 'Verified correct' },
  { emoji: '🔴', label: 'Confirmed error' },
  { emoji: '🟡', label: 'Unknown / not verified (NOT a spelling error)' },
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

  return (
    <div className={cn(
      'fixed bottom-0 left-0 right-0 z-50 transition-all border-t border-border bg-card/95 backdrop-blur-sm shadow-lg',
      expanded ? 'h-[280px]' : 'h-8',
    )}>
      {/* Header bar — always visible */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full h-8 px-3 flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <Bug className="h-3 w-3 shrink-0" />
        <span className="font-mono font-semibold">Spell Debug</span>
        {logs.length > 0 && (
          <Badge variant="secondary" className="text-[9px] h-4 px-1.5 font-mono">
            {logs.length}
          </Badge>
        )}
        {errorCount > 0 && (
          <Badge variant="destructive" className="text-[9px] h-4 px-1.5 font-mono">
            {errorCount} err
          </Badge>
        )}
        {apiCount > 0 && (
          <Badge className="text-[9px] h-4 px-1.5 font-mono bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30">
            {apiCount} api
          </Badge>
        )}
        <span className="text-[9px] font-mono ml-auto flex items-center gap-2">
          <span>Dict: {dictionary.getWordCount()}w</span>
          <span>Learn: {dictionary.getCorrectionCount()}c</span>
          <span>Verified: {dictionary.getStats().verifiedWords}v</span>
        </span>
        {expanded ? <ChevronDown className="h-3 w-3 shrink-0" /> : <ChevronUp className="h-3 w-3 shrink-0" />}
      </button>

      {/* Expanded log area */}
      {expanded && (
        <div className="flex flex-col h-[calc(100%-32px)]">
          {/* Toolbar */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-border">
            <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1 px-2" onClick={() => { clearDebugLogs(); refresh(); }}>
              <Trash2 className="h-2.5 w-2.5" /> Clear
            </Button>
            <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1 px-2" onClick={handleCopy}>
              {copied ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />}
              {copied ? 'Copied' : 'Copy All'}
            </Button>
            <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1 px-2" onClick={refresh}>
              Refresh
            </Button>
          </div>

          {/* Verification states legend */}
          <div className="flex items-center gap-3 px-3 py-1 border-b border-border text-[9px] text-muted-foreground">
            {VERIFICATION_LEGEND.map(v => (
              <span key={v.emoji} className="flex items-center gap-1">
                <span>{v.emoji}</span>
                <span>{v.label}</span>
              </span>
            ))}
          </div>

          {/* Log entries */}
          <ScrollArea className="flex-1 px-3">
            {logs.length === 0 ? (
              <div className="py-4 text-center text-xs text-muted-foreground">
                No debug logs yet. Click <strong>Spell Check</strong> to generate logs.
              </div>
            ) : (
              <div className="py-1 space-y-0.5 font-mono text-[10px] leading-relaxed">
                {logs.map((log, i) => (
                  <div key={i} className="flex items-start gap-1.5 py-0.5">
                    <span className="text-muted-foreground/50 shrink-0 w-[60px]">
                      {new Date(log.ts).toLocaleTimeString('en-GB', { hour12: false })}
                    </span>
                    <span className={cn('px-1 rounded text-[9px] font-bold uppercase shrink-0', PHASE_COLORS[log.phase])}>
                      {log.phase}
                    </span>
                    <span className="text-foreground/80 break-all">
                      {log.message}
                      {log.data && (
                        <span className="text-muted-foreground/60 ml-1">
                          {JSON.stringify(log.data)}
                        </span>
                      )}
                    </span>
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
