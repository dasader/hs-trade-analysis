# HSK 수출통제 품목 표시 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HSK 10자리 코드 입력 시 해당 품목이 전략물자 수출통제 대상인지 판별하고, 통제번호·카테고리를 대시보드에 표시한다.

**Architecture:** `HSK연계표_20260411.xlsx`(A=HSKCD, D=CNTRLNO)를 `backend/app/data/`로 복사하고, 기동 시 1회 메모리 로딩. `ExportControlService` 싱글턴이 10자리 정확 일치 조회 + 카테고리 파싱을 수행. `/api/analyze` 응답의 최상위와 각 `by_hs_code` 항목에 `export_control` 필드 추가. 프론트는 `ExportControlBanner`(상단/drilldown 공용) 및 `ExportControlChip`(drilldown 접힘 헤더) 두 컴포넌트로 표시.

**Tech Stack:** FastAPI, openpyxl, React + TypeScript + Tailwind, pytest

**Spec:** `docs/superpowers/specs/2026-04-13-hsk-export-control-design.md`

---

## 파일 구조

### 신규 파일
- `backend/app/data/hsk_export_control.xlsx` — 원본 엑셀 복사본
- `backend/app/services/export_control.py` — `ExportControlService` 및 `ExportControlResult` dataclass
- `backend/tests/test_export_control.py` — 서비스 단위 테스트
- `frontend/src/components/ExportControlBanner.tsx` — 상단/drilldown 공용 배너
- `frontend/src/components/ExportControlChip.tsx` — drilldown 접힘 행용 작은 배지

### 수정 파일
- `backend/app/deps.py` — `export_control_service` 인스턴스 추가
- `backend/app/services/analyzer.py` — `analyze_trade_data`에 `export_control_service` 파라미터 추가 및 필드 주입
- `backend/app/api/analyze.py` — `deps.export_control_service` 주입 전달
- `frontend/src/types.ts` — `ExportControl` 타입, `HsCodeResult` / `AnalysisResult` 확장
- `frontend/src/pages/Dashboard.tsx` — `ExportControlBanner` 배치
- `frontend/src/components/DrilldownPanel.tsx` — Chip + 펼침 시 Banner 삽입

---

## Task 1: 엑셀 파일 저장소 포함

**Files:**
- Create: `backend/app/data/hsk_export_control.xlsx`

- [ ] **Step 1: 원본 엑셀을 저장소로 복사**

Run:
```bash
cp "C:/Users/ilhwa/Downloads/HSK연계표_20260411.xlsx" backend/app/data/hsk_export_control.xlsx
```

- [ ] **Step 2: 복사본 구조 검증**

Run:
```bash
cd backend && python -c "import openpyxl; wb=openpyxl.load_workbook('app/data/hsk_export_control.xlsx', data_only=True); ws=wb.active; print('rows=',ws.max_row,'cols=',ws.max_column); print('header=',[c.value for c in ws[1]])"
```
Expected:
```
rows= 2162 cols= 4
header= ['HSKCD', 'HSKNM', 'HSENM', 'CNTRLNO']
```

- [ ] **Step 3: 커밋**

```bash
git add backend/app/data/hsk_export_control.xlsx
git commit -m "feat(data): add HSK export control list xlsx"
```

---

## Task 2: ExportControlService 기본 조회 테스트 (실패)

**Files:**
- Test: `backend/tests/test_export_control.py`

- [ ] **Step 1: 실패하는 테스트 작성**

Create `backend/tests/test_export_control.py`:
```python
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
```

- [ ] **Step 2: 테스트 실행해 실패 확인**

Run: `cd backend && python -m pytest tests/test_export_control.py -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.services.export_control'`

---

## Task 3: ExportControlService 기본 구현

**Files:**
- Create: `backend/app/services/export_control.py`

- [ ] **Step 1: 서비스 구현**

