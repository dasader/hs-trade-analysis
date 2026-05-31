import sqlite3
from datetime import datetime, timedelta


class TradeDB:
    def __init__(self, db_path: str = "trade_data.db"):
        self.db_path = db_path
        self._init_schema()

    def _get_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self):
        conn = self._get_conn()
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS trade_data (
                id INTEGER PRIMARY KEY,
                hs_code TEXT NOT NULL,
                year_month TEXT NOT NULL,
                country_code TEXT NOT NULL,
                country_name TEXT,
                product_name TEXT,
                hs_detail_code TEXT,
                export_weight INTEGER DEFAULT 0,
                export_amount INTEGER DEFAULT 0,
                import_weight INTEGER DEFAULT 0,
                import_amount INTEGER DEFAULT 0,
                collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(hs_code, year_month, country_code, hs_detail_code)
            );
            CREATE INDEX IF NOT EXISTS idx_trade_lookup ON trade_data(hs_code, year_month);
            CREATE INDEX IF NOT EXISTS idx_trade_country ON trade_data(country_code);
        """)
        conn.commit()
        conn.close()

    def execute(self, sql: str, params: tuple = ()) -> list[dict]:
        conn = self._get_conn()
        rows = conn.execute(sql, params).fetchall()
        conn.close()
        return [dict(r) for r in rows]

    def upsert_trade_data(self, records: list[dict]):
        conn = self._get_conn()
        conn.executemany("""
            INSERT INTO trade_data
                (hs_code, year_month, country_code, country_name, product_name,
                 hs_detail_code, export_weight, export_amount, import_weight, import_amount)
            VALUES
                (:hs_code, :year_month, :country_code, :country_name, :product_name,
                 :hs_detail_code, :export_weight, :export_amount, :import_weight, :import_amount)
            ON CONFLICT(hs_code, year_month, country_code, hs_detail_code)
            DO UPDATE SET
                country_name = excluded.country_name,
                product_name = excluded.product_name,
                export_weight = excluded.export_weight,
                export_amount = excluded.export_amount,
                import_weight = excluded.import_weight,
                import_amount = excluded.import_amount,
                collected_at = CURRENT_TIMESTAMP
        """, records)
        conn.commit()
        conn.close()

    def _current_year_cutoff(self, now: datetime) -> str:
        """ISO cutoff: data is fresh only if collected on/after the latest 15th."""
        if now.day >= 15:
            anchor = now.replace(day=15, hour=0, minute=0, second=0, microsecond=0)
        else:
            last_month = now.replace(day=1) - timedelta(days=1)
            anchor = last_month.replace(day=15, hour=0, minute=0, second=0, microsecond=0)
        return anchor.isoformat()

    def fresh_cached_pairs(
        self, hs_codes: list[str], years: list[int]
    ) -> set[tuple[str, int]]:
        """Return the (hs_code, year) pairs that have valid cached data, in one query.

        Past years are valid if any cached row exists; the current year is valid
        only if collected after the cutoff (mirrors has_cached_data).
        """
        if not hs_codes or not years:
            return set()
        now = datetime.now()
        hs_ph = ",".join("?" for _ in hs_codes)
        yr_ph = ",".join("?" for _ in years)
        rows = self.execute(
            f"""SELECT DISTINCT hs_code, substr(year_month, 1, 4) AS yr
                FROM trade_data
                WHERE hs_code IN ({hs_ph})
                  AND substr(year_month, 1, 4) IN ({yr_ph})
                  AND (CAST(substr(year_month, 1, 4) AS INTEGER) < ? OR collected_at > ?)""",
            tuple(hs_codes) + tuple(str(y) for y in years)
            + (now.year, self._current_year_cutoff(now)),
        )
        return {(r["hs_code"], int(r["yr"])) for r in rows}

    def delete_cached_pairs(self, pairs: list[tuple[str, int]]):
        if not pairs:
            return
        conn = self._get_conn()
        conn.executemany(
            "DELETE FROM trade_data WHERE hs_code = ? AND year_month LIKE ?",
            [(hs, f"{yr}.%") for hs, yr in pairs],
        )
        conn.commit()
        conn.close()

    def has_cached_data(self, hs_code: str, year: int) -> bool:
        # 과거 연도는 캐시가 있으면 유효, 현재 연도는 15일 발표 주기 이후 수집분만 유효.
        return (hs_code, year) in self.fresh_cached_pairs([hs_code], [year])

    def get_trade_data(self, hs_codes: list[str], start_year: int, end_year: int) -> list[dict]:
        placeholders = ",".join("?" for _ in hs_codes)
        year_patterns = []
        params: list = list(hs_codes)
        for y in range(start_year, end_year + 1):
            year_patterns.append("year_month LIKE ?")
            params.append(f"{y}.%")
        year_clause = " OR ".join(year_patterns)
        rows = self.execute(
            f"""SELECT * FROM trade_data
                WHERE hs_code IN ({placeholders})
                AND ({year_clause})
                ORDER BY hs_code, year_month, country_code""",
            tuple(params),
        )
        return rows

    def delete_cached_data(self, hs_code: str, year: int):
        self.delete_cached_pairs([(hs_code, year)])
