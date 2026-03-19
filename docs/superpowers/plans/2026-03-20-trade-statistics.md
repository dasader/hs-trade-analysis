# Trade Statistics Service Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HS코드를 입력하면 관세청 API에서 수출입 데이터를 수집하여 대시보드로 분석 결과를 보여주는 웹 서비스를 구축한다.

**Architecture:** FastAPI 백엔드가 관세청 API를 호출하고 SQLite에 캐싱한다. React 프론트엔드가 분석 결과를 대시보드로 시각화한다. 동기 요청-응답 구조 (API 호출 최대 60회, 수 초 내 완료).

**Tech Stack:** FastAPI, httpx, SQLite, openpyxl / React, Vite, TypeScript, Recharts, Tailwind CSS / Docker Compose, Nginx

**Spec:** `docs/superpowers/specs/2026-03-20-trade-statistics-design.md`

---

## File Map

### Backend (`backend/`)
| File | Responsibility |
|------|---------------|
| `app/main.py` | FastAPI app, CORS, router registration |
| `app/models/database.py` | SQLite connection, schema init, CRUD helpers |
| `app/services/customs_api.py` | 관세청 API client (httpx async, XML parsing, retry) |
| `app/services/analyzer.py` | Trade data analysis (summary, top5, 90% cumulative, trend, grouping) |
| `app/services/country_groups.py` | CSV loader, country-to-continent/bloc mapping |
| `app/deps.py` | Shared dependencies: db, country_groups, customs_client singletons |
| `app/api/analyze.py` | POST /api/analyze, GET /api/country-groups |
| `app/api/export.py` | POST /api/export (Excel download) |
| `app/data/country_groups.csv` | 대륙/경제권 매핑 (UTF-8 변환) |
| `requirements.txt` | Runtime Python dependencies |
| `requirements-dev.txt` | Test dependencies (pytest, pytest-asyncio) |
| `Dockerfile` | Backend container |
| `tests/test_database.py` | DB layer tests |
| `tests/test_customs_api.py` | API client tests (mocked) |
| `tests/test_analyzer.py` | Analysis logic tests |
| `tests/test_country_groups.py` | CSV loader tests |
| `tests/test_api.py` | FastAPI endpoint integration tests |

### Frontend (`frontend/`)
| File | Responsibility |
|------|---------------|
| `src/types.ts` | TypeScript type definitions for API responses |
| `src/api/client.ts` | API call functions (analyze, export, country-groups) |
| `src/utils/format.ts` | Number formatting ($1.2B, commas) |
| `src/components/SearchPanel.tsx` | HS code tag input + year range selector |
| `src/components/SummaryCards.tsx` | 4 summary metric cards |
| `src/components/TrendChart.tsx` | Year-over-year line chart |
| `src/components/ImportPieChart.tsx` | Top-5 country pie chart |
| `src/components/GroupFilter.tsx` | Continent/bloc filter tabs |
| `src/components/CountryTable.tsx` | Sortable country detail table |
| `src/components/DrilldownPanel.tsx` | Per-HS-code accordion |
| `src/components/ExportButton.tsx` | Excel download button |
| `src/pages/Dashboard.tsx` | Main dashboard page (assembles all components) |
| `src/App.tsx` | Router, URL state |
| `src/main.tsx` | Entry point |
| `package.json` | Node dependencies |
| `vite.config.ts` | Vite config with API proxy |
| `tailwind.config.js` | Tailwind config |
| `Dockerfile` | Frontend build + Nginx |

### Infrastructure
| File | Responsibility |
|------|---------------|
| `docker-compose.yml` | Service orchestration |
| `nginx/default.conf` | Reverse proxy + static serving |
| `.env` | API key + port config |
| `CLAUDE.md` | Project-specific dev guide |

---

## Task 1: Project Scaffolding + Git Init

**Files:**
- Create: `.gitignore`, `CLAUDE.md`, `.env` (update), `backend/requirements.txt`, `backend/app/__init__.py`, `backend/app/api/__init__.py`, `backend/app/services/__init__.py`, `backend/app/models/__init__.py`, `backend/tests/__init__.py`

- [ ] **Step 1: Initialize git repository**

```bash
cd C:/Users/ilhwa/Downloads/_cursors/12_trade-statistics
git init
```

- [ ] **Step 2: Create .gitignore**

```gitignore
__pycache__/
*.pyc
*.pyo
.env
*.db
*.sqlite3
node_modules/
dist/
.vite/
*.xlsx
.DS_Store
```

- [ ] **Step 3: Update .env with standardized keys**

```env
CUSTOMS_API_KEY=56613a1a8c8279644feb65c3b4fd2b3e66652c3f100deec002af034ea7fd42d1
BACKEND_PORT=8012
FRONTEND_PORT=8093
FRONTEND_DEV_PORT=5181
```

Note: `.env` already exists with `data_trade_api` key. Rename to `CUSTOMS_API_KEY` for clarity.

- [ ] **Step 4: Create CLAUDE.md**

```markdown
# CLAUDE.md — 12_trade-statistics

## 개요
무역통계 분석 서비스: HS코드 입력 → 관세청 API 수출입 데이터 수집 → 대시보드 시각화

## 스택
- Backend: FastAPI + SQLite + httpx + openpyxl
- Frontend: React + Vite + TypeScript + Recharts + Tailwind CSS
- Infra: Docker Compose + Nginx

## 실행
```bash
# 개발 모드
docker compose up backend frontend-dev

# 프로덕션
docker compose up backend frontend
```

## 포트
| 서비스 | 호스트 | 컨테이너 |
|--------|--------|----------|
| backend | 8012 | 8000 |
| frontend (nginx) | 8093 | 80 |
| frontend-dev | 5181 | 5173 |

## 테스트
```bash
cd backend && python -m pytest tests/ -v
```

## 환경변수
- `CUSTOMS_API_KEY`: 관세청 공공데이터 API 키 (.env에 설정)
```

