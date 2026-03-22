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

export interface Summary {
  total_export: number;
  total_import: number;
  balance: number;
  top5_countries: Top5Country[];
  cumulative_90_count: number;
}

export interface TrendItem {
  year: number;
  export: number;
  import: number;
  month_count: number;
  max_month: number;
}

export interface HsCodeResult {
  summary: Summary;
  trend: TrendItem[];
  countries: CountryData[];
}

export interface AnalysisResult extends HsCodeResult {
  by_hs_code: Record<string, HsCodeResult>;
  country_groups: {
    continents: string[];
    blocs: string[];
  };
  errors?: { hs_code: string; year: number; error: string }[];
}

export interface AnalyzeRequest {
  hs_codes: string[];
  start_year: number;
  end_year: number;
  force_refresh?: boolean;
}
