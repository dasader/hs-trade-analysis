# 무역통계 분석 서비스 설계 (12_trade-statistics)

## 개요

특정 HS 코드(복수 가능)를 입력하면 관세청 공공데이터 API를 통해 수출입 실적을 수집하고, 대시보드로 분석 결과를 제공하는 웹 서비스.

## 핵심 발견: API는 cntyCd 생략 가능

관세청 API 실제 테스트 결과, `cntyCd`(국가코드) 파라미터를 생략하면 **실적이 있는 모든 국가의 데이터를 한 번에 반환**한다. 이로 인해:

- HS코드 1개 × 1년 = **API 호출 1회** (국가별 순회 불필요)
- HS코드 5개 × 3년 = **15회** (수 초 내 완료)
- BackgroundTask/진행률 폴링 불필요 → **동기 응답**으로 충분

## 요구사항

### 핵심 기능
- HS코드 복수 입력 (2~10자리 자유, 최대 20개)
- 연도 범위 선택 (연도별 비교, 최대 3년)
- 관세청 API로 데이터 수집 (cntyCd 생략하여 전체 국가 일괄 수신)
- SQLite 캐싱 (동일 조건 재조회 시 즉시 응답)

### 분석 출력
- 총수출액, 총수입액, 무역수지
- 수입 기준 상위 5개국 (국가명, 금액, 비중%)
- 수입 90% 누적 국가 수 (수입액 내림차순 → 누적합 90% 초과 시점의 국가 수)
- 연도별 수출/수입 추이 라인차트
- 국가별 수입 비중 파이차트
- 대륙별 그룹핑 (아시아, 유럽, 중동, 북미, 중남미, 아프리카, 오세아니아)
- 주요 경제권별 필터 (EU, OECD, ASEAN, APEC)
- HS코드 합산 뷰 (기본) + 개별 코드별 드릴다운
- 엑셀(xlsx) 다운로드

### 입력 제한
- HS코드: 최대 20개, 숫자만 허용, 2~10자리
- 연도 범위: 최대 3년 (최대 API 호출 = 20 × 3 = 60회)

## 기술 스택

| 구분 | 기술 |
|------|------|
| Backend | FastAPI + Python 3.11+ |
| Frontend | React + Vite + TypeScript |
| DB | SQLite |
| 차트 | Recharts |
| UI | Tailwind CSS |
| 엑셀 | openpyxl (백엔드) |
| HTTP 클라이언트 | httpx (async) |
| 배포 | Docker Compose + Nginx |
| 디자인 | frontend-design 스킬 활용 |

## 아키텍처

```
┌─────────────┐     ┌──────────────────────┐     ┌────────────────┐
│  React SPA  │────▶│  FastAPI (8012)       │────▶│ 관세청 API     │
│  (Vite)     │◀────│  + SQLite 캐시        │     │ (공공데이터)    │
└─────────────┘     └──────────────────────┘     └────────────────┘
```

동기 요청-응답 구조. API 호출 수가 적으므로 (최대 60회) BackgroundTask 불필요.

### Docker 구성

| 서비스 | 호스트 포트 | 컨테이너 포트 | 역할 |
|--------|-----------|-------------|------|
| backend | 8012 | 8000 | FastAPI + SQLite |
| frontend | 8093 | 80 | Nginx (정적 빌드 + API 프록시) |
| frontend-dev | 5181 | 5173 | Vite dev 서버 (개발 전용) |

## 디렉토리 구조

