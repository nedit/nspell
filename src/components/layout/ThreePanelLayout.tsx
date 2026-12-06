import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PanelLeftOpen, PanelRightOpen } from 'lucide-react';

interface Props {
  left: React.ReactNode;
  center: React.ReactNode;
  right: React.ReactNode;
  leftCollapsed?: boolean;
  rightCollapsed?: boolean;
  onToggleLeft?: () => void;
  onToggleRight?: () => void;
  focusMode?: boolean;
}

/**
 * @param reversed  true for the right panel — dragging LEFT grows it, dragging RIGHT shrinks it
 */
function useDrag(initial: number, min: number, max: number, reversed = false) {
  const [width, setWidth] = useState(initial);
  const startRef = useRef({ x: 0, w: 0 });
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => { cleanupRef.current?.(); }, []);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    cleanupRef.current?.();
    startRef.current = { x: e.clientX, w: width };
    const onMove = (me: MouseEvent) => {
      const delta = me.clientX - startRef.current.x;
      setWidth(Math.max(min, Math.min(max, startRef.current.w + (reversed ? -delta : delta))));
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      cleanupRef.current = null;
    };
    cleanupRef.current = onUp;
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [width, min, max, reversed]);

  return { width, onMouseDown };
}

function CollapsedStrip({ side, label, onClick }: {
  side: 'left' | 'right';
  label: string;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`h-full flex flex-col items-center justify-start pt-3 gap-2 bg-card cursor-pointer hover:bg-muted transition-colors group ${
        side === 'left' ? 'border-r border-border' : 'border-l border-border'
      }`}
    >
      <div className="text-muted-foreground group-hover:text-primary transition-colors">
        {side === 'left'
          ? <PanelLeftOpen className="h-3.5 w-3.5" />
          : <PanelRightOpen className="h-3.5 w-3.5" />}
      </div>
      <span
        className="text-[10px] font-semibold text-muted-foreground group-hover:text-foreground tracking-widest transition-colors select-none"
        style={{ writingMode: 'vertical-rl', transform: side === 'left' ? 'rotate(180deg)' : 'none' }}
      >
        {label}
      </span>
    </div>
  );
}

/** Drag handle — wider hit area with a centred visual line */
function DragHandle({ onMouseDown }: { onMouseDown: (e: React.MouseEvent) => void }) {
  return (
    <div
      onMouseDown={onMouseDown}
      className="flex-shrink-0 w-[9px] flex items-stretch justify-center cursor-col-resize group select-none"
    >
      {/* Visual line, thickens on hover */}
      <div className="w-px bg-border group-hover:w-[3px] group-hover:bg-primary/50 transition-all duration-150 rounded-full" />
    </div>
  );
}

export default function ThreePanelLayout({
  left, center, right,
  leftCollapsed, rightCollapsed,
  onToggleLeft, onToggleRight,
  focusMode,
}: Props) {
  const leftDrag  = useDrag(224, 160, 380, false);   // normal: drag right = wider
  const rightDrag = useDrag(292, 200, 440, true);    // reversed: drag left = wider

  if (focusMode) {
    return (
      <div className="flex flex-1 min-h-0 overflow-hidden bg-background justify-center">
        <div className="w-full max-w-2xl flex flex-col">{center}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">

      {/* ── Left panel ── */}
      <AnimatePresence initial={false}>
        {!leftCollapsed ? (
          <motion.div
            key="left-open"
            initial={{ width: 0, opacity: 0 }} animate={{ width: leftDrag.width, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
            className="flex-shrink-0 overflow-hidden border-r border-border"
          >
            <div style={{ width: leftDrag.width }} className="h-full">{left}</div>
          </motion.div>
        ) : (
          <motion.div
            key="left-collapsed"
            initial={{ width: 0, opacity: 0 }} animate={{ width: 32, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
            className="flex-shrink-0 overflow-hidden"
          >
            <CollapsedStrip side="left" label="ΕΡΓΑΛΕΙΑ" onClick={onToggleLeft ?? (() => {})} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Left drag handle */}
      {!leftCollapsed && <DragHandle onMouseDown={leftDrag.onMouseDown} />}

      {/* ── Center ── */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">{center}</div>

      {/* Right drag handle */}
      {!rightCollapsed && <DragHandle onMouseDown={rightDrag.onMouseDown} />}

      {/* ── Right panel ── */}
      <AnimatePresence initial={false}>
        {!rightCollapsed ? (
          <motion.div
            key="right-open"
            initial={{ width: 0, opacity: 0 }} animate={{ width: rightDrag.width, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
            className="flex-shrink-0 border-l border-border overflow-hidden"
          >
            <div style={{ width: rightDrag.width }} className="h-full">{right}</div>
          </motion.div>
        ) : (
          <motion.div
            key="right-collapsed"
            initial={{ width: 0, opacity: 0 }} animate={{ width: 32, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
            className="flex-shrink-0 overflow-hidden"
          >
            <CollapsedStrip side="right" label="ΘΕΜΑΤΑ" onClick={onToggleRight ?? (() => {})} />
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
