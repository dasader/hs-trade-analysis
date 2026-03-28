# Supply Chain Risk Diagnosis Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add supply chain risk diagnosis (4 indicators + overall score) to the trade statistics API and dashboard UI.

**Architecture:** Backend computes all risk indicators in a new `risk_analyzer.py` module, called from `analyzer.py`. Thresholds are configurable via environment variables in `config.py`. Frontend replaces the 4th SummaryCard with a clickable risk score card that expands a 2x2 detail panel.

**Tech Stack:** Python (statistics module), FastAPI, React, TypeScript, Tailwind CSS

---

## File Structure

| Action | Path | Responsibility |
|--------|------|---------------|
| Create | `backend/app/services/risk_analyzer.py` | Compute 4 risk indicators + overall score |
| Create | `backend/tests/test_risk_analyzer.py` | Unit tests for all indicator calculations |
| Modify | `backend/app/config.py:12` | Add risk threshold env vars |
| Modify | `backend/app/services/analyzer.py:106-117` | Call risk_analyzer, add to summary |
| Modify | `backend/tests/test_api.py:52-65` | Assert supply_chain_risk in response |
| Modify | `frontend/src/types.ts:22-28` | Add SupplyChainRisk, RiskIndicator types |
| Create | `frontend/src/components/RiskDetailPanel.tsx` | 2x2 grid detail panel |
| Modify | `frontend/src/components/SummaryCards.tsx` | Replace 4th card, add expand toggle |

---

### Task 1: Backend Config — Risk Thresholds

**Files:**
- Modify: `backend/app/config.py:12`

- [ ] **Step 1: Add risk threshold config variables**

Append to end of `backend/app/config.py`:

```python
# Supply chain risk thresholds (comma-separated: safe,moderate,caution boundaries)
RISK_HHI_THRESHOLDS = [float(x) for x in os.environ.get("RISK_HHI_THRESHOLDS", "1000,1800,2500").split(",")]
RISK_TOP1_THRESHOLDS = [float(x) for x in os.environ.get("RISK_TOP1_THRESHOLDS", "20,40,60").split(",")]
RISK_CV_THRESHOLDS = [float(x) for x in os.environ.get("RISK_CV_THRESHOLDS", "0.15,0.3,0.5").split(",")]
RISK_DIVERSITY_COUNTRY_THRESHOLDS = [float(x) for x in os.environ.get("RISK_DIVERSITY_COUNTRY_THRESHOLDS", "5,10,15").split(",")]
RISK_DIVERSITY_CONTINENT_THRESHOLDS = [float(x) for x in os.environ.get("RISK_DIVERSITY_CONTINENT_THRESHOLDS", "2,3,4").split(",")]
RISK_DIVERSITY_REMAINING_THRESHOLDS = [float(x) for x in os.environ.get("RISK_DIVERSITY_REMAINING_THRESHOLDS", "10,25,40").split(",")]
RISK_WEIGHTS = [float(x) for x in os.environ.get("RISK_WEIGHTS", "30,25,25,20").split(",")]
```

- [ ] **Step 2: Verify config loads without errors**

Run: `cd backend && python -c "from app.config import RISK_HHI_THRESHOLDS, RISK_WEIGHTS; print(RISK_HHI_THRESHOLDS, RISK_WEIGHTS)"`

Expected: `[1000.0, 1800.0, 2500.0] [30.0, 25.0, 25.0, 20.0]`

- [ ] **Step 3: Commit**

```bash
git add backend/app/config.py
git commit -m "feat: add risk threshold config variables"
```

---

### Task 2: Backend Core — Risk Analyzer Module (TDD)

**Files:**
- Create: `backend/tests/test_risk_analyzer.py`
- Create: `backend/app/services/risk_analyzer.py`

- [ ] **Step 1: Write failing tests for all indicators**

Create `backend/tests/test_risk_analyzer.py`:

