from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
from backend.api import agent, health, incidents, memory

app = FastAPI(title=settings.PROJECT_NAME, version=settings.VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix=settings.API_V1_STR, tags=["health"])
app.include_router(incidents.router, prefix=settings.API_V1_STR, tags=["incidents"])
app.include_router(agent.router, prefix=settings.API_V1_STR, tags=["agent"])
app.include_router(memory.router, prefix=settings.API_V1_STR, tags=["memory"])
