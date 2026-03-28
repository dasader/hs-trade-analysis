# 공급망 위험도 진단 기능 설계

## 개요

무역통계 데이터(HS코드별 국가별 수출입 실적)를 기반으로 공급망 위험도를 자동 진단하는 기능. 4개 지표를 백엔드에서 산출하여 API 응답에 포함하고, 프론트엔드에서 종합 스코어카드 + 확장형 상세 패널로 시각화한다.

## 요구사항

- 4개 지표 산출: HHI 집중도, 1위국 ���존도, 수입 변동성(CV), 대체 다양성
- 4단계 등급 체계: 안전 / 양호 / 주의 / 위험
- 종합 위험도 점수 (0~100, 가중 평균)
- 임계값은 백엔드 config(환경변수)로 조정 가능
- 외부 서비스에서 API를 호출하여 위험도 값을 읽을 수 있어야 함
- 기존 SummaryCards의 4번째 카드(수입 90% 누적 국가수)를 종합 위험도 카드로 교체

## 아키텍처

### 백엔드

`analyzer.py`의 `analyze_trade_data()` 함수에서 기존 데이터(country_agg, month_agg)를 활용하여 4개 지표를 계산하고, `summary.supply_chain_risk` 필드로 반환한다.

**새 모듈**: `backend/app/services/risk_analyzer.py`
- `analyze_trade_data()`에서 호출
- 입력: country 집계 데이터, 월별 수입액 리스트
- 출력: `supply_chain_risk` 딕셔너리

**Config 확장**: `backend/app/config.py`에 임계값 환경변수 추가
- `RISK_HHI_THRESHOLDS` (기본: "1000,1800,2500")
- `RISK_TOP1_THRESHOLDS` (기본: "20,40,60")
- `RISK_CV_THRESHOLDS` (기본: "0.15,0.3,0.5")
- `RISK_DIVERSITY_COUNTRY_THRESHOLDS` (기본: "5,10,15")
- `RISK_DIVERSITY_CONTINENT_THRESHOLDS` (기본: "2,3,4")
- `RISK_DIVERSITY_REMAINING_THRESHOLDS` (기본: "10,25,40")
- `RISK_WEIGHTS` (기본: "30,25,25,20") — HHI, 1위국, 변동성, 다양성

### API 응답 구조

기존 `summary` 객체 안에 `supply_chain_risk` 필드 추가:

```json
{
  "summary": {
    "total_export": 1234567,
    "total_import": 9876543,
    "balance": -8641976,
    "top5_countries": [...],
    "supply_chain_risk": {
      "overall_score": 62,
      "overall_grade": "주의",
      "indicators": {
        "hhi": {
          "value": 3240,
          "score": 75,
          "grade": "위험",
          "description": "상위 3개국이 수입의 78%를 차지"
        },
        "top1_dependency": {
          "value": 62.3,
          "score": 80,
          "grade": "위험",
          "country_name": "중국",
          "description": "중국 단일국에 62.3% 의존"
        },
        "volatility": {
          "value": 0.34,
          "score": 45,
          "grade": "양호",
          "description": "월별 수입액 변동계수 0.34"
        },
        "diversity": {
          "value": 12,
          "score": 30,
          "grade": "안전",
          "continent_count": 4,
          "remaining_ratio": 38.2,
          "description": "12개국 4대륙에서 수입, Top3 제외 38.2% 잔여"
        }
      }
    }
  }
}
```

`cumulative_90_count` 필드는 제거하지 않고 유지한다 (하위 호환).

### 프론트엔드

**변경 파일:**

1. `types.ts` — `SupplyChainRisk`, `RiskIndicator` 타입 추가
2. `SummaryCards.tsx` — 4번째 카드를 종합 위험도 카드로 교체, 클릭 시 상세 패널 토글
3. `RiskDetailPanel.tsx` (신규) — 2x2 그리드 상세 분석 패널

