import os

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
RISK_HHI_THRESHOLDS = [float(x) for x in os.environ.get("RISK_HHI_THRESHOLDS", "1000,1800,2500").split(",")]
RISK_TOP1_THRESHOLDS = [float(x) for x in os.environ.get("RISK_TOP1_THRESHOLDS", "20,40,60").split(",")]
RISK_CV_THRESHOLDS = [float(x) for x in os.environ.get("RISK_CV_THRESHOLDS", "0.15,0.3,0.5").split(",")]
RISK_DIVERSITY_COUNTRY_THRESHOLDS = [float(x) for x in os.environ.get("RISK_DIVERSITY_COUNTRY_THRESHOLDS", "5,10,15").split(",")]
RISK_DIVERSITY_CONTINENT_THRESHOLDS = [float(x) for x in os.environ.get("RISK_DIVERSITY_CONTINENT_THRESHOLDS", "2,3,4").split(",")]
RISK_DIVERSITY_REMAINING_THRESHOLDS = [float(x) for x in os.environ.get("RISK_DIVERSITY_REMAINING_THRESHOLDS", "10,25,40").split(",")]
RISK_WEIGHTS = [float(x) for x in os.environ.get("RISK_WEIGHTS", "30,25,25,0").split(",")]
