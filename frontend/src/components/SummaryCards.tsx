import { useState } from 'react';
import type { Summary } from '../types';
import { formatCurrency } from '../utils/format';
import RiskDetailPanel from './RiskDetailPanel';

interface SummaryCardsProps {
  summary: Summary;
}

const GRADE_COLORS: Record<string, string> = {
  '안전': 'var(--color-positive)',
  '양호': '#2563eb',
  '주의': '#d97706',
  '위험': 'var(--color-accent)',
};

const staticCards = [
  { key: 'total_export' as const, label: '총 수출액', border: 'border-l-[var(--color-positive)]' },
  { key: 'total_import' as const, label: '총 수입액', border: 'border-l-[var(--color-accent)]' },
  { key: 'balance' as const, label: '무역수지', border: 'border-l-[var(--color-ink)]' },
] as const;

export default function SummaryCards({ summary }: SummaryCardsProps) {
  const [expanded, setExpanded] = useState(false);
  const risk = summary.supply_chain_risk;
  const gradeColor = GRADE_COLORS[risk.overall_grade] ?? 'var(--color-faint)';

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[var(--color-border)]">
        {staticCards.map((card, idx) => (
          <div
            key={card.key}
            className={`bg-[var(--color-surface)] p-5 border-l-[3px] ${card.border} animate-fade-up`}
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <p className="text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase mb-2">
              {card.label}
            </p>
            <p className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] font-display tabular-nums">
              {formatCurrency(summary[card.key])}
            </p>
          </div>
        ))}

        {/* Risk score card */}
        <div
          className="bg-[var(--color-surface)] p-5 border-l-[3px] animate-fade-up cursor-pointer hover:bg-[var(--color-paper)] transition-colors"
          style={{ borderLeftColor: gradeColor, animationDelay: '180ms' }}
          onClick={() => setExpanded(!expanded)}
        >
          <p className="text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase mb-2">
            공급망 위험도
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] font-display tabular-nums">
              {risk.overall_score}
            </span>
            <span className="text-xs font-bold" style={{ color: gradeColor }}>
              {risk.overall_grade}
            </span>
          </div>
          <p className="text-[10px] text-[var(--color-faint)] mt-1">
            클릭하여 상세 보기 {expanded ? '▴' : '▾'}
          </p>
        </div>
      </div>

      {expanded && (
        <div className="mt-px">
          <RiskDetailPanel risk={risk} />
        </div>
      )}
    </div>
  );
}
