from pathlib import Path
from app.services.analyzer import analyze_trade_data
from app.services.country_groups import CountryGroups
from app.services.export_control import ExportControlService

XLSX = Path(__file__).resolve().parent.parent / "app" / "data" / "hsk_export_control.xlsx"
GROUPS_CSV = Path(__file__).resolve().parent.parent / "app" / "data" / "country_groups.csv"


def _row(hs_code: str, year: int = 2024, month: int = 1) -> dict:
    return {
        "hs_code": hs_code,
        "year_month": f"{year}.{month:02d}",
        "country_code": "US",
        "country_name": "미국",
        "export_amount": 1000,
        "import_amount": 500,
        "export_weight": 10,
        "import_weight": 5,
    }


def test_analyze_single_hs_includes_export_control():
    groups = CountryGroups(str(GROUPS_CSV))
    ec = ExportControlService(XLSX)
    result = analyze_trade_data([_row("2504900000")], groups, ec)
    assert "export_control" in result
    assert result["export_control"]["is_controlled"] is True
    assert "0C004." in result["export_control"]["controls"]


def test_analyze_multi_hs_adds_per_code_and_aggregate():
    groups = CountryGroups(str(GROUPS_CSV))
    ec = ExportControlService(XLSX)
    rows = [_row("2504900000"), _row("9999999999"), _row("2604000000")]
    result = analyze_trade_data(rows, groups, ec)
    # aggregate on top
    assert result["export_control"]["is_controlled"] is True
    assert result["export_control"]["total_count"] == 3
    assert result["export_control"]["controlled_count"] == 2
    # per-code
    assert result["by_hs_code"]["2504900000"]["export_control"]["is_controlled"] is True
    assert result["by_hs_code"]["9999999999"]["export_control"]["is_controlled"] is False
    assert result["by_hs_code"]["2604000000"]["export_control"]["is_controlled"] is True


def test_analyze_without_service_returns_empty_export_control():
    groups = CountryGroups(str(GROUPS_CSV))
    result = analyze_trade_data([_row("2504900000")], groups)
    assert result["export_control"] == {
        "is_controlled": False,
        "controls": [],
        "categories": [],
        "note": None,
    }


def test_analyze_empty_rows_with_service_returns_empty_export_control():
    groups = CountryGroups(str(GROUPS_CSV))
    ec = ExportControlService(XLSX)
    result = analyze_trade_data([], groups, ec)
    assert result["export_control"]["is_controlled"] is False
    assert result["export_control"]["controls"] == []
    assert result["export_control"]["categories"] == []
