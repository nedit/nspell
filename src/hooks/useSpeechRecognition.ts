import { useState, useRef, useCallback, useEffect } from 'react';

const SPEECH_LANG_MAP: Record<string, string> = {
  el: 'el-GR', en: 'en-US', de: 'de-DE', fr: 'fr-FR',
  es: 'es-ES', it: 'it-IT', pt: 'pt-BR', nl: 'nl-NL',
  pl: 'pl-PL', sv: 'sv-SE', da: 'da-DK', fi: 'fi-FI',
  auto: 'el-GR',
};

export function getSpeechLang(lang: string) {
  return SPEECH_LANG_MAP[lang] || 'el-GR';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getSpeechRecognition = (): any =>
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const supported = typeof window !== 'undefined' && !!getSpeechRecognition();

  const start = useCallback((lang: string, onFinal: (text: string) => void) => {
    const SR = getSpeechRecognition();
    if (!SR) { setError('Δεν υποστηρίζεται στον browser'); return; }

    recognitionRef.current?.abort();

    const rec = new SR();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      let finalText = '';
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t;
        else interimText += t;
      }
      setInterim(interimText);
      if (finalText) { onFinal(finalText); setInterim(''); }
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onerror = (e: any) => {
      const msgs: Record<string, string> = {
        'not-allowed': 'Δεν δόθηκε άδεια μικροφώνου',
        'no-speech': 'Δεν ανιχνεύτηκε ομιλία',
        'network': 'Σφάλμα δικτύου',
      };
      setError(msgs[e.error] || `Σφάλμα: ${e.error}`);
      setIsListening(false);
    };

    rec.onend = () => { setIsListening(false); setInterim(''); };

    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
    setError(null);
    setInterim('');
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
    setInterim('');
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  return { isListening, interim, error, supported, start, stop };
}