```python
from app.services.risk_analyzer import calculate_supply_chain_risk


def _make_countries(ratios: list[float], continents: list[str] | None = None):
    """Helper: build country list from import ratios."""
    if continents is None:
        continents = ["아시아"] * len(ratios)
    result = []
    for i, (ratio, continent) in enumerate(zip(ratios, continents)):
        result.append({
            "code": f"C{i:02d}",
            "name": f"Country{i}",
            "continent": continent,
            "import_ratio": ratio,
            "import_amount": ratio * 1000,
        })
    return result


class TestHHI:
    def test_single_country_max(self):
        countries = _make_countries([100.0])
        risk = calculate_supply_chain_risk(countries, [1000])
        assert risk["indicators"]["hhi"]["value"] == 10000.0
        assert risk["indicators"]["hhi"]["grade"] == "위험"

    def test_equal_distribution(self):
        countries = _make_countries([10.0] * 10)
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["hhi"]["value"] == 1000.0
        assert risk["indicators"]["hhi"]["grade"] == "안전"

    def test_moderate_concentration(self):
        countries = _make_countries([40.0, 30.0, 15.0, 10.0, 5.0])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        # HHI = 40^2 + 30^2 + 15^2 + 10^2 + 5^2 = 1600+900+225+100+25 = 2850
        assert risk["indicators"]["hhi"]["value"] == 2850.0
        assert risk["indicators"]["hhi"]["grade"] == "위험"


class TestTop1Dependency:
    def test_high_dependency(self):
        countries = _make_countries([65.0, 20.0, 15.0])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["top1_dependency"]["value"] == 65.0
        assert risk["indicators"]["top1_dependency"]["grade"] == "위험"
        assert risk["indicators"]["top1_dependency"]["country_name"] == "Country0"

    def test_low_dependency(self):
        countries = _make_countries([15.0, 14.0, 13.0, 12.0, 11.0, 10.0, 9.0, 8.0, 8.0])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["top1_dependency"]["value"] == 15.0
        assert risk["indicators"]["top1_dependency"]["grade"] == "안전"


class TestVolatility:
    def test_zero_volatility(self):
        monthly_imports = [1000] * 12
        countries = _make_countries([50.0, 50.0])
        risk = calculate_supply_chain_risk(countries, monthly_imports)
        assert risk["indicators"]["volatility"]["value"] == 0.0
        assert risk["indicators"]["volatility"]["grade"] == "안전"

    def test_high_volatility(self):
        monthly_imports = [100, 5000, 200, 4000, 300, 3500, 150, 4500, 250, 3000, 100, 5000]
        countries = _make_countries([50.0, 50.0])
        risk = calculate_supply_chain_risk(countries, monthly_imports)
        assert risk["indicators"]["volatility"]["value"] > 0.5
        assert risk["indicators"]["volatility"]["grade"] == "위험"

    def test_single_month(self):
        """With only 1 month of data, CV should be 0 (not enough data)."""
        countries = _make_countries([100.0])
        risk = calculate_supply_chain_risk(countries, [5000])
        assert risk["indicators"]["volatility"]["value"] == 0.0
        assert risk["indicators"]["volatility"]["grade"] == "안전"


class TestDiversity:
    def test_high_diversity(self):
        ratios = [6.0] * 16 + [4.0]  # 17 countries
        continents = ["아시아"] * 4 + ["유럽"] * 4 + ["북미"] * 4 + ["남미"] * 4 + ["아프리카"]
        countries = _make_countries(ratios, continents)
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["diversity"]["grade"] == "안전"

    def test_low_diversity(self):
        countries = _make_countries([60.0, 30.0, 10.0], ["아시아", "아시아", "아시아"])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["diversity"]["grade"] == "위험"


class TestOverall:
    def test_overall_score_range(self):
        countries = _make_countries([50.0, 30.0, 20.0])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert 0 <= risk["overall_score"] <= 100
        assert risk["overall_grade"] in ("안전", "양호", "주의", "위험")

    def test_empty_countries(self):
        risk = calculate_supply_chain_risk([], [])
        assert risk["overall_score"] == 0
        assert risk["overall_grade"] == "안전"
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd backend && python -m pytest tests/test_risk_analyzer.py -v`

Expected: FAIL — `ModuleNotFoundError: No module named 'app.services.risk_analyzer'`

- [ ] **Step 3: Implement risk_analyzer.py**

Create `backend/app/services/risk_analyzer.py`:

