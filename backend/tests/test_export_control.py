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
