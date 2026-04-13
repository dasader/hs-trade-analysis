export interface CountryData {
  code: string;
  name: string;
  continent: string;
  groups: string[];
  export_amount: number;
  import_amount: number;
  export_weight: number;
  import_weight: number;
  import_ratio: number;
  cumulative_ratio: number;
}

export interface Top5Country {
  code: string;
  name: string;
  continent: string;
  import_amount: number;
  ratio: number;
}

export interface RiskIndicator {
  value: number;
  score: number;
  grade: '안전' | '양호' | '주의' | '위험';
  description: string;
  country_name?: string;
  continent_count?: number;
  remaining_ratio?: number;
}

export interface SupplyChainRisk {
  overall_score: number;
  overall_grade: '안전' | '양호' | '주의' | '위험';
  indicators: {
    hhi: RiskIndicator;
    top1_dependency: RiskIndicator;
    volatility: RiskIndicator;
    diversity: RiskIndicator;
  };
}

export interface Summary {
  total_export: number;
  total_import: number;
  balance: number;
  top5_countries: Top5Country[];
  cumulative_90_count: number;
  supply_chain_risk: SupplyChainRisk;
}

export interface TrendItem {
  year: number;
  export: number;
  import: number;
  month_count: number;
  max_month: number;
}

export interface TrendMonthlyItem {
  year_month: string;
  export: number;
  import: number;
}

export interface HsCodeResult {
  summary: Summary;
  trend: TrendItem[];
  trend_monthly: TrendMonthlyItem[];
  countries: CountryData[];
  export_control?: ExportControl;
}

export interface AnalysisResult extends HsCodeResult {
  by_hs_code: Record<string, HsCodeResult>;
  country_groups: {
    continents: string[];
    blocs: string[];
  };
  errors?: { hs_code: string; year: number; error: string }[];
  export_control?: ExportControl;
}

export interface AnalyzeRequest {
  hs_codes: string[];
  start_year: number;
  end_year: number;
  force_refresh?: boolean;
}

export interface ExportControlCategory {
  code: string;
  name: string;
}

export interface ExportControl {
  is_controlled: boolean;
  controls: string[];
  categories: ExportControlCategory[];
  note: string | null;
  controlled_count?: number;
  total_count?: number;
}