```python
import statistics

from app.config import (
    RISK_HHI_THRESHOLDS,
    RISK_TOP1_THRESHOLDS,
    RISK_CV_THRESHOLDS,
    RISK_DIVERSITY_COUNTRY_THRESHOLDS,
    RISK_DIVERSITY_CONTINENT_THRESHOLDS,
    RISK_DIVERSITY_REMAINING_THRESHOLDS,
    RISK_WEIGHTS,
)

GRADES = ["안전", "양호", "주의", "위험"]


def _grade_from_thresholds(value: float, thresholds: list[float], higher_is_worse: bool = True) -> tuple[str, float]:
    """Return (grade, score 0-100) for a value given 3 thresholds.

    thresholds = [t1, t2, t3] define 4 zones.
    higher_is_worse=True: below t1 = 안전, above t3 = 위험.
    higher_is_worse=False: above t3 = 안전, below t1 = 위험 (inverted).
    """
    t1, t2, t3 = thresholds
    if higher_is_worse:
        if value <= t1:
            score = (value / t1) * 25 if t1 > 0 else 0
            return GRADES[0], score
        elif value <= t2:
            score = 25 + ((value - t1) / (t2 - t1)) * 25
            return GRADES[1], score
        elif value <= t3:
            score = 50 + ((value - t2) / (t3 - t2)) * 25
            return GRADES[2], score
        else:
            score = min(75 + ((value - t3) / max(t3, 1)) * 25, 100)
            return GRADES[3], score
    else:
        if value >= t3:
            score = max(25 - ((value - t3) / max(t3, 1)) * 25, 0)
            return GRADES[0], score
        elif value >= t2:
            score = 25 + ((t3 - value) / (t3 - t2)) * 25
            return GRADES[1], score
        elif value >= t1:
            score = 50 + ((t2 - value) / (t2 - t1)) * 25
            return GRADES[2], score
        else:
            score = min(75 + ((t1 - value) / max(t1, 1)) * 25, 100)
            return GRADES[3], score


def _calc_hhi(countries: list[dict]) -> dict:
    hhi = sum(c["import_ratio"] ** 2 for c in countries)
    grade, score = _grade_from_thresholds(hhi, RISK_HHI_THRESHOLDS)

    top3_total = sum(c["import_ratio"] for c in countries[:3])
    description = f"상위 3개국이 수입의 {top3_total:.0f}%를 차지"

    return {"value": round(hhi, 1), "score": round(score, 1), "grade": grade, "description": description}


def _calc_top1(countries: list[dict]) -> dict:
    if not countries:
        return {"value": 0, "score": 0, "grade": GRADES[0], "country_name": "-", "description": "수입 데이터 없음"}

    top = countries[0]
    value = top["import_ratio"]
    grade, score = _grade_from_thresholds(value, RISK_TOP1_THRESHOLDS)

    return {
        "value": round(value, 1),
        "score": round(score, 1),
        "grade": grade,
        "country_name": top["name"],
        "description": f"{top['name']} 단일국에 {value:.1f}% 의존",
    }


def _calc_volatility(monthly_imports: list[float]) -> dict:
    if len(monthly_imports) < 2:
        return {"value": 0.0, "score": 0.0, "grade": GRADES[0], "description": "데이터 부족으로 산출 불가"}

    mean = statistics.mean(monthly_imports)
    if mean == 0:
        return {"value": 0.0, "score": 0.0, "grade": GRADES[0], "description": "수입액 없음"}

    stdev = statistics.stdev(monthly_imports)
    cv = round(stdev / mean, 2)
    grade, score = _grade_from_thresholds(cv, RISK_CV_THRESHOLDS)

    return {"value": cv, "score": round(score, 1), "grade": grade, "description": f"월별 수입액 변동계수 {cv}"}


def _calc_diversity(countries: list[dict]) -> dict:
    if not countries:
        return {
            "value": 0, "score": 100.0, "grade": GRADES[3],
            "continent_count": 0, "remaining_ratio": 0.0,
            "description": "수입 데이터 없음",
        }

    active_countries = [c for c in countries if c["import_amount"] > 0]
    country_count = len(active_countries)
    continent_count = len({c["continent"] for c in active_countries if c["continent"]})
    top3_ratio = sum(c["import_ratio"] for c in countries[:3])
    remaining_ratio = round(100.0 - top3_ratio, 1)

    _, country_score = _grade_from_thresholds(country_count, RISK_DIVERSITY_COUNTRY_THRESHOLDS, higher_is_worse=False)
    _, continent_score = _grade_from_thresholds(continent_count, RISK_DIVERSITY_CONTINENT_THRESHOLDS, higher_is_worse=False)
    _, remaining_score = _grade_from_thresholds(remaining_ratio, RISK_DIVERSITY_REMAINING_THRESHOLDS, higher_is_worse=False)

    score = country_score * 0.4 + continent_score * 0.3 + remaining_score * 0.3
    score = round(score, 1)

    grade_idx = 0 if score < 25 else (1 if score < 50 else (2 if score < 75 else 3))
    grade = GRADES[grade_idx]

    description = f"{country_count}개국 {continent_count}대륙에서 수입, Top3 제외 {remaining_ratio}% 잔여"

    return {
        "value": country_count,
        "score": score,
        "grade": grade,
        "continent_count": continent_count,
        "remaining_ratio": remaining_ratio,
        "description": description,
    }


def calculate_supply_chain_risk(countries: list[dict], monthly_imports: list[float]) -> dict:
    """Calculate supply chain risk indicators.

    Args:
        countries: List of country dicts sorted by import_amount desc.
                   Each must have: import_ratio, import_amount, name, continent.
        monthly_imports: List of monthly total import amounts.

    Returns:
        Dict with overall_score, overall_grade, and indicators.
    """
    if not countries:
        return {
            "overall_score": 0,
            "overall_grade": GRADES[0],
            "indicators": {
                "hhi": {"value": 0, "score": 0, "grade": GRADES[0], "description": "수입 데이터 없음"},
                "top1_dependency": {"value": 0, "score": 0, "grade": GRADES[0], "country_name": "-", "description": "수입 데이터 없음"},
                "volatility": {"value": 0, "score": 0, "grade": GRADES[0], "description": "수입 데이터 없음"},
                "diversity": {"value": 0, "score": 0, "grade": GRADES[0], "continent_count": 0, "remaining_ratio": 0, "description": "수입 데이터 없음"},
            },
        }

    hhi = _calc_hhi(countries)
    top1 = _calc_top1(countries)
    volatility = _calc_volatility(monthly_imports)
    diversity = _calc_diversity(countries)

    w = RISK_WEIGHTS
    total_weight = sum(w)
    overall_score = round(
        (hhi["score"] * w[0] + top1["score"] * w[1] + volatility["score"] * w[2] + diversity["score"] * w[3])
        / total_weight,
        1,
    )

    grade_idx = 0 if overall_score < 25 else (1 if overall_score < 50 else (2 if overall_score < 75 else 3))

    return {
        "overall_score": overall_score,
        "overall_grade": GRADES[grade_idx],
        "indicators": {
            "hhi": hhi,
            "top1_dependency": top1,
            "volatility": volatility,
            "diversity": diversity,
        },
    }
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd backend && python -m pytest tests/test_risk_analyzer.py -v`

Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/services/risk_analyzer.py backend/tests/test_risk_analyzer.py
git commit -m "feat: add supply chain risk analyzer with tests"
```

---

### Task 3: Backend Integration — Wire Risk Into Analyzer

**Files:**
- Modify: `backend/app/services/analyzer.py:106-117`
- Modify: `backend/tests/test_api.py:52-65`

- [ ] **Step 1: Write failing test — API response includes supply_chain_risk**

Add to `test_analyze_returns_result` in `backend/tests/test_api.py`, after `assert data["summary"]["total_import"] > 0` (line 65):

```python
    assert "supply_chain_risk" in data["summary"]
    risk = data["summary"]["supply_chain_risk"]
    assert "overall_score" in risk
    assert "overall_grade" in risk
    assert "indicators" in risk
    assert set(risk["indicators"].keys()) == {"hhi", "top1_dependency", "volatility", "diversity"}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && python -m pytest tests/test_api.py::test_analyze_returns_result -v`

Expected: FAIL — `KeyError: 'supply_chain_risk'`

- [ ] **Step 3: Integrate risk_analyzer into analyzer.py**

In `backend/app/services/analyzer.py`, add import at line 2:

```python
from app.services.risk_analyzer import calculate_supply_chain_risk
```

Then replace the `return` block (lines 106-126) with:

```python
    # Build monthly import totals for volatility calculation
    monthly_import_totals = [month_agg[ym]["import"] for ym in sorted(month_agg.keys())]

    # Calculate supply chain risk
    supply_chain_risk = calculate_supply_chain_risk(countries, monthly_import_totals)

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
            "supply_chain_risk": supply_chain_risk,
        },
        "trend": trend,
        "trend_monthly": trend_monthly,
        "countries": countries,
        "by_hs_code": by_hs_code,
        "country_groups": {
            "continents": country_groups.list_continents(),
            "blocs": country_groups.list_blocs(),
        },
    }
