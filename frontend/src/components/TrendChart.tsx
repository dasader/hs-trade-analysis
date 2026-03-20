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
const labelFormatter = ((label: any) => `${label}년`) as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const yAxisFormatter = ((value: any) => formatCurrency(Number(value))) as any;

export default function TrendChart({ data }: TrendChartProps) {
  return (
    <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_32px_rgba(0,0,0,0.04)] p-6">
      <h3 className="text-sm font-bold text-slate-700 mb-4 tracking-wide">
        <span className="inline-block w-2 h-2 rounded-full bg-sky-500 mr-2 -translate-y-px" />
        연도별 수출입 추이
      </h3>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 12, fill: '#94a3b8' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={yAxisFormatter}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              width={70}
            />
            <Tooltip
              formatter={tooltipFormatter}
              labelFormatter={labelFormatter}
              contentStyle={{
                borderRadius: '12px',
                border: 'none',
                boxShadow: '0 4px 24px rgba(0,0,0,0.12)',
                fontSize: '13px',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
            />
            <Line
              type="monotone"
              dataKey="export"
              name="수출"
              stroke="#10b981"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#10b981', strokeWidth: 0 }}
              activeDot={{ r: 5, stroke: '#10b981', strokeWidth: 2, fill: '#fff' }}
            />
            <Line
              type="monotone"
              dataKey="import"
              name="수입"
              stroke="#3b82f6"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#3b82f6', strokeWidth: 0 }}
              activeDot={{ r: 5, stroke: '#3b82f6', strokeWidth: 2, fill: '#fff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
