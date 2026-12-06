export type IssueType = 'spelling' | 'grammar' | 'style' | 'autocorrect';

export interface Issue {
  id: string;
  start: number;
  end: number;
  type: IssueType;
  message: string;
  suggestions: string[];
}

export interface CheckerRule {
  id: string;
  type: IssueType;
  message: string;
  check: (text: string) => Array<{ start: number; end: number; suggestions?: string[] }>;
}
