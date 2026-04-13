# 무역통계 분석 서비스

HS코드를 입력하면 관세청 공공데이터 API를 통해 수출입 실적을 수집·캐싱하고, 국가별 집계·트렌드·공급망 리스크 지표·전략물자 수출통제 여부를 대시보드로 시각화하는 서비스.

## 주요 기능

- **수출입 실적 분석**: 최대 20개 HSK × 최근 6년치 데이터를 관세청 API에서 병렬로 수집하여 SQLite에 캐싱
- **국가별/대륙별 집계**: 국가별 수출입액·중량, Top5, 누적 90% 국가 수, 대륙·경제권 필터
- **연/월 트렌드 차트**: Recharts 기반 연도별/월별 시계열
- **공급망 리스크 점수**: HHI · Top1 의존도 · 수입 변동성(CV) · 다양성 4지표 + 가중 종합 점수
- **HSK 수출통제 판별**: 입력 HSK 10자리가 전략물자 수출통제(바세나르체제) 품목인지 확인하고 통제번호·카테고리 표시
- **Excel 내보내기**: 분석 결과 xlsx 다운로드

## 스택

- **Backend**: FastAPI · httpx · openpyxl · SQLite
- **Frontend**: React 19 · Vite · TypeScript · Tailwind CSS · Recharts
- **Infra**: Docker Compose · Nginx

## 빠른 시작

### 1. 사전 준비
[공공데이터포털](https://www.data.go.kr)에서 **"관세청_품목별 국가별 수출입실적"** API 인증키를 발급받는다.

### 2. 환경변수 설정
```bash
cp .env.example .env
# .env 파일의 CUSTOMS_API_KEY 값을 발급받은 키로 교체
```

### 3. 실행
```bash
# 개발 모드 (Vite HMR, http://localhost:5181)
docker compose --profile dev up backend frontend-dev

# 프로덕션 모드 (Nginx, http://localhost:8093)
docker compose up backend frontend
```

## 포트

| 서비스 | 호스트 | 용도 |
|---|---|---|
| backend | 8012 | FastAPI (`/api/*`) |
| frontend | 8093 | Nginx 정적 서빙 (프로덕션) |
| frontend-dev | 5181 | Vite 개발 서버 |

## 아키텍처

```
┌────────────┐     POST /api/analyze     ┌───────────────────────┐
│  Frontend  │ ─────────────────────────▶│  FastAPI (api/analyze)│
│  (React)   │                           │                       │
└────────────┘                           │  1. 캐시 미스 검사    │
                                         │  2. 관세청 API 병렬호출│──▶ 관세청 공공데이터 API
                                         │  3. SQLite upsert     │
                                         │  4. 국가/연월 집계    │
                                         │  5. 공급망 리스크 계산│
                                         │  6. HSK 수출통제 조회 │
                                         └───────────────────────┘
```

정적 분류 데이터는 앱 기동 시 1회 메모리에 로드:
- `backend/app/data/country_groups.csv` — 국가 → 대륙/경제권
- `backend/app/data/hsk_export_control.xlsx` — HSK → 전략물자 통제번호

## 프로젝트 구조

```
backend/
  app/
    api/             # FastAPI 라우터 (analyze, export)
    services/        # 관세청 API 클라이언트, 집계, 리스크, 수출통제
    models/          # SQLite 스키마
    data/            # 정적 분류 데이터 (CSV/XLSX)
  tests/             # pytest
frontend/
  src/
    components/      # SearchPanel, SummaryCards, TrendChart, DrilldownPanel, ...
    pages/           # Dashboard
    api/             # 백엔드 호출 래퍼
    types.ts         # 공용 타입
docs/
  superpowers/
    specs/           # 기능 설계 문서
    plans/           # 구현 계획
```

## 테스트

```bash
cd backend && python -m pytest -v
cd frontend && npx tsc --noEmit && npx vite build
```

## 환경변수

주요 변수는 `.env.example`에 정리되어 있다. 공급망 리스크 임계값·가중치는 `backend/app/config.py`의 `RISK_*_THRESHOLDS` / `RISK_WEIGHTS`로 런타임 튜닝 가능.

## 라이선스

관세청 공공데이터 활용 지침을 준수한다.
