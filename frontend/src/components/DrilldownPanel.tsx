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
import ExportControlBanner from './ExportControlBanner';
import ExportControlChip from './ExportControlChip';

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
      <h3 className="text-xs font-bold text-[var(--color-ink)] tracking-wide uppercase font-display px-1">
        HS 코드별 상세
      </h3>
      {codes.map((code) => {
        const result = byHsCode[code];
        const isOpen = openCode === code;

        return (
          <div
            key={code}
            className="bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenCode(isOpen ? null : code)}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-[var(--color-paper)] transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 text-xs font-mono font-bold bg-[var(--color-paper)] text-[var(--color-ink)] border border-[var(--color-border)]">
                  {code}
                </span>
                <ExportControlChip control={result.export_control} />
                <span className="text-sm text-[var(--color-muted)]">
                  수출 {formatCurrency(result.summary.total_export)} / 수입 {formatCurrency(result.summary.total_import)}
                </span>
              </div>
              <svg
                className={`w-4 h-4 text-[var(--color-faint)] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>

            {isOpen && (
              <div className="px-5 pb-5 space-y-4 border-t border-[var(--color-border)]">
                <div className="mt-4">
                  <ExportControlBanner control={result.export_control} />
                </div>
                {/* Mini summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--color-border)]">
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
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-light)" />
                        <XAxis dataKey="year" tick={{ fontSize: 10, fill: 'var(--color-faint)' }} axisLine={false} tickLine={false} />
                        <YAxis tickFormatter={yAxisFormatter} tick={{ fontSize: 9, fill: 'var(--color-faint)' }} axisLine={false} tickLine={false} width={65} />
                        <Tooltip
                          formatter={tooltipFormatter}
                          labelFormatter={labelFormatter}
                          contentStyle={{ borderRadius: '0', border: '1px solid var(--color-border)', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', fontSize: '11px' }}
                        />
                        <Line type="monotone" dataKey="export" name="수출" stroke="var(--color-positive)" strokeWidth={1.5} dot={{ r: 2 }} />
                        <Line type="monotone" dataKey="import" name="수입" stroke="var(--color-accent)" strokeWidth={1.5} dot={{ r: 2 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Mini country table (top 10) */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-y border-[var(--color-border)]">
                        <th className="text-left px-3 py-2 font-semibold text-[var(--color-faint)]">#</th>
                        <th className="text-left px-3 py-2 font-semibold text-[var(--color-faint)]">국가</th>
                        <th className="text-right px-3 py-2 font-semibold text-[var(--color-faint)]">수입액</th>
                        <th className="text-right px-3 py-2 font-semibold text-[var(--color-faint)]">비중</th>
                        <th className="text-right px-3 py-2 font-semibold text-[var(--color-faint)]">수출액</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.countries.slice(0, 10).map((c, i) => (
                        <tr key={c.code} className="border-b border-[var(--color-border-light)]">
                          <td className="px-3 py-2 text-[var(--color-faint)] font-bold">{i + 1}</td>
                          <td className="px-3 py-2 font-semibold text-[var(--color-ink)]">{c.name}</td>
                          <td className="px-3 py-2 text-right font-mono text-[var(--color-muted)]">{formatCurrency(c.import_amount)}</td>
                          <td className="px-3 py-2 text-right font-mono text-[var(--color-faint)]">{formatPercent(c.import_ratio)}</td>
                          <td className="px-3 py-2 text-right font-mono text-[var(--color-positive)]">{formatCurrency(c.export_amount)}</td>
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
    <div className="bg-[var(--color-surface)] px-3 py-2.5">
      <p className="text-[10px] font-semibold tracking-wider text-[var(--color-faint)] uppercase">{label}</p>
      <p className="text-base font-extrabold text-[var(--color-ink)] mt-0.5 font-display">{value}</p>
    </div>
  );
}
