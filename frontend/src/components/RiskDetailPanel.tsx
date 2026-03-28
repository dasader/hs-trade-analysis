import type { SupplyChainRisk } from '../types';
import { formatNumber, formatPercent } from '../utils/format';

interface RiskDetailPanelProps {
  risk: SupplyChainRisk;
}

const GRADE_COLORS: Record<string, string> = {
  '안전': '#166534',
  '양호': '#2563eb',
  '주의': '#d97706',
  '위험': '#b91c1c',
};

function RiskCell({
  label,
  value,
  grade,
  score,
  description,
}: {
  label: string;
  value: string;
  grade: string;
  score: number;
  description: string;
}) {
  const color = GRADE_COLORS[grade] ?? '#a8a29e';

  return (
    <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase">
          {label}
        </span>
        <span
          className="text-[10px] font-bold text-white px-2 py-0.5"
          style={{ backgroundColor: color }}
        >
          {grade}
        </span>
      </div>
      <p className="text-xl font-extrabold tracking-tight text-[var(--color-ink)] font-display tabular-nums mb-2">
        {value}
      </p>
      <div className="h-[5px] bg-[var(--color-border)] overflow-hidden">
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${Math.min(score, 100)}%`, backgroundColor: color }}
        />
      </div>
      <p className="text-[11px] text-[var(--color-muted)] mt-2">{description}</p>
    </div>
  );
}

export default function RiskDetailPanel({ risk }: RiskDetailPanelProps) {
  const { hhi, top1_dependency, volatility, diversity } = risk.indicators;

  return (
    <div className="border border-[var(--color-border)] bg-[var(--color-surface)] p-5 animate-fade-up">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-[11px] font-bold tracking-wider text-[var(--color-ink)] uppercase">
          공급망 위험도 상세 분석
        </h4>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <RiskCell
          label="HHI 집중도"
          value={formatNumber(hhi.value)}
          grade={hhi.grade}
          score={hhi.score}
          description={hhi.description}
        />
        <RiskCell
          label="1위국 의존도"
          value={`${formatPercent(top1_dependency.value)} ${top1_dependency.country_name ?? ''}`}
          grade={top1_dependency.grade}
          score={top1_dependency.score}
          description={top1_dependency.description}
        />
        <RiskCell
          label="수입 변동성"
          value={`CV ${volatility.value}`}
          grade={volatility.grade}
          score={volatility.score}
          description={volatility.description}
        />
        <RiskCell
          label="대체 다양성"
          value={`${diversity.value}개국 ${diversity.continent_count ?? 0}대륙`}
          grade={diversity.grade}
          score={diversity.score}
          description={diversity.description}
        />
      </div>
    </div>
  );
}
