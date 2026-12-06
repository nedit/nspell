import { useState, useEffect, useRef } from 'react';
import { useDebouncedCallback } from 'use-debounce';

const DRAFT_KEY = 'lexical-edition-draft';

interface Draft { text: string; ts: number }

export function useAutoSave(text: string) {
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const hadContentRef = useRef(false);

  const doSave = useDebouncedCallback((val: string) => {
    if (!val.trim()) {
      if (hadContentRef.current) {
        localStorage.removeItem(DRAFT_KEY);
        setSavedAt(null);
        setIsDirty(false);
      }
      return;
    }
    const draft: Draft = { text: val, ts: Date.now() };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    setSavedAt(new Date());
    setIsDirty(false);
  }, 1800);

  useEffect(() => {
    if (text.trim()) {
      hadContentRef.current = true;
      setIsDirty(prev => (prev ? prev : true));
      doSave(text);
    } else if (hadContentRef.current) {
      setIsDirty(prev => (prev ? prev : true));
      doSave(text);
    }
  }, [text]); // eslint-disable-line

  function loadDraft(): string | null {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) { const d: Draft = JSON.parse(raw); return d.text || null; }
    } catch {}
    return null;
  }

  function clearDraft() {
    doSave.cancel();
    localStorage.removeItem(DRAFT_KEY);
    setSavedAt(null); setIsDirty(false);
  }

  return { savedAt, isDirty, loadDraft, clearDraft };
}
