# HSK 수출통제 품목 표시 기능 설계

**작성일**: 2026-04-13
**대상 프로젝트**: 12_trade-statistics

## 1. 목적

사용자가 입력한 HS코드(HSK 10자리)가 **전략물자 수출통제 대상**인지 여부와, 해당되는 **통제번호(CNTRL No.)** 및 **카테고리**를 분석 결과와 함께 대시보드에 표시한다.

## 2. 데이터 소스

- **원본 파일**: `HSK연계표_20260411.xlsx` (2,162행)
- **컬럼**
  - A: `HSKCD` — HSK 10자리 코드 (문자열)
  - B: `HSKNM` (미사용)
  - C: `HSENM` (미사용)
  - D: `CNTRLNO` — 통제번호 (쉼표 구분). 예: `0C004.,1A003.b.,1C107.`
- **저장 위치**: `backend/app/data/hsk_export_control.xlsx` (저장소 포함)
- **갱신 정책**: 파일 교체 + 재배포로 갱신. 런타임 리로드는 범위 외.

## 3. 매칭 정책

- 입력을 숫자만 남겨 정규화
- **10자리 정확 일치**만 통제품목 조회 대상
- 10자리가 아닌 경우: `is_controlled=false`, `note="10자리 HSK 코드 필요"` 반환 (에러 아님)
- 10자리이나 매핑 없음: `is_controlled=false`, `note=null`

## 4. 카테고리 파싱

통제번호의 **첫 문자(숫자)** 로 카테고리를 분류. 바세나르체제/전략물자수출입고시 표준:

| 코드 | 이름 |
|------|------|
| 0 | 원자력전용품목 |
| 1 | 특수재료 및 관련장비 |
| 2 | 재료가공 |
| 3 | 전자 |
| 4 | 컴퓨터 |
| 5 | 통신 및 정보보안 |
| 6 | 센서 및 레이저 |
| 7 | 항법 및 항공전자 |
| 8 | 해양 |
| 9 | 항공우주 및 추진 |

통제번호 내 중복 카테고리는 중복 제거. 카테고리 순서는 코드 오름차순.

## 5. 백엔드 설계

### 5.1 서비스 레이어 — `backend/app/services/export_control.py`

```python
@dataclass
class CategoryInfo:
    code: str   # "0"~"9"
    name: str

@dataclass
class ExportControlResult:
    is_controlled: bool
    controls: list[str]          # ["0C004.", "1A003.b.", ...]
    categories: list[CategoryInfo]
    note: str | None              # "10자리 HSK 코드 필요" | None

class ExportControlService:
    def __init__(self, xlsx_path: Path) -> None: ...
        # 기동 시 1회 파싱 후 self._map: dict[str, list[str]] 보관
    def lookup(self, hs_code: str) -> ExportControlResult: ...
    def aggregate(self, hs_codes: list[str]) -> AggregateResult: ...
        # 다중 코드용. controlled_count, total_count, merged_categories 반환
```

- 단일 인스턴스를 FastAPI 앱 lifespan에 주입 (`deps.py`에 추가)
- CNTRLNO 값이 비거나 `None`인 경우 빈 리스트로 처리
- 통제번호 파싱 시 주변 공백 strip, 끝 점(`.`) 유지

### 5.2 API 통합 — `backend/app/api/analyze.py`

기존 분석 응답에 두 곳 추가:

1. 응답 최상위:
   ```json
   "export_control": {
     "is_controlled": true,
     "controls": [...],
     "categories": [...],
     "note": null,
     "controlled_count": 2,   // 다중 입력 시에만
     "total_count": 3
   }
   ```
   - 단일 HSK 입력: 해당 코드 결과 그대로 (controlled_count/total_count 생략)
   - 다중 HSK 입력: 집계 결과 (is_controlled = controlled_count > 0, controls/categories는 합집합)

2. `by_hs_code[<code>]` 각 항목 내부에도 단건 `export_control` 필드 추가.

### 5.3 테스트 — `backend/tests/test_export_control.py`

- 통제품목 히트 (단일 통제번호, 다수 통제번호 + 다수 카테고리)
- 통제품목 미스 (10자리이나 매핑 없음)
- 4자리/6자리/9자리 입력 → `is_controlled=false`, note 메시지
- 문자·빈 문자열·None 방어
- 카테고리 중복 제거 검증 (`0C004.,0A001.` → 카테고리 `"0"` 1개)
- 카테고리 정렬 검증 (`1A003.,0C004.` → `["0", "1"]`)
- `aggregate` 다중 코드 집계 검증

