import csv
from collections import defaultdict

CONTINENTS = {"아시아", "중동", "유럽", "북미", "중남미", "아프리카", "오세아니아", "대양주", "동구권", "동남아"}
MAJOR_BLOCS = {"EU", "OECD", "ASEAN", "APEC"}


class CountryGroups:
    def __init__(self, csv_path: str):
        self.countries: dict[str, str] = {}
        self._continent: dict[str, str] = {}
        self._groups: dict[str, set[str]] = defaultdict(set)
        self._group_members: dict[str, set[str]] = defaultdict(set)
        self._load(csv_path)

    def _load(self, csv_path: str):
        with open(csv_path, encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                code = row["국가부호"]
                name = row["국가명"]
                group = row["대륙_경제권"]
                self.countries[code] = name
                self._groups[code].add(group)
                self._group_members[group].add(code)
                if group in CONTINENTS:
                    self._continent[code] = group

    def get_continent(self, code: str) -> str:
        return self._continent.get(code, "기타")

    def get_groups(self, code: str) -> list[str]:
        return sorted(self._groups.get(code, set()))

    def get_country_name(self, code: str) -> str:
        return self.countries.get(code, code)

    def list_continents(self) -> list[str]:
        return sorted(c for c in self._group_members.keys() if c in CONTINENTS)

    def list_blocs(self) -> list[str]:
        return sorted(b for b in self._group_members.keys() if b in MAJOR_BLOCS)

    def get_countries_in_group(self, group: str) -> set[str]:
        return self._group_members.get(group, set())
