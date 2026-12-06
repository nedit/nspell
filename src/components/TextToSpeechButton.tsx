import { useState } from 'react';
import {
  Volume2, Pause, Play, Square, VolumeX,
  ChevronDown, HardDrive, Wifi, Check, Search, Mic,
} from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@project/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@project/components/ui/popover';
import { Input } from '@project/components/ui/input';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { getSpeechLang } from '@/hooks/useSpeechRecognition';
import { cn } from '@project/components/lib/utils';

// ── Voice Picker Popover ─────────────────────────────────────────────────────

interface VoicePickerProps {
  voices: SpeechSynthesisVoice[];
  selectedVoiceURI: string | null;
  onSelect: (uri: string | null) => void;
}

function VoicePicker({ voices, selectedVoiceURI, onSelect }: VoicePickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = voices.filter(v =>
    !search ||
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    v.lang.toLowerCase().includes(search.toLowerCase())
  );

  // Group by language prefix for display order (keep insertion order otherwise)
  const selectedVoice = voices.find(v => v.voiceURI === selectedVoiceURI);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            'h-7 px-1 text-muted-foreground hover:text-foreground gap-0.5 transition-colors',
            open && 'text-foreground bg-muted'
          )}
          title={selectedVoice ? `Φωνή: ${selectedVoice.name}` : 'Επιλογή φωνής'}
        >
          <Mic className="h-3 w-3" />
          <ChevronDown className="h-2.5 w-2.5" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-80 p-0 shadow-xl" align="start" sideOffset={6}>
        {/* Header */}
        <div className="px-3 pt-3 pb-2 border-b border-border">
          <p className="text-xs font-semibold mb-2 text-foreground">🔊 Επιλογή φωνής</p>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Αναζήτηση φωνής ή γλώσσας…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-7 pl-8 text-xs"
              autoFocus
            />
          </div>
        </div>

        {/* Voice list */}
        <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">

          {/* Auto option */}
          <VoiceRow
            label="Αυτόματη επιλογή"
            sublabel="Βέλτιστη φωνή για τη γλώσσα"
            emoji="🤖"
            isLocal={null}
            isSelected={!selectedVoiceURI}
            onClick={() => { onSelect(null); setOpen(false); }}
          />

          <div className="h-px bg-border my-1" />

          {filtered.length === 0 && (
            <p className="text-[11px] text-muted-foreground text-center py-6">
              Δεν βρέθηκαν φωνές
            </p>
          )}

          {filtered.map(voice => (
            <VoiceRow
              key={voice.voiceURI}
              label={voice.name}
              sublabel={voice.lang}
              langCode={voice.lang.split('-')[0].toUpperCase()}
              isLocal={voice.localService}
              isSelected={voice.voiceURI === selectedVoiceURI}
              onClick={() => { onSelect(voice.voiceURI); setOpen(false); }}
            />
          ))}
        </div>

        {/* Footer */}
        <div className="px-3 py-2 border-t border-border flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">
            {voices.length} φωνές διαθέσιμες
          </span>
          <span className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1"><HardDrive className="h-2.5 w-2.5" /> Τοπική</span>
            <span className="flex items-center gap-1"><Wifi className="h-2.5 w-2.5" /> Online</span>
          </span>
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface VoiceRowProps {
  label: string;
  sublabel: string;
  emoji?: string;
  langCode?: string;
  isLocal: boolean | null;
  isSelected: boolean;
  onClick: () => void;
}

function VoiceRow({ label, sublabel, emoji, langCode, isLocal, isSelected, onClick }: VoiceRowProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors text-xs',
        'hover:bg-muted',
        isSelected && 'bg-primary/10 text-primary'
      )}
    >
      {/* Language badge or emoji */}
      <span className={cn(
        'shrink-0 flex items-center justify-center rounded text-[10px] font-mono font-semibold',
        emoji ? 'text-base w-6' : 'w-7 h-5 bg-muted border border-border text-muted-foreground'
      )}>
        {emoji ?? langCode}
      </span>

      {/* Name + lang */}
      <div className="flex-1 min-w-0">
        <div className="truncate font-medium leading-tight">{label}</div>
        <div className="text-[10px] text-muted-foreground leading-tight">{sublabel}</div>
      </div>

      {/* Icons */}
      <div className="flex items-center gap-1 shrink-0">
        {isLocal === true && <HardDrive className="h-2.5 w-2.5 text-muted-foreground" />}
        {isLocal === false && <Wifi className="h-2.5 w-2.5 text-muted-foreground" />}
        {isSelected && <Check className="h-3.5 w-3.5" />}
      </div>
    </button>
  );
}

// ── Main Button ──────────────────────────────────────────────────────────────

interface Props {
  text: string;
  language: string;
}

export default function TextToSpeechButton({ text, language }: Props) {
  const {
    isSpeaking, isPaused, supported,
    voices, selectedVoiceURI, setSelectedVoiceURI,
    speak, pause, resume, stop,
  } = useTextToSpeech();

  const lang = getSpeechLang(language);
  const hasText = !!text.trim();

  if (!supported) return null;

  if (isSpeaking) {
    return (
      <div className="flex items-center gap-0.5">
        <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 border border-primary/20">
          {!isPaused && (
            <span className="flex gap-px items-end h-3.5">
              {[0, 1, 2, 3].map(i => (
                <span
                  key={i}
                  className="w-0.5 bg-primary rounded-full"
                  style={{
                    height: `${40 + Math.sin(i * 1.2) * 30}%`,
                    animationName: 'tts-wave',
                    animationDuration: `${0.6 + i * 0.1}s`,
                    animationIterationCount: 'infinite',
                    animationTimingFunction: 'ease-in-out',
                    animationDelay: `${i * 0.1}s`,
                  }}
                />
              ))}
            </span>
          )}
          {isPaused && <VolumeX className="h-3 w-3 text-primary" />}
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost" size="sm"
              className={cn('h-7 text-xs gap-1', isPaused ? 'text-primary' : 'text-muted-foreground')}
              onClick={isPaused ? resume : pause}
            >
              {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              {isPaused ? 'Συνέχεια' : 'Παύση'}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{isPaused ? 'Συνέχεια ανάγνωσης' : 'Παύση'}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={stop}>
              <Square className="h-3 w-3" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Διακοπή ανάγνωσης</TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost" size="sm"
            className="h-7 text-xs gap-1.5 text-muted-foreground pr-1.5"
            onClick={() => speak(text, language)}
            disabled={!hasText}
          >
            <Volume2 className="h-3.5 w-3.5" />
            Ανάγνωση
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          {hasText ? `Text-to-Speech · ${lang}` : 'Γράψτε κείμενο πρώτα'}
        </TooltipContent>
      </Tooltip>

      {/* Thin divider + voice picker */}
      <div className="w-px h-4 bg-border mx-0.5" />
      <VoicePicker
        voices={voices}
        selectedVoiceURI={selectedVoiceURI}
        onSelect={setSelectedVoiceURI}
      />
    </div>
  );
}
