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
    await client.start()

    mock_response = AsyncMock()
    mock_response.text = SAMPLE_XML
    mock_response.raise_for_status = lambda: None

    try:
        with patch.object(client._client, "get", return_value=mock_response):
            records = await client.fetch("0202", 2024)
            assert len(records) == 1
    finally:
        await client.close()
