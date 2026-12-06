import { useState } from 'react';
import {
  Info, Keyboard, BookOpen, Cpu, ShieldCheck, WifiOff, Sparkles,
  SpellCheck, BookType, Palette, Wand2, Volume2, Mic, FileText,
  Download, Languages, Heart, CheckCircle2, MousePointerClick, Zap,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@project/components/ui/tabs';
import { ScrollArea } from '@project/components/ui/scroll-area';
import { Badge } from '@project/components/ui/badge';
import { Button } from '@project/components/ui/button';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const HIGHLIGHT_LEGEND = [
  {
    name: 'Spelling (Ορθογραφία)',
    color: 'hsl(var(--hl-spelling-border))',
    bg: 'hsl(var(--hl-spelling))',
    desc: 'Misspelled Greek or English words verified against local dictionaries and spelling rules.',
  },
  {
    name: 'Grammar & Punctuation (Γραμματική & Στίξη)',
    color: 'hsl(var(--hl-grammar-border))',
    bg: 'hsl(var(--hl-grammar))',
    desc: 'Repeated words, spacing around punctuation, Greek final-ν, ότι/ό,τι, a/an, subject-verb agreement.',
  },
  {
    name: 'Correct (Έξυπνη Διόρθωση)',
    color: 'hsl(var(--hl-autocorrect-border))',
    bg: 'hsl(var(--hl-autocorrect))',
    desc: 'Automatic sentence capitalization, trailing/medial Greek sigma (ς/σ), CapsLock recovery, and mechanical typos.',
  },
  {
    name: 'Style & Clarity (Ύφος)',
    color: 'hsl(var(--hl-style-border))',
    bg: 'hsl(var(--hl-style))',
    desc: 'Wordy phrases, Greek pleonasms, fillers, passive voice, nearby word repetition, and long sentences.',
  },
  {
    name: 'Unverified (Μη επιβεβαιωμένο)',
    color: 'hsl(var(--hl-unverified-border))',
    bg: 'hsl(var(--hl-unverified))',
    desc: 'Rare or unknown words when offline API verification is unreachable (kept informational, not flagged as errors).',
  },
];

const SHORTCUTS = [
  { keys: ['Ctrl', 'Enter'], mac: ['⌘', 'Enter'], action: 'Run full Spell & Grammar check immediately' },
  { keys: ['Ctrl', 'Z'], mac: ['⌘', 'Z'], action: 'Undo last edit in the editor' },
  { keys: ['Ctrl', 'Y'], mac: ['⌘', 'Shift', 'Z'], action: 'Redo previously undone edit' },
  { keys: ['Esc'], mac: ['Esc'], action: 'Close active correction popup or modal' },
  { keys: ['Click'], mac: ['Click'], action: 'Click any underlined word to open instant suggestions & dictionary actions' },
  { keys: ['Enter'], mac: ['Enter'], action: 'Add word directly inside the left Dictionary input box' },
  { keys: ['Drag'], mac: ['Drag'], action: 'Drag left or right panel dividers to resize workspace sidebars' },
];

const TUTORIAL_STEPS = [
  {
    step: '01',
    title: 'Write, Open, or Load a Template',
    desc: 'Start typing directly in the editor, click Sample to test with Greek errors, open .txt / .rtf / .docx files from the toolbar, or choose a ready document from Templates.',
    icon: FileText,
  },
  {
    step: '02',
    title: 'Choose Auto Spell ON or Manual Mode',
    desc: 'Use the toolbar switch: Auto Spell ON (green) calmly checks only the paragraph you edit after you finish a word. Auto Spell OFF (orange) runs in manual mode until you click Spell Check or press Ctrl+Enter.',
    icon: Zap,
  },
  {
    step: '03',
    title: 'Filter Categories & Review Highlights',
    desc: 'Toggle spelling, grammar, style, and correct in the top header bar. Click any colored underline in the editor—or pick an item in the right Issues sidebar—to apply a suggestion, ignore a rule, or add a word to your dictionary.',
    icon: MousePointerClick,
  },
  {
    step: '04',
    title: 'Bulk Fix, Correct All & Smart Learning',
    desc: 'Use Correct All (green) to apply safe capitalization/typo/sigma fixes and track them, Fix All + Learn to resolve fixable issues at once, or Learn All to remember your preferred corrections locally.',
    icon: CheckCircle2,
  },
  {
    step: '05',
    title: 'Voice, Speech, Paraphrase & Export',
    desc: 'Dictate hands-free via Microphone, listen back with Text-to-Speech voice picker, rewrite selected text with Paraphrase, translate via the left panel, and export to .txt, .doc, or Print/PDF.',
    icon: Volume2,
  },
];

export default function InfoDialog({ open, onOpenChange }: Props) {
  const [tab, setTab] = useState<'info' | 'shortcuts' | 'tutorial' | 'tech'>('info');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="left-0 top-0 translate-x-0 translate-y-0 w-screen max-w-none h-[100dvh] max-h-[100dvh] sm:rounded-none border-0 flex flex-col p-0 gap-0 bg-background">
        {/* Top Header */}
        <DialogHeader className="px-6 sm:px-10 pt-5 pb-4 border-b border-border bg-card/80 backdrop-blur-sm shrink-0 space-y-2 text-left">
          <div className="flex items-center justify-between pr-8">
            <DialogTitle className="flex items-center gap-2.5 text-xl font-bold">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm">
                <Sparkles className="h-4 w-4 text-primary-foreground" />
              </div>
              <span>
                <span className="text-[hsl(25,95%,53%)]">GR</span>
                <span className="text-[hsl(217,91%,60%)]">magazin Office</span>
                <span className="text-muted-foreground font-normal text-sm ml-2">· Info &amp; Help Center</span>
              </span>
            </DialogTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary" className="gap-1 font-normal"><ShieldCheck className="h-3 w-3 text-emerald-500" /> Privacy-First</Badge>
            <Badge variant="secondary" className="gap-1 font-normal"><WifiOff className="h-3 w-3 text-blue-500" /> Local-First Engine</Badge>
            <Badge variant="secondary" className="gap-1 font-normal">🇬🇷 Greek &amp; 🇬🇧 English</Badge>
            <Badge variant="secondary" className="gap-1 font-normal">100% Free</Badge>
          </div>
        </DialogHeader>

        {/* Tabs Navigation */}
        <Tabs
          value={tab}
          onValueChange={v => setTab(v as typeof tab)}
          className="flex-1 flex flex-col min-h-0"
        >
          <div className="px-6 sm:px-10 border-b border-border bg-muted/20 shrink-0">
            <TabsList className="bg-transparent p-0 h-auto gap-6">
              <TabsTrigger
                value="info"
                className="px-0 py-3 text-sm gap-2 data-[state=active]:bg-transparent data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
              >
                <Info className="h-4 w-4" /> Info
              </TabsTrigger>
              <TabsTrigger
                value="shortcuts"
                className="px-0 py-3 text-sm gap-2 data-[state=active]:bg-transparent data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
              >
                <Keyboard className="h-4 w-4" /> Shortcuts
              </TabsTrigger>
              <TabsTrigger
                value="tutorial"
                className="px-0 py-3 text-sm gap-2 data-[state=active]:bg-transparent data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
              >
                <BookOpen className="h-4 w-4" /> Tutorial
              </TabsTrigger>
              <TabsTrigger
                value="tech"
                className="px-0 py-3 text-sm gap-2 data-[state=active]:bg-transparent data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
              >
                <Cpu className="h-4 w-4" /> Tech Info
              </TabsTrigger>
            </TabsList>
          </div>

          <ScrollArea className="flex-1 min-h-0">
            <div className="max-w-5xl mx-auto px-6 sm:px-10 py-8">
              {/* ── INFO TAB ── */}
              <TabsContent value="info" className="m-0 space-y-8">
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold">About GRmagazin Office</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    GRmagazin Office is a fast, privacy-first Greek and English writing assistant designed for clean drafting,
                    real-time or manual spell checking, grammar &amp; style refinement, voice dictation, and instant document export.
                    Your documents and personal dictionary stay directly on your device.
                  </p>
                </section>

                <section className="space-y-3">
                  <h3 className="text-base font-semibold">Highlight Color Guide</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {HIGHLIGHT_LEGEND.map(item => (
                      <div key={item.name} className="rounded-xl border border-border bg-card p-4 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block w-3.5 h-3.5 rounded-sm border"
                            style={{ backgroundColor: item.bg, borderColor: item.color }}
                          />
                          <span className="text-sm font-semibold" style={{ color: item.color }}>{item.name}</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="space-y-3">
                  <h3 className="text-base font-semibold">Core Tools Included</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { icon: SpellCheck, title: 'Smart Spell', desc: 'Local Greek & UK English dictionaries' },
                      { icon: BookType, title: 'Grammar', desc: 'Bilingual syntax & punctuation checks' },
                      { icon: Palette, title: 'Style', desc: 'Pleonasms, fillers & repetition alerts' },
                      { icon: Wand2, title: 'Correct', desc: 'Capitalization, σ/ς & typo fixes' },
                      { icon: Mic, title: 'Voice Input', desc: 'Live speech-to-text dictation' },
                      { icon: Volume2, title: 'Read Aloud', desc: 'Multi-voice Text-to-Speech playback' },
                      { icon: Languages, title: 'Translate', desc: 'Quick bilingual text translation' },
                      { icon: Download, title: 'Export', desc: 'Save as .txt, .doc, or Print / PDF' },
                    ].map(({ icon: Icon, title, desc }) => (
                      <div key={title} className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1">
                        <Icon className="h-4 w-4 text-primary" />
                        <p className="text-xs font-semibold">{title}</p>
                        <p className="text-[11px] text-muted-foreground leading-snug">{desc}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </TabsContent>

              {/* ── SHORTCUTS TAB ── */}
              <TabsContent value="shortcuts" className="m-0 space-y-6">
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold">Keyboard Shortcuts &amp; Quick Actions</h2>
                  <p className="text-sm text-muted-foreground">
                    Speed up editing and checking with built-in keyboard shortcuts and mouse interactions.
                  </p>
                </div>

                <div className="rounded-xl border border-border overflow-hidden bg-card">
                  <div className="divide-y divide-border">
                    {SHORTCUTS.map((s, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3.5 hover:bg-muted/30 transition-colors">
                        <span className="text-sm text-foreground">{s.action}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1">
                            {s.keys.map((k, ki) => (
                              <span key={ki} className="flex items-center gap-1">
                                <kbd className="px-2 py-0.5 text-xs font-mono font-semibold rounded border border-border bg-muted text-foreground shadow-sm">
                                  {k}
                                </kbd>
                                {ki < s.keys.length - 1 && <span className="text-xs text-muted-foreground">+</span>}
                              </span>
                            ))}
                          </div>
                          {s.mac.join('') !== s.keys.join('') && (
                            <span className="text-[11px] text-muted-foreground font-mono">
                              ({s.mac.join('+')})
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>

              {/* ── TUTORIAL TAB ── */}
              <TabsContent value="tutorial" className="m-0 space-y-6">
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold">Quick Start Tutorial</h2>
                  <p className="text-sm text-muted-foreground">
                    Follow these five steps to get the fastest and cleanest proofreading workflow.
                  </p>
                </div>

                <div className="space-y-3">
                  {TUTORIAL_STEPS.map(({ step, title, desc, icon: Icon }) => (
                    <div key={step} className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-mono font-bold text-sm shrink-0">
                        {step}
                      </div>
                      <div className="space-y-1 flex-1">
                        <h3 className="text-sm font-semibold flex items-center gap-2">
                          <Icon className="h-4 w-4 text-primary" />
                          {title}
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              {/* ── TECH INFO TAB ── */}
              <TabsContent value="tech" className="m-0 space-y-6">
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold">Technical Architecture &amp; Privacy</h2>
                  <p className="text-sm text-muted-foreground">
                    Built for speed, deterministic cursor alignment, and minimal external requests.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                    <h3 className="text-sm font-semibold">1. Two-Phase Hybrid Checking</h3>
                    <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4 leading-relaxed">
                      <li><strong>Phase 1 (100% Local):</strong> Checks personal dictionary, technical glossary, 24-letter Greek lexicon (~826K words), 26-letter UK English lexicon (~167K words), and precompiled bilingual rules.</li>
                      <li><strong>Phase 2 (Targeted API Fallback):</strong> Only locally unknown tokens are batched to LanguageTool; verified words are cached locally so repeat checks require zero API calls.</li>
                    </ul>
                  </div>

                  <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                    <h3 className="text-sm font-semibold">2. Incremental Paragraph Caching &amp; Calm Timers</h3>
                    <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4 leading-relaxed">
                      <li><strong>Paragraph Diff Cache:</strong> Unchanged paragraphs are served instantly without re-checking.</li>
                      <li><strong>Adaptive Typing Timers:</strong> Calm debounce waits until you finish a word (~550ms) or pause mid-word (~1250ms), shifting highlight offsets in real time.</li>
                      <li><strong>Zero Layout Shift:</strong> Highlight overlay matches exact textarea font metrics, stable scrollbars, and disabled ligatures.</li>
                    </ul>
                  </div>

                  <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                    <h3 className="text-sm font-semibold">3. Local Storage &amp; Data Sovereignty</h3>
                    <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4 leading-relaxed">
                      <li>Drafts, personal words, learned corrections, custom templates, and category toggles persist in your browser&apos;s <code className="px-1 py-0.5 rounded bg-muted">localStorage</code>.</li>
                      <li>Backup &amp; Restore lets you export or import a portable JSON snapshot at any time.</li>
                      <li>Left-panel <strong>Spell Debug</strong> logs every local and API phase transparently.</li>
                    </ul>
                  </div>

                  <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                    <h3 className="text-sm font-semibold">4. Stack &amp; Browser APIs</h3>
                    <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4 leading-relaxed">
                      <li>React 18 + TypeScript + Vite + Tailwind CSS + Radix UI primitives.</li>
                      <li>Web Speech API for Voice Dictation &amp; local/online Text-to-Speech synthesis.</li>
                      <li>Client-side TXT / RTF / DOC / DOCX import &amp; TXT / DOC / Print-PDF export.</li>
                    </ul>
                  </div>
                </div>
              </TabsContent>
            </div>
          </ScrollArea>
        </Tabs>

        {/* Bottom Footer Bar */}
        <div className="px-6 sm:px-10 py-3 border-t border-border bg-card/80 flex items-center justify-between shrink-0 gap-3 flex-wrap">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <a
              href="https://grmagazin.blogspot.com/p/privacy-policy-terms-of-use.html"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary underline underline-offset-2"
            >
              Privacy Policy &amp; Terms of Use
            </a>
            <span>·</span>
            <a
              href="https://grmagazin.blogspot.com/p/donate.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400 hover:underline underline-offset-2"
            >
              <Heart className="h-3 w-3 fill-current" /> Support this App
            </a>
          </div>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
