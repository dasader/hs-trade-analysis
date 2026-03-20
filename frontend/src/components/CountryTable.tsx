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

export default function CountryTable({ countries }: CountryTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('import_amount');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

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
    if (sortKey !== col) return <span className="text-slate-300 ml-1">&uarr;&darr;</span>;
    return (
      <span className="text-sky-500 ml-1">
        {sortDir === 'desc' ? '\u25BC' : '\u25B2'}
      </span>
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_32px_rgba(0,0,0,0.04)] overflow-hidden">
      <div className="p-5 pb-0">
        <h3 className="text-sm font-bold text-slate-700 tracking-wide">
          <span className="inline-block w-2 h-2 rounded-full bg-rose-500 mr-2 -translate-y-px" />
          국가별 상세 ({countries.length}개국)
        </h3>
      </div>
      <div className="overflow-x-auto mt-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50/80 border-y border-slate-100">
              <th className="text-left px-5 py-3 text-xs font-semibold tracking-wider text-slate-400 uppercase w-12">
                #
              </th>
              <th className="text-left px-3 py-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                국가
              </th>
              <th className="text-left px-3 py-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                대륙
              </th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="text-right px-3 py-3 text-xs font-semibold tracking-wider text-slate-400 uppercase cursor-pointer select-none hover:text-slate-600 transition-colors"
                  onClick={() => toggleSort(col.key)}
                >
                  {col.label}
                  <SortIcon col={col.key} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, idx) => (
              <tr
                key={row.code}
                className="border-b border-slate-50 hover:bg-sky-50/40 transition-colors"
              >
                <td className="px-5 py-3 text-xs font-bold text-slate-300">
                  {idx + 1}
                </td>
                <td className="px-3 py-3 font-semibold text-slate-700">
                  {row.name}
                </td>
                <td className="px-3 py-3 text-slate-500">
                  {row.continent}
                </td>
                <td className="px-3 py-3 text-right font-mono font-semibold text-slate-700">
                  {formatCurrency(row.import_amount)}
                </td>
                <td className="px-3 py-3 text-right font-mono text-slate-600">
                  {formatPercent(row.import_ratio)}
                </td>
                <td className="px-3 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 rounded-full"
                        style={{ width: `${Math.min(row.cumulative_ratio, 100)}%` }}
                      />
                    </div>
                    <span className="font-mono text-slate-600 min-w-[48px] text-right">
                      {formatPercent(row.cumulative_ratio)}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-3 text-right font-mono font-semibold text-emerald-600">
                  {formatCurrency(row.export_amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sorted.length === 0 && (
          <div className="text-center py-12 text-slate-400 text-sm">
            해당 필터에 일치하는 국가가 없습니다.
          </div>
        )}
      </div>
    </div>
  );
}
