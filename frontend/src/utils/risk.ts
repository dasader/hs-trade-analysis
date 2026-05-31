export type RiskGrade = '안전' | '양호' | '주의' | '위험';

// Mirrors backend GRADES; all values resolve to CSS variables in index.css.
export const GRADE_COLORS: Record<RiskGrade, string> = {
  '안전': 'var(--color-positive)',
  '양호': 'var(--color-grade-good)',
  '주의': 'var(--color-grade-caution)',
  '위험': 'var(--color-accent)',
};

export const GRADE_FALLBACK_COLOR = 'var(--color-faint)';

export function gradeColor(grade: string): string {
  return GRADE_COLORS[grade as RiskGrade] ?? GRADE_FALLBACK_COLOR;
}
