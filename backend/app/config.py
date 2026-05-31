import os

def _parse_floats(name: str, default: str, count: int = 3) -> list[float]:
    values = [float(x) for x in os.environ.get(name, default).split(",")]
    if len(values) != count:
        raise ValueError(f"{name}는 {count}개의 쉼표 구분 값이어야 합니다 (현재 {len(values)}개)")
    return values


CUSTOMS_API_URL = os.environ.get(
    "CUSTOMS_API_URL",
    "http://apis.data.go.kr/1220000/nitemtrade/getNitemtradeList",
)
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*").split(",")
API_REQUEST_TIMEOUT = float(os.environ.get("API_REQUEST_TIMEOUT", "10"))
API_MAX_RETRIES = int(os.environ.get("API_MAX_RETRIES", "2"))
API_RETRY_DELAY = float(os.environ.get("API_RETRY_DELAY", "1"))
API_MAX_CONCURRENCY = int(os.environ.get("API_MAX_CONCURRENCY", "5"))
MAX_HS_CODES = int(os.environ.get("MAX_HS_CODES", "20"))
MAX_YEAR_RANGE = int(os.environ.get("MAX_YEAR_RANGE", "6"))

# Supply chain risk thresholds (comma-separated: safe,moderate,caution boundaries)
RISK_HHI_THRESHOLDS = _parse_floats("RISK_HHI_THRESHOLDS", "1000,1800,2500")
RISK_TOP1_THRESHOLDS = _parse_floats("RISK_TOP1_THRESHOLDS", "20,40,60")
RISK_CV_THRESHOLDS = _parse_floats("RISK_CV_THRESHOLDS", "0.15,0.3,0.5")
RISK_DIVERSITY_COUNTRY_THRESHOLDS = _parse_floats("RISK_DIVERSITY_COUNTRY_THRESHOLDS", "5,10,15")
RISK_DIVERSITY_CONTINENT_THRESHOLDS = _parse_floats("RISK_DIVERSITY_CONTINENT_THRESHOLDS", "2,3,4")
RISK_DIVERSITY_REMAINING_THRESHOLDS = _parse_floats("RISK_DIVERSITY_REMAINING_THRESHOLDS", "10,25,40")
RISK_WEIGHTS = _parse_floats("RISK_WEIGHTS", "30,25,25,0", count=4)
