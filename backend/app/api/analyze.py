import asyncio

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, field_validator

from app.config import MAX_HS_CODES, MAX_YEAR_RANGE
from app.deps import db, country_groups, customs_client
from app.limiter import limiter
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
@limiter.limit("10/minute;200/hour")
async def analyze(request: Request, req: AnalyzeRequest):
    # 1. Check cache misses
    to_fetch = []
    for hs_code in req.hs_codes:
        for year in range(req.start_year, req.end_year + 1):
            if req.force_refresh or not db.has_cached_data(hs_code, year):
                if req.force_refresh:
                    db.delete_cached_data(hs_code, year)
                to_fetch.append((hs_code, year))

    # 2. Fetch cache misses from API (concurrent)
    errors = []
    if to_fetch:
        async def _fetch_one(hs_code: str, year: int):
            try:
                records = await customs_client.fetch(hs_code, year)
                return (hs_code, year, records)
            except Exception as e:
                return (hs_code, year, e)

        results = await asyncio.gather(*[_fetch_one(hs, yr) for hs, yr in to_fetch])

        all_records = []
        for hs_code, year, result in results:
            if isinstance(result, Exception):
                errors.append({"hs_code": hs_code, "year": year, "error": str(result)})
            elif result:
                all_records.extend(result)

        if all_records:
            db.upsert_trade_data(all_records)

    # 3. Query DB + analyze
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
