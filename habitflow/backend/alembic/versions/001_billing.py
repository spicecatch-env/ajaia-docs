"""add billing tables

Revision ID: 001_billing
Revises: 
Create Date: 2024-01-01 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '001_billing'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS plans (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            price_inr INT NOT NULL DEFAULT 0,
            interval TEXT,
            habit_limit INT DEFAULT 3,
            razorpay_plan_id TEXT,
            features JSONB DEFAULT '[]',
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );

        INSERT INTO plans (id, name, price_inr, interval, habit_limit, features)
        VALUES
            ('free','Free',0,NULL,3,'["3 habits","Basic analytics","5 AI msgs/day"]'),
            ('premium_monthly','Premium Monthly',19900,'monthly',-1,'["Unlimited habits","Full AI coach","Deep analytics"]'),
            ('premium_yearly','Premium Yearly',149900,'yearly',-1,'["Everything + 2 months free"]')
        ON CONFLICT (id) DO NOTHING;

        CREATE TABLE IF NOT EXISTS subscriptions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID REFERENCES users(id) ON DELETE CASCADE,
            plan_id TEXT REFERENCES plans(id),
            status TEXT DEFAULT 'pending',
            razorpay_subscription_id TEXT UNIQUE,
            razorpay_customer_id TEXT,
            current_period_start TIMESTAMPTZ,
            current_period_end TIMESTAMPTZ,
            cancel_at_period_end BOOLEAN DEFAULT FALSE,
            cancelled_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS payments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID REFERENCES users(id) ON DELETE CASCADE,
            subscription_id UUID REFERENCES subscriptions(id),
            razorpay_payment_id TEXT UNIQUE,
            razorpay_order_id TEXT,
            amount_inr INT NOT NULL,
            currency TEXT DEFAULT 'INR',
            status TEXT DEFAULT 'pending',
            method TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS webhook_events (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            event_type TEXT NOT NULL,
            razorpay_event_id TEXT UNIQUE,
            payload JSONB,
            processed BOOLEAN DEFAULT FALSE,
            error TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
        CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
        CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
    """)


def downgrade() -> None:
    op.execute("""
        DROP TABLE IF EXISTS webhook_events;
        DROP TABLE IF EXISTS payments;
        DROP TABLE IF EXISTS subscriptions;
        DROP TABLE IF EXISTS plans;
    """)