```
12_trade-statistics/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI 앱, CORS, 라우터 등록
│   │   ├── api/
│   │   │   ├── analyze.py       # POST /api/analyze, GET /api/country-groups
│   │   │   └── export.py        # POST /api/export (엑셀)
│   │   ├── services/
│   │   │   ├── customs_api.py   # 관세청 API 클라이언트 (httpx async)
│   │   │   └── analyzer.py      # 수출입 분석 로직 (합산/개별, 상위국, 누적%, 그룹핑)
│   │   ├── models/
│   │   │   └── database.py      # SQLite 연결, 스키마 초기화
│   │   └── data/
│   │       └── country_groups.csv  # 대륙/경제권 매핑
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── SearchPanel.tsx      # HS코드 태그 입력 + 연도 범위 선택
│   │   │   ├── SummaryCards.tsx      # 총수출/수입/수지/90%국가수
│   │   │   ├── TrendChart.tsx       # 연도별 추이 라인차트
│   │   │   ├── ImportPieChart.tsx    # 국가별 수입 비중
│   │   │   ├── GroupFilter.tsx      # 대륙/경제권 필터 탭
│   │   │   ├── CountryTable.tsx     # 국가별 상세 테이블
│   │   │   ├── DrilldownPanel.tsx   # HS코드별 개별 분석 아코디언
│   │   │   └── ExportButton.tsx     # 엑셀 다운로드
│   │   ├── pages/
│   │   │   └── Dashboard.tsx        # 메인 대시보드 페이지
│   │   ├── api/
│   │   │   └── client.ts            # API 호출 함수
│   │   ├── types.ts                 # 응답 타입 정의
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── Dockerfile
├── nginx/
│   └── default.conf                 # API 프록시 + 정적 파일 서빙
├── docker-compose.yml
├── .env                             # API_KEY, 포트 설정
└── CLAUDE.md
```

## 백엔드 상세 설계

### API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/analyze` | 분석 요청 → 분석 결과 JSON 직접 반환 |
| POST | `/api/export` | 엑셀 다운로드 (분석 조건을 body로 전달) |
| GET | `/api/country-groups` | 대륙/경제권 목록 (필터 UI용) |

### 분석 요청 흐름

```
POST /api/analyze
  body: { hs_codes: ["0202", "0203"], start_year: 2022, end_year: 2024 }

1. 입력 검증: HS코드 최대 20개, 연도 범위 최대 3년, 숫자만
2. 캐시 확인: HS코드+연도 조합별로 SQLite에 이미 있는지 체크
3. 캐시 미스 건만 관세청 API 호출
   - 호출: HS코드 × 연도 조합별 1회 (cntyCd 생략)
   - 최대 60회, 순차 호출 (async httpx)
   - 응답 XML 파싱 → SQLite 저장
   - 실패 시 최대 2회 재시도 (timeout 10초)
4. 캐시 히트 + 신규 수집 데이터로 분석 계산
5. 결과 JSON 반환
```

### 관세청 API 호출

- URL: `http://apis.data.go.kr/1220000/nitemtrade/getNitemtradeList`
- 파라미터: serviceKey (필수), strtYymm (필수), endYymm (필수), hsSgn (선택), cntyCd (생략 → 전체 국가)
- 응답: XML, 실적 있는 국가만 포함
- 제약: 조회기간 최대 1년
- 연도 단위 조회: strtYymm=YYYY01, endYymm=YYYY12
- 에러 처리: resultCode != "00" 시 에러 메시지 반환, HTTP 오류 시 재시도

### SQLite 스키마

```sql
CREATE TABLE trade_data (
    id INTEGER PRIMARY KEY,
    hs_code TEXT NOT NULL,
    year_month TEXT NOT NULL,     -- "2024.01" (API 응답 원본 형식)
    country_code TEXT NOT NULL,   -- "US"
    country_name TEXT,            -- "미국"
    product_name TEXT,            -- "쇠고기(냉동한 것)"
    hs_detail_code TEXT,          -- "020230" (세부 HS코드, API 응답)
    export_weight INTEGER,        -- kg
    export_amount INTEGER,        -- 달러
    import_weight INTEGER,        -- kg
    import_amount INTEGER,        -- 달러
    collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(hs_code, year_month, country_code, hs_detail_code)
);

CREATE INDEX idx_trade_lookup ON trade_data(hs_code, year_month);
CREATE INDEX idx_trade_country ON trade_data(country_code);
```

참고:
- `balance` 컬럼은 저장하지 않음 (export_amount - import_amount로 계산)
- API 응답에 "합계" 레코드(year="합계", statCd="-")가 포함됨 → 저장 시 제외하고 원시 데이터만 저장
- 캐시 유효기간: `collected_at` 기준 30일 경과 시 재수집. `POST /api/analyze`에 `force_refresh: true` 옵션으로 강제 재수집 가능.

