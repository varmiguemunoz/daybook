export const LABEL_COLORS = ['violet', 'blue', 'teal', 'amber', 'rose', 'red', 'green', 'orange', 'gray'] as const;

export type LabelColor = (typeof LABEL_COLORS)[number];

export interface DefaultLabel {
  key: string;
  name: string;
  color: LabelColor;
}

export const DEFAULT_LABELS: DefaultLabel[] = [
  { key: 'design', name: 'Design', color: 'violet' },
  { key: 'frontend', name: 'Frontend', color: 'blue' },
  { key: 'backend', name: 'Backend', color: 'teal' },
  { key: 'research', name: 'Research', color: 'amber' },
  { key: 'content', name: 'Content', color: 'rose' },
  { key: 'bug', name: 'Bug', color: 'red' },
  { key: 'qa', name: 'QA', color: 'green' },
  { key: 'growth', name: 'Growth', color: 'orange' },
];
