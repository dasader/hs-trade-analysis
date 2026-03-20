import { useState, useMemo } from 'react';
import type { CountryData } from '../types';
import { formatCurrency, formatPercent } from '../utils/format';

interface CountryTableProps {
  countries: CountryData[];
}

type SortKey = 'import_amount' | 'export_amount' | 'import_ratio' | 'cumulative_ratio';
type SortDir = 'asc' | 'desc';

const columns: { key: SortKey; label: string }[] = [
  { key: 'import_amount', label: '수입액' },
  { key: 'import_ratio', label: '비중(%)' },
  { key: 'cumulative_ratio', label: '누적(%)' },
  { key: 'export_amount', label: '수출액' },
];

const INITIAL_COUNT = 20;

export default function CountryTable({ countries }: CountryTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('import_amount');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [expanded, setExpanded] = useState(false);

  const sorted = useMemo(() => {
    const arr = [...countries];
    arr.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDir === 'desc' ? -diff : diff;
    });
    return arr;
  }, [countries, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <span className="text-[var(--color-faint)]/40 ml-1">&uarr;&darr;</span>;
    return (
      <span className="text-[var(--color-accent)] ml-1">
        {sortDir === 'desc' ? '\u25BC' : '\u25B2'}
      </span>
    );
  };

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden">
      <div className="px-5 pt-5 pb-0">
        <h3 className="text-xs font-bold text-[var(--color-ink)] tracking-wide uppercase font-display">
          국가별 상세 &mdash; {countries.length}개국
        </h3>
      </div>
      <div className="overflow-x-auto mt-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-[var(--color-border)]">
              <th className="text-left px-5 py-3 text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase w-12">
                #
              </th>
              <th className="text-left px-3 py-3 text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase">
                국가
              </th>
              <th className="text-left px-3 py-3 text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase">
                대륙
              </th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="text-right px-3 py-3 text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase cursor-pointer select-none hover:text-[var(--color-ink)] transition-colors"
                  onClick={() => toggleSort(col.key)}
                >
                  {col.label}
                  <SortIcon col={col.key} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(expanded ? sorted : sorted.slice(0, INITIAL_COUNT)).map((row, idx) => (
              <tr
                key={row.code}
                className="border-b border-[var(--color-border-light)] hover:bg-[var(--color-paper)] transition-colors"
              >
                <td className="px-5 py-3 text-xs font-bold text-[var(--color-faint)]">
                  {idx + 1}
                </td>
                <td className="px-3 py-3 font-semibold text-[var(--color-ink)]">
                  {row.name}
                </td>
                <td className="px-3 py-3 text-[var(--color-muted)]">
                  {row.continent}
                </td>
                <td className="px-3 py-3 text-right font-mono font-semibold text-[var(--color-ink)]">
                  {formatCurrency(row.import_amount)}
                </td>
                <td className="px-3 py-3 text-right font-mono text-[var(--color-muted)]">
                  {formatPercent(row.import_ratio)}
                </td>
                <td className="px-3 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <div className="w-16 h-1 bg-[var(--color-border-light)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--color-ink)]"
                        style={{ width: `${Math.min(row.cumulative_ratio, 100)}%` }}
                      />
                    </div>
                    <span className="font-mono text-[var(--color-muted)] min-w-[48px] text-right text-xs">
                      {formatPercent(row.cumulative_ratio)}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-3 text-right font-mono font-semibold text-[var(--color-positive)]">
                  {formatCurrency(row.export_amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sorted.length === 0 && (
          <div className="text-center py-12 text-[var(--color-faint)] text-sm">
            해당 필터에 일치하는 국가가 없습니다.
          </div>
        )}
      </div>
      {sorted.length > INITIAL_COUNT && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-full py-3 text-xs font-semibold text-[var(--color-muted)] hover:text-[var(--color-ink)] border-t border-[var(--color-border)] transition-colors"
        >
          {expanded
            ? '상위 20개국만 보기'
            : `나머지 ${sorted.length - INITIAL_COUNT}개국 더 보기`}
        </button>
      )}
    </div>
  );
}
