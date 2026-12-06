import { useRef, useState } from 'react';
import { Download, Printer, RefreshCw, Trash2, KeyRound, BookOpen, FolderOpen, Undo2, Redo2, LayoutTemplate, Wand2, SpellCheck, ChevronDown } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuLabel } from '@project/components/ui/dropdown-menu';
import { Separator } from '@project/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@project/components/ui/tooltip';
import ApiKeySettings from './ApiKeySettings';
import VoiceInput from './VoiceInput';
import TextToSpeechButton from './TextToSpeechButton';
import { exportTXT, exportDOC, exportPrint, importFile } from '@/lib/export';
import { cn } from '@project/components/lib/utils';
import { SAMPLE_TEXT } from './WelcomeScreen';
import { toast } from 'sonner';

import { LANGUAGES } from '@/types';

const SPELL_LANGS = Object.entries(LANGUAGES).map(([id, label]) => ({ id, label }));

interface Props {
  text: string; onTextChange: (t: string) => void;
  onCheck: () => void; isLoading: boolean;
  autoSpell: boolean; onToggleAutoSpell: () => void;
  language: string;
  onLanguageChange: (lang: string) => void;
  onVoiceTranscript: (t: string) => void;
  focusMode?: boolean;
  canUndo: boolean; canRedo: boolean;
  onUndo: () => void; onRedo: () => void;
  onFileOpen: (text: string) => void;
  onOpenTemplates: () => void;
  onOpenParaphrase: () => void;
}

function Tip({ tip, children }: { tip: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children as React.ReactElement}</TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">{tip}</TooltipContent>
    </Tooltip>
  );
}

