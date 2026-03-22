import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { TrendItem } from '../types';
import { formatCurrency } from '../utils/format';

interface TrendChartProps {
  data: TrendItem[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tooltipFormatter = ((value: any) => formatCurrency(Number(value))) as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const labelFormatter = ((label: any, payload: any[]) => {
  if (payload?.[0]?.payload?.month_count < 12) {
    return `${label}년 (1~${payload[0].payload.max_month}월)`;
  }
  return `${label}년`;
}) as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const yAxisFormatter = ((value: any) => formatCurrency(Number(value))) as any;

export default function TrendChart({ data }: TrendChartProps) {
  const partialYears = data.filter((d) => d.month_count < 12);

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] p-6">
      <h3 className="text-xs font-bold text-[var(--color-ink)] mb-5 tracking-wide uppercase font-display">
        연도별 수출입 추이
      </h3>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-light)" />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 11, fill: 'var(--color-faint)' }}
              axisLine={{ stroke: 'var(--color-border)' }}
              tickLine={false}
              tickFormatter={(year: number) => {
                const item = data.find((d) => d.year === year);
                return item && item.month_count < 12 ? `${year}*` : `${year}`;
              }}
            />
            <YAxis
              tickFormatter={yAxisFormatter}
              tick={{ fontSize: 10, fill: 'var(--color-faint)' }}
              axisLine={false}
              tickLine={false}
              width={70}
            />
            <Tooltip
              formatter={tooltipFormatter}
              labelFormatter={labelFormatter}
              contentStyle={{
                borderRadius: '0',
                border: '1px solid var(--color-border)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                fontSize: '12px',
                fontFamily: 'var(--font-mono)',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }}
            />
            <Line
              type="monotone"
              dataKey="export"
              name="수출"
              stroke="var(--color-positive)"
              strokeWidth={2}
              dot={{ r: 3, fill: 'var(--color-positive)', strokeWidth: 0 }}
              activeDot={{ r: 4.5, stroke: 'var(--color-positive)', strokeWidth: 2, fill: '#fff' }}
            />
            <Line
              type="monotone"
              dataKey="import"
              name="수입"
              stroke="var(--color-accent)"
              strokeWidth={2}
              dot={{ r: 3, fill: 'var(--color-accent)', strokeWidth: 0 }}
              activeDot={{ r: 4.5, stroke: 'var(--color-accent)', strokeWidth: 2, fill: '#fff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {partialYears.length > 0 && (
        <p className="mt-3 text-[11px] text-[var(--color-faint)]">
          * {partialYears.map((p) => `${p.year}년 1~${p.max_month}월`).join(', ')} 기준 (연간 미완결 데이터)
        </p>
      )}
    </div>
  );
}