**SummaryCards 변경:**
- 4번째 카드: 종합 점수(숫자) + 등급(텍스트) + "클릭하여 상세 보기 ▾" 안내
- 왼쪽 보더 색상은 종합 등급에 따라 동적 변경
- 클릭 시 카드 그리드 아래에 RiskDetailPanel 확장/축소

**RiskDetailPanel:**
- 2x2 그리드 레이아웃
- 각 셀: 지표명 + 등급 뱃지 + 수치 + 프로그레스 바 + 해석 텍스트
- 프로그레스 바 색상은 개별 등급에 따라 결정

## 지표 산출 로직

### 1. HHI 집중도

```
HHI = Σ(국가별 수입비중%)²
```
- 범위: 0 ~ 10,000
- score: HHI를 0~100으로 변환 (임계값 구간별 선형 매핑)

| HHI | 등급 |
|-----|------|
| 0 ~ 1,000 | 안전 |
| 1,000 ~ 1,800 | 양호 |
| 1,800 ~ 2,500 | 주의 |
| 2,500+ | 위험 |

### 2. 1위국 의존도

```
top1_ratio = 1위 수입국의 import_ratio (%)
```
- 범위: 0 ~ 100%
- score: 비중% 그대로 사용

| 비중 | 등급 |
|------|------|
| 0 ~ 20% | 안전 |
| 20 ~ 40% | 양호 |
| 40 ~ 60% | 주의 |
| 60%+ | 위험 |

### 3. 수입 변동성 (CV)

```
CV = 월별 수입액의 표준편차 / 평균
```
- 범위: 0 ~ ∞ (실질적으로 0~1)
- score: `min(CV / 0.8 * 100, 100)`

| CV | 등급 |
|----|------|
| 0 ~ 0.15 | 안전 |
| 0.15 ~ 0.3 | 양호 |
| 0.3 ~ 0.5 | 주의 |
| 0.5+ | 위험 |

### 4. 대체 다양성

복합 지표 (3개 하위 요소):
- 활성 공급국 수 (수입액 > 0인 국가)
- 대륙 수 (수입 국가가 속한 대륙의 종류)
- Top3 제외 잔여 비중 (상위 3개국 제외한 나머지 수입 비중 %)

각 하위 요소를 0~100으로 정규화 후 가중 합산:
```
diversity_score = 100 - (country_score * 0.4 + continent_score * 0.3 + remaining_score * 0.3)
```
(높을수록 위험하도록 반전)

| 등급 | 기준 |
|------|------|
| 안전 | score 0~25 (15+국, 4+대륙, 40%+ 잔여) |
| 양호 | score 25~50 (10~14국, 3대륙, 25~40% 잔여) |
| 주의 | score 50~75 (5~9국, 2대륙, 10~25% 잔여) |
| 위험 | score 75~100 (4국 이하, 1대륙, 10% 미만 잔여) |

### 종합 스코어

```
overall = HHI_score * 0.30 + top1_score * 0.25 + cv_score * 0.25 + diversity_score * 0.20
```

등급: 0~25 안전, 25~50 양호, 50~75 주의, 75~100 위험

## 색상 체계

| 등급 | 색상 | CSS 값 |
|------|------|--------|
| 안전 | 초록 | `var(--color-positive)` = #166534 |
| 양호 | 파랑 | #2563eb |
| 주의 | 주황 | #d97706 |
| 위험 | 빨강 | `var(--color-accent)` = #b91c1c |

양호(파랑)는 기존 CSS 변수에 없으므로 컴포넌트 내에서 직접 사용.

## 테스트

- `backend/tests/test_risk_analyzer.py` — 각 지표 계산 정확성, 등급 판정, 경계값 테스트
- 기존 `test_api.py` — 응답에 `supply_chain_risk` 필드 포함 확인

## 범위 외

- 지정학적 리스크 (별도 데이터 매핑 필요)
- 시계열 위험도 추이 (향후 확장)
- 프론트엔드 임계값 설정 UI
