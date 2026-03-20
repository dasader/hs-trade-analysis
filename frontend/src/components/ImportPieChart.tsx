import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { Top5Country } from '../types';
import { formatCurrency, formatPercent } from '../utils/format';

interface ImportPieChartProps {
  top5: Top5Country[];
  totalImport: number;
}

const COLORS = ['#1c1917', '#78716c', '#a8a29e', '#d6d3d1', '#e7e5e4', '#f5f5f4'];

interface PieEntry {
  name: string;
  value: number;
  ratio: number;
}

export default function ImportPieChart({ top5, totalImport }: ImportPieChartProps) {
  const top5Total = top5.reduce((sum, c) => sum + c.import_amount, 0);
  const etcAmount = totalImport - top5Total;
  const etcRatio = totalImport > 0 ? (etcAmount / totalImport) * 100 : 0;

  const chartData: PieEntry[] = [
    ...top5.map((c) => ({
      name: c.name,
      value: c.import_amount,
      ratio: c.ratio,
    })),
    ...(etcAmount > 0
      ? [{ name: '기타', value: etcAmount, ratio: etcRatio }]
      : []),
  ];

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] p-6">
      <h3 className="text-xs font-bold text-[var(--color-ink)] mb-5 tracking-wide uppercase font-display">
        수입 상위 5개국
      </h3>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="45%"
              outerRadius={90}
              innerRadius={50}
              dataKey="value"
              paddingAngle={1}
              strokeWidth={0}
            >
              {chartData.map((_entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={((value: any, _name: any, props: any) => [
                `${formatCurrency(Number(value))} (${formatPercent(props.payload.ratio)})`,
                props.payload.name,
              ]) as any}
              contentStyle={{
                borderRadius: '0',
                border: '1px solid var(--color-border)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                fontSize: '12px',
                fontFamily: 'var(--font-mono)',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
              formatter={(value: string) => (
                <span className="text-[var(--color-muted)]">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