```

- [ ] **Step 4: Run all backend tests**

Run: `cd backend && python -m pytest tests/ -v`

Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/services/analyzer.py backend/tests/test_api.py
git commit -m "feat: integrate supply chain risk into analyze API response"
```

---

### Task 4: Frontend Types — Add Risk Types

**Files:**
- Modify: `frontend/src/types.ts:22-28`

- [ ] **Step 1: Add risk indicator and supply chain risk types**

In `frontend/src/types.ts`, add after the `Summary` interface (after line 28):

```typescript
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
```

Then add `supply_chain_risk` to the `Summary` interface (inside, after `cumulative_90_count`):

```typescript
export interface Summary {
  total_export: number;
  total_import: number;
  balance: number;
  top5_countries: Top5Country[];
  cumulative_90_count: number;
  supply_chain_risk: SupplyChainRisk;
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd frontend && npx tsc --noEmit`

Expected: No errors (existing code that reads `summary.supply_chain_risk` will now type-check once components are updated)

- [ ] **Step 3: Commit**

```bash
git add frontend/src/types.ts
git commit -m "feat: add SupplyChainRisk and RiskIndicator types"
```

---

### Task 5: Frontend — RiskDetailPanel Component

**Files:**
- Create: `frontend/src/components/RiskDetailPanel.tsx`

