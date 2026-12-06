import { forwardRef, useMemo } from 'react';
import type { Issue } from '@/types';

interface Props {
  text: string;
  issues: Issue[];
  selectedId: string | null;
}

function buildNodes(text: string, issues: Issue[], selectedId: string | null): React.ReactNode[] {
  if (!issues.length) return [text];
  const nodes: React.ReactNode[] = [];
  let cur = 0;
  for (let i = 0; i < issues.length; i++) {
    const issue = issues[i];
    if (issue.end <= cur || issue.start >= text.length) continue;
    const start = Math.max(cur, issue.start);
    const end = Math.min(text.length, issue.end);
    if (end <= start) continue;
    if (start > cur) nodes.push(text.slice(cur, start));
    nodes.push(
      <mark
        key={`${issue.id}-${i}`}
        className={`hl-${issue.type}${issue.id === selectedId ? ' hl-selected' : ''}`}
        data-issue-id={issue.id}
      >
        {text.slice(start, end)}
      </mark>,
    );
    cur = end;
  }
  if (cur < text.length) nodes.push(text.slice(cur));
  return nodes;
}

const HighlightLayer = forwardRef<HTMLDivElement, Props>(({ text, issues, selectedId }, ref) => {
  const nodes = useMemo(() => buildNodes(text, issues, selectedId), [text, issues, selectedId]);
  return (
    <div ref={ref} className="editor-overlay" aria-hidden="true">
      {nodes}{'\u00A0'}
    </div>
  );
});

HighlightLayer.displayName = 'HighlightLayer';
export default HighlightLayer;
