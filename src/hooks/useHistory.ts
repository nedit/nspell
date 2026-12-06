import { useCallback, useRef, useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';

const MAX = 100;

/**
 * Manages an undo/redo history stack for the editor text.
 * - commit()         → immediate snapshot (programmatic changes)
 * - commitDebounced  → debounced snapshot (user typing, fires after 800 ms of idle)
 * - undo() / redo()  → return the restored text (or null if at boundary)
 */
export function useHistory() {
  const stackRef = useRef<string[]>(['']);
  const cursorRef = useRef(0);

  // bump triggers a re-render so canUndo/canRedo reflect latest state
  const [, setVer] = useState(0);
  const bump = useCallback(() => setVer(v => v + 1), []);

  const commit = useCallback((text: string) => {
    const cur = cursorRef.current;
    if (stackRef.current[cur] === text) return;
    const next = stackRef.current.slice(0, cur + 1);
    next.push(text);
    if (next.length > MAX) next.shift();
    stackRef.current = next;
    cursorRef.current = next.length - 1;
    bump();
  }, [bump]);

  const commitDebounced = useDebouncedCallback(commit, 800);

  const undo = useCallback((): string | null => {
    commitDebounced.cancel();
    if (cursorRef.current <= 0) return null;
    cursorRef.current--;
    bump();
    return stackRef.current[cursorRef.current];
  }, [commitDebounced, bump]);

  const redo = useCallback((): string | null => {
    commitDebounced.cancel();
    if (cursorRef.current >= stackRef.current.length - 1) return null;
    cursorRef.current++;
    bump();
    return stackRef.current[cursorRef.current];
  }, [commitDebounced, bump]);

  return {
    commit,
    commitDebounced,
    undo,
    redo,
    canUndo: cursorRef.current > 0,
    canRedo: cursorRef.current < stackRef.current.length - 1,
  };
}
