"""
HabitFlow API — Main Entry Point (COMPLETE)
All 10 routers wired. Scheduler started on boot.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.api.v1 import auth, habits, logs, streaks, analytics, ai_coach, social, billing, recovery, admin
from app.core.config import settings
from app.workers.scheduler import start_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("HabitFlow API v1.0 starting...")
    start_scheduler()
    yield
    print("HabitFlow API shutting down.")


app = FastAPI(title="HabitFlow API", version="1.0.0", lifespan=lifespan, docs_url="/docs")

app.add_middleware(CORSMiddleware, allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# All 10 routers
app.include_router(auth.router,      prefix="/api/v1/auth",      tags=["Auth"])
app.include_router(habits.router,    prefix="/api/v1/habits",    tags=["Habits"])
app.include_router(logs.router,      prefix="/api/v1/logs",      tags=["Habit Logs"])
app.include_router(streaks.router,   prefix="/api/v1/streaks",   tags=["Streaks"])
app.include_router(analytics.router, prefix="/api/v1/analytics", tags=["Analytics"])
app.include_router(ai_coach.router,  prefix="/api/v1/ai",        tags=["AI Coach"])
app.include_router(social.router,    prefix="/api/v1/social",    tags=["Social"])
app.include_router(billing.router,   prefix="/api/v1/billing",   tags=["Billing"])
app.include_router(recovery.router,  prefix="/api/v1/recovery",  tags=["Recovery"])
app.include_router(admin.router,     prefix="/api/v1/admin",     tags=["Admin"])

@app.get("/health")
async def health():
    return {"status": "ok", "service": "HabitFlow API v1.0", "routes": len(app.routes)}