- [ ] **Step 5: Create backend/requirements.txt**

```
fastapi==0.115.6
uvicorn[standard]==0.34.0
httpx==0.28.1
openpyxl==3.1.5
python-dotenv==1.0.1
```

- [ ] **Step 6: Create empty __init__.py files for Python packages**

Create empty files:
- `backend/app/__init__.py`
- `backend/app/api/__init__.py`
- `backend/app/services/__init__.py`
- `backend/app/models/__init__.py`
- `backend/tests/__init__.py`

- [ ] **Step 7: Commit**

```bash
git add .gitignore CLAUDE.md .env.example backend/requirements.txt backend/app/__init__.py backend/app/api/__init__.py backend/app/services/__init__.py backend/app/models/__init__.py backend/tests/__init__.py
git commit -m "chore: scaffold project structure"
```

Note: Do NOT commit `.env`. Create `.env.example` with placeholder values instead.

---

## Task 2: Country Groups CSV Data

**Files:**
- Create: `backend/app/data/country_groups.csv`, `backend/app/services/country_groups.py`, `backend/tests/test_country_groups.py`

- [ ] **Step 1: Convert CSV from CP949 to UTF-8**

Source: `C:/Users/ilhwa/Downloads/관세청_대륙별, 경제권별 포함국가 목록_2024년 기준.csv`

```python
# One-time conversion script (run manually)
import csv
with open(r'C:/Users/ilhwa/Downloads/관세청_대륙별, 경제권별 포함국가 목록_2024년 기준.csv', encoding='cp949') as f:
    content = f.read()
with open('backend/app/data/country_groups.csv', 'w', encoding='utf-8', newline='') as f:
    f.write(content)
```

Verify: file should have columns `적용연도,국가코드,국가명,대륙_경제권명` in readable Korean.

- [ ] **Step 2: Write failing test for country_groups loader**

File: `backend/tests/test_country_groups.py`

```python
import os
import pytest
from app.services.country_groups import CountryGroups

@pytest.fixture
def country_groups():
    csv_path = os.path.join(os.path.dirname(__file__), "..", "app", "data", "country_groups.csv")
    return CountryGroups(csv_path)

def test_load_returns_data(country_groups):
    assert len(country_groups.countries) > 0

def test_get_continent_for_known_country(country_groups):
    # 미국은 북미
    continent = country_groups.get_continent("US")
    assert continent == "북미"

def test_get_continent_for_unknown_country(country_groups):
    continent = country_groups.get_continent("XX")
    assert continent == "기타"

def test_get_groups_for_country(country_groups):
    # 한국은 아시아, OECD, APEC, ASEM 등에 포함
    groups = country_groups.get_groups("KR")
    assert "아시아" in groups
    assert "OECD" in groups

def test_list_continents(country_groups):
    continents = country_groups.list_continents()
    assert "아시아" in continents
    assert "유럽" in continents
    assert "북미" in continents

def test_list_blocs(country_groups):
    blocs = country_groups.list_blocs()
    assert "EU" in blocs
    assert "OECD" in blocs
    assert "ASEAN" in blocs
    assert "APEC" in blocs

def test_get_countries_in_group(country_groups):
    asean = country_groups.get_countries_in_group("ASEAN")
    assert "VN" in asean
    assert "TH" in asean
    assert len(asean) == 10
```

- [ ] **Step 3: Run test to verify it fails**

```bash
cd backend && python -m pytest tests/test_country_groups.py -v
```

Expected: ModuleNotFoundError

- [ ] **Step 4: Implement country_groups.py**

File: `backend/app/services/country_groups.py`

```python
import csv
from collections import defaultdict

# 대륙으로 분류되는 그룹명
CONTINENTS = {"아시아", "중동", "유럽", "북미", "중남미", "아프리카", "오세아니아", "기타"}

# UI에 노출할 주요 경제권
MAJOR_BLOCS = {"EU", "OECD", "ASEAN", "APEC"}


class CountryGroups:
    def __init__(self, csv_path: str):
        self.countries: dict[str, str] = {}        # code -> name
        self._continent: dict[str, str] = {}       # code -> continent
        self._groups: dict[str, set[str]] = defaultdict(set)  # code -> set of group names
        self._group_members: dict[str, set[str]] = defaultdict(set)  # group -> set of codes
        self._load(csv_path)

    def _load(self, csv_path: str):
        with open(csv_path, encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                code = row["국가코드"]
                name = row["국가명"]
                group = row["대륙_경제권명"]

                self.countries[code] = name
                self._groups[code].add(group)
                self._group_members[group].add(code)

                if group in CONTINENTS:
                    self._continent[code] = group

    def get_continent(self, code: str) -> str:
        return self._continent.get(code, "기타")

    def get_groups(self, code: str) -> list[str]:
        return sorted(self._groups.get(code, set()))

    def get_country_name(self, code: str) -> str:
        return self.countries.get(code, code)

    def list_continents(self) -> list[str]:
        return sorted(c for c in self._group_members.keys() if c in CONTINENTS)

    def list_blocs(self) -> list[str]:
        return sorted(b for b in self._group_members.keys() if b in MAJOR_BLOCS)

    def get_countries_in_group(self, group: str) -> set[str]:
        return self._group_members.get(group, set())
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd backend && python -m pytest tests/test_country_groups.py -v
```

Expected: All PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/data/country_groups.csv backend/app/services/country_groups.py backend/tests/test_country_groups.py
git commit -m "feat: add country groups CSV loader with continent/bloc mapping"
```

---

## Task 3: SQLite Database Layer

**Files:**
- Create: `backend/app/models/database.py`, `backend/tests/test_database.py`

- [ ] **Step 1: Write failing test**

File: `backend/tests/test_database.py`

```python
import os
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
        "hs_code": "0202",
        "year_month": "2024.01",
        "country_code": "US",
        "country_name": "미국",
        "product_name": "쇠고기",
        "hs_detail_code": "020230",
        "export_weight": 0,
        "export_amount": 0,
        "import_weight": 0,
        "import_amount": 0,
    }])
    assert db.has_cached_data("0202", 2024) is True

