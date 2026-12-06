import type { Issue } from './types';
import { ALL_RULES } from './rules';

export function checkText(text: string, ignoredIds: Set<string> = new Set()): Issue[] {
  if (!text.trim()) return [];

  const raw: Issue[] = [];

  for (const rule of ALL_RULES) {
    try {
      const matches = rule.check(text);
      for (const match of matches) {
        if (match.end <= match.start) continue;
        const id = `${rule.id}@${match.start}`;
        if (!ignoredIds.has(id)) {
          raw.push({
            id,
            start: match.start,
            end: match.end,
            type: rule.type,
            message: rule.message,
            suggestions: match.suggestions ?? [],
          });
        }
      }
    } catch {
      // skip broken rules
    }
  }

  // Sort by position, remove overlaps (keep first)
  raw.sort((a, b) => a.start - b.start);
  const result: Issue[] = [];
  let lastEnd = -1;
  for (const issue of raw) {
    if (issue.start >= lastEnd) {
      result.push(issue);
      lastEnd = issue.end;
    }
  }
  return result;
}

export type { Issue, IssueType } from './types';