### 분석 로직 (analyzer.py)

입력: HS코드 목록, 연도 범위

**합산 뷰 (기본)**:
1. 모든 HS코드의 trade_data를 국가별로 합산 (연도 범위 내 전체 월 합)
2. 총수출액 = SUM(export_amount), 총수입액 = SUM(import_amount)
3. 수입 기준 상위 5개국: 국가별 import_amount DESC → 상위 5
4. 90% 누적 국가 수: 국가별 import_amount DESC 정렬 → 누적합 / 총수입액 > 0.9 시점의 국가 수
5. 연도별 추이: year_month에서 연도 추출 → 연도별 SUM(export_amount), SUM(import_amount)
6. 대륙/경제권별 집계: country_groups.csv 매핑

**개별 뷰 (드릴다운)**:
- HS코드 1개에 대해 위 동일 분석 수행

**필터링**: 대륙/경제권 필터는 클라이언트 사이드에서 처리 (전체 데이터를 응답에 포함하고 프론트에서 필터링). ~250개국 데이터이므로 클라이언트 처리에 무리 없음.

### 결과 JSON 스키마

```json
{
  "summary": {
    "total_export": 150822,
    "total_import": 93754113,
    "balance": -93603291,
    "top5_countries": [
      { "code": "US", "name": "미국", "continent": "북미", "import_amount": 50000000, "ratio": 53.3 }
    ],
    "cumulative_90_count": 5
  },
  "trend": [
    { "year": 2022, "export": 120000, "import": 80000000 },
    { "year": 2023, "export": 140000, "import": 90000000 }
  ],
  "countries": [
    {
      "code": "US", "name": "미국", "continent": "북미",
      "groups": ["OECD", "APEC", "NAFTA"],
      "export_amount": 100000, "import_amount": 50000000,
      "import_ratio": 53.3, "cumulative_ratio": 53.3
    }
  ],
  "by_hs_code": {
    "0202": {
      "summary": { "..." : "동일 구조" },
      "trend": [],
      "countries": []
    }
  },
  "country_groups": {
    "continents": ["아시아", "유럽", "중동", "북미", "중남미", "아프리카", "오세아니아"],
    "blocs": ["EU", "OECD", "ASEAN", "APEC"]
  }
}
```

### 엑셀 내보내기

`POST /api/export` — body는 `/api/analyze`와 동일 (캐시에서 읽어 생성).

openpyxl로 다중 시트 xlsx:
- 시트 1: 요약 (총수출/수입, 상위 5개국, 90%국가수)
- 시트 2: 국가별 상세 (전체 국가 테이블, 순위/국가/대륙/수입액/비중%/누적%/수출액)
- 시트 3: 연도별 추이
- 시트 4+: HS코드별 개별 분석 (코드가 복수인 경우)

금액 표시: 천 단위 구분자, 적절한 단위 레이블 포함.

## 프론트엔드 상세 설계

### 대시보드 레이아웃

```
┌─────────────────────────────────────────────────────┐
│  조회 패널                                           │
│  [HS코드 태그 입력 (복수)] [시작연도]~[종료연도] [조회] │
├─────────────────────────────────────────────────────┤
│  로딩 스피너 (API 호출 중일 때만 표시)                  │
├─────────────────────────────────────────────────────┤
│  요약 카드 4개 (총수출 / 총수입 / 무역수지 / 90%국가수) │
├───────────────────────┬─────────────────────────────┤
│  연도별 추이 라인차트   │  국가별 수입 비중 파이차트     │
├───────────────────────┴─────────────────────────────┤
│  대륙/경제권 필터 탭 [전체|아시아|유럽|...|EU|OECD|..] │
├─────────────────────────────────────────────────────┤
│  국가별 상세 테이블 (정렬 가능)                        │
│  순위 | 국가 | 대륙 | 수입액 | 비중% | 누적% | 수출액  │
├─────────────────────────────────────────────────────┤
│  HS코드별 드릴다운 아코디언                            │
│  [0202 ▼] [0203 ▼]                                  │
│                                      [엑셀 다운로드]  │
└─────────────────────────────────────────────────────┘
```

