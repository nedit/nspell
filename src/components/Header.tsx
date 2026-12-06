import { useState } from 'react';
import { Sparkles, ShieldCheck, WifiOff, PanelLeftClose, PanelLeftOpen, Focus, Info, SpellCheck, BookType, Palette, Wand2 } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@project/components/ui/tooltip';
import ThemeToggle from './ThemeToggle';
import InfoDialog from './InfoDialog';
import { cn } from '@project/components/lib/utils';

type CategoryToggles = { spelling: boolean; grammar: boolean; style: boolean; autocorrect: boolean };

interface Props {
  issueCount: number;
  leftCollapsed: boolean;
  onToggleLeft: () => void;
  focusMode: boolean;
  onToggleFocus: () => void;
  isDark: boolean;
  toggleTheme: () => void;
  categoryToggles: CategoryToggles;
  onToggleCategory: (cat: keyof CategoryToggles) => void;
}

export default function Header({
  issueCount, leftCollapsed, onToggleLeft,
  focusMode, onToggleFocus,
  isDark, toggleTheme,
  categoryToggles, onToggleCategory,
}: Props) {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <TooltipProvider>
      <header className={cn(
        'flex items-center gap-2 px-4 shrink-0 transition-all duration-300',
        focusMode ? 'py-2 border-b border-transparent' : 'py-2.5 border-b border-border bg-card/95 backdrop-blur-sm'
      )}>

        {/* ── Panel toggle ── */}
        {!focusMode && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground shrink-0" onClick={onToggleLeft}>
                {leftCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{leftCollapsed ? 'Άνοιγμα πλαϊνής μπάρας' : 'Κλείσιμο πλαϊνής μπάρας'}</TooltipContent>
          </Tooltip>
        )}

        {/* ── Logo + Title ── */}
        <div className="flex items-center gap-2">
          <div className={cn(
            'rounded-lg flex items-center justify-center shadow-sm transition-all',
            focusMode ? 'w-6 h-6 bg-primary/80' : 'w-7 h-7 bg-primary'
          )}>
            <Sparkles className={cn('text-primary-foreground', focusMode ? 'h-3 w-3' : 'h-3.5 w-3.5')} />
          </div>
          <div className="leading-tight">
            <h1 className="leading-none">
              <a
                href="https://grmagazin.blogspot.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity"
              >
                <span className="font-bold text-[hsl(25,95%,53%)]">GR</span><span className="font-bold text-[hsl(217,91%,60%)]">magazin Office</span>
              </a>
            </h1>
            {!focusMode && (
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">
                Free Grammar &amp; Spell Checker
              </p>
            )}
          </div>
        </div>

        {/* ── Badges ── */}
        {!focusMode && (
          <div className="hidden md:flex items-center gap-1.5 ml-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <a
                  href="https://grmagazin.blogspot.com/p/privacy-policy-terms-of-use.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                >
                  <ShieldCheck className="h-2.5 w-2.5" />privacy-first
                </a>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-xs text-xs leading-relaxed whitespace-normal text-center">
                ⚖️🛡️ Read the Terms of Use, Privacy Policy and compliance with international legislation on Fair Use and digital security in detail. Here the rules are clear, the technology is local and the future is space-ready! 🚀🛰️💼 👇 See the official Legal Shield of our platform here: Privacy Policy
              </TooltipContent>
            </Tooltip>
            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full">
              <WifiOff className="h-2.5 w-2.5" />offline
            </span>
            <span className="text-[10px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full">δωρεάν</span>
          </div>
        )}

        <div className="flex-1" />

        {/* Category toggles */}
        {!focusMode && (
          <div className="hidden md:flex items-center gap-3 bg-muted/40 rounded-full px-3 py-1">
            {([
              { key: 'spelling' as const, label: 'spelling', icon: SpellCheck, color: 'hsl(var(--hl-spelling-border))', trackClass: 'bg-primary' },
              { key: 'grammar' as const, label: 'grammar', icon: BookType, color: 'hsl(var(--hl-grammar-border))', trackClass: 'bg-primary' },
              { key: 'style' as const, label: 'style', icon: Palette, color: 'hsl(var(--hl-style-border))', trackClass: 'bg-primary' },
              { key: 'autocorrect' as const, label: 'correct', icon: Wand2, color: 'hsl(var(--hl-autocorrect-border))', trackClass: 'bg-emerald-500' },
            ]).map(({ key, label, color, trackClass }) => (
              <Tooltip key={key}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => onToggleCategory(key)}
                    className="flex items-center gap-1.5 text-xs font-medium transition-colors select-none"
                    style={{ color: categoryToggles?.[key] ? color : 'hsl(var(--muted-foreground) / 0.4)' }}
                  >
                    <span>{label}</span>
                    <div
                      className={cn(
                        'relative w-8 h-[18px] rounded-full transition-colors duration-200 cursor-pointer',
                        categoryToggles?.[key] ? trackClass : 'bg-muted-foreground/25'
                      )}
                    >
                      <div
                        className={cn(
                          'absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white shadow-sm transition-transform duration-200',
                          categoryToggles?.[key] ? 'translate-x-[16px]' : 'translate-x-[2px]'
                        )}
                      />
                    </div>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  {key === 'autocorrect'
                    ? (categoryToggles?.[key] ? 'Disable smart correct (green highlights)' : 'Enable smart correct (capitalization, spacing, typos)')
                    : (categoryToggles?.[key] ? `Disable ${label} checking` : `Enable ${label} checking`)}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        )}

        {/* Issue pill */}
        {issueCount > 0 && !focusMode && (
          <span className="text-xs bg-muted/60 text-muted-foreground px-2.5 py-0.5 rounded-full font-medium">
            <span className="font-bold text-foreground">{issueCount}</span> θέμ{issueCount === 1 ? 'α' : 'ατα'}
          </span>
        )}

        {/* Focus mode toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={focusMode ? 'default' : 'ghost'}
              size="sm"
              onClick={onToggleFocus}
              className={cn('h-7 gap-1.5 text-xs transition-all', focusMode ? 'shadow-md' : 'text-muted-foreground')}
            >
              <Focus className="h-3.5 w-3.5" />
              {focusMode ? 'Έξοδος Ζεν' : 'Ζεν'}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{focusMode ? 'Επιστροφή στην κανονική προβολή' : 'Λειτουργία εστίασης — χωρίς αποσπάσεις'}</TooltipContent>
        </Tooltip>

        {/* ── Info & Help modal button (icon only) ── */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={() => setInfoOpen(true)}
              aria-label="Info & Help"
            >
              <Info className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Info &amp; Help</TooltipContent>
        </Tooltip>

        {/* ── Dark / Light toggle ── */}
        <ThemeToggle isDark={isDark} toggle={toggleTheme} />
      </header>

      <InfoDialog open={infoOpen} onOpenChange={setInfoOpen} />

      {/* Gradient accent line */}
      {!focusMode && <div className="h-px shrink-0 bg-gradient-to-r from-transparent via-primary/20 to-transparent" />}
    </TooltipProvider>
  );
}
