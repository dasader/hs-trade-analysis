import pytest
from app.models.database import TradeDB

@pytest.fixture
def db(tmp_path):
    db_path = str(tmp_path / "test.db")
    return TradeDB(db_path)

def test_init_creates_table(db):
    rows = db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='trade_data'")
    assert len(rows) == 1

def test_insert_and_query(db):
    db.upsert_trade_data([{
        "hs_code": "0202",
        "year_month": "2024.01",
        "country_code": "US",
        "country_name": "미국",
        "product_name": "쇠고기",
        "hs_detail_code": "020230",
        "export_weight": 100,
        "export_amount": 5000,
        "import_weight": 200000,
        "import_amount": 1000000,
    }])
    rows = db.get_trade_data(["0202"], 2024, 2024)
    assert len(rows) == 1
    assert rows[0]["country_code"] == "US"
    assert rows[0]["import_amount"] == 1000000

def test_upsert_overwrites(db):
    record = {
        "hs_code": "0202", "year_month": "2024.01", "country_code": "US",
        "country_name": "미국", "product_name": "쇠고기", "hs_detail_code": "020230",
        "export_weight": 100, "export_amount": 5000,
        "import_weight": 200000, "import_amount": 1000000,
    }
    db.upsert_trade_data([record])
    record["import_amount"] = 2000000
    db.upsert_trade_data([record])
    rows = db.get_trade_data(["0202"], 2024, 2024)
    assert len(rows) == 1
    assert rows[0]["import_amount"] == 2000000

def test_has_cached_data(db):
    assert db.has_cached_data("0202", 2024) is False
    db.upsert_trade_data([{
        "hs_code": "0202", "year_month": "2024.01", "country_code": "US",
        "country_name": "미국", "product_name": "쇠고기", "hs_detail_code": "020230",
        "export_weight": 0, "export_amount": 0, "import_weight": 0, "import_amount": 0,
    }])
    assert db.has_cached_data("0202", 2024) is True

def test_get_trade_data_filters_by_year_range(db):
    for year in [2022, 2023, 2024]:
        db.upsert_trade_data([{
            "hs_code": "0202", "year_month": f"{year}.01", "country_code": "US",
            "country_name": "미국", "product_name": "쇠고기", "hs_detail_code": "020230",
            "export_weight": 0, "export_amount": year * 100,
            "import_weight": 0, "import_amount": year * 1000,
        }])
    rows = db.get_trade_data(["0202"], 2023, 2024)
    assert len(rows) == 2
    years = {r["year_month"] for r in rows}
    assert years == {"2023.01", "2024.01"}

def test_delete_cached_data(db):
    db.upsert_trade_data([{
        "hs_code": "0202", "year_month": "2024.01", "country_code": "US",
        "country_name": "미국", "product_name": "쇠고기", "hs_detail_code": "020230",
        "export_weight": 0, "export_amount": 0, "import_weight": 0, "import_amount": 0,
    }])
    assert db.has_cached_data("0202", 2024) is True
    db.delete_cached_data("0202", 2024)
    assert db.has_cached_data("0202", 2024) is False
