import type { Summary } from '../types';
import { formatCurrency } from '../utils/format';

interface SummaryCardsProps {
  summary: Summary;
}

const cards = [
  {
    key: 'total_export' as const,
    label: '총 수출액',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
      </svg>
    ),
    color: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50',
    text: 'text-emerald-600',
  },
  {
    key: 'total_import' as const,
    label: '총 수입액',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 4.5l-15 15m0 0h11.25M4.5 19.5V8.25" />
      </svg>
    ),
    color: 'from-blue-500 to-indigo-600',
    bg: 'bg-blue-50',
    text: 'text-blue-600',
  },
  {
    key: 'balance' as const,
    label: '무역수지',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5L7.5 3m0 0L12 7.5M7.5 3v13.5m13.5-6L16.5 15m0 0L12 10.5m4.5 4.5V1.5" />
      </svg>
    ),
    color: 'from-amber-500 to-orange-600',
    bg: 'bg-amber-50',
    text: 'text-amber-600',
  },
  {
    key: 'cumulative_90_count' as const,
    label: '수입 90% 누적 국가수',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
      </svg>
    ),
    color: 'from-violet-500 to-purple-600',
    bg: 'bg-violet-50',
    text: 'text-violet-600',
  },
] as const;

export default function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const value = summary[card.key];
        const displayValue = card.key === 'cumulative_90_count'
          ? `${value}개국`
          : formatCurrency(value);

        return (
          <div
            key={card.key}
            className="group relative bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_32px_rgba(0,0,0,0.04)] p-5 overflow-hidden hover:shadow-[0_2px_8px_rgba(0,0,0,0.1),0_12px_40px_rgba(0,0,0,0.06)] transition-shadow"
            style={{ animationDelay: `${idx * 80}ms` }}
          >
            {/* accent bar */}
            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.color}`} />

            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-1">
                  {card.label}
                </p>
                <p className="text-2xl font-extrabold tracking-tight text-slate-800">
                  {displayValue}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-xl ${card.bg} ${card.text} flex items-center justify-center flex-shrink-0`}>
                {card.icon}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
