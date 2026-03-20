import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { HsCodeResult } from '../types';
import { formatCurrency, formatPercent } from '../utils/format';

interface DrilldownPanelProps {
  byHsCode: Record<string, HsCodeResult>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const yAxisFormatter = ((value: any) => formatCurrency(Number(value))) as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tooltipFormatter = ((value: any) => formatCurrency(Number(value))) as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const labelFormatter = ((label: any) => `${label}년`) as any;

export default function DrilldownPanel({ byHsCode }: DrilldownPanelProps) {
  const codes = Object.keys(byHsCode);
  const [openCode, setOpenCode] = useState<string | null>(null);

  if (codes.length <= 1) return null;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-slate-700 tracking-wide px-1">
        <span className="inline-block w-2 h-2 rounded-full bg-purple-500 mr-2 -translate-y-px" />
        HS 코드별 상세
      </h3>
      {codes.map((code) => {
        const result = byHsCode[code];
        const isOpen = openCode === code;

        return (
          <div
            key={code}
            className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_32px_rgba(0,0,0,0.04)] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenCode(isOpen ? null : code)}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50/60 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-gradient-to-r from-sky-50 to-indigo-50 text-slate-700 border border-sky-200/60">
                  {code}
                </span>
                <span className="text-sm text-slate-500">
                  수출 {formatCurrency(result.summary.total_export)} / 수입 {formatCurrency(result.summary.total_import)}
                </span>
              </div>
              <svg
                className={`w-5 h-5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>

            {isOpen && (
              <div className="px-5 pb-5 space-y-4 border-t border-slate-100">
                {/* Mini summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                  <MiniStat label="수출액" value={formatCurrency(result.summary.total_export)} />
                  <MiniStat label="수입액" value={formatCurrency(result.summary.total_import)} />
                  <MiniStat label="무역수지" value={formatCurrency(result.summary.balance)} />
                  <MiniStat label="90% 누적 국가" value={`${result.summary.cumulative_90_count}개국`} />
                </div>

                {/* Mini trend chart */}
                {result.trend.length > 0 && (
                  <div className="h-[180px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={result.trend} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                        <YAxis tickFormatter={yAxisFormatter} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={65} />
                        <Tooltip formatter={tooltipFormatter} labelFormatter={labelFormatter} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 2px 12px rgba(0,0,0,0.1)', fontSize: '12px' }} />
                        <Line type="monotone" dataKey="export" name="수출" stroke="#10b981" strokeWidth={2} dot={{ r: 2.5 }} />
                        <Line type="monotone" dataKey="import" name="수입" stroke="#3b82f6" strokeWidth={2} dot={{ r: 2.5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Mini country table (top 10) */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50/80 border-y border-slate-100">
                        <th className="text-left px-3 py-2 font-semibold text-slate-400">#</th>
                        <th className="text-left px-3 py-2 font-semibold text-slate-400">국가</th>
                        <th className="text-right px-3 py-2 font-semibold text-slate-400">수입액</th>
                        <th className="text-right px-3 py-2 font-semibold text-slate-400">비중</th>
                        <th className="text-right px-3 py-2 font-semibold text-slate-400">수출액</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.countries.slice(0, 10).map((c, i) => (
                        <tr key={c.code} className="border-b border-slate-50">
                          <td className="px-3 py-2 text-slate-300 font-bold">{i + 1}</td>
                          <td className="px-3 py-2 font-semibold text-slate-700">{c.name}</td>
                          <td className="px-3 py-2 text-right font-mono text-slate-600">{formatCurrency(c.import_amount)}</td>
                          <td className="px-3 py-2 text-right font-mono text-slate-500">{formatPercent(c.import_ratio)}</td>
                          <td className="px-3 py-2 text-right font-mono text-emerald-600">{formatCurrency(c.export_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-slate-50/80 rounded-xl px-3 py-2.5">
      <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">{label}</p>
      <p className="text-base font-extrabold text-slate-700 mt-0.5">{value}</p>
    </div>
  );
}
