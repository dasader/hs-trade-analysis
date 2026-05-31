import csv
from collections import defaultdict

CONTINENTS = {"아시아", "중동", "유럽", "북미", "중남미", "아프리카", "오세아니아", "대양주", "동구권", "동남아"}
MAJOR_BLOCS = {"EU", "OECD", "ASEAN", "APEC"}


class CountryGroups:
    def __init__(self, csv_path: str):
        self._continent: dict[str, str] = {}
        self._groups: dict[str, set[str]] = defaultdict(set)
        self._group_members: dict[str, set[str]] = defaultdict(set)
        self._load(csv_path)
        self._continents = sorted(g for g in self._group_members if g in CONTINENTS)
        self._blocs = sorted(g for g in self._group_members if g in MAJOR_BLOCS)

    def _load(self, csv_path: str):
        with open(csv_path, encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                code = row["국가부호"]
                group = row["대륙_경제권"]
                self._groups[code].add(group)
                self._group_members[group].add(code)
                if group in CONTINENTS:
                    self._continent[code] = group

    def get_continent(self, code: str) -> str:
        return self._continent.get(code, "기타")

    def get_groups(self, code: str) -> list[str]:
        return sorted(self._groups.get(code, set()))

    def list_continents(self) -> list[str]:
        return self._continents

    def list_blocs(self) -> list[str]:
        return self._blocs

    def get_countries_in_group(self, group: str) -> set[str]:
        return self._group_members.get(group, set())