### 컴포넌트 목록

| 컴포넌트 | 역할 |
|----------|------|
| SearchPanel | HS코드 태그 입력 (Enter/쉼표로 추가, X로 삭제, 최대 20개) + 연도 드롭다운 + 조회 버튼 |
| SummaryCards | 총수출/수입/수지/90%국가수 표시. 금액은 천 단위 구분자 + 적절한 단위($1.2B 등) |
| TrendChart | Recharts LineChart, 연도별 수출/수입 이중 라인 |
| ImportPieChart | Recharts PieChart, 상위 5개국 + 기타 |
| GroupFilter | 대륙/경제권 탭 버튼, 선택 시 클라이언트 사이드에서 countries 배열 필터링 |
| CountryTable | 정렬 가능한 테이블, 순위/국가/대륙/수입액/비중%/누적%/수출액 |
| DrilldownPanel | HS코드별 아코디언, 펼치면 해당 코드의 요약카드+차트+테이블 표시 |
| ExportButton | POST /api/export 호출 → xlsx 파일 다운로드 |

### 상태 관리

React useState/useEffect (별도 상태 라이브러리 불필요):
- `hsCodes: string[]` — 입력된 HS코드 목록
- `startYear, endYear: number` — 연도 범위
- `loading: boolean` — API 호출 중 여부
- `results: AnalysisResult | null` — 분석 결과
- `activeGroup: string` — 선택된 대륙/경제권 필터 ("all" | 대륙명 | 경제권명)

### URL 상태

HS코드와 연도 범위를 URL query string에 인코딩하여 공유/북마크 가능:
`?hs=0202,0203&from=2022&to=2024`

페이지 로드 시 query string이 있으면 자동 조회.

### 디자인

frontend-design 스킬을 활용하여 구현 단계에서 제작.

## 환경 설정

### .env
```
CUSTOMS_API_KEY=사용자_발급_키
BACKEND_PORT=8012
FRONTEND_PORT=8093
FRONTEND_DEV_PORT=5181
```

### 대륙/경제권 매핑 CSV

원본: `관세청_대륙별, 경제권별 포함국가 목록_2024년 기준.csv`
인코딩: CP949 → UTF-8로 변환하여 `backend/app/data/country_groups.csv`에 저장.

컬럼: `적용연도, 국가코드, 국가명, 대륙_경제권명`

하나의 국가가 여러 그룹에 속할 수 있음 (예: 한국 → 아시아, OECD, APEC, ASEM).
대륙 그룹: 아시아, 중동, 유럽, 북미, 중남미, 아프리카, 오세아니아 (+ 기타)
경제권 그룹: EU, OECD, ASEAN, APEC (주요 4개만 UI에 노출)

## 제약사항 및 고려사항

- **API 호출량**: HS코드 N개 × 연도 Y개 = N×Y 호출. 최대 20×3=60회. 캐시로 재조회 시 0회.
- **조회기간 1년 제한**: 연도별로 분리하여 호출 (strtYymm=YYYY01, endYymm=YYYY12).
- **XML 응답 파싱**: xml.etree.ElementTree 사용.
- **에러 처리**: HTTP 오류/타임아웃 시 최대 2회 재시도 (간격 1초). 재시도 후에도 실패 시 해당 HS코드+연도 건은 에러 표시하고 나머지 결과는 정상 반환.
- **캐시 유효기간**: collected_at 기준 30일 경과 데이터는 자동 재수집. force_refresh 옵션으로 강제 갱신 가능.
- **금액 포맷**: 프론트엔드에서 천 단위 구분자 + 적절한 단위 레이블 ($12.3M, $1.2B 등) 적용.
- **HS코드 검증**: 숫자만, 2~10자리. 잘못된 코드는 빈 결과 반환 (API가 에러 없이 빈 응답).
