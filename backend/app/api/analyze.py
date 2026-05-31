from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator

from app.config import MAX_HS_CODES, MAX_YEAR_RANGE
from app.deps import db, country_groups, customs_client, export_control_service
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
        if len(v) > MAX_HS_CODES:
            raise ValueError(f"HS코드는 최대 {MAX_HS_CODES}개까지 입력 가능합니다")
        for code in v:
            if not code.isdigit() or len(code) < 2 or len(code) > 10:
                raise ValueError(f"올바르지 않은 HS코드: {code} (숫자 2~10자리)")
        return v

    @field_validator("end_year")
    @classmethod
    def validate_year_range(cls, v, info):
        start = info.data.get("start_year")
        if start and v - start >= MAX_YEAR_RANGE:
            raise ValueError(f"연도 범위는 최대 {MAX_YEAR_RANGE}년입니다")
        if start and v < start:
            raise ValueError("종료연도가 시작연도보다 작습니다")
        return v


@router.post("/analyze")
async def analyze(req: AnalyzeRequest):
    # 1. Check cache misses (one batched freshness probe instead of per-pair queries)
    years = list(range(req.start_year, req.end_year + 1))
    all_pairs = [(hs, yr) for hs in req.hs_codes for yr in years]
    if req.force_refresh:
        db.delete_cached_pairs(all_pairs)
        to_fetch = all_pairs
    else:
        fresh = db.fresh_cached_pairs(req.hs_codes, years)
        to_fetch = [p for p in all_pairs if p not in fresh]

    # 2. Fetch cache misses from API (concurrent)
    errors = []
    if to_fetch:
        all_records, errors = await customs_client.fetch_pairs(to_fetch)
        if all_records:
            db.upsert_trade_data(all_records)

    # 3. Query DB + analyze
    rows = db.get_trade_data(req.hs_codes, req.start_year, req.end_year)

    if not rows and errors:
        raise HTTPException(status_code=502, detail={
            "message": "데이터 수집에 실패했습니다",
            "errors": errors,
        })

    result = analyze_trade_data(rows, country_groups, export_control_service)
    if errors:
        result["errors"] = errors

    return result


@router.get("/config")
def get_config():
    return {
        "max_hs_codes": MAX_HS_CODES,
        "max_year_range": MAX_YEAR_RANGE,
    }


@router.get("/country-groups")
def get_country_groups():
    return {
        "continents": country_groups.list_continents(),
        "blocs": country_groups.list_blocs(),
    }
