import { useState, useEffect, useCallback, useMemo } from 'react';
import type { AnalysisResult, CountryData } from '../types';
import { analyzeTradeData, getAppConfig, type AppConfig } from '../api/client';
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
  const [config, setConfig] = useState<AppConfig>({ max_hs_codes: 20, max_year_range: 3 });

  // Load config
  useEffect(() => {
    getAppConfig().then(setConfig);
  }, []);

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
    <div className="min-h-screen bg-[var(--color-paper)]">
      {/* Red accent stripe */}
      <div className="h-[3px] bg-[var(--color-accent)]" />

      {/* Header */}
      <header className="border-b border-[var(--color-border)]">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-baseline justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight font-display text-[var(--color-ink)]">
              무역통계
            </h1>
            <p className="text-xs text-[var(--color-faint)] font-medium mt-0.5 tracking-wide uppercase">
              Trade Statistics Analysis
            </p>
          </div>
          <p className="text-xs text-[var(--color-faint)] font-mono hidden sm:block">
            관세청 공공데이터
          </p>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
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
          maxHsCodes={config.max_hs_codes}
        />

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-24">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-[var(--color-border)] border-t-[var(--color-ink)] rounded-full animate-spin" />
              <p className="text-sm text-[var(--color-muted)]">데이터를 분석하고 있습니다</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="border-l-[3px] border-[var(--color-accent)] bg-red-50/50 px-5 py-4">
            <p className="text-sm font-semibold text-[var(--color-accent)]">오류 발생</p>
            <p className="text-sm text-[var(--color-muted)] mt-0.5">{error}</p>
          </div>
        )}

        {/* Partial errors */}
        {results?.errors && results.errors.length > 0 && !loading && (
          <div className="border-l-[3px] border-amber-500 bg-amber-50/50 px-5 py-4">
            <p className="text-sm font-semibold text-amber-800 mb-1.5">일부 데이터 조회 실패</p>
            <ul className="space-y-0.5">
              {results.errors.map((e, i) => (
                <li key={i} className="text-xs text-amber-700">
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

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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

            <div className="flex justify-end pt-2 pb-10">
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
          <div className="flex flex-col items-center justify-center py-28 text-center">
            <p className="text-lg font-bold text-[var(--color-faint)] font-display">HS 코드를 입력하고 조회하세요</p>
            <p className="text-sm text-[var(--color-faint)]/60 mt-2">
              예: 0202 (소고기), 8542 (반도체), 2710 (석유류)
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border)] mt-4">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <span className="text-xs text-[var(--color-faint)] font-medium">
            blinktask.work
          </span>
          <span className="text-xs text-[var(--color-faint)] font-mono">
            v{__APP_VERSION__}
          </span>
        </div>
      </footer>
    </div>
  );
}
