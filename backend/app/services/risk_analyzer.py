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


def _grade_from_score(score: float) -> str:
    """Map a 0-100 risk score onto a grade label (every 25 points = one tier)."""
    idx = 0 if score < 25 else (1 if score < 50 else (2 if score < 75 else 3))
    return GRADES[idx]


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

    grade = _grade_from_score(score)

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
        Dict with overall_score, overall_grade, and per-indicator details.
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
    weighted = hhi["score"] * w[0] + top1["score"] * w[1] + volatility["score"] * w[2] + diversity["score"] * w[3]
    overall_score = round(weighted / total_weight, 1) if total_weight else 0.0

    return {
        "overall_score": overall_score,
        "overall_grade": _grade_from_score(overall_score),
        "indicators": {
            "hhi": hhi,
            "top1_dependency": top1,
            "volatility": volatility,
            "diversity": diversity,
        },
    }
