import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Wand2, Copy, Check, RefreshCw, PanelRightClose, Replace, 
  FileText, MousePointerClick, FileType, Zap, Sparkles, KeyRound, 
  Eye, EyeOff, ExternalLink, AlertTriangle, ShieldCheck, ArrowRight,
  SlidersHorizontal, CheckCircle2, X
} from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Badge } from '@project/components/ui/badge';
import { Input } from '@project/components/ui/input';
import { ScrollArea } from '@project/components/ui/scroll-area';
import { cn } from '@project/components/lib/utils';
import { internalParaphrase, INTERNAL_PRESETS, type InternalPreset } from '@/lib/internal-paraphrase';
import { paraphrase, getStoredApiKey, setStoredApiKey, validateKey, type ParaphraseRequest } from '@/lib/ai';
import ApiKeySettings from './ApiKeySettings';
import { toast } from 'sonner';

/** Read current selection range from the editor textarea */
function getEditorSelection(): { start: number; end: number; text: string } | null {
  const textarea = document.querySelector('.editor-textarea') as HTMLTextAreaElement | null;
  if (!textarea) return null;
  const { selectionStart, selectionEnd, value } = textarea;
  if (selectionStart === selectionEnd) return null;
  return { start: selectionStart, end: selectionEnd, text: value.substring(selectionStart, selectionEnd) };
}

interface Props {
  text: string;
  initialSelection: { start: number; end: number; text: string } | null;
  onReplaceRange: (start: number, end: number, newText: string) => void;
  onReplaceAll: (text: string) => void;
  onCollapse: () => void;
}

const AI_PRESETS = [
  { id: 'improve', label: '🌟 Βελτίωση & Καθαρότητα', desc: 'Βελτίωση ύφους, σαφήνειας και ροής' },
  { id: 'professional', label: '💼 Επαγγελματικό', desc: 'Επίσημο επιχειρηματικό ύφος' },
  { id: 'casual', label: '😊 Φιλικό & Καθημερινό', desc: 'Ζεστό, φυσικό και προσιτό λεξιλόγιο' },
  { id: 'academic', label: '🎓 Ακαδημαϊκό', desc: 'Αυστηρό, τεκμηριωμένο ύφος' },
  { id: 'shorten', label: '✂️ Συντόμευση', desc: 'Συμπύκνωση με διατήρηση νοήματος' },
  { id: 'expand', label: '📝 Ανάπτυξη', desc: 'Περισσότερες λεπτομέρειες & ανάλυση' },
  { id: 'grammar', label: '⚡ Διόρθωση & Ροή', desc: 'Διόρθωση γραμματικής & ορθογραφίας' },
  { id: 'translate', label: '🌐 Μετάφραση EL ↔ EN', desc: 'Αμφίδρομη μετάφραση με φυσικότητα' },
];

