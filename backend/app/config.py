import os

CUSTOMS_API_URL = os.environ.get(
    "CUSTOMS_API_URL",
    "http://apis.data.go.kr/1220000/nitemtrade/getNitemtradeList",
)
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*").split(",")
API_REQUEST_TIMEOUT = float(os.environ.get("API_REQUEST_TIMEOUT", "10"))
API_MAX_RETRIES = int(os.environ.get("API_MAX_RETRIES", "2"))
API_RETRY_DELAY = float(os.environ.get("API_RETRY_DELAY", "1"))
MAX_HS_CODES = int(os.environ.get("MAX_HS_CODES", "20"))
MAX_YEAR_RANGE = int(os.environ.get("MAX_YEAR_RANGE", "4"))
