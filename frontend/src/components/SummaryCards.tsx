import type { Summary } from '../types';
import { formatCurrency } from '../utils/format';

interface SummaryCardsProps {
  summary: Summary;
}

const cards = [
  {
    key: 'total_export' as const,
    label: '총 수출액',
    border: 'border-l-[var(--color-positive)]',
  },
  {
    key: 'total_import' as const,
    label: '총 수입액',
    border: 'border-l-[var(--color-accent)]',
  },
  {
    key: 'balance' as const,
    label: '무역수지',
    border: 'border-l-[var(--color-ink)]',
  },
  {
    key: 'cumulative_90_count' as const,
    label: '수입 90% 누적 국가수',
    border: 'border-l-[var(--color-faint)]',
  },
] as const;

export default function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[var(--color-border)]">
      {cards.map((card, idx) => {
        const value = summary[card.key];
        const displayValue = card.key === 'cumulative_90_count'
          ? `${value}개국`
          : formatCurrency(value);

        return (
          <div
            key={card.key}
            className={`bg-[var(--color-surface)] p-5 border-l-[3px] ${card.border} animate-fade-up`}
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <p className="text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase mb-2">
              {card.label}
            </p>
            <p className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] font-display tabular-nums">
              {displayValue}
            </p>
          </div>
        );
      })}
    </div>
  );
}
