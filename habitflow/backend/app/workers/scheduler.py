"""
HabitFlow Scheduler — 5 jobs: reminders, EOD, tips, churn scan, sub expiry
"""
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from datetime import datetime, date, timedelta
import uuid, logging

from app.db.session import db
from app.db.cache import cache_delete_pattern

logger = logging.getLogger(__name__)
scheduler = AsyncIOScheduler(timezone="Asia/Kolkata")


async def process_reminders():
    now_time = datetime.now().strftime("%H:%M")
    reminders = db.table("reminders").select("*, habits(title,icon)").eq("is_active", True).execute()
    for r in reminders.data:
        if str(r.get("scheduled_time",""))[:5] != now_time: continue
        log = db.table("habit_logs").select("status").eq("habit_id",r["habit_id"]).eq("log_date",date.today().isoformat()).execute()
        if log.data and log.data[0]["status"] == "completed": continue
        if r.get("fcm_token"):
            logger.info(f"[PUSH] Reminder for habit {r['habit_id']}")
            db.table("reminder_logs").insert({"id":str(uuid.uuid4()),"reminder_id":r["id"],"sent_at":datetime.utcnow().isoformat()}).execute()


async def run_end_of_day():
    logger.info(f"[EOD] {date.today()}")
    from app.services.streak_service import mark_missed_habits
    await mark_missed_habits()
    await cache_delete_pattern("today:*")


async def churn_risk_scan():
    logger.info("[CHURN] Scanning...")
    seven_ago = (date.today() - timedelta(days=7)).isoformat()
    users = db.table("users").select("id").execute()
    at_risk = 0
    for u in users.data:
        logs = db.table("habit_logs").select("status").eq("user_id",u["id"]).gte("log_date",seven_ago).execute()
        if not logs.data: continue
        total = len(logs.data)
        completed = sum(1 for l in logs.data if l["status"]=="completed")
        rate = completed/total if total>0 else 0
        missed = sum(1 for l in logs.data if l["status"]=="missed")
        if missed >= 3 or rate < 0.30:
            at_risk += 1
            db.table("ai_insights").insert({"id":str(uuid.uuid4()),"user_id":u["id"],"insight_type":"churn_risk","content":f"{round(rate*100)}% completion, {missed} missed days"}).execute()
            db.table("analytics_events").insert({"user_id":u["id"],"event_name":"churn_risk_detected","properties":{"rate":round(rate*100),"missed":missed}}).execute()
    logger.info(f"[CHURN] {at_risk} users at risk")


async def expire_subscriptions():
    logger.info("[BILLING] Expiry check")
    expired = db.table("subscriptions").select("id,user_id").eq("status","active").lt("current_period_end",datetime.utcnow().isoformat()).execute()
    for sub in expired.data:
        db.table("subscriptions").update({"status":"expired"}).eq("id",sub["id"]).execute()
        db.table("users").update({"is_premium":False}).eq("id",sub["user_id"]).execute()
        await cache_delete_pattern(f"plan:{sub['user_id']}")
    logger.info(f"[BILLING] Expired {len(expired.data)} subscriptions")


async def generate_daily_tips():
    logger.info(f"[TIPS] Pre-warm cache: {date.today()}")


def start_scheduler():
    scheduler.add_job(process_reminders,   CronTrigger(minute="*"),         id="reminders",  replace_existing=True)
    scheduler.add_job(run_end_of_day,      CronTrigger(hour=23,minute=59),  id="eod",        replace_existing=True)
    scheduler.add_job(generate_daily_tips, CronTrigger(hour=6, minute=0),   id="tips",       replace_existing=True)
    scheduler.add_job(churn_risk_scan,     CronTrigger(hour=10,minute=0),   id="churn",      replace_existing=True)
    scheduler.add_job(expire_subscriptions,CronTrigger(hour=0, minute=5),   id="sub_expiry", replace_existing=True)
    scheduler.start()
    logger.info("Scheduler started: 5 jobs")
