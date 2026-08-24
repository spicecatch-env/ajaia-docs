"""
HabitFlow — Configuration
All secrets loaded from environment variables (.env file)
"""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # ── App ───────────────────────────────────────────────────
    APP_NAME: str = "HabitFlow"
    DEBUG: bool = False
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",      # Next.js dev
        "http://localhost:8081",      # React Native Expo
        "https://habitflow.vercel.app",  # production web
    ]

    # ── Supabase ──────────────────────────────────────────────
    SUPABASE_URL: str
    SUPABASE_SERVICE_KEY: str          # server-side key (never expose to client)
    SUPABASE_ANON_KEY: str             # safe for client

    # ── Groq AI ───────────────────────────────────────────────
    GROQ_API_KEY: str
    GROQ_MODEL: str = "llama3-70b-8192"   # fast + free tier

    # ── Firebase Cloud Messaging ──────────────────────────────
    FIREBASE_PROJECT_ID: str = ""
    FIREBASE_PRIVATE_KEY: str = ""
    FIREBASE_CLIENT_EMAIL: str = ""

    # ── Redis (Upstash free tier) ─────────────────────────────
    REDIS_URL: str = "redis://localhost:6379"

    # ── JWT (Supabase handles this, but keep for reference) ───
    JWT_SECRET: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 7   # 7 days

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()


    # ── Razorpay ──────────────────────────────────────────────
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""
    ADMIN_SECRET: str = "change-this-in-production"
