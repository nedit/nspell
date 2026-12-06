import { useState, useCallback, useEffect } from 'react';
import { getSpeechLang } from './useSpeechRecognition';

export function useTextToSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURIRaw] = useState<string | null>(
    () => localStorage.getItem('tts-voice-uri')
  );

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Load voices (they arrive async on most browsers)
  useEffect(() => {
    if (!supported) return;
    const load = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length > 0) setVoices([...v]);
    };
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, [supported]);

  const setSelectedVoiceURI = useCallback((uri: string | null) => {
    setSelectedVoiceURIRaw(uri);
    if (uri) localStorage.setItem('tts-voice-uri', uri);
    else localStorage.removeItem('tts-voice-uri');
  }, []);

  const resolveVoice = useCallback((lang: string): SpeechSynthesisVoice | null => {
    if (selectedVoiceURI) {
      const found = voices.find(v => v.voiceURI === selectedVoiceURI);
      if (found) return found;
    }
    const exact = voices.find(v => v.lang === lang);
    if (exact) return exact;
    const prefix = lang.split('-')[0];
    return voices.find(v => v.lang.startsWith(prefix)) || voices[0] || null;
  }, [voices, selectedVoiceURI]);

  const speak = useCallback((text: string, appLang: string) => {
    if (!supported || !text.trim()) return;
    window.speechSynthesis.cancel();

    const lang = getSpeechLang(appLang);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.92;
    utterance.pitch = 1;
    utterance.volume = 1;

    const voice = resolveVoice(lang);
    if (voice) utterance.voice = voice;

    utterance.onstart  = () => { setIsSpeaking(true); setIsPaused(false); };
    utterance.onend    = () => { setIsSpeaking(false); setIsPaused(false); };
    utterance.onerror  = () => { setIsSpeaking(false); setIsPaused(false); };
    utterance.onpause  = () => setIsPaused(true);
    utterance.onresume = () => setIsPaused(false);

    window.speechSynthesis.speak(utterance);
  }, [supported, resolveVoice]);

  const pause  = useCallback(() => { window.speechSynthesis.pause();  setIsPaused(true); }, []);
  const resume = useCallback(() => { window.speechSynthesis.resume(); setIsPaused(false); }, []);
  const stop   = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false); setIsPaused(false);
  }, []);

  useEffect(() => {
    return () => { if (supported) window.speechSynthesis.cancel(); };
  }, [supported]);

  return {
    isSpeaking, isPaused, supported,
    voices, selectedVoiceURI, setSelectedVoiceURI,
    speak, pause, resume, stop,
  };
}