- [ ] **Step 1: Create the 2x2 detail panel component**

Create `frontend/src/components/RiskDetailPanel.tsx`:

```tsx
import type { SupplyChainRisk } from '../types';
import { formatNumber, formatPercent } from '../utils/format';

interface RiskDetailPanelProps {
  risk: SupplyChainRisk;
}

const GRADE_COLORS: Record<string, string> = {
  '안전': '#166534',
  '양호': '#2563eb',
  '주의': '#d97706',
  '위험': '#b91c1c',
};

function RiskCell({
  label,
  value,
  grade,
  score,
  description,
}: {
  label: string;
  value: string;
  grade: string;
  score: number;
  description: string;
}) {
  const color = GRADE_COLORS[grade] ?? '#a8a29e';

  return (
    <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase">
          {label}
        </span>
        <span
          className="text-[10px] font-bold text-white px-2 py-0.5"
          style={{ backgroundColor: color }}
        >
          {grade}
        </span>
      </div>
      <p className="text-xl font-extrabold tracking-tight text-[var(--color-ink)] font-display tabular-nums mb-2">
        {value}
      </p>
      <div className="h-[5px] bg-[var(--color-border)] overflow-hidden">
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${Math.min(score, 100)}%`, backgroundColor: color }}
        />
      </div>
      <p className="text-[11px] text-[var(--color-muted)] mt-2">{description}</p>
    </div>
  );
}

