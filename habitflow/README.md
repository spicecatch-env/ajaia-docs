# ⚡ HabitFlow — Complete Production Codebase

> **Zero upfront cost. Launchable MVP. Psychology-driven. AI-powered.**
> FastAPI + Supabase + Groq + Razorpay + Next.js + React Native

---

## 📁 Project Structure (74 files)

```
habitflow/
├── backend/                      FastAPI — deploy to Railway (free)
│   ├── main.py                   10 routers wired, scheduler on boot
│   ├── schema.sql                12 tables, RLS policies (run in Supabase)
│   ├── billing_schema.sql        Billing tables (run after schema.sql)
│   ├── requirements.txt          All Python deps
│   ├── Dockerfile
│   ├── alembic/                  DB migrations
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── auth.py           Signup, login, identity, push token reg
│   │   │   ├── habits.py         CRUD + templates + free tier limit
│   │   │   ├── logs.py           Complete, skip, today dashboard
│   │   │   ├── streaks.py        Streak display + freeze token
│   │   │   ├── analytics.py      Heatmap, summary, weekly, per-habit
│   │   │   ├── ai_coach.py       Groq chat, daily tip, analyze, insights
│   │   │   ├── social.py         Friends, leaderboard, challenges
│   │   │   ├── billing.py        Razorpay subscriptions + webhooks
│   │   │   ├── recovery.py       Reflect, restart, failure recovery
│   │   │   └── admin.py          Stats, users, churn, revenue
│   │   ├── core/
│   │   │   ├── config.py         All env vars (Supabase, Groq, Razorpay)
│   │   │   ├── security.py       JWT validation via Supabase
│   │   │   └── entitlement.py    Premium gate + habit limit + AI limit
│   │   ├── db/
│   │   │   ├── session.py        Supabase client
│   │   │   └── cache.py          Redis Upstash caching layer
│   │   ├── services/
│   │   │   ├── streak_service.py  Streak update, freeze, achievements
│   │   │   ├── xp_service.py      XP/level formula + award_xp()
│   │   │   └── notification_service.py  FCM push notifications
│   │   └── workers/
│   │       └── scheduler.py      5 jobs: reminders, EOD, tips, churn, expiry
│   └── tests/
│       ├── test_api.py           API route tests
│       └── test_billing.py       Razorpay billing test suite
│
├── frontend-web/                 Next.js — deploy to Vercel (free)
│   ├── app/
│   │   ├── page.tsx              Full app: 5 tabs, all screens
│   │   ├── admin/page.tsx        Admin dashboard (users/revenue/churn)
│   │   └── globals.css
│   ├── lib/
│   │   ├── api.ts                All 40+ API endpoints wired with fetch()
│   │   └── supabase.ts           Supabase browser client + auth helpers
│   └── store/habitStore.ts       Zustand global state
│
├── mobile/                       React Native + Expo
│   ├── App.tsx                   Navigation: bottom tabs + stack, push hooks
│   └── src/
│       ├── screens/
│       │   ├── HomeScreen.tsx    Habits, progress ring, XP toast, animations
│       │   ├── HabitDetailScreen.tsx  Edit, heatmap, history, streak tools
│       │   ├── ShareCardScreen.tsx   ViewShot + native share
│       │   ├── BillingScreen.tsx     Razorpay checkout flow
│       │   └── CommunityScreen.tsx   Friends, leaderboard, challenges (API-wired)
│       ├── hooks/
│       │   └── usePushNotifications.ts  Expo → FCM token registration
│       └── services/
│           └── notifications.ts  Local + remote notification helpers
│
├── docker-compose.yml            Local dev: api + web + redis + worker
└── .github/workflows/deploy.yml  CI/CD: test → Railway + Vercel on push
```

---

## 🆓 Zero-Cost Stack

| Service | Purpose | Free Limit |
|---------|---------|-----------|
| **Supabase** | PostgreSQL + Auth + RLS | 500MB, unlimited |
| **Railway** | FastAPI hosting | 500hrs/month |
| **Vercel** | Next.js hosting | Unlimited |
| **Groq** | LLM (llama3-70b) | Free tier |
| **Upstash** | Redis caching | 10k req/day |
| **Firebase** | Push notifications | Free |
| **Razorpay** | Payments | Free (2% fee on transactions) |

---

## 🚀 Launch in 6 Steps

### Step 1 — Supabase setup
1. Create project at supabase.com
2. SQL Editor → paste `schema.sql` → Run
3. SQL Editor → paste `billing_schema.sql` → Run
4. Copy: Project URL, anon key, service_role key

### Step 2 — Get free API keys
- **Groq**: console.groq.com → Create API key
- **Razorpay**: dashboard.razorpay.com → Settings → API Keys (use test keys first)
- **Upstash**: console.upstash.com → Create Redis → copy URL
- **Firebase**: console.firebase.google.com → Project Settings → Service accounts

### Step 3 — Backend local run
```bash
cd backend
cp .env.example .env
# Fill in your keys in .env
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# Visit: http://localhost:8000/docs
```

### Step 4 — Frontend local run
```bash
cd frontend-web
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
npm run dev
# Visit: http://localhost:3000
```

### Step 5 — Deploy to Railway + Vercel
```bash
# Backend → Railway
npm install -g @railway/cli
cd backend && railway login && railway init && railway up

# Frontend → Vercel
npm install -g vercel
cd frontend-web && vercel --prod
# Set NEXT_PUBLIC_API_URL = your Railway URL in Vercel dashboard
```

