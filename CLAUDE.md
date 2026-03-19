# CLAUDE.md — 12_trade-statistics

## 개요
무역통계 분석 서비스: HS코드 입력 → 관세청 API 수출입 데이터 수집 → 대시보드 시각화

## 스택
- Backend: FastAPI + SQLite + httpx + openpyxl
- Frontend: React + Vite + TypeScript + Recharts + Tailwind CSS
- Infra: Docker Compose + Nginx

## 실행
```bash
# 개발 모드
docker compose up backend frontend-dev

# 프로덕션
docker compose up backend frontend
```

## 포트
| 서비스 | 호스트 | 컨테이너 |
|--------|--------|----------|
| backend | 8012 | 8000 |
| frontend (nginx) | 8093 | 80 |
| frontend-dev | 5181 | 5173 |

## 테스트
```bash
cd backend && python -m pytest tests/ -v
```

## 환경변수
- `CUSTOMS_API_KEY`: 관세청 공공데이터 API 키 (.env에 설정)
