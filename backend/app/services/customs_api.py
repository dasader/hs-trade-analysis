import asyncio
import xml.etree.ElementTree as ET

import httpx

from app.config import CUSTOMS_API_URL, API_REQUEST_TIMEOUT, API_MAX_RETRIES, API_RETRY_DELAY, API_MAX_CONCURRENCY


class CustomsAPIClient:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self._client: httpx.AsyncClient | None = None
        self._semaphore: asyncio.Semaphore | None = None

    async def start(self):
        self._client = httpx.AsyncClient(timeout=API_REQUEST_TIMEOUT)
        self._semaphore = asyncio.Semaphore(API_MAX_CONCURRENCY)

    async def close(self):
        if self._client:
            await self._client.aclose()
            self._client = None

    @property
    def client(self) -> httpx.AsyncClient:
        if self._client is None:
            raise RuntimeError("CustomsAPIClient가 초기화되지 않았습니다. start()를 먼저 호출하세요.")
        return self._client

    @property
    def semaphore(self) -> asyncio.Semaphore:
        if self._semaphore is None:
            raise RuntimeError("CustomsAPIClient가 초기화되지 않았습니다. start()를 먼저 호출하세요.")
        return self._semaphore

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

            # Filter out summary rows (year="합계" or statCd="-")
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

    async def fetch(self, hs_code: str, year: int) -> list[dict]:
        params = {
            "serviceKey": self.api_key,
            "strtYymm": f"{year}01",
            "endYymm": f"{year}12",
            "hsSgn": hs_code,
        }

        last_error = None
        for attempt in range(API_MAX_RETRIES + 1):
            try:
                async with self.semaphore:
                    response = await self.client.get(CUSTOMS_API_URL, params=params)
                    response.raise_for_status()
                    return self.parse_response(response.text, hs_code)
            except (httpx.HTTPError, ValueError) as e:
                last_error = e
                if attempt < API_MAX_RETRIES:
                    await asyncio.sleep(API_RETRY_DELAY)

        raise last_error

    async def fetch_multiple(
        self, hs_codes: list[str], start_year: int, end_year: int
    ) -> tuple[list[dict], list[dict]]:
        """Returns (all_records, errors) where errors is list of {hs_code, year, error}."""

        async def _fetch_one(hs_code: str, year: int):
            try:
                records = await self.fetch(hs_code, year)
                return (hs_code, year, records, None)
            except Exception as e:
                return (hs_code, year, None, str(e))

        tasks = [
            _fetch_one(hs_code, year)
            for hs_code in hs_codes
            for year in range(start_year, end_year + 1)
        ]

        results = await asyncio.gather(*tasks)

        all_records = []
        errors = []
        for hs_code, year, records, error in results:
            if error:
                errors.append({"hs_code": hs_code, "year": year, "error": error})
            elif records:
                all_records.extend(records)

        return all_records, errors
