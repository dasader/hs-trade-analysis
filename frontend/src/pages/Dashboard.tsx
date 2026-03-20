import { useState, useEffect, useCallback, useMemo } from 'react';
import type { AnalysisResult, CountryData } from '../types';
import { analyzeTradeData } from '../api/client';
import SearchPanel from '../components/SearchPanel';
import SummaryCards from '../components/SummaryCards';
import TrendChart from '../components/TrendChart';
import ImportPieChart from '../components/ImportPieChart';
import GroupFilter from '../components/GroupFilter';
import CountryTable from '../components/CountryTable';
import DrilldownPanel from '../components/DrilldownPanel';
import ExportButton from '../components/ExportButton';

function getQueryParams(): { hs: string[]; from: number; to: number } {
  const params = new URLSearchParams(window.location.search);
  const hs = params.get('hs')?.split(',').filter(Boolean) ?? [];
  const from = Number(params.get('from')) || 2022;
  const to = Number(params.get('to')) || 2024;
  return { hs, from, to };
}

function setQueryParams(hs: string[], from: number, to: number) {
  const params = new URLSearchParams();
  if (hs.length > 0) params.set('hs', hs.join(','));
  params.set('from', String(from));
  params.set('to', String(to));
  const url = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState(null, '', url);
}

export default function Dashboard() {
  const initial = getQueryParams();
  const [hsCodes, setHsCodes] = useState<string[]>(initial.hs);
  const [startYear, setStartYear] = useState(initial.from);
  const [endYear, setEndYear] = useState(initial.to);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState('전체');

  // Sync URL
  useEffect(() => {
    setQueryParams(hsCodes, startYear, endYear);
  }, [hsCodes, startYear, endYear]);

  const doSearch = useCallback(async () => {
    if (hsCodes.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const data = await analyzeTradeData({
        hs_codes: hsCodes,
        start_year: startYear,
        end_year: endYear,
      });
      setResults(data);
      setActiveGroup('전체');
    } catch (err) {
      setError(err instanceof Error ? err.message : '분석 요청 실패');
      setResults(null);
    } finally {
      setLoading(false);
    }
  }, [hsCodes, startYear, endYear]);

  // Auto-fetch if URL has HS codes on mount
  useEffect(() => {
    if (initial.hs.length > 0) {
      doSearch();
    }
    // only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter countries by active group
  const filteredCountries: CountryData[] = useMemo(() => {
    if (!results) return [];
    if (activeGroup === '전체') return results.countries;
    return results.countries.filter(
      (c) => c.continent === activeGroup || c.groups.includes(activeGroup),
    );
  }, [results, activeGroup]);

  const continents = results?.country_groups?.continents ?? [];
  const blocs = results?.country_groups?.blocs ?? [];

  return (
    <div className="min-h-screen bg-[#f4f6fa]">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0a1e3d] via-[#0f2b5b] to-[#15316a] shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
              <svg className="w-5 h-5 text-sky-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white tracking-tight">
                무역통계 분석 서비스
              </h1>
              <p className="text-xs text-sky-300/70 font-medium mt-0.5">
                Trade Statistics Analysis
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-6 py-6 space-y-5">
        {/* Search */}
        <SearchPanel
          hsCodes={hsCodes}
          startYear={startYear}
          endYear={endYear}
          onHsCodesChange={setHsCodes}
          onStartYearChange={setStartYear}
          onEndYearChange={setEndYear}
          onSearch={doSearch}
          loading={loading}
        />

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <div className="relative w-12 h-12">
                <div className="absolute inset-0 rounded-full border-[3px] border-slate-200" />
                <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-sky-500 animate-spin" />
              </div>
              <p className="text-sm text-slate-500 font-medium">데이터를 분석하고 있습니다...</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
            <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-red-700">오류 발생</p>
              <p className="text-sm text-red-600 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Partial errors */}
        {results?.errors && results.errors.length > 0 && !loading && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <p className="text-sm font-semibold text-amber-700 mb-2">일부 데이터 조회 실패</p>
            <ul className="space-y-1">
              {results.errors.map((e, i) => (
                <li key={i} className="text-xs text-amber-600">
                  HS {e.hs_code} ({e.year}년): {e.error}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Results */}
        {results && !loading && (
          <>
            <SummaryCards summary={results.summary} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <TrendChart data={results.trend} />
              <ImportPieChart
                top5={results.summary.top5_countries}
                totalImport={results.summary.total_import}
              />
            </div>

            {(continents.length > 0 || blocs.length > 0) && (
              <GroupFilter
                continents={continents}
                blocs={blocs}
                activeGroup={activeGroup}
                onGroupChange={setActiveGroup}
              />
            )}

            <CountryTable countries={filteredCountries} />

            <DrilldownPanel byHsCode={results.by_hs_code} />

            <div className="flex justify-end pt-2 pb-8">
              <ExportButton
                request={{
                  hs_codes: hsCodes,
                  start_year: startYear,
                  end_year: endYear,
                }}
              />
            </div>
          </>
        )}

        {/* Empty state */}
        {!results && !loading && !error && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </div>
            <p className="text-lg font-bold text-slate-400">HS 코드를 입력하고 조회하세요</p>
            <p className="text-sm text-slate-300 mt-1">
              예: 0202 (소고기), 8542 (반도체), 2710 (석유류)
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
