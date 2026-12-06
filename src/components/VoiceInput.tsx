import { useEffect, useState } from 'react';
import { Mic, Square, AlertCircle } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@project/components/ui/tooltip';
import { useSpeechRecognition, getSpeechLang } from '@/hooks/useSpeechRecognition';
import { cn } from '@project/components/lib/utils';

interface Props {
  language: string;
  onTranscript: (text: string) => void;
}

export default function VoiceInput({ language, onTranscript }: Props) {
  const { isListening, interim, error, supported, start, stop } = useSpeechRecognition();
  const [seconds, setSeconds] = useState(0);
  const lang = getSpeechLang(language);

  // Timer while recording
  useEffect(() => {
    if (!isListening) { setSeconds(0); return; }
    const id = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [isListening]);

  if (!supported) return null;

  const toggle = () => {
    if (isListening) { stop(); }
    else { start(lang, onTranscript); }
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="relative">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={isListening ? 'destructive' : 'ghost'}
            size="sm"
            onClick={toggle}
            className={cn(
              'h-7 text-xs gap-1.5 transition-all',
              isListening
                ? 'text-destructive-foreground pr-2.5'
                : 'text-muted-foreground',
            )}
          >
            {isListening ? (
              <>
                {/* Pulsing dot */}
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive-foreground opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive-foreground" />
                </span>
                <span className="font-mono tabular-nums">{fmt(seconds)}</span>
                <Square className="h-3 w-3" />
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" />
                Φωνή
              </>
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          {isListening
            ? 'Κλικ για παύση — μιλάτε ελεύθερα'
            : `Εγγραφή φωνής · ${lang}`}
        </TooltipContent>
      </Tooltip>

      {/* Interim transcript bubble */}
      {interim && (
        <div className="absolute top-full left-0 mt-1.5 z-50 max-w-64 bg-card border border-border rounded-xl px-3 py-2 shadow-xl">
          <p className="text-xs text-muted-foreground italic leading-relaxed truncate">{interim}…</p>
        </div>
      )}

      {/* Error bubble */}
      {error && !isListening && (
        <div className="absolute top-full left-0 mt-1.5 z-50 flex items-center gap-1.5 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-2.5 py-1.5 shadow-lg whitespace-nowrap">
          <AlertCircle className="h-3 w-3 flex-shrink-0" />
          <span className="text-xs">{error}</span>
        </div>
      )}
    </div>
  );
}
