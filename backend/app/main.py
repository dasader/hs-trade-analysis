from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analyze, export
from app.config import CORS_ORIGINS
from app.deps import customs_client


@asynccontextmanager
async def lifespan(app: FastAPI):
    await customs_client.start()
    yield
    await customs_client.close()


app = FastAPI(title="무역통계 분석 서비스", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router, prefix="/api")
app.include_router(export.router, prefix="/api")