def test_get_trade_data_filters_by_year_range(db):
    for year in [2022, 2023, 2024]:
        db.upsert_trade_data([{
            "hs_code": "0202",
            "year_month": f"{year}.01",
            "country_code": "US",
            "country_name": "미국",
            "product_name": "쇠고기",
            "hs_detail_code": "020230",
            "export_weight": 0,
            "export_amount": year * 100,
            "import_weight": 0,
            "import_amount": year * 1000,
        }])
    rows = db.get_trade_data(["0202"], 2023, 2024)
    assert len(rows) == 2
    years = {r["year_month"] for r in rows}
    assert years == {"2023.01", "2024.01"}
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && python -m pytest tests/test_database.py -v
```

Expected: ModuleNotFoundError

- [ ] **Step 3: Implement database.py**

File: `backend/app/models/database.py`

```python
import sqlite3
from datetime import datetime, timedelta


class TradeDB:
    def __init__(self, db_path: str = "trade_data.db"):
        self.db_path = db_path
        self._init_schema()

    def _get_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self):
        conn = self._get_conn()
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS trade_data (
                id INTEGER PRIMARY KEY,
                hs_code TEXT NOT NULL,
                year_month TEXT NOT NULL,
                country_code TEXT NOT NULL,
                country_name TEXT,
                product_name TEXT,
                hs_detail_code TEXT,
                export_weight INTEGER DEFAULT 0,
                export_amount INTEGER DEFAULT 0,
                import_weight INTEGER DEFAULT 0,
                import_amount INTEGER DEFAULT 0,
                collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(hs_code, year_month, country_code, hs_detail_code)
            );
            CREATE INDEX IF NOT EXISTS idx_trade_lookup ON trade_data(hs_code, year_month);
            CREATE INDEX IF NOT EXISTS idx_trade_country ON trade_data(country_code);
        """)
        conn.commit()
        conn.close()

    def execute(self, sql: str, params: tuple = ()) -> list[dict]:
        conn = self._get_conn()
        rows = conn.execute(sql, params).fetchall()
        conn.close()
        return [dict(r) for r in rows]

    def upsert_trade_data(self, records: list[dict]):
        conn = self._get_conn()
        conn.executemany("""
            INSERT INTO trade_data
                (hs_code, year_month, country_code, country_name, product_name,
                 hs_detail_code, export_weight, export_amount, import_weight, import_amount)
            VALUES
                (:hs_code, :year_month, :country_code, :country_name, :product_name,
                 :hs_detail_code, :export_weight, :export_amount, :import_weight, :import_amount)
            ON CONFLICT(hs_code, year_month, country_code, hs_detail_code)
            DO UPDATE SET
                country_name = excluded.country_name,
                product_name = excluded.product_name,
                export_weight = excluded.export_weight,
                export_amount = excluded.export_amount,
                import_weight = excluded.import_weight,
                import_amount = excluded.import_amount,
                collected_at = CURRENT_TIMESTAMP
        """, records)
        conn.commit()
        conn.close()

    def has_cached_data(self, hs_code: str, year: int, max_age_days: int = 30) -> bool:
        cutoff = (datetime.now() - timedelta(days=max_age_days)).isoformat()
        rows = self.execute(
            """SELECT 1 FROM trade_data
               WHERE hs_code = ? AND year_month LIKE ? AND collected_at > ?
               LIMIT 1""",
            (hs_code, f"{year}.%", cutoff),
        )
        return len(rows) > 0

    def get_trade_data(self, hs_codes: list[str], start_year: int, end_year: int) -> list[dict]:
        placeholders = ",".join("?" for _ in hs_codes)
        year_patterns = []
        params: list = list(hs_codes)
        for y in range(start_year, end_year + 1):
            year_patterns.append("year_month LIKE ?")
            params.append(f"{y}.%")
        year_clause = " OR ".join(year_patterns)
        rows = self.execute(
            f"""SELECT * FROM trade_data
                WHERE hs_code IN ({placeholders})
                AND ({year_clause})
                ORDER BY hs_code, year_month, country_code""",
            tuple(params),
        )
        return rows

    def delete_cached_data(self, hs_code: str, year: int):
        conn = self._get_conn()
        conn.execute(
            "DELETE FROM trade_data WHERE hs_code = ? AND year_month LIKE ?",
            (hs_code, f"{year}.%"),
        )
        conn.commit()
        conn.close()
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd backend && python -m pytest tests/test_database.py -v
```

Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/models/database.py backend/tests/test_database.py
git commit -m "feat: add SQLite database layer with caching support"
```

---

## Task 4: Customs API Client

**Files:**
- Create: `backend/app/services/customs_api.py`, `backend/tests/test_customs_api.py`

- [ ] **Step 1: Write failing test with mocked HTTP responses**

File: `backend/tests/test_customs_api.py`

```python
import pytest
from unittest.mock import AsyncMock, patch
from app.services.customs_api import CustomsAPIClient

SAMPLE_XML = """<?xml version="1.0" encoding="UTF-8"?>
<response>
  <header>
    <resultCode>00</resultCode>
    <resultMsg>정상</resultMsg>
  </header>
  <body>
    <items>
      <item>
        <balPayments>-93603291</balPayments>
        <expDlr>150822</expDlr>
        <expWgt>18003</expWgt>
        <hsCd>020230</hsCd>
        <impDlr>93754113</impDlr>
        <impWgt>14809834</impWgt>
        <statCd>US</statCd>
        <statCdCntnKor1>미국</statCdCntnKor1>
        <statKor>쇠고기(냉동한 것)</statKor>
        <year>2024.01</year>
      </item>
      <item>
        <balPayments>-93603291</balPayments>
        <expDlr>150822</expDlr>
        <expWgt>18003</expWgt>
        <hsCd>-</hsCd>
        <impDlr>93754113</impDlr>
        <impWgt>14809834</impWgt>
        <statCd>-</statCd>
        <statCdCntnKor1>-</statCdCntnKor1>
        <statKor>-</statKor>
        <year>합계</year>
      </item>
    </items>
  </body>
