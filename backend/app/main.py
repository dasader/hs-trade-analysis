from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.api import analyze, export
from app.config import CORS_ORIGINS
from app.deps import customs_client
from app.limiter import limiter


@asynccontextmanager
async def lifespan(app: FastAPI):
    await customs_client.start()
    yield
    await customs_client.close()


app = FastAPI(title="무역통계 분석 서비스", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router, prefix="/api")
app.include_router(export.router, prefix="/api")
