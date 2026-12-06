import { useState, useMemo, useEffect } from 'react';
import { FileText, Plus, Trash2, X, FolderOpen, Save } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { ScrollArea } from '@project/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@project/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@project/components/ui/alert-dialog';
import { Badge } from '@project/components/ui/badge';
import {
  getBuiltinTemplates, CATEGORIES, getUserTemplates, saveUserTemplate, deleteUserTemplate,
  type Template, type TemplateCategory, type TemplateLang,
} from '@/lib/templates';
import { cn } from '@project/components/lib/utils';
import { toast } from 'sonner';

// ── Category labels (Greek) ─────────────────────────────────────────────────

const CAT_LABELS: Record<string, string> = {
  All: 'Όλα', Letter: 'Επιστολή', Report: 'Αναφορά', Finance: 'Οικονομικά',
  Meeting: 'Συνάντηση', Business: 'Επιχείρηση', Academic: 'Ακαδημαϊκά',
  Personal: 'Προσωπικά', Creative: 'Δημιουργικά', Legal: 'Νομικά',
};

const CAT_STYLE: Record<string, string> = {
  Letter: 'bg-sky-100 dark:bg-sky-900/40 border-sky-200 dark:border-sky-800',
  Report: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800',
  Finance: 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800',
  Meeting: 'bg-violet-50 dark:bg-violet-900/30 border-violet-200 dark:border-violet-800',
  Business: 'bg-orange-50 dark:bg-orange-900/30 border-orange-200 dark:border-orange-800',
  Academic: 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800',
  Personal: 'bg-pink-50 dark:bg-pink-900/30 border-pink-200 dark:border-pink-800',
  Creative: 'bg-fuchsia-50 dark:bg-fuchsia-900/30 border-fuchsia-200 dark:border-fuchsia-800',
  Legal: 'bg-teal-50 dark:bg-teal-900/30 border-teal-200 dark:border-teal-800',
};

// ── Template Card ────────────────────────────────────────────────────────────

