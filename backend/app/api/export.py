import io
from urllib.parse import quote
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from openpyxl.utils import get_column_letter

from app.deps import db, country_groups
from app.limiter import limiter
from app.services.analyzer import analyze_trade_data
from app.api.analyze import AnalyzeRequest

router = APIRouter()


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
@limiter.limit("10/minute;200/hour")
async def export_excel(request: Request, req: AnalyzeRequest):
    rows = db.get_trade_data(req.hs_codes, req.start_year, req.end_year)
    result = analyze_trade_data(rows, country_groups)

    wb = Workbook()
    _write_summary_sheet(wb.active, result)

    ws2 = wb.create_sheet()
    _write_countries_sheet(ws2, result["countries"])

    ws3 = wb.create_sheet()
    _write_trend_sheet(ws3, result["trend"])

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

    for ws in wb.worksheets:
        for col_idx in range(1, ws.max_column + 1):
            ws.column_dimensions[get_column_letter(col_idx)].width = 18

    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)

    hs_label = "_".join(req.hs_codes[:3])
    if len(req.hs_codes) > 3:
        hs_label += f"_외{len(req.hs_codes)-3}건"
    filename = f"trade_analysis_{hs_label}_{req.start_year}-{req.end_year}.xlsx"

    encoded_filename = quote(filename)
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}",
        },
    )