### Step 6 — Mobile (Expo)
```bash
cd mobile
npm install
npx expo start
# Scan QR code with Expo Go app
```

### Step 7 — Configure Razorpay webhook
- Dashboard → Webhooks → Add URL: `https://your-api.railway.app/api/v1/billing/webhook`
- Events: `subscription.activated`, `payment.captured`, `subscription.cancelled`

---

## 🔌 All 40+ API Endpoints

### Auth
```
POST /api/v1/auth/signup          Register user
POST /api/v1/auth/login           Login
GET  /api/v1/auth/me              Profile + identities
POST /api/v1/auth/identity        Set identity tags
POST /api/v1/auth/register-push   Register FCM token
```

### Habits
```
GET    /api/v1/habits             List habits + streaks
POST   /api/v1/habits             Create (enforces 3-habit free limit)
GET    /api/v1/habits/templates   10 habit templates
PATCH  /api/v1/habits/:id         Update
DELETE /api/v1/habits/:id         Soft delete
```

### Logs
```
GET  /api/v1/logs/today           Dashboard: habits + summary
POST /api/v1/logs/complete        Complete → XP + streak + achievements
POST /api/v1/logs/skip            Skip today
GET  /api/v1/logs/history         Paginated history
```

### Analytics
```
GET /api/v1/analytics/heatmap     90-day GitHub-style heatmap
GET /api/v1/analytics/summary     Overall stats
GET /api/v1/analytics/weekly      This week breakdown
GET /api/v1/analytics/habit/:id   Per-habit details
```

### AI Coach (Groq)
```
POST /api/v1/ai/chat              Chat (stores history, injects context)
POST /api/v1/ai/analyze           Deep pattern analysis
GET  /api/v1/ai/daily-tip         Personalized tip (cached 24h)
GET  /api/v1/ai/insights          Stored insights
POST /api/v1/ai/insights/:id/accept
```

### Billing (Razorpay)
```
GET  /api/v1/billing/plans        All plans with features
GET  /api/v1/billing/status       Current subscription
POST /api/v1/billing/create-subscription   Step 1: create
POST /api/v1/billing/verify-payment        Step 2: verify + activate
POST /api/v1/billing/cancel       Cancel (immediately or at period end)
POST /api/v1/billing/webhook      Razorpay webhook handler
```

### Recovery
```
POST /api/v1/recovery/reflect     Log miss reason + AI encouragement
POST /api/v1/recovery/restart     Fresh start (reset streak)
GET  /api/v1/recovery/message     Contextual recovery message
```

### Social
```
POST /api/v1/social/friend/invite
GET  /api/v1/social/friends
GET  /api/v1/social/leaderboard
GET  /api/v1/social/challenges
POST /api/v1/social/challenges/join
```

### Admin (x-admin-secret header)
```
GET /api/v1/admin/stats           Revenue + users + engagement
GET /api/v1/admin/users           Paginated user list
GET /api/v1/admin/churn-risks     At-risk users
GET /api/v1/admin/revenue-by-day  Daily revenue chart
GET /api/v1/admin/events          Analytics event stream
```

---

## 🧠 Psychology Features

| Feature | Principle | Location |
|---------|-----------|----------|
| One-tap completion | Reduced friction | Home |
| Streak + fire counter | Loss aversion | Home |
| XP + level system | Dopamine loop | All screens |
| Identity tags | Identity reinforcement | Onboarding, Profile |
| Gentle miss messages | Failure recovery | Recovery API |
| AI timing suggestions | Behavioral adaptation | AI Coach |
| Progress ring | Visual proof | Home |
| Heatmap | Long-term progress | Analytics |
| Social leaderboard | Accountability | Community |
| Micro-habit suggestions | Micro-habit philosophy | Add Habit |
| Streak freeze | Loss aversion safety | Streaks |
| Share card | Social proof | Community |

---

## 🧪 Run Tests
```bash
cd backend
pytest tests/ -v --tb=short

# Billing specifically
pytest tests/test_billing.py -v

# With linting
ruff check app/ && pytest tests/ -v
```

---

## 💰 Monetization Setup

1. Create plans in Razorpay dashboard → copy plan IDs
2. Update `plans` table in Supabase with `razorpay_plan_id`
3. Free limit (3 habits) enforced in `habits.py` via `check_habit_limit`
4. AI limit (5 msgs/day) enforced in `ai_coach.py` via `check_ai_limit`
5. Premium features gated with `require_premium` dependency

Pricing: ₹199/month or ₹1,499/year (2 months free)

---

## 🐛 Common Issues

**Supabase 403 on API calls:**
Check RLS policies — ensure `auth.uid()` matches `user_id` in your JWT.

**Groq API timeout:**
Switch to `llama3-8b-8192` in config for 3x faster responses.

**Railway deployment fails:**
Add `Procfile` to `/backend`:
```
web: uvicorn main:app --host 0.0.0.0 --port $PORT
```

**Razorpay webhook 400:**
Set `RAZORPAY_WEBHOOK_SECRET` in `.env` — must match webhook secret in Razorpay dashboard.

**Push notifications not working:**
Replace `"your-expo-project-id"` in `usePushNotifications.ts` with your real Expo project ID from `expo.dev`.

---

Built with psychology, AI, and zero budget. Ready to ship. 🚀
