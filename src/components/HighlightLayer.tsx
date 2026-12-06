import { forwardRef, useMemo } from 'react';
import type { AutoFixEntry, Issue } from '@/types';

interface Props {
  text: string;
  issues: Issue[];
  autoFixes?: AutoFixEntry[];
  selectedId: string | null;
}

interface HighlightSpan {
  key: string;
  start: number;
  end: number;
  className: string;
  issueId?: string;
}

function buildNodes(text: string, issues: Issue[], autoFixes: AutoFixEntry[], selectedId: string | null): React.ReactNode[] {
  if (!issues.length && !autoFixes.length) return [text];

  const spans: HighlightSpan[] = [];
  for (let i = 0; i < issues.length; i++) {
    const issue = issues[i];
    spans.push({
      key: `${issue.id}-${i}`,
      start: issue.start,
      end: issue.end,
      className: `hl-${issue.type}${issue.id === selectedId ? ' hl-selected' : ''}`,
      issueId: issue.id,
    });
  }
  for (let i = 0; i < autoFixes.length; i++) {
    const fix = autoFixes[i];
    spans.push({
      key: `af-${fix.id}-${i}`,
      start: fix.start,
      end: fix.end,
      className: 'hl-autofixed',
    });
  }

  // Issues take precedence over autofixed markers at identical start offsets
  spans.sort((a, b) => a.start - b.start || (a.issueId ? 0 : 1) - (b.issueId ? 0 : 1));

  const nodes: React.ReactNode[] = [];
  let cur = 0;
  for (const span of spans) {
    if (span.end <= cur || span.start >= text.length) continue;
    const start = Math.max(cur, span.start);
    const end = Math.min(text.length, span.end);
    if (end <= start) continue;
    if (start > cur) nodes.push(text.slice(cur, start));
    nodes.push(
      <mark key={span.key} className={span.className} data-issue-id={span.issueId}>
        {text.slice(start, end)}
      </mark>,
    );
    cur = end;
  }
  if (cur < text.length) nodes.push(text.slice(cur));
  return nodes;
}

const HighlightLayer = forwardRef<HTMLDivElement, Props>(({ text, issues, autoFixes = [], selectedId }, ref) => {
  const nodes = useMemo(() => buildNodes(text, issues, autoFixes, selectedId), [text, issues, autoFixes, selectedId]);
  return (
    <div ref={ref} className="editor-overlay" aria-hidden="true">
      {nodes}{text.endsWith('\n') ? '\u00A0' : null}
    </div>
  );
});

HighlightLayer.displayName = 'HighlightLayer';
export default HighlightLayer;