Create `backend/app/services/export_control.py`:
```python
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable

import openpyxl

CATEGORY_NAMES: dict[str, str] = {
    "0": "원자력전용품목",
    "1": "특수재료 및 관련장비",
    "2": "재료가공",
    "3": "전자",
    "4": "컴퓨터",
    "5": "통신 및 정보보안",
    "6": "센서 및 레이저",
    "7": "항법 및 항공전자",
    "8": "해양",
    "9": "항공우주 및 추진",
}


@dataclass(frozen=True)
class CategoryInfo:
    code: str
    name: str


@dataclass
class ExportControlResult:
    is_controlled: bool
    controls: list[str] = field(default_factory=list)
    categories: list[CategoryInfo] = field(default_factory=list)
    note: str | None = None
    controlled_count: int | None = None
    total_count: int | None = None

    def to_dict(self) -> dict:
        out: dict = {
            "is_controlled": self.is_controlled,
            "controls": list(self.controls),
            "categories": [{"code": c.code, "name": c.name} for c in self.categories],
            "note": self.note,
        }
        if self.controlled_count is not None:
            out["controlled_count"] = self.controlled_count
        if self.total_count is not None:
            out["total_count"] = self.total_count
        return out


def _normalize(code: str | None) -> str:
    if not code:
        return ""
    return "".join(ch for ch in code if ch.isdigit())


def _parse_controls(raw: str | None) -> list[str]:
    if not raw:
        return []
    return [p.strip() for p in str(raw).split(",") if p and p.strip()]


def _categories_from_controls(controls: Iterable[str]) -> list[CategoryInfo]:
    seen: dict[str, CategoryInfo] = {}
    for ctrl in controls:
        if not ctrl:
            continue
        first = ctrl[0]
        if first in CATEGORY_NAMES and first not in seen:
            seen[first] = CategoryInfo(code=first, name=CATEGORY_NAMES[first])
    return [seen[k] for k in sorted(seen.keys())]


class ExportControlService:
    def __init__(self, xlsx_path: Path) -> None:
        self._map: dict[str, list[str]] = {}
        try:
            self._load(xlsx_path)
        except Exception as exc:
            import logging
            logging.getLogger(__name__).warning(
                "Failed to load export control xlsx at %s: %s", xlsx_path, exc
            )

    def _load(self, xlsx_path: Path) -> None:
        wb = openpyxl.load_workbook(xlsx_path, data_only=True, read_only=True)
        ws = wb.active
        for i, row in enumerate(ws.iter_rows(values_only=True)):
            if i == 0:
                continue
            if not row:
                continue
            hsk = _normalize(str(row[0]) if row[0] is not None else "")
            if len(hsk) != 10:
                continue
            controls = _parse_controls(row[3] if len(row) > 3 else None)
            if controls:
                self._map[hsk] = controls

    def lookup(self, hs_code: str | None) -> ExportControlResult:
        code = _normalize(hs_code)
        if len(code) != 10:
            return ExportControlResult(
                is_controlled=False,
                note="10자리 HSK 코드 필요",
            )
        controls = self._map.get(code, [])
        if not controls:
            return ExportControlResult(is_controlled=False)
        return ExportControlResult(
            is_controlled=True,
            controls=controls,
            categories=_categories_from_controls(controls),
        )

    def aggregate(self, hs_codes: list[str]) -> ExportControlResult:
        total = len(hs_codes)
        merged_controls: list[str] = []
        seen_ctrl: set[str] = set()
        controlled_count = 0
        any_short = False
        for code in hs_codes:
            r = self.lookup(code)
            if r.note:
                any_short = True
            if r.is_controlled:
                controlled_count += 1
                for c in r.controls:
                    if c not in seen_ctrl:
                        seen_ctrl.add(c)
                        merged_controls.append(c)
        note = None
        if controlled_count == 0 and any_short and total > 0:
            note = "10자리 HSK 코드 필요"
        return ExportControlResult(
            is_controlled=controlled_count > 0,
            controls=merged_controls,
            categories=_categories_from_controls(merged_controls),
            note=note,
            controlled_count=controlled_count,
            total_count=total,
        )
```

