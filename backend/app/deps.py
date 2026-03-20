import os
from dotenv import load_dotenv

load_dotenv()

from app.models.database import TradeDB
from app.services.customs_api import CustomsAPIClient
from app.services.country_groups import CountryGroups

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
DB_PATH = os.environ.get("DB_PATH", os.path.join(os.path.dirname(__file__), "..", "trade_data.db"))

db = TradeDB(DB_PATH)
country_groups = CountryGroups(os.path.join(DATA_DIR, "country_groups.csv"))
customs_client = CustomsAPIClient(api_key=os.environ.get("CUSTOMS_API_KEY", ""))
