from __future__ import annotations

import logging
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable

import openpyxl

_logger = logging.getLogger(__name__)

CATEGORY_NAMES: dict[str, str] = {
    "0": "원자력전용품목",
    "1": "특수재료 및 관련장비",
    "2": "재료가공",
    "3": "전자",
    "4": "컴퓨터",
    "5": "통신 및 정보보안",
    "6": "센서 및 레이저",
    "7": "항법 및 항공전자",
    "8": "해양",
    "9": "항공우주 및 추진",
}


@dataclass(frozen=True)
class CategoryInfo:
    code: str
    name: str


@dataclass
class ExportControlResult:
    is_controlled: bool
    controls: list[str] = field(default_factory=list)
    categories: list[CategoryInfo] = field(default_factory=list)
    note: str | None = None
    controlled_count: int | None = None
    total_count: int | None = None

    def to_dict(self) -> dict:
        out: dict = {
            "is_controlled": self.is_controlled,
            "controls": list(self.controls),
            "categories": [{"code": c.code, "name": c.name} for c in self.categories],
            "note": self.note,
        }
        if self.controlled_count is not None:
            out["controlled_count"] = self.controlled_count
        if self.total_count is not None:
            out["total_count"] = self.total_count
        return out


def _normalize(code: str | None) -> str:
    if not code:
        return ""
    return "".join(ch for ch in code if ch.isdigit())


def _parse_controls(raw: str | None) -> list[str]:
    if not raw:
        return []
    return [p.strip() for p in str(raw).split(",") if p.strip()]


def _categories_from_controls(controls: Iterable[str]) -> list[CategoryInfo]:
    seen: dict[str, CategoryInfo] = {}
    for ctrl in controls:
        if not ctrl:
            continue
        first = ctrl[0]
        if first in CATEGORY_NAMES and first not in seen:
            seen[first] = CategoryInfo(code=first, name=CATEGORY_NAMES[first])
    return [seen[k] for k in sorted(seen.keys())]


class ExportControlService:
    def __init__(self, xlsx_path: Path) -> None:
        self._map: dict[str, list[str]] = {}
        try:
            self._load(xlsx_path)
        except Exception as exc:
            _logger.warning(
                "Failed to load export control xlsx at %s: %s", xlsx_path, exc
            )

    def _load(self, xlsx_path: Path) -> None:
        wb = openpyxl.load_workbook(xlsx_path, data_only=True, read_only=True)
        try:
            ws = wb.active
            if ws is None:
                raise ValueError("Workbook has no active sheet")
            for i, row in enumerate(ws.iter_rows(values_only=True)):
                if i == 0:
                    continue
                if not row:
                    continue
                hsk = _normalize(str(row[0]) if row[0] is not None else "")
                if len(hsk) != 10:
                    continue
                controls = _parse_controls(row[3] if len(row) > 3 else None)
                if controls:
                    self._map[hsk] = controls
        finally:
            wb.close()

    def lookup(self, hs_code: str | None) -> ExportControlResult:
        code = _normalize(hs_code)
        if len(code) != 10:
            return ExportControlResult(
                is_controlled=False,
                note="10자리 HSK 코드 필요",
            )
        controls = self._map.get(code, [])
        if not controls:
            return ExportControlResult(is_controlled=False)
        return ExportControlResult(
            is_controlled=True,
            controls=controls,
            categories=_categories_from_controls(controls),
        )

    def aggregate(self, hs_codes: list[str]) -> ExportControlResult:
        return self.aggregate_results([self.lookup(code) for code in hs_codes])

    def aggregate_results(self, results: list[ExportControlResult]) -> ExportControlResult:
        """Merge already-computed per-code lookups (avoids re-looking up each code)."""
        total = len(results)
        merged_controls: list[str] = []
        seen_ctrl: set[str] = set()
        controlled_count = 0
        any_short = False
        for r in results:
            if r.note:
                any_short = True
            if r.is_controlled:
                controlled_count += 1
                for c in r.controls:
                    if c not in seen_ctrl:
                        seen_ctrl.add(c)
                        merged_controls.append(c)
        note = None
        if controlled_count == 0 and any_short and total > 0:
            note = "10자리 HSK 코드 필요"
        return ExportControlResult(
            is_controlled=controlled_count > 0,
            controls=merged_controls,
            categories=_categories_from_controls(merged_controls),
            note=note,
            controlled_count=controlled_count,
            total_count=total,
        )