- [ ] **Step 2: 테스트 실행해 통과 확인**

Run: `cd backend && python -m pytest tests/test_export_control.py -v`
Expected: 2 PASS

- [ ] **Step 3: 커밋**

```bash
git add backend/app/services/export_control.py backend/tests/test_export_control.py
git commit -m "feat(backend): add ExportControlService with HSK 10-digit lookup"
```

---

## Task 4: 미매칭 / 짧은 코드 / 잘못된 입력 테스트

**Files:**
- Test: `backend/tests/test_export_control.py`

- [ ] **Step 1: 테스트 추가**

Append to `backend/tests/test_export_control.py`:
```python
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
```

- [ ] **Step 2: 테스트 실행해 통과 확인**

Run: `cd backend && python -m pytest tests/test_export_control.py -v`
Expected: 모든 케이스 PASS

- [ ] **Step 3: 커밋**

```bash
git add backend/tests/test_export_control.py
git commit -m "test(backend): cover miss/short/invalid inputs for ExportControlService"
```

---

## Task 5: aggregate 다중 HSK 테스트

**Files:**
- Test: `backend/tests/test_export_control.py`

- [ ] **Step 1: 테스트 추가**

Append to `backend/tests/test_export_control.py`:
```python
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
```

- [ ] **Step 2: 테스트 실행해 통과 확인**

Run: `cd backend && python -m pytest tests/test_export_control.py -v`
Expected: 모든 PASS

- [ ] **Step 3: 커밋**

```bash
git add backend/tests/test_export_control.py
git commit -m "test(backend): cover ExportControlService.aggregate"
```

---

## Task 6: deps.py에 서비스 인스턴스 추가

**Files:**
- Modify: `backend/app/deps.py`

- [ ] **Step 1: deps.py 수정**

Edit `backend/app/deps.py` — 전체 파일을 다음으로 교체:
```python
import os
from dotenv import load_dotenv

load_dotenv()

from app.models.database import TradeDB
from app.services.customs_api import CustomsAPIClient
from app.services.country_groups import CountryGroups
from app.services.export_control import ExportControlService
from pathlib import Path

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
DB_PATH = os.environ.get("DB_PATH", os.path.join(os.path.dirname(__file__), "..", "trade_data.db"))

db = TradeDB(DB_PATH)
country_groups = CountryGroups(os.path.join(DATA_DIR, "country_groups.csv"))
customs_client = CustomsAPIClient(api_key=os.environ.get("CUSTOMS_API_KEY", ""))
export_control_service = ExportControlService(Path(DATA_DIR) / "hsk_export_control.xlsx")
```

- [ ] **Step 2: 앱이 import 에러 없이 로드되는지 확인**

Run: `cd backend && python -c "from app.main import app; print('ok')"`
Expected: `ok`

- [ ] **Step 3: 커밋**

```bash
git add backend/app/deps.py
git commit -m "feat(backend): wire ExportControlService into deps"
```

---

## Task 7: analyzer.py에 export_control 주입 — 테스트 먼저

**Files:**
- Test: `backend/tests/test_analyzer_export_control.py`

- [ ] **Step 1: 실패하는 테스트 작성**

Create `backend/tests/test_analyzer_export_control.py`:
```python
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
```

- [ ] **Step 2: 테스트 실행해 실패 확인**

Run: `cd backend && python -m pytest tests/test_analyzer_export_control.py -v`
Expected: FAIL — `analyze_trade_data()` 시그니처 불일치 또는 export_control 키 없음

---

## Task 8: analyzer.py 수정

**Files:**
- Modify: `backend/app/services/analyzer.py`

- [ ] **Step 1: 시그니처에 export_control_service 추가 및 결과 주입**

`backend/app/services/analyzer.py`:

시그니처 교체:
```python
def analyze_trade_data(rows: list[dict], country_groups, export_control_service=None) -> dict:
```

하위 `by_hs_code` 루프를 다음으로 교체:
```python
    by_hs_code = {}
    hs_codes = sorted(by_hs.keys())
    if len(hs_codes) > 1:
        for hs_code in hs_codes:
            sub_result = analyze_trade_data(by_hs[hs_code], country_groups, export_control_service)
            del sub_result["by_hs_code"]
            del sub_result["country_groups"]
            by_hs_code[hs_code] = sub_result
```

최종 반환 dict 바로 위에 다음을 추가:
```python
    if export_control_service is not None:
        if len(hs_codes) > 1:
            ec_top = export_control_service.aggregate(hs_codes).to_dict()
            for hs_code in hs_codes:
                by_hs_code[hs_code]["export_control"] = (
                    export_control_service.lookup(hs_code).to_dict()
                )
        elif len(hs_codes) == 1:
            ec_top = export_control_service.lookup(hs_codes[0]).to_dict()
        else:
            ec_top = {"is_controlled": False, "controls": [], "categories": [], "note": None}
    else:
        ec_top = {"is_controlled": False, "controls": [], "categories": [], "note": None}
```

최종 반환 dict의 마지막 엔트리로 `"export_control": ec_top,` 추가.

- [ ] **Step 2: 테스트 실행해 통과 확인**

Run: `cd backend && python -m pytest tests/test_analyzer_export_control.py tests/test_export_control.py -v`
Expected: 모두 PASS

- [ ] **Step 3: 기존 테스트 회귀 확인**

Run: `cd backend && python -m pytest -v`
Expected: 전체 PASS

- [ ] **Step 4: 커밋**

```bash
git add backend/app/services/analyzer.py backend/tests/test_analyzer_export_control.py
git commit -m "feat(backend): inject export_control into analyze results"
```

---

## Task 9: /api/analyze 라우터에 서비스 전달

**Files:**
- Modify: `backend/app/api/analyze.py`

- [ ] **Step 1: import 및 호출 수정**

Edit `backend/app/api/analyze.py`:

- import 라인 수정:
```python
from app.deps import db, country_groups, customs_client, export_control_service
```
- `result = analyze_trade_data(rows, country_groups)` → `result = analyze_trade_data(rows, country_groups, export_control_service)`

- [ ] **Step 2: 엔드투엔드 확인**

Run: `cd backend && python -c "from app.main import app; print('ok')"`
Expected: `ok`

- [ ] **Step 3: 커밋**

```bash
git add backend/app/api/analyze.py
git commit -m "feat(backend): pass ExportControlService to /analyze"
```

---

## Task 10: 프론트 타입 확장

**Files:**
- Modify: `frontend/src/types.ts`

- [ ] **Step 1: 타입 추가 및 기존 인터페이스 확장**

Edit `frontend/src/types.ts` — 파일 맨 아래에 추가:
```ts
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
```

`HsCodeResult` 인터페이스 안에 `export_control?: ExportControl;` 추가.
`AnalysisResult` 인터페이스 안에도 `export_control?: ExportControl;` 추가 (extends 이후 최상위 필드).

- [ ] **Step 2: 타입체크**

Run: `cd frontend && npx tsc --noEmit`
Expected: 에러 없음

- [ ] **Step 3: 커밋**

```bash
git add frontend/src/types.ts
git commit -m "feat(frontend): add ExportControl types"
```

---

## Task 11: ExportControlBanner 컴포넌트

**Files:**
- Create: `frontend/src/components/ExportControlBanner.tsx`

- [ ] **Step 1: 컴포넌트 작성**