</response>"""

ERROR_XML = """<?xml version="1.0" encoding="UTF-8"?>
<response>
  <header>
    <resultCode>99</resultCode>
    <resultMsg>필수 요청파라미터가 누락되었습니다.</resultMsg>
  </header>
</response>"""


@pytest.mark.asyncio
async def test_parse_xml_response():
    client = CustomsAPIClient(api_key="test")
    records = client.parse_response(SAMPLE_XML, hs_code="0202")
    # 합계 레코드는 제외
    assert len(records) == 1
    assert records[0]["country_code"] == "US"
    assert records[0]["import_amount"] == 93754113
    assert records[0]["hs_code"] == "0202"
    assert records[0]["hs_detail_code"] == "020230"
    assert records[0]["year_month"] == "2024.01"


@pytest.mark.asyncio
async def test_parse_filters_out_summary_rows():
    client = CustomsAPIClient(api_key="test")
    records = client.parse_response(SAMPLE_XML, hs_code="0202")
    for r in records:
        assert r["year_month"] != "합계"
        assert r["country_code"] != "-"


@pytest.mark.asyncio
async def test_parse_error_response():
    client = CustomsAPIClient(api_key="test")
    with pytest.raises(ValueError, match="API 오류"):
        client.parse_response(ERROR_XML, hs_code="0202")


@pytest.mark.asyncio
async def test_fetch_calls_api_with_correct_params():
    client = CustomsAPIClient(api_key="testkey123")

    mock_response = AsyncMock()
    mock_response.text = SAMPLE_XML
    mock_response.raise_for_status = lambda: None

    with patch("httpx.AsyncClient.get", return_value=mock_response) as mock_get:
        records = await client.fetch("0202", 2024)
        call_kwargs = mock_get.call_args
        assert "strtYymm" in str(call_kwargs)
        assert len(records) == 1
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && pip install pytest-asyncio httpx && python -m pytest tests/test_customs_api.py -v
```

Expected: ModuleNotFoundError

- [ ] **Step 3: Implement customs_api.py**

File: `backend/app/services/customs_api.py`

```python
import asyncio
import xml.etree.ElementTree as ET

import httpx

API_URL = "http://apis.data.go.kr/1220000/nitemtrade/getNitemtradeList"


class CustomsAPIClient:
    def __init__(self, api_key: str):
        self.api_key = api_key

    def parse_response(self, xml_text: str, hs_code: str) -> list[dict]:
        root = ET.fromstring(xml_text)

        result_code = root.findtext(".//resultCode", "")
        if result_code != "00":
            msg = root.findtext(".//resultMsg", "알 수 없는 오류")
            raise ValueError(f"API 오류 [{result_code}]: {msg}")

        records = []
        for item in root.findall(".//item"):
            year_month = item.findtext("year", "")
            stat_cd = item.findtext("statCd", "")

            # 합계 레코드 제외 (year="합계" or statCd="-")
            if year_month == "합계" or stat_cd == "-":
                continue

            records.append({
                "hs_code": hs_code,
                "year_month": year_month,
                "country_code": stat_cd,
                "country_name": item.findtext("statCdCntnKor1", ""),
                "product_name": item.findtext("statKor", ""),
                "hs_detail_code": item.findtext("hsCd", ""),
                "export_weight": int(item.findtext("expWgt", "0")),
                "export_amount": int(item.findtext("expDlr", "0")),
                "import_weight": int(item.findtext("impWgt", "0")),
                "import_amount": int(item.findtext("impDlr", "0")),
            })

        return records

    async def fetch(self, hs_code: str, year: int, max_retries: int = 2) -> list[dict]:
        params = {
            "serviceKey": self.api_key,
            "strtYymm": f"{year}01",
            "endYymm": f"{year}12",
            "hsSgn": hs_code,
        }

        last_error = None
        for attempt in range(max_retries + 1):
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    response = await client.get(API_URL, params=params)
                    response.raise_for_status()
                    return self.parse_response(response.text, hs_code)
            except (httpx.HTTPError, ValueError) as e:
                last_error = e
                if attempt < max_retries:
                    await asyncio.sleep(1)

        raise last_error

    async def fetch_multiple(
        self, hs_codes: list[str], start_year: int, end_year: int
    ) -> tuple[list[dict], list[dict]]:
        """Returns (all_records, errors) where errors is list of {hs_code, year, error}."""
        all_records = []
        errors = []

        for hs_code in hs_codes:
            for year in range(start_year, end_year + 1):
                try:
                    records = await self.fetch(hs_code, year)
                    all_records.extend(records)
                except Exception as e:
                    errors.append({
                        "hs_code": hs_code,
                        "year": year,
                        "error": str(e),
                    })

        return all_records, errors
```

- [ ] **Step 4: Create requirements-dev.txt for test dependencies**

File: `backend/requirements-dev.txt`

```
-r requirements.txt
pytest==8.3.4
pytest-asyncio==0.24.0
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd backend && pip install -r requirements-dev.txt && python -m pytest tests/test_customs_api.py -v
```

Expected: All PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/services/customs_api.py backend/tests/test_customs_api.py backend/requirements.txt
git commit -m "feat: add customs API client with XML parsing and retry logic"
```

---

## Task 5: Analyzer Service

**Files:**
- Create: `backend/app/services/analyzer.py`, `backend/tests/test_analyzer.py`

- [ ] **Step 1: Write failing test**

File: `backend/tests/test_analyzer.py`

```python
import pytest
from app.services.analyzer import analyze_trade_data

# 테스트용 trade_data rows (DB에서 꺼낸 형태)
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

# Mock country_groups
class MockCountryGroups:
    def get_continent(self, code):
        mapping = {"US": "북미", "AU": "오세아니아", "NZ": "오세아니아", "CA": "북미",
                   "MX": "중남미", "CL": "중남미", "DK": "유럽", "IE": "유럽",
                   "HK": "아시아", "JP": "아시아"}
        return mapping.get(code, "기타")

    def get_groups(self, code):
        mapping = {"US": ["APEC", "OECD", "북미"], "AU": ["APEC", "OECD", "오세아니아"],
                   "NZ": ["APEC", "OECD", "오세아니아"], "CA": ["APEC", "OECD", "북미"],
                   "JP": ["APEC", "OECD", "아시아"]}
        return mapping.get(code, [self.get_continent(code)])

    def list_continents(self):
        return ["아시아", "유럽", "중동", "북미", "중남미", "아프리카", "오세아니아"]

    def list_blocs(self):
        return ["APEC", "ASEAN", "EU", "OECD"]


def test_summary_totals():
    result = analyze_trade_data(SAMPLE_DATA, MockCountryGroups())
    s = result["summary"]
    assert s["total_export"] == 5000 + 0 + 0 + 0 + 0 + 0 + 0 + 0 + 2000 + 10000  # 17000
    assert s["total_import"] == 50000000 + 30000000 + 10000000 + 5000000 + 3000000 + 1000000 + 500000 + 300000 + 100000 + 100000  # 100000000
    assert s["balance"] == s["total_export"] - s["total_import"]


def test_top5_countries():
    result = analyze_trade_data(SAMPLE_DATA, MockCountryGroups())
    top5 = result["summary"]["top5_countries"]
    assert len(top5) == 5
    assert top5[0]["code"] == "US"
    assert top5[1]["code"] == "AU"
    assert top5[2]["code"] == "NZ"


def test_cumulative_90_count():
    result = analyze_trade_data(SAMPLE_DATA, MockCountryGroups())
    # US=50%, AU=30%, NZ=10% → 누적 90% = 3개국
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
    # 다중 연도 데이터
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && python -m pytest tests/test_analyzer.py -v
```

Expected: ImportError

- [ ] **Step 3: Implement analyzer.py**

File: `backend/app/services/analyzer.py`

```python
from collections import defaultdict


def analyze_trade_data(rows: list[dict], country_groups) -> dict:
    """Analyze trade data rows and return structured result."""
    # 국가별 합산
    country_agg = defaultdict(lambda: {
        "export_amount": 0, "import_amount": 0,
        "export_weight": 0, "import_weight": 0,
    })

    # 연도별 합산
    year_agg = defaultdict(lambda: {"export": 0, "import": 0})

    # HS코드별 데이터 분류
    by_hs: dict[str, list[dict]] = defaultdict(list)

    for row in rows:
        code = row["country_code"]
        country_agg[code]["export_amount"] += row["export_amount"]
        country_agg[code]["import_amount"] += row["import_amount"]
        country_agg[code]["export_weight"] += row["export_weight"]
        country_agg[code]["import_weight"] += row["import_weight"]
        country_agg[code]["name"] = row["country_name"]

        year = int(row["year_month"].split(".")[0])
        year_agg[year]["export"] += row["export_amount"]
        year_agg[year]["import"] += row["import_amount"]

        by_hs[row["hs_code"]].append(row)

    # 총계
    total_export = sum(c["export_amount"] for c in country_agg.values())
    total_import = sum(c["import_amount"] for c in country_agg.values())

    # 국가별 수입 비중 및 순위 (수입액 내림차순)
    countries_sorted = sorted(
        country_agg.items(), key=lambda x: x[1]["import_amount"], reverse=True
    )

    countries = []
    cumulative = 0
    cumulative_90_count = 0
    found_90 = False

    for code, agg in countries_sorted:
        import_ratio = (agg["import_amount"] / total_import * 100) if total_import > 0 else 0
        cumulative += import_ratio
        countries.append({
            "code": code,
            "name": agg.get("name", code),
            "continent": country_groups.get_continent(code),
            "groups": country_groups.get_groups(code),
            "export_amount": agg["export_amount"],
            "import_amount": agg["import_amount"],
            "export_weight": agg["export_weight"],
            "import_weight": agg["import_weight"],
            "import_ratio": round(import_ratio, 2),
            "cumulative_ratio": round(cumulative, 2),
        })
        if not found_90 and cumulative >= 90.0:
            cumulative_90_count = len(countries)
            found_90 = True

    if not found_90:
        cumulative_90_count = len(countries)

    # 상위 5개국
    top5 = countries[:5]

    # 연도별 추이
    trend = sorted(
        [{"year": y, "export": d["export"], "import": d["import"]} for y, d in year_agg.items()],
        key=lambda x: x["year"],
    )

    # HS코드별 개별 분석
    by_hs_code = {}
    hs_codes = sorted(by_hs.keys())
    if len(hs_codes) > 1:
        for hs_code in hs_codes:
            by_hs_code[hs_code] = analyze_trade_data(by_hs[hs_code], country_groups)
            del by_hs_code[hs_code]["by_hs_code"]  # 재귀 제거
            del by_hs_code[hs_code]["country_groups"]

    return {
        "summary": {
            "total_export": total_export,
            "total_import": total_import,
            "balance": total_export - total_import,
            "top5_countries": [
                {"code": c["code"], "name": c["name"], "continent": c["continent"],
                 "import_amount": c["import_amount"], "ratio": c["import_ratio"]}
                for c in top5
            ],
            "cumulative_90_count": cumulative_90_count,
        },
        "trend": trend,
        "countries": countries,
        "by_hs_code": by_hs_code,
        "country_groups": {
            "continents": country_groups.list_continents(),
            "blocs": country_groups.list_blocs(),
        },
    }
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd backend && python -m pytest tests/test_analyzer.py -v
```

Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/services/analyzer.py backend/tests/test_analyzer.py
git commit -m "feat: add trade data analyzer with summary, ranking, and trend calculation"
```

---

## Task 6: FastAPI App + API Endpoints

**Files:**
- Create: `backend/app/deps.py`, `backend/app/main.py`, `backend/app/api/analyze.py`, `backend/app/api/export.py`, `backend/tests/test_api.py`

- [ ] **Step 1: Write failing test**

File: `backend/tests/test_api.py`

```python
import pytest
from unittest.mock import patch, AsyncMock, MagicMock
from fastapi.testclient import TestClient

# Mock environment before importing app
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
        "hs_codes": ["0202"], "start_year": 2020, "end_year": 2024
    })
    assert resp.status_code == 422


@patch("app.deps.customs_client")
@patch("app.deps.db")
def test_analyze_returns_result(mock_db, mock_client):
    mock_db.has_cached_data.return_value = False
    mock_db.upsert_trade_data.return_value = None
    mock_db.get_trade_data.return_value = MOCK_RECORDS
    mock_client.fetch = AsyncMock(return_value=MOCK_RECORDS)

    resp = client.post("/api/analyze", json={
        "hs_codes": ["0202"], "start_year": 2024, "end_year": 2024
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "summary" in data
    assert "countries" in data
    assert data["summary"]["total_import"] > 0


def test_country_groups_returns_list():
    resp = client.get("/api/country-groups")
    assert resp.status_code == 200
    data = resp.json()
    assert "continents" in data
    assert "blocs" in data
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && python -m pytest tests/test_api.py -v
```

Expected: ModuleNotFoundError

- [ ] **Step 3: Implement deps.py (shared dependencies)**

File: `backend/app/deps.py`

```python
import os
from app.models.database import TradeDB
from app.services.customs_api import CustomsAPIClient
from app.services.country_groups import CountryGroups

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
DB_PATH = os.environ.get("DB_PATH", os.path.join(os.path.dirname(__file__), "..", "trade_data.db"))

db = TradeDB(DB_PATH)
country_groups = CountryGroups(os.path.join(DATA_DIR, "country_groups.csv"))
customs_client = CustomsAPIClient(api_key=os.environ.get("CUSTOMS_API_KEY", ""))
```

- [ ] **Step 4: Implement main.py**

File: `backend/app/main.py`

```python
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from app.api import analyze, export  # noqa: E402

app = FastAPI(title="무역통계 분석 서비스")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router, prefix="/api")
app.include_router(export.router, prefix="/api")
```

- [ ] **Step 5: Implement analyze.py**

File: `backend/app/api/analyze.py`

```python
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator

from app.deps import db, country_groups, customs_client
from app.services.analyzer import analyze_trade_data

router = APIRouter()


class AnalyzeRequest(BaseModel):
    hs_codes: list[str]
    start_year: int
    end_year: int
    force_refresh: bool = False

    @field_validator("hs_codes")
    @classmethod
    def validate_hs_codes(cls, v):
        if len(v) == 0:
            raise ValueError("HS코드를 1개 이상 입력해주세요")
        if len(v) > 20:
            raise ValueError("HS코드는 최대 20개까지 입력 가능합니다")
        for code in v:
            if not code.isdigit() or len(code) < 2 or len(code) > 10:
                raise ValueError(f"올바르지 않은 HS코드: {code} (숫자 2~10자리)")
        return v

    @field_validator("end_year")
    @classmethod
    def validate_year_range(cls, v, info):
        start = info.data.get("start_year")
        if start and v - start >= 3:
            raise ValueError("연도 범위는 최대 3년입니다")
        if start and v < start:
            raise ValueError("종료연도가 시작연도보다 작습니다")
        return v


@router.post("/analyze")
async def analyze(req: AnalyzeRequest):
    # 1. 캐시 미스 확인
    to_fetch = []
    for hs_code in req.hs_codes:
        for year in range(req.start_year, req.end_year + 1):
            if req.force_refresh or not db.has_cached_data(hs_code, year):
                if req.force_refresh:
                    db.delete_cached_data(hs_code, year)
                to_fetch.append((hs_code, year))

    # 2. 캐시 미스 건 수집
    errors = []
    for hs_code, year in to_fetch:
        try:
            records = await customs_client.fetch(hs_code, year)
            if records:
                db.upsert_trade_data(records)
        except Exception as e:
            errors.append({"hs_code": hs_code, "year": year, "error": str(e)})

    # 3. DB에서 데이터 조회 + 분석
    rows = db.get_trade_data(req.hs_codes, req.start_year, req.end_year)

    if not rows and errors:
        raise HTTPException(status_code=502, detail={
            "message": "데이터 수집에 실패했습니다",
            "errors": errors,
        })

    result = analyze_trade_data(rows, country_groups)
    if errors:
        result["errors"] = errors

    return result


@router.get("/country-groups")
def get_country_groups():
    return {
        "continents": country_groups.list_continents(),
        "blocs": country_groups.list_blocs(),
    }
```

- [ ] **Step 6: Implement export.py**

File: `backend/app/api/export.py`

```python
import io
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from openpyxl.utils import get_column_letter

from app.deps import db, country_groups
from app.services.analyzer import analyze_trade_data
from app.api.analyze import AnalyzeRequest

router = APIRouter()


def _format_number(value: int) -> str:
    return f"{value:,}"


def _write_summary_sheet(ws, result: dict):
    ws.title = "요약"
    s = result["summary"]

    ws.append(["총수출액 (USD)", s["total_export"]])
    ws.append(["총수입액 (USD)", s["total_import"]])
    ws.append(["무역수지 (USD)", s["balance"]])
    ws.append(["수입 90% 누적 국가 수", s["cumulative_90_count"]])
    ws.append([])
    ws.append(["수입 상위 5개국"])
    ws.append(["순위", "국가코드", "국가명", "대륙", "수입액 (USD)", "비중 (%)"])
    for i, c in enumerate(s["top5_countries"], 1):
        ws.append([i, c["code"], c["name"], c["continent"], c["import_amount"], c["ratio"]])


def _write_countries_sheet(ws, countries: list[dict]):
    ws.title = "국가별 상세"
    ws.append(["순위", "국가코드", "국가명", "대륙", "수입액 (USD)", "비중 (%)", "누적 (%)", "수출액 (USD)"])
    for i, c in enumerate(countries, 1):
        ws.append([i, c["code"], c["name"], c["continent"],
                   c["import_amount"], c["import_ratio"], c["cumulative_ratio"],
                   c["export_amount"]])


def _write_trend_sheet(ws, trend: list[dict]):
    ws.title = "연도별 추이"
    ws.append(["연도", "수출액 (USD)", "수입액 (USD)", "무역수지 (USD)"])
    for t in trend:
        ws.append([t["year"], t["export"], t["import"], t["export"] - t["import"]])


@router.post("/export")
async def export_excel(req: AnalyzeRequest):
    rows = db.get_trade_data(req.hs_codes, req.start_year, req.end_year)
    result = analyze_trade_data(rows, country_groups)

    wb = Workbook()

    # 시트 1: 요약
    _write_summary_sheet(wb.active, result)

    # 시트 2: 국가별 상세
    ws2 = wb.create_sheet()
    _write_countries_sheet(ws2, result["countries"])

    # 시트 3: 연도별 추이
    ws3 = wb.create_sheet()
    _write_trend_sheet(ws3, result["trend"])

    # 시트 4+: HS코드별 개별 분석
    for hs_code, hs_data in result.get("by_hs_code", {}).items():
        ws = wb.create_sheet(title=f"HS {hs_code}")
        ws.append(["총수출액 (USD)", hs_data["summary"]["total_export"]])
        ws.append(["총수입액 (USD)", hs_data["summary"]["total_import"]])
        ws.append(["무역수지 (USD)", hs_data["summary"]["balance"]])
        ws.append([])
        ws.append(["순위", "국가코드", "국가명", "대륙", "수입액 (USD)", "비중 (%)", "누적 (%)", "수출액 (USD)"])
        for i, c in enumerate(hs_data["countries"], 1):
            ws.append([i, c["code"], c["name"], c["continent"],
                       c["import_amount"], c["import_ratio"], c["cumulative_ratio"],
                       c["export_amount"]])

    # 열 너비 자동 조정
    for ws in wb.worksheets:
        for col_idx in range(1, ws.max_column + 1):
            ws.column_dimensions[get_column_letter(col_idx)].width = 18

    # Excel 파일을 메모리에 저장
    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)

    hs_label = "_".join(req.hs_codes[:3])
    if len(req.hs_codes) > 3:
        hs_label += f"_외{len(req.hs_codes)-3}건"
    filename = f"trade_analysis_{hs_label}_{req.start_year}-{req.end_year}.xlsx"

    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
```

- [ ] **Step 7: Run tests**

```bash
cd backend && python -m pytest tests/test_api.py -v
```

Expected: All PASS

- [ ] **Step 8: Commit**

```bash
git add backend/app/deps.py backend/app/main.py backend/app/api/analyze.py backend/app/api/export.py backend/tests/test_api.py
git commit -m "feat: add FastAPI endpoints for analyze, export, and country-groups"
```

---

## Task 7: Backend Dockerfile

**Files:**
- Create: `backend/Dockerfile`

- [ ] **Step 1: Create Dockerfile**

File: `backend/Dockerfile`

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

- [ ] **Step 2: Commit**

```bash
git add backend/Dockerfile
git commit -m "chore: add backend Dockerfile"
```

---

## Task 8: Frontend Scaffolding

**Files:**
- Create: `frontend/` project via Vite, `frontend/src/types.ts`, `frontend/src/api/client.ts`, `frontend/src/utils/format.ts`

- [ ] **Step 1: Create Vite + React + TypeScript project**

```bash
cd C:/Users/ilhwa/Downloads/_cursors/12_trade-statistics
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
npm install recharts
npm install -D tailwindcss @tailwindcss/vite
```

- [ ] **Step 2: Configure Tailwind CSS**

File: `frontend/src/index.css` — replace contents:

```css
@import "tailwindcss";
```

File: `frontend/vite.config.ts`:

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
```

- [ ] **Step 3: Create types.ts**

File: `frontend/src/types.ts`

```typescript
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
```

- [ ] **Step 4: Create API client**

File: `frontend/src/api/client.ts`

```typescript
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
  const match = disposition.match(/filename=(.+)/);
  const filename = match ? match[1] : 'trade_analysis.xlsx';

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
```

- [ ] **Step 5: Create format utility**

File: `frontend/src/utils/format.ts`

```typescript
export function formatCurrency(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (abs >= 1_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000).toFixed(1)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}$${abs.toLocaleString()}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString();
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
```

- [ ] **Step 6: Commit**

```bash
cd C:/Users/ilhwa/Downloads/_cursors/12_trade-statistics
git add frontend/src/types.ts frontend/src/api/client.ts frontend/src/utils/format.ts frontend/vite.config.ts frontend/src/index.css frontend/package.json frontend/tsconfig*.json
git commit -m "feat: scaffold frontend with Vite, TypeScript, Tailwind, types, and API client"
```

---

## Task 9: Frontend Components — Use @frontend-design Skill

**Files:**
- Create: all component files in `frontend/src/components/`, `frontend/src/pages/Dashboard.tsx`, `frontend/src/App.tsx`

> **IMPORTANT:** This task MUST use the `frontend-design` skill to design and implement all UI components. Invoke the skill before writing any component code. The skill will generate production-grade, visually polished components.

- [ ] **Step 1: Invoke frontend-design skill**

Provide the skill with:
- The spec file: `docs/superpowers/specs/2026-03-20-trade-statistics-design.md`
- The types file: `frontend/src/types.ts`
- The layout diagram from the spec
- Component list: SearchPanel, SummaryCards, TrendChart, ImportPieChart, GroupFilter, CountryTable, DrilldownPanel, ExportButton
- Libraries: React, Recharts, Tailwind CSS
- Dashboard page assembles all components

The skill will output all component code. Follow its output exactly.

- [ ] **Step 2: Create each component file as directed by frontend-design**

Files to create:
- `frontend/src/components/SearchPanel.tsx`
- `frontend/src/components/SummaryCards.tsx`
- `frontend/src/components/TrendChart.tsx`
- `frontend/src/components/ImportPieChart.tsx`
- `frontend/src/components/GroupFilter.tsx`
- `frontend/src/components/CountryTable.tsx`
- `frontend/src/components/DrilldownPanel.tsx`
- `frontend/src/components/ExportButton.tsx`

- [ ] **Step 3: Create Dashboard page**

File: `frontend/src/pages/Dashboard.tsx`

Assembles all components. Manages state:
- `hsCodes`, `startYear`, `endYear` — from URL query params or user input
- `results` — from POST /api/analyze
- `loading` — loading state
- `activeGroup` — selected continent/bloc filter

URL state: syncs `?hs=0202,0203&from=2022&to=2024` with component state.

- [ ] **Step 4: Update App.tsx**

File: `frontend/src/App.tsx`

```typescript
import Dashboard from './pages/Dashboard'

function App() {
  return <Dashboard />
}

export default App
```

- [ ] **Step 5: Verify frontend builds**

```bash
cd frontend && npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/
git commit -m "feat: add dashboard UI with all components using frontend-design"
```

---

## Task 10: Docker Compose + Nginx

**Files:**
- Create: `docker-compose.yml`, `nginx/default.conf`, `frontend/Dockerfile`

- [ ] **Step 1: Create frontend Dockerfile**

File: `frontend/Dockerfile`

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

Note: nginx config is mounted via docker-compose volume, not COPY.

- [ ] **Step 2: Create nginx config**

File: `nginx/default.conf`

```nginx
server {
    listen 80;

    location /api/ {
        proxy_pass http://backend:8000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 120s;
    }

    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
}
```

- [ ] **Step 3: Create docker-compose.yml**

File: `docker-compose.yml`

```yaml
services:
  backend:
    build: ./backend
    ports:
      - "${BACKEND_PORT:-8012}:8000"
    env_file:
      - .env
    environment:
      - DB_PATH=/app/data/trade_data.db
    volumes:
      - trade-data:/app/data
    restart: unless-stopped

  frontend:
    build: ./frontend
    ports:
      - "${FRONTEND_PORT:-8093}:80"
    volumes:
      - ./nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - backend
    restart: unless-stopped

  frontend-dev:
    image: node:20-alpine
    working_dir: /app
    command: sh -c "npm install && npx vite --host 0.0.0.0 --port 5173"
    ports:
      - "${FRONTEND_DEV_PORT:-5181}:5173"
    volumes:
      - ./frontend:/app
      - /app/node_modules
    environment:
      - VITE_API_URL=http://backend:8000
    depends_on:
      - backend
    profiles:
      - dev

volumes:
  trade-data:
```

Note: `frontend-dev` uses a bind mount + node image directly instead of multi-stage build target, avoiding unnecessary `npm run build`. Vite proxy target inside Docker should use `http://backend:8000` — update `vite.config.ts` proxy to use `process.env.VITE_API_URL || 'http://localhost:8000'` or document that the dev container needs the env var.

- [ ] **Step 4: Verify docker compose builds**

```bash
cd C:/Users/ilhwa/Downloads/_cursors/12_trade-statistics
docker compose build
```

Expected: All services build successfully.

- [ ] **Step 5: Test with docker compose up**

```bash
docker compose up -d
```

Verify:
- `curl http://localhost:8012/api/country-groups` returns JSON
- `http://localhost:8093` serves the frontend

```bash
docker compose down
```

- [ ] **Step 6: Commit**

```bash
git add docker-compose.yml nginx/default.conf frontend/Dockerfile
git commit -m "feat: add Docker Compose with backend, frontend, and nginx"
```

---

## Task 11: Integration Test — End-to-End Verification

- [ ] **Step 1: Run backend tests**

```bash
cd backend && python -m pytest tests/ -v
```

Expected: All tests pass.

- [ ] **Step 2: Start services and test live API**

```bash
cd C:/Users/ilhwa/Downloads/_cursors/12_trade-statistics
docker compose up -d
```

Test analyze endpoint with real API:

```bash
curl -X POST http://localhost:8012/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"hs_codes":["0202"],"start_year":2024,"end_year":2024}'
```

Expected: JSON response with summary, countries, trend data.

- [ ] **Step 3: Test Excel export**

```bash
curl -X POST http://localhost:8012/api/export \
  -H "Content-Type: application/json" \
  -d '{"hs_codes":["0202"],"start_year":2024,"end_year":2024}' \
  --output test.xlsx
```

Expected: Valid xlsx file is created.

- [ ] **Step 4: Test frontend**

Open `http://localhost:8093` in browser:
1. Enter HS code "0202"
2. Select year 2024
3. Click 조회
4. Verify: summary cards, charts, table display data
5. Click 엑셀 다운로드 → file downloads

- [ ] **Step 5: Clean up and final commit**

```bash
docker compose down
rm -f test.xlsx
git add -A
git commit -m "chore: integration test passed, project ready"
```
