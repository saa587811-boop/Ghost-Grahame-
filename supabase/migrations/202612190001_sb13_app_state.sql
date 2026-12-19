-- SB13 persistent application state (PostgreSQL / Supabase)
-- The server creates this table automatically when DATABASE_URL is configured.
CREATE TABLE IF NOT EXISTS public.sb13_app_state (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