Create `frontend/src/components/ExportControlBanner.tsx`:
```tsx
import type { ExportControl } from '../types';

interface Props {
  control?: ExportControl;
}

export default function ExportControlBanner({ control }: Props) {
  if (!control) return null;

  const { is_controlled, controls, categories, note, controlled_count, total_count } = control;

  if (!is_controlled && note) {
    return (
      <div className="bg-[var(--color-paper)] border border-[var(--color-border)] px-5 py-3 flex items-center gap-3">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-faint)]" aria-hidden />
        <span className="text-xs font-bold tracking-wide uppercase font-display text-[var(--color-muted)]">
          수출통제
        </span>
        <span className="text-sm text-[var(--color-muted)]">10자리 HSK 코드 입력 시 확인 가능</span>
      </div>
    );
  }

  if (!is_controlled) {
    return (
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] px-5 py-3 flex items-center gap-3">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-faint)]" aria-hidden />
        <span className="text-xs font-bold tracking-wide uppercase font-display text-[var(--color-ink)]">
          수출통제
        </span>
        <span className="text-sm text-[var(--color-muted)]">해당 없음</span>
      </div>
    );
  }

  const summary =
    typeof controlled_count === 'number' && typeof total_count === 'number' && total_count > 1
      ? `총 ${total_count}개 품목 중 ${controlled_count}개가 수출통제 대상`
      : '이 품목은 전략물자 수출통제 대상입니다';

  return (
    <div className="relative bg-[var(--color-surface)] border border-[var(--color-accent)] px-5 py-4">
      <span
        className="absolute left-0 top-0 bottom-0 w-1 bg-[var(--color-accent)]"
        aria-hidden
      />
      <div className="pl-3 space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold tracking-wide uppercase font-display text-[var(--color-accent)]">
            수출통제 대상
          </span>
          <span className="text-sm text-[var(--color-ink)]">{summary}</span>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <span
                key={cat.code}
                className="px-2.5 py-1 text-xs font-mono font-bold bg-[var(--color-paper)] text-[var(--color-ink)] border border-[var(--color-accent)]"
              >
                {cat.code}. {cat.name}
              </span>
            ))}
          </div>
        )}

        {controls.length > 0 && (
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <span className="text-xs text-[var(--color-muted)] uppercase tracking-wide font-display font-bold">
              통제번호
            </span>
            {controls.map((c) => (
              <span key={c} className="text-xs font-mono text-[var(--color-ink)]">
                {c}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 타입체크**

Run: `cd frontend && npx tsc --noEmit`
Expected: 에러 없음

- [ ] **Step 3: 커밋**

```bash
git add frontend/src/components/ExportControlBanner.tsx
git commit -m "feat(frontend): add ExportControlBanner component"
```

---

## Task 12: ExportControlChip 컴포넌트

**Files:**
- Create: `frontend/src/components/ExportControlChip.tsx`

- [ ] **Step 1: 컴포넌트 작성**

Create `frontend/src/components/ExportControlChip.tsx`:
```tsx
import type { ExportControl } from '../types';

interface Props {
  control?: ExportControl;
}

export default function ExportControlChip({ control }: Props) {
  if (!control || !control.is_controlled) return null;

  return (
    <span
      title="수출통제 대상 품목"
      className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase font-display border border-[var(--color-accent)] text-[var(--color-accent)] bg-[var(--color-surface)]"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)]" aria-hidden />
      통제
    </span>
  );
}
```

- [ ] **Step 2: 타입체크**

Run: `cd frontend && npx tsc --noEmit`
Expected: 에러 없음

- [ ] **Step 3: 커밋**

```bash
git add frontend/src/components/ExportControlChip.tsx
git commit -m "feat(frontend): add ExportControlChip indicator"
```

---

## Task 13: Dashboard 상단에 배너 배치

**Files:**
- Modify: `frontend/src/pages/Dashboard.tsx`

- [ ] **Step 1: import 추가**

Add near other component imports:
```tsx
import ExportControlBanner from '../components/ExportControlBanner';
```

- [ ] **Step 2: 렌더 위치 수정**

`<SummaryCards summary={results.summary} />` 바로 위에 다음 줄 삽입:
```tsx
<ExportControlBanner control={results.export_control} />
```

- [ ] **Step 3: 개발 서버로 수동 확인**

Run: `docker compose up backend frontend-dev`

브라우저에서 `http://localhost:5181` 접속 후:
- HSK `2504900000` 단일 입력 → 상단 배너에 빨간 "수출통제 대상" 표시, 카테고리 0/1/2 칩 확인
- HSK `2504900000,9999999999` 다중 입력 → "총 2개 중 1개" 요약 확인
- HSK `250490` (6자리) 단일 입력 → 회색 "10자리 HSK 코드 입력 시 확인 가능" 표시

