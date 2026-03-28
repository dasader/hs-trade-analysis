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

    def has_cached_data(self, hs_code: str, year: int) -> bool:
        now = datetime.now()
        current_year = now.year

        if year < current_year:
            # 과거 연도: 캐시가 있으면 항상 유효
            rows = self.execute(
                """SELECT 1 FROM trade_data
                   WHERE hs_code = ? AND year_month LIKE ?
                   LIMIT 1""",
                (hs_code, f"{year}.%"),
            )
            return len(rows) > 0

        # 현재 연도: 매월 15일 이후에 새 데이터가 발표됨
        # → 이번 달 15일 이후에 수집된 데이터만 유효
        if now.day >= 15:
            cutoff = now.replace(day=15, hour=0, minute=0, second=0, microsecond=0).isoformat()
        else:
            # 15일 이전이면 지난달 15일 이후 수집 데이터가 유효
            first_of_month = now.replace(day=1)
            last_month = first_of_month - timedelta(days=1)
            cutoff = last_month.replace(day=15, hour=0, minute=0, second=0, microsecond=0).isoformat()

        rows = self.execute(
            """SELECT 1 FROM trade_data
               WHERE hs_code = ? AND year_month LIKE ? AND collected_at > ?
               LIMIT 1""",
            (hs_code, f"{year}.%", cutoff),
        )
        return len(rows) > 0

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
        conn = self._get_conn()
        conn.execute(
            "DELETE FROM trade_data WHERE hs_code = ? AND year_month LIKE ?",
            (hs_code, f"{year}.%"),
        )
        conn.commit()
        conn.close()