export default function Toolbar({
  text, onTextChange, onCheck, isLoading, autoSpell, onToggleAutoSpell,
  language, onLanguageChange, onVoiceTranscript, focusMode,
  canUndo, canRedo, onUndo, onRedo, onFileOpen, onOpenTemplates, onOpenParaphrase,
}: Props) {
  const [apiKeyOpen, setApiKeyOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentLangLabel = SPELL_LANGS.find(l => l.id === language)?.label || '🌐 Auto Detect';

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setImporting(true);
    try {
      const content = await importFile(file);
      onFileOpen(content);
      toast.success(`📂 Loaded: ${file.name}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error reading file');
    } finally {
      setImporting(false);
    }
  };

  if (focusMode) {
    return (
      <TooltipProvider>
        <div className="flex items-center gap-1 px-4 py-1.5 border-b border-border/40 bg-card/50">
          <Tip tip="Open file">
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5 text-muted-foreground"
              onClick={() => fileInputRef.current?.click()} disabled={importing}>
              <FolderOpen className="h-3.5 w-3.5" />
            </Button>
          </Tip>
          <Separator orientation="vertical" className="h-4 mx-0.5" />
          <Tip tip="Undo (Ctrl+Z)">
            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground"
              onClick={onUndo} disabled={!canUndo}>
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
          </Tip>
          <Tip tip="Redo (Ctrl+Y)">
            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground"
              onClick={onRedo} disabled={!canRedo}>
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
          </Tip>
          <Separator orientation="vertical" className="h-4 mx-1" />
          {/* Auto Spell switch + Spell Check in focus mode */}
          <Tip tip={autoSpell
            ? 'Auto Spell ON — checks changes automatically as you type (click to switch OFF)'
            : 'Auto Spell OFF — Manual mode (click to enable Auto Spell ON)'}>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleAutoSpell}
              className={cn(
                'h-7 text-[11px] font-medium gap-1.5 px-2 border transition-colors',
                autoSpell
                  ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/12 border-emerald-500/40 hover:bg-emerald-500/20'
                  : 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/40 hover:bg-orange-500/20 spell-manual-flash',
              )}
            >
              <span className={cn('w-2 h-2 rounded-full', autoSpell ? 'bg-emerald-500' : 'bg-orange-500')} />
              {autoSpell ? 'Auto Spell ON' : 'Auto Spell OFF'}
            </Button>
          </Tip>
          <Tip tip={autoSpell
            ? 'Auto Spell ON — Click to run full check now (Ctrl+Enter)'
            : 'Click to Spell check — this is manual mode (Ctrl+Enter)'}>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'h-7 text-xs gap-1.5 border transition-colors',
                autoSpell
                  ? 'text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15'
                  : 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/35 hover:bg-orange-500/20 spell-manual-flash',
              )}
              onClick={onCheck}
              disabled={isLoading}
            >
              <SpellCheck className={cn('h-3 w-3', isLoading && 'animate-pulse')} />
              {isLoading ? 'Checking…' : 'Spell Check'}
            </Button>
          </Tip>
          <Separator orientation="vertical" className="h-4 mx-1" />
          <VoiceInput language={language} onTranscript={onVoiceTranscript} />
          <TextToSpeechButton text={text} language={language} />
          <input ref={fileInputRef} type="file" accept=".txt,.rtf,.docx,.doc" className="hidden" onChange={handleFileSelect} />
        </div>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <div className="flex items-center gap-0.5 px-3 py-1.5 border-b border-border bg-muted/10 flex-wrap min-h-[40px]">

        {/* ── Open file ── */}
        <Tip tip="Open file (.txt .rtf .docx)">
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5 text-muted-foreground"
            onClick={() => fileInputRef.current?.click()} disabled={importing}>
            <FolderOpen className={cn('h-3.5 w-3.5', importing && 'animate-pulse')} />
            Open
          </Button>
        </Tip>
        <input ref={fileInputRef} type="file" accept=".txt,.rtf,.docx,.doc" className="hidden" onChange={handleFileSelect} />

        <Tip tip="Templates">
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5 text-muted-foreground"
            onClick={onOpenTemplates}>
            <LayoutTemplate className="h-3.5 w-3.5" />
            Templates
          </Button>
        </Tip>

        <Separator orientation="vertical" className="h-4 mx-1" />

        {/* ── Undo / Redo ── */}
        <Tip tip="Undo (Ctrl+Z)">
          <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground"
            onClick={onUndo} disabled={!canUndo}>
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
        </Tip>
        <Tip tip="Redo (Ctrl+Y)">
          <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground"
            onClick={onRedo} disabled={!canRedo}>
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
        </Tip>

        <Separator orientation="vertical" className="h-4 mx-1" />

        {/* ── Voice & Speech ── */}
        <VoiceInput language={language} onTranscript={onVoiceTranscript} />
        <TextToSpeechButton text={text} language={language} />

        <Separator orientation="vertical" className="h-4 mx-1" />

        {/* ── Content actions ── */}
        <Tip tip="Load sample text with errors">
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5 text-muted-foreground"
            onClick={() => { onTextChange(SAMPLE_TEXT); toast.info('Sample loaded'); }}>
            <BookOpen className="h-3.5 w-3.5" /> Sample
          </Button>
        </Tip>

        <Tip tip="Clear text">
          <Button variant="ghost" size="sm" className="h-7 text-muted-foreground hover:text-destructive"
            onClick={() => onTextChange('')}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </Tip>

        <Separator orientation="vertical" className="h-4 mx-1" />

        {/* ── Auto Spell Switch + Spell Check with Language ── */}
        <div className="flex items-center gap-1">
          <Tip tip={autoSpell
            ? 'Auto Spell ON — checks only changed text as you type (click to switch OFF)'
            : 'Auto Spell OFF — Manual mode (click to enable Auto Spell ON)'}>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleAutoSpell}
              className={cn(
                'h-7 text-[11px] font-medium gap-1.5 px-2 border transition-colors',
                autoSpell
                  ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/12 border-emerald-500/40 hover:bg-emerald-500/20'
                  : 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/40 hover:bg-orange-500/20 spell-manual-flash',
              )}
            >
              <span className={cn('w-2 h-2 rounded-full', autoSpell ? 'bg-emerald-500' : 'bg-orange-500')} />
              {autoSpell ? 'Auto Spell ON' : 'Auto Spell OFF'}
            </Button>
          </Tip>

          <div className="flex items-center gap-0">
            <Tip tip={autoSpell
              ? 'Auto Spell ON — Click to run full check now (Ctrl+Enter)'
              : 'Click to Spell check — this is manual mode (Ctrl+Enter)'}>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  'h-7 text-xs gap-1.5 rounded-r-none border border-r-0 transition-colors',
                  autoSpell
                    ? 'text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15'
                    : 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/35 hover:bg-orange-500/20 spell-manual-flash',
                )}
                onClick={onCheck}
                disabled={isLoading}
              >
                <SpellCheck className={cn('h-3.5 w-3.5', isLoading && 'animate-pulse')} />
                {isLoading ? 'Checking…' : 'Spell Check'}
              </Button>
            </Tip>
            <DropdownMenu>
              <Tip tip="Select language for spell checking">
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-7 text-xs gap-0.5 rounded-l-none px-1.5 border transition-colors',
                      autoSpell
                        ? 'text-emerald-700/80 dark:text-emerald-400/80 border-emerald-500/30 hover:bg-emerald-500/15'
                        : 'text-orange-600/80 dark:text-orange-400/80 bg-orange-500/10 border-orange-500/35 hover:bg-orange-500/20',
                    )}
                  >
                    <span className="text-[10px]">{String(currentLangLabel).split(' ')[0]}</span>
                    <ChevronDown className="h-2.5 w-2.5" />
                  </Button>
                </DropdownMenuTrigger>
              </Tip>
              <DropdownMenuContent align="start" className="min-w-[180px] max-h-[320px] overflow-y-auto">
                <DropdownMenuLabel className="text-[10px] text-muted-foreground">Spell Check Language</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={language} onValueChange={onLanguageChange}>
                  {SPELL_LANGS.map(l => (
                    <DropdownMenuRadioItem key={l.id} value={l.id} className="text-xs">
                      {String(l.label)}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <Tip tip="AI Paraphrase — Rewrite with AI">
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5 text-muted-foreground"
            onClick={onOpenParaphrase}>
            <Wand2 className="h-3.5 w-3.5" /> Paraphrase
          </Button>
        </Tip>

        <Separator orientation="vertical" className="h-4 mx-1" />

        {/* ── Export ── */}
        <DropdownMenu>
          <Tip tip="Export file">
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5 text-muted-foreground">
                <Download className="h-3.5 w-3.5" /> Export
              </Button>
            </DropdownMenuTrigger>
          </Tip>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => exportTXT(text)}>📄 Save as .txt</DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportDOC(text)}>📝 Save as .doc</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => exportPrint(text)}>
              <Printer className="h-3.5 w-3.5 mr-2" />Print / PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex-1" />

        {/* ── Settings ── */}
        <Tip tip="AI API Keys Manager">
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => setApiKeyOpen(true)}>
            <KeyRound className="h-3.5 w-3.5" />
          </Button>
        </Tip>

        <ApiKeySettings open={apiKeyOpen} onOpenChange={setApiKeyOpen} />
      </div>
    </TooltipProvider>
  );
}
