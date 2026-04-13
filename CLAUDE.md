# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 개요
무역통계 분석 서비스: HS코드 입력 → 관세청 공공데이터 API 수출입 데이터 수집/캐싱 → 공급망 리스크 지표 계산 + HSK 수출통제 판별 → 대시보드 시각화.

## 스택
- Backend: FastAPI + SQLite(httpx 캐시) + openpyxl
- Frontend: React 19 + Vite + TypeScript + Recharts + Tailwind CSS
- Infra: Docker Compose + Nginx

## 실행 / 개발
```bash
# 개발(Vite HMR)
docker compose --profile dev up backend frontend-dev

# 프로덕션
docker compose up backend frontend
```
`.env` 필요 (.env.example 참조). 특히 `CUSTOMS_API_KEY`는 관세청 공공데이터포털 발급 키.

Worktree에서 개발할 경우 `.env`는 gitignore이므로 메인 저장소에서 복사해 와야 동작한다.

## 포트
| 서비스 | 호스트 | 컨테이너 |
|---|---|---|
| backend | 8012 | 8000 |
| frontend (nginx) | 8093 | 80 |
| frontend-dev | 5181 | 5173 |

## 테스트
```bash
# 백엔드 전체
cd backend && python -m pytest -v

# 단일 파일
cd backend && python -m pytest tests/test_export_control.py -v

# 단일 테스트
cd backend && python -m pytest tests/test_export_control.py::test_lookup_hit_returns_is_controlled_true -v

# 프론트 타입체크 & 빌드
cd frontend && npx tsc --noEmit && npx vite build
```

## 아키텍처 요점

### 데이터 플로우 (POST `/api/analyze`)
1. `api/analyze.py` — 요청 검증(HS코드 2~10자리, 최대 `MAX_HS_CODES=20`개, 연도 범위 `MAX_YEAR_RANGE=6`년)
2. 캐시 미스만 `services/customs_api.py`로 관세청 API 병렬 호출 (`API_MAX_CONCURRENCY` 세마포어, `httpx`)
3. 원천 데이터 `TradeDB`(SQLite, `backend/trade_data.db`)에 upsert 캐싱
4. `services/analyzer.py`가 국가별 집계, 연/월 트렌드, 누적 90% 국가 수 계산
5. `services/risk_analyzer.py`가 공급망 리스크 4지표(HHI / Top1 의존도 / 변동성(CV) / 다양성) 계산 — 가중치·임계치는 `config.py`의 env 변수로 튜닝 가능
6. `services/export_control.py`가 HSK 10자리 정확 일치로 전략물자 수출통제 여부 + 카테고리 판별

### 서비스 레이어 구성 원칙
- `app/deps.py`가 DB, 외부 API 클라이언트, 정적 CSV/XLSX 로더를 **프로세스 싱글턴**으로 보유. FastAPI lifespan이 `customs_client` 시작/종료를 관리.
- 정적 분류 데이터는 저장소에 포함되어 기동 시 1회 메모리 로드:
  - `backend/app/data/country_groups.csv` — 국가 → 대륙/경제권 매핑
  - `backend/app/data/hsk_export_control.xlsx` — HSK → 전략물자 통제번호 (A=HSKCD 10자리, D=CNTRLNO 쉼표구분)
- 다중 HSK 입력 시 `analyzer.analyze_trade_data`는 자기 자신을 재귀 호출하여 `by_hs_code[code]` 하위 결과를 만든다. 수출통제 필드 주입은 외부 루프에서만 수행(재귀 호출에는 `export_control_service=None` 전달, 중복 조회 방지).

### 프론트 디자인 시스템
- 모든 색상은 `frontend/src/index.css`의 CSS 변수(`--color-paper`, `--color-ink`, `--color-muted`, `--color-accent` 등)만 사용. 신규 색상 도입 금지.
- 스타일 컨벤션: 사각 모서리(`rounded` 미사용), 헤더는 `text-xs font-bold tracking-wide uppercase font-display`, 코드·통제번호는 `font-mono`. 기존 컴포넌트(`SummaryCards`, `DrilldownPanel`)와 일관되게.
- 대시보드 렌더 순서: `SearchPanel → ExportControlBanner → SummaryCards → TrendChart/ImportPieChart → GroupFilter → CountryTable → DrilldownPanel → ExportButton`.

## 설계/계획 문서
기능 추가 시 spec/plan은 다음 위치에 쌓는다:
- `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`
- `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`

## 주요 환경변수
- `CUSTOMS_API_KEY` (필수)
- `MAX_HS_CODES`, `MAX_YEAR_RANGE` — 요청 한도
- `API_MAX_CONCURRENCY`, `API_REQUEST_TIMEOUT`, `API_MAX_RETRIES`, `API_RETRY_DELAY`
- `RISK_*_THRESHOLDS`, `RISK_WEIGHTS` — 공급망 리스크 산식 튜닝 (쉼표 구분 값)
- `DB_PATH`, `CORS_ORIGINS`
