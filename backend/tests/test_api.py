import pytest
from unittest.mock import patch, AsyncMock, MagicMock
from fastapi.testclient import TestClient

import os
os.environ["CUSTOMS_API_KEY"] = "test_key"

from app.main import app

client = TestClient(app)

MOCK_RECORDS = [
    {
        "hs_code": "0202", "year_month": "2024.01", "country_code": "US",
        "country_name": "미국", "product_name": "쇠고기", "hs_detail_code": "020230",
        "export_weight": 100, "export_amount": 5000,
        "import_weight": 500000, "import_amount": 50000000,
    },
    {
        "hs_code": "0202", "year_month": "2024.01", "country_code": "AU",
        "country_name": "호주", "product_name": "쇠고기", "hs_detail_code": "020230",
        "export_weight": 0, "export_amount": 0,
        "import_weight": 300000, "import_amount": 30000000,
    },
]


def test_analyze_validates_hs_codes_not_empty():
    resp = client.post("/api/analyze", json={
        "hs_codes": [], "start_year": 2024, "end_year": 2024
    })
    assert resp.status_code == 422


def test_analyze_validates_max_hs_codes():
    resp = client.post("/api/analyze", json={
        "hs_codes": [f"{i:04d}" for i in range(21)],
        "start_year": 2024, "end_year": 2024
    })
    assert resp.status_code == 422


def test_analyze_validates_year_range():
    resp = client.post("/api/analyze", json={
        "hs_codes": ["0202"], "start_year": 2018, "end_year": 2024
    })
    assert resp.status_code == 422


@patch("app.api.analyze.customs_client")
@patch("app.api.analyze.db")
def test_analyze_returns_result(mock_db, mock_client):
    mock_db.fresh_cached_pairs.return_value = set()
    mock_db.upsert_trade_data.return_value = None
    mock_db.get_trade_data.return_value = MOCK_RECORDS
    mock_client.fetch_pairs = AsyncMock(return_value=(MOCK_RECORDS, []))

    resp = client.post("/api/analyze", json={
        "hs_codes": ["0202"], "start_year": 2024, "end_year": 2024
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "summary" in data
    assert "countries" in data
    assert data["summary"]["total_import"] > 0
    assert "supply_chain_risk" in data["summary"]
    risk = data["summary"]["supply_chain_risk"]
    assert "overall_score" in risk
    assert "overall_grade" in risk
    assert "indicators" in risk
    assert set(risk["indicators"].keys()) == {"hhi", "top1_dependency", "volatility", "diversity"}


def test_country_groups_returns_list():
    resp = client.get("/api/country-groups")
    assert resp.status_code == 200
    data = resp.json()
    assert "continents" in data
    assert "blocs" in data
