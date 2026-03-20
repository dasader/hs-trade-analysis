import type { AnalyzeRequest, AnalysisResult } from '../types';

const BASE_URL = '/api';

export async function analyzeTradeData(req: AnalyzeRequest): Promise<AnalysisResult> {
  const resp = await fetch(`${BASE_URL}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: '분석 요청 실패' }));
    throw new Error(typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail));
  }
  return resp.json();
}

export async function exportExcel(req: AnalyzeRequest): Promise<void> {
  const resp = await fetch(`${BASE_URL}/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!resp.ok) throw new Error('엑셀 다운로드 실패');

  const blob = await resp.blob();
  const disposition = resp.headers.get('Content-Disposition') || '';
  const utf8Match = disposition.match(/filename\*=UTF-8''(.+)/);
  const plainMatch = disposition.match(/filename=(.+)/);
  const filename = utf8Match
    ? decodeURIComponent(utf8Match[1])
    : plainMatch
      ? plainMatch[1]
      : 'trade_analysis.xlsx';

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function getCountryGroups(): Promise<{ continents: string[]; blocs: string[] }> {
  const resp = await fetch(`${BASE_URL}/country-groups`);
  if (!resp.ok) throw new Error('그룹 목록 조회 실패');
  return resp.json();
}

export interface AppConfig {
  max_hs_codes: number;
  max_year_range: number;
}

export async function getAppConfig(): Promise<AppConfig> {
  const resp = await fetch(`${BASE_URL}/config`);
  if (!resp.ok) return { max_hs_codes: 20, max_year_range: 3 };
  return resp.json();
}