## 6. 프론트엔드 설계

### 6.1 타입 — `frontend/src/types.ts`

```ts
export interface ExportControlCategory {
  code: string;
  name: string;
}
export interface ExportControl {
  is_controlled: boolean;
  controls: string[];
  categories: ExportControlCategory[];
  note: string | null;
  controlled_count?: number;
  total_count?: number;
}
```

`AnalyzeResult.export_control`, `HsCodeResult.export_control`에 추가.

### 6.2 신규 컴포넌트

- `components/ExportControlBanner.tsx`
  - 용도: 상단 배너 + drilldown 펼침 상태 내부(공용)
  - 상태별 렌더링:
    - **통제**: 좌측 경고 아이콘 + 제목 "수출통제 대상 품목" + 카테고리 칩 리스트 + 통제번호 목록(mono font)
    - **비통제**: "수출통제 해당 없음" + 점 아이콘
    - **note(10자리 아님)**: 회색 톤, "10자리 HSK 코드 입력 시 확인 가능"
  - 다중 집계 시: "총 N개 중 M개가 수출통제 대상" 서브텍스트
- `components/ExportControlChip.tsx`
  - 용도: DrilldownPanel 접힘 상태의 HSK 행에 배치하는 작은 배지
  - 통제 시에만 렌더, 비통제 시 `null`
  - 형태: `[● 통제]` 단일 칩 (accent 색상)

### 6.3 디자인 토큰 (기존 UI와 일관성)

기존 `index.css` 토큰만 사용. 신규 색상 도입 금지.

| 상태 | 배경 | 테두리 | 텍스트 | 강조 |
|------|------|--------|--------|------|
| 통제 (경고) | `var(--color-surface)` | `var(--color-accent)` (#b91c1c) 1px | `var(--color-ink)` | 좌측 4px accent 바 또는 아이콘 accent |
| 비통제 | `var(--color-surface)` | `var(--color-border)` | `var(--color-muted)` | 작은 `●` faint |
| note | `var(--color-paper)` | `var(--color-border)` | `var(--color-muted)` | — |

레이아웃 규칙 (기존 패턴과 동일):
- 사각 모서리 (기존 컴포넌트가 `rounded` 미사용)
- 패딩·폰트: SummaryCards / RiskDetailPanel 수준에 맞춤
- 타이틀: `text-xs font-bold tracking-wide uppercase font-display` (DrilldownPanel 헤더와 동일)
- 코드·통제번호: `font-mono`
- 카테고리 칩: 기존 HSK 코드 배지(`px-2.5 py-1 text-xs font-mono font-bold bg-[var(--color-paper)] border`) 패턴을 재사용. 통제 상태에서는 accent 1px 테두리로 차별화.
- 전환/호버: 기존 `transition-colors` 수준 이상 지양

### 6.4 Dashboard 배치 — `pages/Dashboard.tsx`

```
SearchPanel
  ↓ analyze
<ExportControlBanner control={results.export_control} />   ← 신규, 최상단
SummaryCards
TrendChart / ImportPieChart
CountryTable
DrilldownPanel  ← 각 HSK 코드 행에 ExportControlChip 추가 + 펼침 시 ExportControlBanner 재사용
```

### 6.5 DrilldownPanel 수정

- HSK 코드 배지 우측에 `ExportControlChip` 렌더 (통제일 때만)
- `isOpen` 펼침 영역 최상단에 `ExportControlBanner` 렌더 (단건 `result.export_control` 전달). 기존 Mini summary 위.

## 7. 에러 처리

- 엑셀 파싱 실패 시 기동 시점에 로그 후 빈 맵으로 폴백. 모든 조회는 "매핑 없음"으로 동작. 애플리케이션 기동 자체는 실패하지 않음.
- API 응답에서 `export_control` 필드는 항상 존재 (null이 아님). 매칭 없으면 `is_controlled=false`.

## 8. 범위 외 (YAGNI)

- 통제번호별 상세 설명 한글 매핑 (추후 별도 스펙)
- HSK 6자리 prefix 매칭
- 실시간 파일 리로드/관리자 업로드 UI
- 통제품목 이력 변경 알림
