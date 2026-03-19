import pytest
from app.services.analyzer import analyze_trade_data

SAMPLE_DATA = [
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "US", "country_name": "미국",
     "hs_detail_code": "020230", "export_weight": 100, "export_amount": 5000,
     "import_weight": 500000, "import_amount": 50000000},
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "AU", "country_name": "호주",
     "hs_detail_code": "020230", "export_weight": 0, "export_amount": 0,
     "import_weight": 300000, "import_amount": 30000000},
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "NZ", "country_name": "뉴질랜드",
     "hs_detail_code": "020230", "export_weight": 0, "export_amount": 0,
     "import_weight": 100000, "import_amount": 10000000},
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "CA", "country_name": "캐나다",
     "hs_detail_code": "020230", "export_weight": 0, "export_amount": 0,
     "import_weight": 50000, "import_amount": 5000000},
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "MX", "country_name": "멕시코",
     "hs_detail_code": "020230", "export_weight": 0, "export_amount": 0,
     "import_weight": 30000, "import_amount": 3000000},
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "CL", "country_name": "칠레",
     "hs_detail_code": "020230", "export_weight": 0, "export_amount": 0,
     "import_weight": 10000, "import_amount": 1000000},
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "DK", "country_name": "덴마크",
     "hs_detail_code": "020230", "export_weight": 0, "export_amount": 0,
     "import_weight": 5000, "import_amount": 500000},
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "IE", "country_name": "아일랜드",
     "hs_detail_code": "020230", "export_weight": 0, "export_amount": 0,
     "import_weight": 3000, "import_amount": 300000},
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "HK", "country_name": "홍콩",
     "hs_detail_code": "020230", "export_weight": 50, "export_amount": 2000,
     "import_weight": 1000, "import_amount": 100000},
    {"hs_code": "0202", "year_month": "2024.01", "country_code": "JP", "country_name": "일본",
     "hs_detail_code": "020230", "export_weight": 200, "export_amount": 10000,
     "import_weight": 500, "import_amount": 100000},
]


class MockCountryGroups:
    def get_continent(self, code):
        mapping = {"US": "북미", "AU": "대양주", "NZ": "대양주", "CA": "북미",
                   "MX": "중남미", "CL": "중남미", "DK": "유럽", "IE": "유럽",
                   "HK": "아시아", "JP": "아시아"}
        return mapping.get(code, "기타")

    def get_groups(self, code):
        mapping = {"US": ["APEC", "OECD", "북미"], "AU": ["APEC", "OECD", "대양주"],
                   "NZ": ["APEC", "OECD", "대양주"], "CA": ["APEC", "OECD", "북미"],
                   "JP": ["APEC", "OECD", "아시아"]}
        return mapping.get(code, [self.get_continent(code)])

    def list_continents(self):
        return ["아시아", "유럽", "중동", "북미", "중남미", "아프리카", "대양주"]

    def list_blocs(self):
        return ["APEC", "ASEAN", "EU", "OECD"]


def test_summary_totals():
    result = analyze_trade_data(SAMPLE_DATA, MockCountryGroups())
    s = result["summary"]
    assert s["total_export"] == 17000  # 5000+0+0+0+0+0+0+0+2000+10000
    assert s["total_import"] == 100000000
    assert s["balance"] == 17000 - 100000000


def test_top5_countries():
    result = analyze_trade_data(SAMPLE_DATA, MockCountryGroups())
    top5 = result["summary"]["top5_countries"]
    assert len(top5) == 5
    assert top5[0]["code"] == "US"
    assert top5[1]["code"] == "AU"
    assert top5[2]["code"] == "NZ"


def test_cumulative_90_count():
    result = analyze_trade_data(SAMPLE_DATA, MockCountryGroups())
    # US=50%, AU=30%, NZ=10% → cumulative 90% at 3 countries
    count = result["summary"]["cumulative_90_count"]
    assert count == 3


def test_countries_have_ratios():
    result = analyze_trade_data(SAMPLE_DATA, MockCountryGroups())
    countries = result["countries"]
    us = next(c for c in countries if c["code"] == "US")
    assert us["import_ratio"] == pytest.approx(50.0, abs=0.1)
    assert us["cumulative_ratio"] == pytest.approx(50.0, abs=0.1)


def test_countries_have_group_info():
    result = analyze_trade_data(SAMPLE_DATA, MockCountryGroups())
    us = next(c for c in result["countries"] if c["code"] == "US")
    assert us["continent"] == "북미"
    assert "OECD" in us["groups"]


def test_trend():
    data_2023 = [
        {"hs_code": "0202", "year_month": "2023.06", "country_code": "US", "country_name": "미국",
         "hs_detail_code": "020230", "export_weight": 100, "export_amount": 3000,
         "import_weight": 400000, "import_amount": 40000000},
    ]
    data_2024 = [
        {"hs_code": "0202", "year_month": "2024.01", "country_code": "US", "country_name": "미국",
         "hs_detail_code": "020230", "export_weight": 100, "export_amount": 5000,
         "import_weight": 500000, "import_amount": 50000000},
    ]
    result = analyze_trade_data(data_2023 + data_2024, MockCountryGroups())
    trend = result["trend"]
    assert len(trend) == 2
    assert trend[0]["year"] == 2023
    assert trend[1]["year"] == 2024


def test_by_hs_code_with_multiple_codes():
    data_0203 = [
        {"hs_code": "0203", "year_month": "2024.01", "country_code": "US", "country_name": "미국",
         "hs_detail_code": "020330", "export_weight": 50, "export_amount": 2000,
         "import_weight": 100000, "import_amount": 20000000},
    ]
    result = analyze_trade_data(SAMPLE_DATA + data_0203, MockCountryGroups())
    assert "0202" in result["by_hs_code"]
    assert "0203" in result["by_hs_code"]
    assert result["by_hs_code"]["0203"]["summary"]["total_import"] == 20000000


def test_empty_data():
    result = analyze_trade_data([], MockCountryGroups())
    assert result["summary"]["total_export"] == 0
    assert result["summary"]["total_import"] == 0
    assert result["summary"]["cumulative_90_count"] == 0
    assert result["countries"] == []
    assert result["trend"] == []
