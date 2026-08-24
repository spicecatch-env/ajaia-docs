"""
HabitFlow — Supabase DB Client
Single source of truth for database access
"""
from supabase import create_client, Client
from app.core.config import settings
from functools import lru_cache


@lru_cache(maxsize=1)
def get_supabase() -> Client:
    """Returns a cached Supabase client (service role — server-side only)."""
    return create_client(
        settings.SUPABASE_URL,
        settings.SUPABASE_SERVICE_KEY
    )


# Convenience alias
db: Client = get_supabase()
