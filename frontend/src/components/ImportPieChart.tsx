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

const COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#0ea5e9', '#06b6d4', '#94a3b8'];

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
    <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_32px_rgba(0,0,0,0.04)] p-6">
      <h3 className="text-sm font-bold text-slate-700 mb-4 tracking-wide">
        <span className="inline-block w-2 h-2 rounded-full bg-indigo-500 mr-2 -translate-y-px" />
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
              paddingAngle={2}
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
                borderRadius: '12px',
                border: 'none',
                boxShadow: '0 4px 24px rgba(0,0,0,0.12)',
                fontSize: '13px',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              formatter={(value: string) => (
                <span className="text-slate-600">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