export default function RiskDetailPanel({ risk }: RiskDetailPanelProps) {
  const { hhi, top1_dependency, volatility, diversity } = risk.indicators;

  return (
    <div className="border border-[var(--color-border)] bg-[var(--color-surface)] p-5 animate-fade-up">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-[11px] font-bold tracking-wider text-[var(--color-ink)] uppercase">
          공급망 위험도 상세 분석
        </h4>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <RiskCell
          label="HHI 집중도"
          value={formatNumber(hhi.value)}
          grade={hhi.grade}
          score={hhi.score}
          description={hhi.description}
        />
        <RiskCell
          label="1위국 의존도"
          value={`${formatPercent(top1_dependency.value)} ${top1_dependency.country_name ?? ''}`}
          grade={top1_dependency.grade}
          score={top1_dependency.score}
          description={top1_dependency.description}
        />
        <RiskCell
          label="수입 변동성"
          value={`CV ${volatility.value}`}
          grade={volatility.grade}
          score={volatility.score}
          description={volatility.description}
        />
        <RiskCell
          label="대체 다양성"
          value={`${diversity.value}개국 ${diversity.continent_count ?? 0}대륙`}
          grade={diversity.grade}
          score={diversity.score}
          description={diversity.description}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd frontend && npx tsc --noEmit`

Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/RiskDetailPanel.tsx
git commit -m "feat: add RiskDetailPanel component"
```

---

### Task 6: Frontend — Replace 4th SummaryCard with Risk Card

**Files:**
- Modify: `frontend/src/components/SummaryCards.tsx`

- [ ] **Step 1: Rewrite SummaryCards with risk card and expandable detail panel**

Replace the entire content of `frontend/src/components/SummaryCards.tsx`:

```tsx
import { useState } from 'react';
import type { Summary } from '../types';
import { formatCurrency } from '../utils/format';
import RiskDetailPanel from './RiskDetailPanel';

interface SummaryCardsProps {
  summary: Summary;
}

const GRADE_COLORS: Record<string, string> = {
  '안전': 'var(--color-positive)',
  '양호': '#2563eb',
  '주의': '#d97706',
  '위험': 'var(--color-accent)',
};

const staticCards = [
  { key: 'total_export' as const, label: '총 수출액', border: 'border-l-[var(--color-positive)]' },
  { key: 'total_import' as const, label: '총 수입액', border: 'border-l-[var(--color-accent)]' },
  { key: 'balance' as const, label: '무역수지', border: 'border-l-[var(--color-ink)]' },
] as const;

export default function SummaryCards({ summary }: SummaryCardsProps) {
  const [expanded, setExpanded] = useState(false);
  const risk = summary.supply_chain_risk;
  const gradeColor = GRADE_COLORS[risk.overall_grade] ?? 'var(--color-faint)';

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[var(--color-border)]">
        {staticCards.map((card, idx) => (
          <div
            key={card.key}
            className={`bg-[var(--color-surface)] p-5 border-l-[3px] ${card.border} animate-fade-up`}
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <p className="text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase mb-2">
              {card.label}
            </p>
            <p className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] font-display tabular-nums">
              {formatCurrency(summary[card.key])}
            </p>
          </div>
        ))}

        {/* Risk score card */}
        <div
          className="bg-[var(--color-surface)] p-5 border-l-[3px] animate-fade-up cursor-pointer hover:bg-[var(--color-paper)] transition-colors"
          style={{ borderLeftColor: gradeColor, animationDelay: '180ms' }}
          onClick={() => setExpanded(!expanded)}
        >
          <p className="text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase mb-2">
            공급망 위험도
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] font-display tabular-nums">
              {risk.overall_score}
            </span>
            <span className="text-xs font-bold" style={{ color: gradeColor }}>
              {risk.overall_grade}
            </span>
          </div>
          <p className="text-[10px] text-[var(--color-faint)] mt-1">
            클릭하여 상세 보기 {expanded ? '▴' : '▾'}
          </p>
        </div>
      </div>

      {expanded && (
        <div className="mt-px">
          <RiskDetailPanel risk={risk} />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd frontend && npx tsc --noEmit`

Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/SummaryCards.tsx
git commit -m "feat: replace 4th summary card with supply chain risk score"
```

---

### Task 7: Full Integration Test

**Files:** (no new files — verification only)

- [ ] **Step 1: Run all backend tests**

Run: `cd backend && python -m pytest tests/ -v`

Expected: All tests PASS

- [ ] **Step 2: Run frontend type check**

Run: `cd frontend && npx tsc --noEmit`

Expected: No errors

- [ ] **Step 3: Final commit with version bump if applicable**

Only if all tests pass. No code changes needed — this step is verification only.
