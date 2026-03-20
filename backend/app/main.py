from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analyze, export

app = FastAPI(title="무역통계 분석 서비스")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router, prefix="/api")
app.include_router(export.router, prefix="/api")