- [ ] **Step 4: 커밋**

```bash
git add frontend/src/pages/Dashboard.tsx
git commit -m "feat(frontend): show ExportControlBanner above summary cards"
```

---

## Task 14: DrilldownPanel에 Chip + 펼침 배너

**Files:**
- Modify: `frontend/src/components/DrilldownPanel.tsx`

- [ ] **Step 1: import 추가**

Add:
```tsx
import ExportControlBanner from './ExportControlBanner';
import ExportControlChip from './ExportControlChip';
```

- [ ] **Step 2: 접힘 헤더에 Chip 삽입**

기존 HSK 코드 배지 `<span>...{code}</span>` 바로 뒤에 Chip 추가:
```tsx
<span className="px-2.5 py-1 text-xs font-mono font-bold bg-[var(--color-paper)] text-[var(--color-ink)] border border-[var(--color-border)]">
  {code}
</span>
<ExportControlChip control={result.export_control} />
```

- [ ] **Step 3: 펼침 영역 최상단에 Banner 삽입**

`{isOpen && (` 블록 내부, `<div className="px-5 pb-5 space-y-4 border-t border-[var(--color-border)]">` 안의 **맨 첫 번째 자식**으로 다음을 추가(Mini summary 직전):
```tsx
<div className="mt-4">
  <ExportControlBanner control={result.export_control} />
</div>
```

- [ ] **Step 4: 타입체크 + 수동 확인**

Run: `cd frontend && npx tsc --noEmit`
Expected: 에러 없음

브라우저에서:
- 다중 HSK 입력 (예: `2504900000,2604000000,9999999999`) → drilldown 각 행 헤더에서 통제 HSK에만 "통제" 칩 표시
- 각 행 펼치면 Mini summary 위에 배너 표시

- [ ] **Step 5: 커밋**

```bash
git add frontend/src/components/DrilldownPanel.tsx
git commit -m "feat(frontend): show export control chip and banner in DrilldownPanel"
```

---

## Task 15: 전체 회귀 확인

- [ ] **Step 1: 백엔드 전체 테스트**

Run: `cd backend && python -m pytest -v`
Expected: 전체 PASS

- [ ] **Step 2: 프론트 타입체크 + 빌드**

Run: `cd frontend && npx tsc --noEmit && npm run build`
Expected: 에러 없음

- [ ] **Step 3: 최종 수동 검증 체크리스트**

브라우저에서 다음 시나리오 확인:
- [ ] 단일 10자리 통제품목 (2504900000) → 상단 빨간 배너 + 카테고리 칩
- [ ] 단일 10자리 비통제품목 → 상단 회색 "해당 없음"
- [ ] 단일 6자리 → 상단 회색 "10자리 HSK 코드 입력 시 확인 가능"
- [ ] 다중 HSK (통제+비통제 혼합) → 상단 "총 N개 중 M개" 요약, drilldown 헤더 chip, 펼침 시 배너

---

## 참고
- 모든 색상은 `frontend/src/index.css`의 기존 CSS 변수만 사용 (신규 색상 도입 금지)
- 사각 모서리, `tracking-wide uppercase font-display` 패턴은 기존 컴포넌트(DrilldownPanel, SummaryCards)와 일치
- 엑셀 로딩 실패는 로그만 남기고 빈 맵으로 동작 — 앱 기동을 막지 않음
