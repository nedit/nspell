import { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { BookOpen, Languages, Trash2, Plus, X, PanelLeftClose, Download, Upload, Save, RotateCcw, Search } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { ScrollArea } from '@project/components/ui/scroll-area';
import { Separator } from '@project/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@project/components/ui/alert-dialog';
import { dictionary } from '@/lib/dictionary';
import { clearCache } from '@/lib/languagetool';
import { downloadBackup, restoreBackup } from '@/lib/backup';
import { LANGUAGES } from '@/types';
import { toast } from 'sonner';
import SpellDebugPanel from '@/components/SpellDebugPanel';

interface Props {
  language: string;
  onLanguageChange: (l: string) => void;
  onTranslate: (to: string) => void;
  translating: boolean;
  onCollapse: () => void;
}

export default function LeftPanel({ language, onLanguageChange, onTranslate, translating, onCollapse }: Props) {
  const [words, setWords] = useState(() => dictionary.getWords());
  const [newWord, setNewWord] = useState('');
  const [search, setSearch] = useState('');
  const [targetLang, setTargetLang] = useState('en');
  const importRef = useRef<HTMLInputElement>(null);

  const filteredWords = useMemo(() => {
    if (!search.trim()) return words;
    const q = search.toLowerCase();
    return words.filter(w => w.includes(q));
  }, [words, search]);

  const refreshWords = useCallback(() => setWords(dictionary.getWords()), []);

  useEffect(() => {
    refreshWords();
    return dictionary.subscribe(refreshWords);
  }, [refreshWords]);

  const addWord = () => {
    const w = newWord.trim();
    if (!w) return;
    dictionary.addWord(w);
    clearCache();
    setNewWord('');
    toast.success(`«${w}» added to dictionary`);
  };

  const removeWord = (w: string) => {
    dictionary.removeWord(w);
    clearCache();
  };

  const handleExport = () => {
    const s = downloadBackup();
    toast.success('💾 Backup αρχείο κατέβηκε', {
      description: `${s.words} λέξεις · ${s.corrections} διορθώσεις · ${s.techWords} τεχνικοί όροι · ${s.templates} templates · ${s.ignoredRules} εξαιρέσεις`,
    });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const text = await file.text();
      const { added, total } = restoreBackup(text);
      refreshWords();
      toast.success('♻️ Restore ολοκληρώθηκε', {
        description: `+${added.words} λέξεις, +${added.corrections} διορθώσεις, +${added.techWords} τεχνικοί όροι, +${added.templates} templates. Σύνολο: ${total.words} λέξεις.`,
      });
    } catch {
      toast.error('Invalid dictionary file');
    }
  };

  const handleBackup = () => {
    dictionary.createBackup();
    toast.success(`Backup created (${words.length} words)`);
  };

  const handleRestore = () => {
    const result = dictionary.restoreBackup();
    if (result) {
      clearCache();
      refreshWords();
      toast.success(`Restored ${result.restored} words from backup`);
    } else {
      toast.error('No backup found');
    }
  };

  const backupInfo = dictionary.getBackupInfo();

  return (
    <div className="flex flex-col h-full bg-card text-sm">
      {/* Panel header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border shrink-0">
        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Tools</span>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-foreground" onClick={onCollapse}>
          <PanelLeftClose className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Translation */}
      <div className="p-3 border-b border-border shrink-0">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
          <Languages className="h-3 w-3" /> Translation
        </p>
        <Select value={targetLang} onValueChange={setTargetLang}>
          <SelectTrigger className="h-8 text-xs mb-2"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(LANGUAGES).filter(([k]) => k !== 'auto').map(([k, v]) => (
              <SelectItem key={k} value={k}>{String(v)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" className="w-full h-7 text-xs" disabled={translating}
          onClick={() => onTranslate(targetLang)}>
          {translating ? 'Translating…' : 'Translate text'}
        </Button>
      </div>

      {/* Dictionary */}
      <div className="flex-1 flex flex-col min-h-0 p-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
          <BookOpen className="h-3 w-3" /> Dictionary ({words.length})
        </p>

        {/* Add word */}
        <div className="flex gap-1.5 mb-2">
          <Input value={newWord} onChange={e => setNewWord(e.target.value)} placeholder="New word…"
            className="h-7 text-xs flex-1" onKeyDown={e => e.key === 'Enter' && addWord()} />
          <Button size="icon" className="h-7 w-7 shrink-0" onClick={addWord}><Plus className="h-3 w-3" /></Button>
        </div>

        {/* Search */}
        <div className="relative mb-2">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground pointer-events-none" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search words…"
            className="h-7 text-xs pl-7" />
        </div>

        {/* Import/Export/Backup */}
        <div className="flex flex-wrap gap-1 mb-2">
          <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1 flex-1" onClick={handleExport}>
            <Download className="h-2.5 w-2.5" /> Backup file
          </Button>
          <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1 flex-1" onClick={() => importRef.current?.click()}>
            <Upload className="h-2.5 w-2.5" /> Restore file
          </Button>
          <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
          <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1 flex-1" onClick={handleBackup}>
            <Save className="h-2.5 w-2.5" /> Snapshot
          </Button>
          {dictionary.hasBackup() && (
            <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1 flex-1" onClick={handleRestore}>
              <RotateCcw className="h-2.5 w-2.5" /> Undo to snapshot
            </Button>
          )}
        </div>

        {backupInfo && (
          <p className="text-[9px] text-muted-foreground/60 mb-1.5">
            Backup: {backupInfo.wordCount} words ({new Date(backupInfo.date).toLocaleDateString()})
          </p>
        )}

        {/* Word list */}
        <ScrollArea className="flex-1">
          <div className="space-y-0.5 pr-1">
            {filteredWords.length === 0
              ? <p className="text-xs text-muted-foreground text-center py-4">{search ? 'No matches' : 'No words yet'}</p>
              : filteredWords.map(w => (
                <div key={w} className="flex items-center justify-between group rounded px-2 py-1 hover:bg-muted">
                  <span className="text-xs font-mono">{w}</span>
                  <Button variant="ghost" size="icon" className="h-5 w-5 opacity-0 group-hover:opacity-100"
                    onClick={() => removeWord(w)}><X className="h-3 w-3" /></Button>
                </div>
              ))}
          </div>
        </ScrollArea>

        {words.length > 0 && (
          <>
            <Separator className="my-2" />
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-destructive h-7">
                  <Trash2 className="h-3 w-3 mr-1" /> Clear dictionary ({words.length})
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear dictionary?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove all {words.length} words. Consider exporting or creating a backup first.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => { dictionary.reset(); clearCache(); refreshWords(); toast.info('Dictionary cleared'); }}>
                    Clear All
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </div>

      <SpellDebugPanel />
    </div>
  );
}