export default function ParaphrasePanel({ text, initialSelection, onReplaceRange, onReplaceAll, onCollapse }: Props) {
  // Engine: 'gemini' | 'offline'
  const [engine, setEngine] = useState<'gemini' | 'offline'>('gemini');
  
  // Gemini settings
  const [geminiKey, setGeminiKey] = useState<string>(() => getStoredApiKey('gemini') || '');
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);
  const [keyDraft, setKeyDraft] = useState<string>('');
  const [showKeySecret, setShowKeySecret] = useState<boolean>(false);
  const [savingKey, setSavingKey] = useState<boolean>(false);
  const [selectedModel, setSelectedModel] = useState<string>(() => {
    const saved = localStorage.getItem('gragazin-gemini-model');
    return !saved || saved === 'gemini-1.5-flash' ? 'gemini-2.5-flash' : saved;
  });
  const [customInstruction, setCustomInstruction] = useState<string>('');
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState<boolean>(false);

  // Paraphrase state
  const [preset, setPreset] = useState<string>('improve');
  const [result, setResult] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Scope
  const [scope, setScope] = useState<'selection' | 'document'>(initialSelection ? 'selection' : 'document');
  const [selection, setSelection] = useState(initialSelection);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialSelection) {
      setSelection(initialSelection);
      setScope('selection');
    }
  }, [initialSelection]);

  // Keep geminiKey in sync with localStorage
  useEffect(() => {
    const k = getStoredApiKey('gemini') || '';
    setGeminiKey(k);
    if (!k && engine === 'gemini') {
      setShowKeyInput(true);
    }
  }, [engine]);

  // Abort in-flight AI request on unmount
  useEffect(() => () => { abortControllerRef.current?.abort(); }, []);

  const inputText = scope === 'selection' && selection ? selection.text : text;
  const hasValidSelection = scope === 'selection' && selection && selection.text.length > 0;

  const handleRefreshSelection = useCallback(() => {
    const sel = getEditorSelection();
    if (sel) {
      setSelection(sel);
      setScope('selection');
      toast.success(`Επιλογή ανανεώθηκε (${sel.text.length} χαρακτήρες)`);
    } else {
      setSelection(null);
      setScope('document');
      toast.info('Δεν υπάρχει επιλεγμένο κείμενο — επιλέχθηκε όλο το έγγραφο');
    }
  }, []);

  const handleSaveGeminiKey = async () => {
    const clean = keyDraft.trim();
    if (!clean) {
      toast.error('Παρακαλώ εισάγετε ένα έγκυρο κλειδί Gemini API');
      return;
    }
    setSavingKey(true);
    try {
      setStoredApiKey('gemini', clean);
      setGeminiKey(clean);
      const test = await validateKey('gemini');
      if (test.valid) {
        toast.success('✅ Το Gemini API key αποθηκεύτηκε και επικυρώθηκε επιτυχώς!');
        setShowKeyInput(false);
        setKeyDraft('');
      } else {
        toast.warning(`⚠️ Το κλειδί αποθηκεύτηκε αλλά η δοκιμή απάντησε: ${test.error || 'Σφάλμα'}`);
        setShowKeyInput(false);
      }
    } catch (err: any) {
      toast.error(err.message || 'Σφάλμα αποθήκευσης κλειδιού');
    } finally {
      setSavingKey(false);
    }
  };

  const handleCancelGenerate = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    toast.info('Η διαδικασία ακυρώθηκε');
  };

  const handleGenerate = useCallback(async () => {
    let activeSel = selection;
    let activeScope = scope;
    if (scope === 'selection') {
      const freshSel = getEditorSelection();
      if (freshSel) {
        activeSel = freshSel;
        setSelection(freshSel);
      } else if (!selection) {
        activeScope = 'document';
        setScope('document');
      }
    }

    const targetText = activeScope === 'selection' && activeSel ? activeSel.text : text;
    if (!targetText.trim()) {
      toast.error('Δεν υπάρχει κείμενο για παράφραση');
      return;
    }

    setErrorMsg(null);

    // 100% Offline Mode
    if (engine === 'offline') {
      try {
        const offlinePreset = (INTERNAL_PRESETS.find(p => p.id === preset)?.id || 'improve') as InternalPreset;
        const res = internalParaphrase(targetText, offlinePreset);
        setResult(res);
        toast.success('✨ Ολοκληρώθηκε 100% τοπικά (Offline)');
      } catch (err: any) {
        setErrorMsg(err.message || 'Σφάλμα τοπικής παράφρασης');
      }
      return;
    }

    // Gemini AI Mode
    if (!geminiKey) {
      setShowKeyInput(true);
      toast.info('Παρακαλώ εισάγετε πρώτα το δωρεάν Gemini API key σας');
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // Detect target language for translate preset
      const isGreek = /[\u0370-\u03FF\u1F00-\u1FFF]/.test(targetText);
      const targetLang = isGreek ? 'en' : 'el';

      const req: ParaphraseRequest = {
        text: targetText,
        preset,
        providerId: 'gemini',
        modelId: selectedModel,
        targetLang: preset === 'translate' ? targetLang : undefined,
        customInstruction: customInstruction.trim() || undefined,
        signal: controller.signal,
        autoFallback: true,
      };

      const aiResult = await paraphrase(req);
      setResult(aiResult);
      toast.success('⚡ Gemini AI: Παράφραση ολοκληρώθηκε!');
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message === 'Aborted') return;
      console.error('Gemini Paraphrase Error:', err);
      const msg = err.message || 'Σφάλμα κατά την επικοινωνία με το Gemini AI.';
      setErrorMsg(msg);
      toast.error(`Σφάλμα: ${msg}`);
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [scope, selection, text, engine, geminiKey, preset, selectedModel, customInstruction]);

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    toast.success('Αντιγράφηκε στο πρόχειρο');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReplaceSelection = () => {
    if (!selection) return;
    onReplaceRange(selection.start, selection.end, result);
    setSelection({ start: selection.start, end: selection.start + result.length, text: result });
    toast.success('Η επιλογή αντικαταστάθηκε');
  };

  const handleReplaceDocument = () => {
    onReplaceAll(result);
    setSelection(null);
    setScope('document');
    toast.success('Το έγγραφο αντικαταστάθηκε πλήρως');
  };

  // Stats calculation
  const inputWords = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;
  const resultWords = result.trim() ? result.trim().split(/\s+/).length : 0;
  const wordDiff = resultWords - inputWords;
  const charDiff = result.length - inputText.length;
  const wordPct = inputWords > 0 ? Math.round(((resultWords - inputWords) / inputWords) * 100) : 0;

  return (
    <div className="flex flex-col h-full bg-card select-none">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            {engine === 'gemini' ? <Sparkles className="h-4 w-4 text-violet-500 animate-pulse" /> : <Wand2 className="h-4 w-4 text-primary" />}
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-1.5 leading-none">
              <span>{engine === 'gemini' ? 'Gemini AI Assistant' : 'Paraphrase'}</span>
              {engine === 'gemini' && (
                <span className="text-[9px] bg-violet-500/15 text-violet-600 dark:text-violet-400 font-semibold px-1.5 py-0.5 rounded-full border border-violet-500/20">
                  AI 2.5
                </span>
              )}
            </h2>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {scope === 'selection' && selection
                ? `Επιλογή (${selection.text.length} χαρακτήρες)`
                : `Όλο το έγγραφο (${text.length} χαρακτήρες)`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={() => setApiKeyModalOpen(true)}
            title="Διαχείριση API Keys"
          >
            <KeyRound className="h-3.5 w-3.5" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7 text-muted-foreground hover:text-foreground" 
            onClick={onCollapse}
            title="Κλείσιμο πάνελ"
          >
            <PanelRightClose className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="px-3.5 py-3 space-y-3.5">
          {/* Engine Selector Tabs */}
          <div className="grid grid-cols-2 p-1 bg-muted/50 rounded-xl border border-border/80">
            <button
              onClick={() => { setEngine('gemini'); setErrorMsg(null); }}
              className={cn(
                'flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-all',
                engine === 'gemini'
                  ? 'bg-card text-foreground shadow-sm font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-500" />
              <span>Gemini AI</span>
            </button>
            <button
              onClick={() => { setEngine('offline'); setErrorMsg(null); }}
              className={cn(
                'flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-all',
                engine === 'offline'
                  ? 'bg-card text-foreground shadow-sm font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Zap className="h-3.5 w-3.5 text-emerald-500" />
              <span>100% Offline</span>
            </button>
          </div>

          {/* Gemini API Key Box (when gemini selected) */}
          {engine === 'gemini' && (
            <div>
              {!geminiKey || showKeyInput ? (
                <div className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <KeyRound className="h-3.5 w-3.5 text-violet-500" />
                      <span>Gemini API Key</span>
                    </span>
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-0.5"
                    >
                      <span>Δωρεάν κλειδί</span>
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Το κλειδί αποθηκεύεται <strong>αποκλειστικά τοπικά</strong> στον browser σας (localStorage).
                  </p>
                  <div className="relative">
                    <Input
                      type={showKeySecret ? 'text' : 'password'}
                      placeholder="Επικολλήστε το Gemini API key (AIza...)"
                      value={keyDraft}
                      onChange={(e) => setKeyDraft(e.target.value)}
                      className="h-8 text-xs pr-8 bg-background"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKeySecret(!showKeySecret)}
                      className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
                    >
                      {showKeySecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    {geminiKey && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-[11px] px-2 text-muted-foreground"
                        onClick={() => setShowKeyInput(false)}
                      >
                        Ακύρωση
                      </Button>
                    )}
                    <Button
                      size="sm"
                      className="h-7 text-xs bg-violet-600 hover:bg-violet-700 text-white ml-auto"
                      onClick={handleSaveGeminiKey}
                      disabled={savingKey || !keyDraft.trim()}
                    >
                      {savingKey ? 'Έλεγχος...' : 'Αποθήκευση & Σύνδεση'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between p-2 rounded-xl border border-border bg-muted/20 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                    <span className="text-[11px] font-medium text-foreground truncate">
                      Gemini Key Συνδεδεμένο
                    </span>
                    <Badge variant="outline" className="text-[9px] h-4 px-1 border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                      Ενεργό
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => { setKeyDraft(geminiKey); setShowKeyInput(true); }}
                      className="text-[10px] text-muted-foreground hover:text-foreground underline px-1"
                    >
                      Αλλαγή
                    </button>
                  </div>
                </div>
              )}

              {/* Gemini Model Selector */}
              {geminiKey && !showKeyInput && (
                <div className="mt-2 flex items-center justify-between text-xs px-1">
                  <span className="text-[11px] text-muted-foreground">Μοντέλο AI:</span>
                  <select
                    value={selectedModel}
                    onChange={(e) => {
                      setSelectedModel(e.target.value);
                      localStorage.setItem('gragazin-gemini-model', e.target.value);
                    }}
                    className="text-[11px] bg-muted/40 border border-border rounded-md px-2 py-1 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="gemini-2.5-flash">Gemini 2.5 Flash (Προτεινόμενο)</option>
                    <option value="gemini-2.5-flash-lite">Gemini 2.5 Flash-Lite (Γρήγορο)</option>
                    <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                    <option value="gemini-2.5-pro">Gemini 2.5 Pro</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Offline Engine Info */}
          {engine === 'offline' && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-2.5 text-xs text-foreground">
              <p className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 text-[11px] mb-0.5">
                <Zap className="h-3.5 w-3.5" /> 100% Τοπική & Ιδιωτική Επεξεργασία
              </p>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                Χωρίς χρήση API ή διαδικτύου. Συνώνυμα, αφαίρεση περιττών λέξεων &amp; προσαρμογή τόνου σε πραγματικό χρόνο.
              </p>
            </div>
          )}

          {/* Scope Selector */}
          <div>
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
              Πεδίο Εφαρμογής
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => { setScope('selection'); handleRefreshSelection(); }}
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-2 rounded-xl border transition-all text-xs',
                  scope === 'selection' && selection
                    ? 'border-primary bg-primary/10 text-primary font-semibold'
                    : 'border-border bg-card hover:bg-muted/50 text-foreground'
                )}
              >
                <MousePointerClick className="h-3.5 w-3.5 shrink-0" />
                <div className="text-left min-w-0">
                  <span className="block text-[11px] leading-tight">Επιλογή</span>
                  <span className="block text-[9px] text-muted-foreground truncate">
                    {selection ? `${selection.text.length} χαρακτήρες` : 'Επιλέξτε κείμενο'}
                  </span>
                </div>
              </button>
              <button
                onClick={() => setScope('document')}
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-2 rounded-xl border transition-all text-xs',
                  scope === 'document'
                    ? 'border-primary bg-primary/10 text-primary font-semibold'
                    : 'border-border bg-card hover:bg-muted/50 text-foreground'
                )}
              >
                <FileType className="h-3.5 w-3.5 shrink-0" />
                <div className="text-left min-w-0">
                  <span className="block text-[11px] leading-tight">Όλο το Έγγραφο</span>
                  <span className="block text-[9px] text-muted-foreground truncate">
                    {text.length} χαρακτήρες
                  </span>
                </div>
              </button>
            </div>
            {scope === 'selection' && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full h-6 text-[10px] text-muted-foreground mt-1 gap-1"
                onClick={handleRefreshSelection}
              >
                <RefreshCw className="h-2.5 w-2.5" /> Ανανέωση επιλογής από τον κειμενογράφο
              </Button>
            )}
          </div>

          {/* Selection preview */}
          {scope === 'selection' && selection && (
            <div className="rounded-xl border border-border bg-muted/20 p-2 text-[11px] text-muted-foreground leading-relaxed max-h-[55px] overflow-hidden relative">
              <span className="line-clamp-2">{selection.text}</span>
            </div>
          )}

          {/* Preset Modes */}
          <div>
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
              {engine === 'gemini' ? 'Στιλ Παράφρασης AI' : 'Τοπικά Στιλ'}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(engine === 'gemini' ? AI_PRESETS : INTERNAL_PRESETS).map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPreset(p.id)}
                  className={cn(
                    'text-left px-2.5 py-2 rounded-xl border transition-all text-xs',
                    preset === p.id
                      ? 'border-primary bg-primary/10 text-primary font-semibold shadow-xs'
                      : 'border-border bg-card hover:bg-muted/50 text-foreground'
                  )}
                >
                  <span className="block text-[11px] leading-tight font-medium">{p.label}</span>
                  <span className="block text-[9px] text-muted-foreground mt-0.5 line-clamp-1">{p.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Instruction (Gemini AI only) */}
          {engine === 'gemini' && (
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
                Ειδική Οδηγία (Προαιρετικό)
              </label>
              <Input
                placeholder="π.χ. γράψε σε 3 κουκκίδες, κάνε το πιο πειστικό..."
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value)}
                className="h-8 text-xs bg-background"
              />
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="p-2.5 rounded-xl border border-destructive/40 bg-destructive/10 text-xs text-destructive flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[11px]">{errorMsg}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-6 text-[10px] px-2"
                    onClick={() => { setEngine('offline'); setErrorMsg(null); }}
                  >
                    Χρήση 100% Offline Μηχανής
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Action Generate Button */}
          <div className="space-y-1.5">
            <Button
              className="w-full h-9 text-xs font-semibold gap-2 shadow-sm"
              onClick={handleGenerate}
              disabled={loading || !inputText.trim()}
            >
              {loading ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Επεξεργασία με {engine === 'gemini' ? 'Gemini AI' : 'Offline Engine'}...</span>
                </>
              ) : (
                <>
                  {engine === 'gemini' ? <Sparkles className="h-3.5 w-3.5" /> : <Wand2 className="h-3.5 w-3.5" />}
                  <span>
                    Εκτέλεση Παράφρασης ({scope === 'selection' && selection ? 'Επιλογής' : 'Εγγράφου'})
                  </span>
                </>
              )}
            </Button>

            {loading && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full h-6 text-[10px] text-muted-foreground"
                onClick={handleCancelGenerate}
              >
                Ακύρωση
              </Button>
            )}
          </div>

          {/* Result Box */}
          {result && (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <label className="text-[11px] font-semibold text-foreground">Αποτέλεσμα</label>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <span>{resultWords} λέξεις ({result.length} χαρ.)</span>
                  {inputWords > 0 && (
                    <span className={cn(
                      'px-1.5 py-0.2 rounded font-medium text-[9px]',
                      wordDiff < 0 ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                    )}>
                      {wordDiff > 0 ? `+${wordDiff}` : wordDiff} ({wordPct > 0 ? `+${wordPct}%` : `${wordPct}%`})
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-3 text-xs text-foreground leading-relaxed whitespace-pre-wrap max-h-[260px] overflow-y-auto font-normal">
                {result}
              </div>

              {/* Action buttons */}
              <div className="grid grid-cols-2 gap-1.5">
                {hasValidSelection && (
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={handleReplaceSelection}>
                    <Replace className="h-3.5 w-3.5 text-primary" /> Αντικατάσταση Επιλογής
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  size="sm" 
                  className={cn("h-8 text-xs gap-1.5", !hasValidSelection && "col-span-2")} 
                  onClick={handleReplaceDocument}
                >
                  <FileText className="h-3.5 w-3.5 text-primary" /> Αντικατάσταση {hasValidSelection ? 'Όλου' : 'Εγγράφου'}
                </Button>
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={handleCopy}>
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Αντιγράφηκε' : 'Αντιγραφή'}
                </Button>
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={handleGenerate}>
                  <RefreshCw className="h-3.5 w-3.5" /> Νέα Δοκιμή
                </Button>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Full API Key Management Modal */}
      <ApiKeySettings
        open={apiKeyModalOpen}
        onOpenChange={(open) => {
          setApiKeyModalOpen(open);
          if (!open) {
            const latest = getStoredApiKey('gemini') || '';
            setGeminiKey(latest);
            if (latest) setShowKeyInput(false);
          }
        }}
      />
    </div>
  );
}