function TemplateCard({ template, onUse, onDelete }: {
  template: Template;
  onUse: (t: Template) => void;
  onDelete?: (id: string) => void;
}) {
  return (
    <div
      onClick={() => onUse(template)}
      className={cn(
        'group relative rounded-xl border cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5',
        CAT_STYLE[template.category] ?? 'bg-muted/30 border-border'
      )}
    >
      <div className="px-4 pt-4 pb-3 h-28 overflow-hidden">
        <pre className="text-[9px] leading-tight text-muted-foreground font-mono whitespace-pre-wrap opacity-60">
          {template.preview}
        </pre>
      </div>
      <div className="px-4 pb-3 border-t border-border/30 pt-2">
        <p className="text-xs font-semibold text-foreground truncate">{template.name}</p>
        <Badge variant="secondary" className="text-[9px] px-1.5 h-4 mt-1">
          {CAT_LABELS[template.category] || template.category}
        </Badge>
      </div>
      {template.isUser && onDelete && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              onClick={e => e.stopPropagation()}
              className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-destructive/80 text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="h-3 w-3" />
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent onClick={e => e.stopPropagation()}>
            <AlertDialogHeader>
              <AlertDialogTitle>Διαγραφή προτύπου;</AlertDialogTitle>
              <AlertDialogDescription>
                Το «{template.name}» θα διαγραφεί μόνιμα από τα αποθηκευμένα σας πρότυπα.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Ακύρωση</AlertDialogCancel>
              <AlertDialogAction onClick={() => onDelete(template.id)}>Διαγραφή</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

// ── Save Template Form ───────────────────────────────────────────────────────

function SaveForm({ text, onSaved }: { text: string; onSaved: () => void }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<TemplateCategory>('Personal');

  const handleSave = () => {
    if (!name.trim()) { toast.error('Δώστε όνομα στο πρότυπο'); return; }
    if (!text.trim()) { toast.error('Δεν υπάρχει κείμενο για αποθήκευση'); return; }
    saveUserTemplate(name.trim(), category, text);
    toast.success(`💾 «${name.trim()}» αποθηκεύτηκε`);
    setName('');
    onSaved();
  };

  return (
    <div className="flex items-end gap-2 p-4 bg-muted/30 rounded-xl border border-border">
      <div className="flex-1 space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">Όνομα προτύπου</label>
        <Input
          value={name} onChange={e => setName(e.target.value)}
          placeholder="π.χ. Η αναφορά μου"
          className="h-8 text-xs"
          onKeyDown={e => e.key === 'Enter' && handleSave()}
        />
      </div>
      <div className="w-36 space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">Κατηγορία</label>
        <Select value={category} onValueChange={v => setCategory(v as TemplateCategory)}>
          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {CATEGORIES.filter(c => c !== 'All').map(c => (
              <SelectItem key={c} value={c}>{CAT_LABELS[c] || c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={handleSave}>
        <Save className="h-3 w-3" /> Αποθήκευση
      </Button>
    </div>
  );
}

// ── Main Dialog ──────────────────────────────────────────────────────────────

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUseTemplate: (content: string) => void;
  currentText: string;
}

const TEMPLATE_LANG_KEY = 'gragazin-template-lang';

export default function TemplatesDialog({ open, onOpenChange, onUseTemplate, currentText }: Props) {
  const [activeTab, setActiveTab] = useState<'templates' | 'my' | 'backup'>('templates');
  const [filter, setFilter] = useState<TemplateCategory>('All');
  const [userTemplates, setUserTemplates] = useState<Template[]>(() => getUserTemplates());
  const [search, setSearch] = useState('');
  const [templateLang, setTemplateLang] = useState<TemplateLang>(() => {
    return (localStorage.getItem(TEMPLATE_LANG_KEY) as TemplateLang) || 'el';
  });

  const handleLangChange = (lang: TemplateLang) => {
    setTemplateLang(lang);
    localStorage.setItem(TEMPLATE_LANG_KEY, lang);
  };

  const refreshUser = () => setUserTemplates(getUserTemplates());

  useEffect(() => {
    if (open) refreshUser();
  }, [open]);

  const allTemplates = useMemo(() => {
    const source = activeTab === 'my' ? userTemplates : getBuiltinTemplates(templateLang);
    let result = source;
    if (filter !== 'All') result = result.filter(t => t.category === filter);
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(t => t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
    }
    return result;
  }, [activeTab, filter, search, userTemplates, templateLang]);

  const handleUse = (t: Template) => {
    onUseTemplate(t.content);
    onOpenChange(false);
    toast.success(`📝 «${t.name}» φορτώθηκε`);
  };

  const handleDelete = (id: string) => {
    deleteUserTemplate(id);
    refreshUser();
    toast.success('🗑️ Το πρότυπο διαγράφηκε');
  };

  const handleExportBackup = () => {
    const data = JSON.stringify(userTemplates, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'protipa-backup.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('📦 Αντίγραφο εξήχθη');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const reader = new FileReader();
    reader.onload = evt => {
      try {
        const imported = JSON.parse(evt.target?.result as string) as Array<Partial<Template>>;
        if (!Array.isArray(imported)) throw new Error('Invalid');
        let added = 0;
        imported.forEach(t => {
          if (t && typeof t.name === 'string' && t.name.trim() && typeof t.content === 'string') {
            const cat = (typeof t.category === 'string' && CATEGORIES.includes(t.category as TemplateCategory))
              ? (t.category as TemplateCategory)
              : 'Personal';
            saveUserTemplate(t.name.trim(), cat, t.content);
            added++;
          }
        });
        refreshUser();
        toast.success(`📥 ${added} πρότυπα εισήχθησαν`);
      } catch {
        toast.error('Μη έγκυρο αρχείο');
      }
    };
    reader.readAsText(file);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-3 border-b border-border space-y-2">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <FileText className="h-5 w-5" />
            📄 Πρότυπα Εγγράφων
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Επιλέξτε πρότυπο — τα δεδομένα σας παραμένουν τοπικά
          </p>

          <div className="flex flex-wrap gap-2 text-[10px]">
            <span className="text-emerald-600 dark:text-emerald-400">✅ 100% Δωρεάν</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-orange-600 dark:text-orange-400">🔒 Χωρίς σύνδεση</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-red-600 dark:text-red-400">🚫 Χωρίς αποστολή αρχείων</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-blue-600 dark:text-blue-400">🌐 Λειτουργεί εκτός σύνδεσης</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-violet-600 dark:text-violet-400">💾 Όλα στη συσκευή σας</span>
          </div>
        </DialogHeader>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={v => { setActiveTab(v as typeof activeTab); setFilter('All'); setSearch(''); }}>
          <div className="px-6 pt-3 border-b border-border">
            <TabsList className="bg-transparent p-0 h-auto gap-4">
              <TabsTrigger value="templates" className="px-0 py-2 text-sm data-[state=active]:bg-transparent data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">
                ΠΡΟΤΥΠΑ
              </TabsTrigger>
              <TabsTrigger value="my" className="px-0 py-2 text-sm data-[state=active]:bg-transparent data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">
                Τα Δικά Μου ({userTemplates.length})
              </TabsTrigger>
              <TabsTrigger value="backup" className="px-0 py-2 text-sm data-[state=active]:bg-transparent data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">
                Αντίγραφα Ασφαλείας
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Category pills + search */}
          {(activeTab === 'templates' || activeTab === 'my') && (
            <div className="px-6 py-3 flex items-center gap-2 flex-wrap">
              {CATEGORIES.map(c => (
                <button
                  key={c}
                  onClick={() => setFilter(c)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-medium transition-colors',
                    filter === c
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/60 text-muted-foreground hover:bg-muted'
                  )}
                >
                  {CAT_LABELS[c] || c}
                </button>
              ))}
              <div className="flex-1" />
              {activeTab === 'templates' && (
                <Select value={templateLang} onValueChange={v => handleLangChange(v as TemplateLang)}>
                  <SelectTrigger className="h-7 w-28 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="el">🇬🇷 Ελληνικά</SelectItem>
                    <SelectItem value="en">🇬🇧 English</SelectItem>
                  </SelectContent>
                </Select>
              )}
              <Input
                placeholder="Αναζήτηση…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-7 w-40 text-xs"
              />
            </div>
          )}

          {/* Templates grid */}
          <TabsContent value="templates" className="m-0 flex-1 min-h-0">
            <ScrollArea className="h-[440px]">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 px-6 pb-6">
                {allTemplates.map(t => (
                  <TemplateCard key={t.id} template={t} onUse={handleUse} />
                ))}
                {allTemplates.length === 0 && (
                  <div className="col-span-full text-center py-12 text-sm text-muted-foreground">
                    Δεν βρέθηκαν πρότυπα
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* My Templates */}
          <TabsContent value="my" className="m-0 flex-1 min-h-0 flex flex-col">
            <div className="px-6 pt-2 pb-3">
              <SaveForm text={currentText} onSaved={refreshUser} />
            </div>
            <ScrollArea className="flex-1 h-[340px]">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 px-6 pb-6">
                {allTemplates.map(t => (
                  <TemplateCard key={t.id} template={t} onUse={handleUse} onDelete={handleDelete} />
                ))}
                {allTemplates.length === 0 && (
                  <div className="col-span-full text-center py-12 text-muted-foreground">
                    <p className="text-sm mb-1">Δεν έχετε αποθηκευμένα πρότυπα</p>
                    <p className="text-xs">Γράψτε κείμενο και αποθηκεύστε το ως πρότυπο</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Backup & Restore */}
          <TabsContent value="backup" className="m-0 flex-1">
            <div className="p-6 space-y-4">
              <div className="rounded-xl border border-border p-4 space-y-3">
                <h3 className="text-sm font-semibold">📦 Εξαγωγή Αντιγράφου</h3>
                <p className="text-xs text-muted-foreground">
                  Κατεβάστε όλα τα αποθηκευμένα πρότυπά σας ως αρχείο JSON.
                </p>
                <Button size="sm" variant="outline" className="gap-1.5 text-xs"
                  onClick={handleExportBackup} disabled={userTemplates.length === 0}>
                  <FolderOpen className="h-3.5 w-3.5" />
                  Εξαγωγή ({userTemplates.length} πρότυπα)
                </Button>
              </div>

              <div className="rounded-xl border border-border p-4 space-y-3">
                <h3 className="text-sm font-semibold">📥 Εισαγωγή Αντιγράφου</h3>
                <p className="text-xs text-muted-foreground">
                  Επαναφέρετε πρότυπα από αρχείο JSON που είχατε εξαγάγει.
                </p>
                <Button size="sm" variant="outline" className="gap-1.5 text-xs" asChild>
                  <label className="cursor-pointer">
                    <Plus className="h-3.5 w-3.5" />
                    Εισαγωγή από αρχείο
                    <input type="file" accept=".json" className="hidden" onChange={handleImportBackup} />
                  </label>
                </Button>
              </div>

              <div className="rounded-xl border border-destructive/30 p-4 space-y-3">
                <h3 className="text-sm font-semibold text-destructive">🗑️ Διαγραφή Όλων</h3>
                <p className="text-xs text-muted-foreground">
                  Διαγράψτε όλα τα αποθηκευμένα πρότυπα. Τα ενσωματωμένα πρότυπα δεν επηρεάζονται.
                </p>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="destructive" className="gap-1.5 text-xs" disabled={userTemplates.length === 0}>
                      <Trash2 className="h-3.5 w-3.5" />
                      Διαγραφή Όλων ({userTemplates.length})
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Διαγραφή όλων;</AlertDialogTitle>
                      <AlertDialogDescription>
                        Αυτό θα διαγράψει μόνιμα {userTemplates.length} πρότυπα. Σκεφτείτε να κάνετε αντίγραφο ασφαλείας πρώτα.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Ακύρωση</AlertDialogCancel>
                      <AlertDialogAction onClick={() => {
                        userTemplates.forEach(t => deleteUserTemplate(t.id));
                        refreshUser();
                        toast.success('Όλα τα πρότυπα διαγράφηκαν');
                      }}>Διαγραφή</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Bottom bar */}
        <div className="px-6 py-3 border-t border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => {
              onUseTemplate('');
              onOpenChange(false);
            }}>
              <Plus className="h-3.5 w-3.5" />
              Κενό Έγγραφο
            </Button>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" asChild>
              <label className="cursor-pointer">
                <FolderOpen className="h-3.5 w-3.5" />
                Άνοιγμα Αρχείου
                <input type="file" accept=".txt,.rtf,.docx,.doc" className="hidden" onChange={async e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  e.target.value = '';
                  try {
                    const { importFile } = await import('@/lib/export');
                    const content = await importFile(file);
                    onUseTemplate(content);
                    onOpenChange(false);
                    toast.success(`📂 ${file.name} φορτώθηκε`);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Σφάλμα ανάγνωσης αρχείου');
                  }
                }} />
              </label>
            </Button>
          </div>
          <Button variant="ghost" size="sm" className="text-xs" onClick={() => onOpenChange(false)}>
            Κλείσιμο
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
