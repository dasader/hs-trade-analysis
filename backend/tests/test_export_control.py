from pathlib import Path
import pytest
from app.services.export_control import ExportControlService

XLSX = Path(__file__).resolve().parent.parent / "app" / "data" / "hsk_export_control.xlsx"


@pytest.fixture(scope="module")
def service() -> ExportControlService:
    return ExportControlService(XLSX)


def test_lookup_hit_returns_is_controlled_true(service):
    result = service.lookup("2504900000")
    assert result.is_controlled is True
    assert "0C004." in result.controls
    assert "1A003.b." in result.controls
    assert "1C107." in result.controls


def test_lookup_hit_parses_categories_sorted_unique(service):
    result = service.lookup("2504900000")
    codes = [c.code for c in result.categories]
    assert codes == sorted(set(codes))
    assert "0" in codes and "1" in codes and "2" in codes
    names = {c.code: c.name for c in result.categories}
    assert names["0"] == "원자력전용품목"
    assert names["1"] == "특수재료 및 관련장비"


def test_lookup_10digit_not_in_map_returns_false(service):
    r = service.lookup("9999999999")
    assert r.is_controlled is False
    assert r.controls == []
    assert r.categories == []
    assert r.note is None


@pytest.mark.parametrize("code", ["", "25", "250490", "250490000"])
def test_lookup_short_code_returns_note(service, code):
    r = service.lookup(code)
    assert r.is_controlled is False
    assert r.note == "10자리 HSK 코드 필요"


def test_lookup_non_digit_input_is_normalized(service):
    r = service.lookup("2504-900-000")
    assert r.is_controlled is True


def test_lookup_none_safe(service):
    r = service.lookup(None)
    assert r.is_controlled is False
    assert r.note == "10자리 HSK 코드 필요"


def test_aggregate_counts_controlled_and_merges_unique(service):
    agg = service.aggregate(["2504900000", "9999999999", "2604000000"])
    assert agg.total_count == 3
    assert agg.controlled_count == 2
    assert agg.is_controlled is True
    assert len(agg.controls) == len(set(agg.controls))  # dedup
    # category codes must be unique and sorted
    codes = [c.code for c in agg.categories]
    assert codes == sorted(set(codes))


def test_aggregate_all_short_returns_note(service):
    agg = service.aggregate(["250490", "260400"])
    assert agg.is_controlled is False
    assert agg.controlled_count == 0
    assert agg.total_count == 2
    assert agg.note == "10자리 HSK 코드 필요"


def test_aggregate_empty_list(service):
    agg = service.aggregate([])
    assert agg.is_controlled is False
    assert agg.controlled_count == 0
    assert agg.total_count == 0
    assert agg.note is None
