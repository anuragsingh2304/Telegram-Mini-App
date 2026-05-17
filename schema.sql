-- =============================================================================
-- schema.sql  —  Telegram Mini App (TeraBox Bot)
-- Project  : Telegram Mini App · TeraBox video converter · Link shortener
--            Broadcast system · Sponsor join-gate · Ad impression tracking
-- Database : Supabase (PostgreSQL 15+)
-- Updated  : 2026-05-16  (synced from live DB)
--
-- Usage    : Run once on a fresh Supabase project to recreate all tables,
--            indexes, RLS policies, triggers, and stored functions.
--            Safe to re-run — every statement is idempotent (IF NOT EXISTS /
--            CREATE OR REPLACE / ON CONFLICT).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- EXTENSIONS
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()


-- ===========================================================================
-- 1. BOT SETTINGS
--    One row per admin — Telegram bot token, webhook URL, and mini-app URLs.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.bot_settings (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_token    text,
  bot_username text,
  webhook_url  text,
  mini_app_url text,
  web_app_url  text,
  is_connected boolean     NOT NULL DEFAULT false,
  created_at   timestamptz          DEFAULT now(),
  updated_at   timestamptz          DEFAULT now(),
  user_id      uuid        REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.bot_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "bot_settings_owner" ON public.bot_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);


-- ===========================================================================
-- 2. APP SETTINGS
--    Global bot config: welcome message, daily view limit, premium plans,
--    TeraBox API key, and auto-delete timer for bot messages / video sessions.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.app_settings (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  welcome_message    text                     DEFAULT 'Welcome to our app!',
  daily_limit        integer                  DEFAULT 10,
  limit_message      text                     DEFAULT 'You have reached your daily limit.',
  premium_plans      jsonb                    DEFAULT '[
    {"id":"1m","duration":1,"months":1,"price":100},
    {"id":"3m","duration":3,"months":3,"price":249},
    {"id":"6m","duration":6,"months":6,"price":499},
    {"id":"1y","duration":12,"months":12,"price":899}
  ]'::jsonb,
  created_at         timestamptz              DEFAULT now(),
  updated_at         timestamptz              DEFAULT now(),
  user_id            uuid        REFERENCES auth.users(id) ON DELETE CASCADE,
  mini_app_url       text,
  terabox_api_key    text,
  autodelete_minutes integer     NOT NULL     DEFAULT 30
  -- autodelete_minutes: how many minutes before bot messages and video
  -- sessions are automatically deleted by the cron job.
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "app_settings_owner" ON public.app_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);


-- ===========================================================================
-- 3. ADS SETTINGS
--    Ad provider config (Monetag / Adsgram). One row per admin user.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.ads_settings (
  id                            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  provider                      text        NOT NULL,
  is_enabled                    boolean                  DEFAULT false,
  is_rewarded                   boolean                  DEFAULT false,
  is_interstitial               boolean                  DEFAULT false,
  publisher_id                  text,
  zone_id                       text,
  script_url                    text,
  created_at                    timestamptz              DEFAULT now(),
  updated_at                    timestamptz              DEFAULT now(),
  user_id                       uuid        REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Monetag
  monetag_zone_id               text,
  monetag_rewarded_interstitial boolean                  DEFAULT false,
  monetag_rewarded_popup        boolean                  DEFAULT false,
  monetag_in_app_interstitial   boolean                  DEFAULT false,
  -- Adsgram
  adsgram_block_id_reward       text,
  adsgram_block_id_interstitial text,
  adsgram_block_id_task         text,
  adsgram_reward_enabled        boolean                  DEFAULT false,
  adsgram_interstitial_enabled  boolean                  DEFAULT false,
  adsgram_task_enabled          boolean                  DEFAULT false
);

ALTER TABLE public.ads_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "ads_settings_owner" ON public.ads_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);


-- ===========================================================================
-- 4. CPM SETTINGS
--    CPM rate (cost-per-mille) used to estimate revenue on the dashboard.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.cpm_settings (
  id         uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid          REFERENCES auth.users(id) ON DELETE CASCADE,
  cpm_rate   numeric(10,4) NOT NULL DEFAULT 1.0,
  created_at timestamptz   NOT NULL DEFAULT now(),
  updated_at timestamptz   NOT NULL DEFAULT now()
);

ALTER TABLE public.cpm_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "cpm_settings_owner" ON public.cpm_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);


-- ===========================================================================
-- 5. TELEGRAM USERS
--    Every Telegram user who has interacted with the bot.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.telegram_users (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id      bigint      NOT NULL UNIQUE,
  username         text,
  first_name       text,
  last_name        text,
  language_code    text,
  is_bot           boolean                  DEFAULT false,
  is_premium       boolean                  DEFAULT false,  -- Telegram premium badge
  is_blocked       boolean                  DEFAULT false,  -- blocked by admin
  daily_views      integer                  DEFAULT 0,      -- video views today (resets daily)
  last_view_date   date,
  premium_until    timestamptz,                              -- app-level premium subscription end
  joined_at        timestamptz              DEFAULT now(),
  last_active_at   timestamptz              DEFAULT now(),
  created_at       timestamptz              DEFAULT now(),
  updated_at       timestamptz              DEFAULT now(),
  admin_user_id    uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  last_interaction timestamptz              DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_telegram_users_telegram_id ON public.telegram_users (telegram_id);
CREATE INDEX IF NOT EXISTS idx_telegram_users_admin       ON public.telegram_users (admin_user_id);

ALTER TABLE public.telegram_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "telegram_users_service_all" ON public.telegram_users
  FOR ALL USING (true) WITH CHECK (true);


-- ===========================================================================
-- 6. SPONSORS
--    Channels / groups users must join before using the bot (join-gate).
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.sponsors (
  id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text        NOT NULL,
  url                   text        NOT NULL,
  type                  text                     DEFAULT 'channel',   -- 'channel' | 'group' | 'website'
  visibility            text                     DEFAULT 'public',    -- 'public' | 'private'
  is_required           boolean                  DEFAULT true,
  is_active             boolean                  DEFAULT true,
  join_message          text,
  members_count         integer                  DEFAULT 0,
  created_at            timestamptz              DEFAULT now(),
  updated_at            timestamptz              DEFAULT now(),
  user_id               uuid        REFERENCES auth.users(id) ON DELETE CASCADE,
  chat_id               bigint,
  greeting_message      text,
  auto_approve_requests boolean                  DEFAULT false
);

ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "sponsors_owner" ON public.sponsors
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);


-- ===========================================================================
-- 7. BROADCASTS
--    Admin-composed messages sent to all or targeted Telegram users.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.broadcasts (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  message             text        NOT NULL,
  media_type          text,                            -- 'photo' | 'video' | 'document' | null
  media_url           text,
  buttons             jsonb                    DEFAULT '[]'::jsonb,
  target_type         text                     DEFAULT 'all',   -- 'all' | 'premium' | 'free' | 'specific'
  target_users        text[]                   DEFAULT '{}',
  status              text                     DEFAULT 'draft', -- 'draft' | 'sending' | 'sent' | 'failed'
  sent_count          integer                  DEFAULT 0,
  failed_count        integer                  DEFAULT 0,
  scheduled_at        timestamptz,
  sent_at             timestamptz,
  created_at          timestamptz              DEFAULT now(),
  user_id             uuid        REFERENCES auth.users(id) ON DELETE CASCADE,
  scheduled_delete_at timestamptz,
  recurring           text                     DEFAULT 'none'   -- 'none' | 'daily' | 'weekly'
);

ALTER TABLE public.broadcasts ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "broadcasts_owner" ON public.broadcasts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);


-- ===========================================================================
-- 8. SHORTENED LINKS
--    Each record has a unique short_code, destination URL, configurable UI
--    text, and per-source click counters including destination conversion.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.shortened_links (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  short_code         text        NOT NULL UNIQUE,
  destination_url    text        NOT NULL,
  title              text        NOT NULL DEFAULT 'Click to Continue',
  description        text,
  button_text        text        NOT NULL DEFAULT 'Continue',
  bot_message        text        NOT NULL DEFAULT 'Click the button below to watch the video',
  bot_button_text    text        NOT NULL DEFAULT 'Watch Video',
  clicks             integer              DEFAULT 0,          -- total page opens
  bot_clicks         integer              DEFAULT 0,          -- opened via bot
  miniapp_clicks     integer              DEFAULT 0,          -- opened via mini app
  is_active          boolean              DEFAULT true,
  created_at         timestamptz          DEFAULT now(),
  updated_at         timestamptz          DEFAULT now(),
  destination_clicks integer     NOT NULL DEFAULT 0           -- user actually reached destination
);

CREATE INDEX IF NOT EXISTS idx_shortened_links_user       ON public.shortened_links (user_id);
CREATE INDEX IF NOT EXISTS idx_shortened_links_short_code ON public.shortened_links (short_code);

ALTER TABLE public.shortened_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "shortened_links_owner" ON public.shortened_links
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY IF NOT EXISTS "shortened_links_public_read" ON public.shortened_links
  FOR SELECT USING (true);


-- ===========================================================================
-- 9. LINK VIEWS
--    Day-wise view breakdown per link (bot / direct / miniapp / destination).
--    Unique on (link_id, view_date) for safe ON CONFLICT upserts.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.link_views (
  id                 bigint      PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  link_id            uuid        NOT NULL REFERENCES public.shortened_links(id) ON DELETE CASCADE,
  view_date          date        NOT NULL DEFAULT CURRENT_DATE,
  bot_views          bigint      NOT NULL DEFAULT 0,
  direct_views       bigint      NOT NULL DEFAULT 0,
  miniapp_views      bigint      NOT NULL DEFAULT 0,
  destination_clicks bigint      NOT NULL DEFAULT 0,
  UNIQUE (link_id, view_date)
);

CREATE INDEX IF NOT EXISTS idx_link_views_link_date ON public.link_views (link_id, view_date DESC);

ALTER TABLE public.link_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "link_views_all" ON public.link_views
  FOR ALL USING (true) WITH CHECK (true);


-- ===========================================================================
-- 10. LINK DELETE QUEUE
--     Bot message IDs scheduled for deletion after autodelete_minutes.
--     The cron job reads rows WHERE delete_at <= now() and calls deleteMessage.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.link_delete_queue (
  id             bigint      PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  chat_id        bigint      NOT NULL,
  bot_message_id bigint      NOT NULL,
  short_code     text,
  delete_at      timestamptz NOT NULL DEFAULT (now() + interval '30 minutes'),
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_link_delete_queue_delete_at ON public.link_delete_queue (delete_at);

ALTER TABLE public.link_delete_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "link_delete_queue_all" ON public.link_delete_queue
  FOR ALL USING (true) WITH CHECK (true);


-- ===========================================================================
-- 11. VIDEO SESSIONS
--     Temporary record created when a user converts a TeraBox link.
--     Expires after autodelete_minutes (cleaned by cron).
--     Views are tracked live here; archived to video_stats before deletion.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.video_sessions (
  id               text        PRIMARY KEY,   -- short random ID used in /watch URL
  stream_url       text        NOT NULL,
  download_url     text,
  title            text        NOT NULL DEFAULT '',
  poster           text,
  size             text,
  duration         text,
  quality          text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  expires_at       timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  all_stream_urls  jsonb                DEFAULT '{}'::jsonb,  -- {"360p":"url","720p":"url",...}
  channel_url      text,
  user_telegram_id bigint,                    -- no FK — may reference deleted users
  chat_id          bigint,
  bot_message_ids  bigint[]             DEFAULT '{}',
  views            integer     NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_video_sessions_expires  ON public.video_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_video_sessions_tg_user  ON public.video_sessions (user_telegram_id);

ALTER TABLE public.video_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "video_sessions_all" ON public.video_sessions
  FOR ALL USING (true) WITH CHECK (true);


-- ===========================================================================
-- 12. VIDEO STATS
--     Permanent archive of per-session view counts.
--     Populated by the BEFORE DELETE trigger on video_sessions so that views
--     survive cron-based purges of expired sessions.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.video_stats (
  id               text        PRIMARY KEY,
  title            text        NOT NULL,
  views            integer     NOT NULL DEFAULT 0,
  user_telegram_id text,                      -- stored as text (bigint cast in trigger)
  created_at       timestamptz NOT NULL DEFAULT now(),
  archived_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_video_stats_archived ON public.video_stats (archived_at DESC);
CREATE INDEX IF NOT EXISTS idx_video_stats_user     ON public.video_stats (user_telegram_id);

ALTER TABLE public.video_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "video_stats_all" ON public.video_stats
  FOR ALL USING (true) WITH CHECK (true);


-- ===========================================================================
-- 13. VIDEO STATS AGGREGATE
--     Day-wise rollup of video views — updated by trigger when sessions are
--     deleted. Powers the dashboard graph alongside video_views.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.video_stats_aggregate (
  view_date   date   PRIMARY KEY,
  total_views bigint NOT NULL DEFAULT 0
);

ALTER TABLE public.video_stats_aggregate ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "vsa_all" ON public.video_stats_aggregate
  FOR ALL USING (true) WITH CHECK (true);


-- ===========================================================================
-- 14. VIDEO VIEWS
--     Day-wise video view counter (upserted on each play via increment_video_views).
--     Also updated when sessions are deleted (preserve_video_session_views trigger).
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.video_views (
  id         bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  view_date  date   NOT NULL DEFAULT CURRENT_DATE UNIQUE,
  view_count bigint NOT NULL DEFAULT 0
);

ALTER TABLE public.video_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "video_views_all" ON public.video_views
  FOR ALL USING (true) WITH CHECK (true);


-- ===========================================================================
-- 15. AD IMPRESSIONS
--     Day-wise count of ad impressions.
--     Incremented when a user completes an ad in the mini app via
--     POST /api/ads/impression  →  record_ad_impression() RPC.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.ad_impressions (
  view_date date   PRIMARY KEY DEFAULT CURRENT_DATE,
  count     bigint NOT NULL DEFAULT 0
);

ALTER TABLE public.ad_impressions ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "ad_impressions_all" ON public.ad_impressions
  FOR ALL USING (true) WITH CHECK (true);


-- ===========================================================================
-- 16. DAILY STATS
--     Per-admin, per-day aggregated stats for the dashboard graph.
--     views   = link page opens
--     revenue = views / 1000 * cpm_rate
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.daily_stats (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date        date        NOT NULL,
  impressions bigint      NOT NULL DEFAULT 0,
  clicks      bigint      NOT NULL DEFAULT 0,
  spend       numeric     NOT NULL DEFAULT 0,
  revenue     numeric     NOT NULL DEFAULT 0,
  conversions bigint      NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  views       bigint      NOT NULL DEFAULT 0,
  UNIQUE (user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_daily_stats_user_date ON public.daily_stats (user_id, date DESC);

ALTER TABLE public.daily_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "daily_stats_owner" ON public.daily_stats
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);


-- ===========================================================================
-- 17. PROFILES  (minimal — required by Supabase auth trigger)
--     Created automatically for every new auth.users row.
--     balance / total_spent / total_earned / phone are legacy columns from
--     a previous project; kept to avoid breaking existing rows but not used
--     by this application.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id           uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email        text,
  full_name    text,
  avatar_url   text,
  balance      numeric     NOT NULL DEFAULT 0,   -- legacy, unused
  total_spent  numeric     NOT NULL DEFAULT 0,   -- legacy, unused
  total_earned numeric     NOT NULL DEFAULT 0,   -- legacy, unused
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  phone        text                 DEFAULT ''    -- legacy, unused
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "profiles_owner" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);


-- ===========================================================================
-- STORED FUNCTIONS (RPCs)
-- All are SECURITY DEFINER so they bypass RLS when called by the anon key.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- increment_link_clicks — direct / browser page open
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_link_clicks(link_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE public.shortened_links
  SET clicks = clicks + 1
  WHERE id = link_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- increment_bot_clicks — opened via Telegram bot
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_bot_clicks(link_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE public.shortened_links
  SET clicks = clicks + 1, bot_clicks = bot_clicks + 1
  WHERE id = link_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- increment_miniapp_clicks — opened via Telegram Mini App
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_miniapp_clicks(link_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE public.shortened_links
  SET clicks = clicks + 1, miniapp_clicks = miniapp_clicks + 1
  WHERE id = link_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- record_link_view — upsert day-wise source breakdown into link_views
-- p_type: 'bot' | 'direct' (default) | 'miniapp'
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_link_view(
  p_link_id uuid,
  p_type    text DEFAULT 'direct'
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.link_views (link_id, view_date, bot_views, direct_views, miniapp_views)
  VALUES (
    p_link_id, CURRENT_DATE,
    CASE WHEN p_type = 'bot'     THEN 1 ELSE 0 END,
    CASE WHEN p_type = 'direct'  THEN 1 ELSE 0 END,
    CASE WHEN p_type = 'miniapp' THEN 1 ELSE 0 END
  )
  ON CONFLICT (link_id, view_date) DO UPDATE SET
    bot_views     = link_views.bot_views     + CASE WHEN p_type = 'bot'     THEN 1 ELSE 0 END,
    direct_views  = link_views.direct_views  + CASE WHEN p_type = 'direct'  THEN 1 ELSE 0 END,
    miniapp_views = link_views.miniapp_views + CASE WHEN p_type = 'miniapp' THEN 1 ELSE 0 END;
END;
$$;

-- ---------------------------------------------------------------------------
-- record_destination_click — user tapped the final "Continue" button and
-- was redirected to the destination URL.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_destination_click(p_link_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE public.shortened_links
  SET destination_clicks = destination_clicks + 1,
      updated_at = now()
  WHERE id = p_link_id;

  INSERT INTO public.link_views (link_id, view_date, bot_views, direct_views, miniapp_views, destination_clicks)
  VALUES (p_link_id, CURRENT_DATE, 0, 0, 0, 1)
  ON CONFLICT (link_id, view_date) DO UPDATE
    SET destination_clicks = link_views.destination_clicks + 1;
END;
$$;

-- ---------------------------------------------------------------------------
-- increment_video_views — called each time a video session page is opened
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_video_views(p_session_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE public.video_sessions
  SET views = views + 1
  WHERE id = p_session_id;

  INSERT INTO public.video_views (view_date, view_count)
  VALUES (CURRENT_DATE, 1)
  ON CONFLICT (view_date) DO UPDATE
    SET view_count = video_views.view_count + 1;
END;
$$;

-- ---------------------------------------------------------------------------
-- record_ad_impression — called via POST /api/ads/impression when user
-- completes an ad in the mini app.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_ad_impression()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.ad_impressions (view_date, count)
  VALUES (CURRENT_DATE, 1)
  ON CONFLICT (view_date) DO UPDATE
    SET count = ad_impressions.count + 1;
END;
$$;

-- ---------------------------------------------------------------------------
-- upsert_daily_stats — increment views + revenue on the daily_stats row
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.upsert_daily_stats(
  p_user_id uuid,
  p_views   bigint  DEFAULT 0,
  p_revenue numeric DEFAULT 0
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.daily_stats (user_id, date, views, revenue, impressions, clicks, spend, conversions)
  VALUES (p_user_id, CURRENT_DATE, p_views, p_revenue, 0, 0, 0, 0)
  ON CONFLICT (user_id, date) DO UPDATE SET
    views   = daily_stats.views   + p_views,
    revenue = daily_stats.revenue + p_revenue;
EXCEPTION WHEN unique_violation THEN NULL;
END;
$$;

-- ---------------------------------------------------------------------------
-- record_video_view — legacy RPC kept for backward compatibility.
--                     Prefer increment_video_views() for new code.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_video_view()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.video_views (view_date, view_count)
  VALUES (CURRENT_DATE, 1)
  ON CONFLICT (view_date) DO UPDATE
    SET view_count = video_views.view_count + 1;
END;
$$;


-- ===========================================================================
-- TRIGGER FUNCTIONS
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- archive_video_stats  —  BEFORE DELETE on video_sessions
-- Saves the session's view count to video_stats (permanent archive) so that
-- views are not lost when the cron job purges expired sessions.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.archive_video_stats()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.video_stats (id, title, views, user_telegram_id, created_at, archived_at)
  VALUES (OLD.id, OLD.title, OLD.views, OLD.user_telegram_id::text, OLD.created_at, now())
  ON CONFLICT (id) DO UPDATE SET
    views       = EXCLUDED.views,
    archived_at = now();
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS before_delete_video_sessions ON public.video_sessions;
CREATE TRIGGER before_delete_video_sessions
  BEFORE DELETE ON public.video_sessions
  FOR EACH ROW EXECUTE FUNCTION public.archive_video_stats();


-- ---------------------------------------------------------------------------
-- preserve_video_session_views  —  BEFORE DELETE on video_sessions
-- Rolls the session's view count into video_stats_aggregate (day total) and
-- video_views (dashboard graph) so historical data survives session cleanup.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.preserve_video_session_views()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_views integer;
  v_date  date;
BEGIN
  v_views := COALESCE(OLD.views, 0);
  v_date  := COALESCE(OLD.created_at::date, CURRENT_DATE);

  IF v_views > 0 THEN
    INSERT INTO public.video_stats_aggregate (view_date, total_views)
    VALUES (v_date, v_views)
    ON CONFLICT (view_date) DO UPDATE
      SET total_views = video_stats_aggregate.total_views + EXCLUDED.total_views;

    INSERT INTO public.video_views (view_date, view_count)
    VALUES (v_date, v_views)
    ON CONFLICT (view_date) DO UPDATE
      SET view_count = video_views.view_count + EXCLUDED.view_count;
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS preserve_views_before_delete ON public.video_sessions;
CREATE TRIGGER preserve_views_before_delete
  BEFORE DELETE ON public.video_sessions
  FOR EACH ROW EXECUTE FUNCTION public.preserve_video_session_views();


-- ---------------------------------------------------------------------------
-- handle_new_user  —  AFTER INSERT on auth.users
-- Auto-creates a minimal profiles row for every new Supabase auth user.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = 'public' AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NULL)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ===========================================================================
-- 18. PENDING TELEGRAM DELETIONS
--     Messages queued for deletion via external API (Telegram).
--     Populated by pg_cron, processed by Vercel cron.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.pending_telegram_deletions (
  id             bigint      PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  chat_id        bigint      NOT NULL,
  message_id     bigint      NOT NULL,
  source_type    text        NOT NULL,  -- 'link' or 'video'
  source_id      text,                   -- short_code or session_id
  created_at     timestamptz NOT NULL DEFAULT now(),
  processed_at   timestamptz,
  status         text        NOT NULL DEFAULT 'pending'  -- 'pending', 'processed', 'failed'
);

CREATE INDEX IF NOT EXISTS idx_pending_deletions_status ON public.pending_telegram_deletions (status, created_at);

ALTER TABLE public.pending_telegram_deletions ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "pending_deletions_all" ON public.pending_telegram_deletions
  FOR ALL USING (true) WITH CHECK (true);


-- ===========================================================================
-- AUTO-DELETE CRON FUNCTIONS (pg_cron)
-- ===========================================================================

-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
GRANT USAGE ON SCHEMA cron TO postgres;

-- Process link delete queue
CREATE OR REPLACE FUNCTION public.process_link_delete_queue()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
  v_record RECORD;
BEGIN
  FOR v_record IN 
    SELECT id, chat_id, bot_message_id, short_code 
    FROM public.link_delete_queue 
    WHERE delete_at <= now()
    LIMIT 100
  LOOP
    INSERT INTO public.pending_telegram_deletions (chat_id, message_id, source_type, source_id)
    VALUES (v_record.chat_id, v_record.bot_message_id, 'link', v_record.short_code);
    
    DELETE FROM public.link_delete_queue WHERE id = v_record.id;
    v_count := v_count + 1;
  END LOOP;
  
  RETURN v_count;
END;
$$;

-- Process video session deletions
CREATE OR REPLACE FUNCTION public.process_video_session_deletions()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
  v_record RECORD;
  v_msg_id bigint;
BEGIN
  FOR v_record IN 
    SELECT id, chat_id, bot_message_ids 
    FROM public.video_sessions 
    WHERE expires_at <= now()
    LIMIT 50
  LOOP
    IF v_record.chat_id IS NOT NULL AND v_record.bot_message_ids IS NOT NULL THEN
      FOREACH v_msg_id IN ARRAY v_record.bot_message_ids
      LOOP
        INSERT INTO public.pending_telegram_deletions (chat_id, message_id, source_type, source_id)
        VALUES (v_record.chat_id, v_msg_id, 'video', v_record.id);
      END LOOP;
    END IF;
    
    DELETE FROM public.video_sessions WHERE id = v_record.id;
    v_count := v_count + 1;
  END LOOP;
  
  RETURN v_count;
END;
$$;

-- Cleanup old pending deletions
CREATE OR REPLACE FUNCTION public.cleanup_old_pending_deletions()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer;
BEGIN
  DELETE FROM public.pending_telegram_deletions
  WHERE status IN ('processed', 'failed')
    AND created_at < now() - interval '24 hours';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- Main cron function
CREATE OR REPLACE FUNCTION public.run_auto_delete_cron()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_links_processed integer;
  v_videos_processed integer;
  v_cleaned integer;
BEGIN
  SELECT public.process_link_delete_queue() INTO v_links_processed;
  SELECT public.process_video_session_deletions() INTO v_videos_processed;
  SELECT public.cleanup_old_pending_deletions() INTO v_cleaned;
  
  RETURN jsonb_build_object(
    'links_queued', v_links_processed,
    'videos_queued', v_videos_processed,
    'cleaned_up', v_cleaned,
    'executed_at', now()
  );
END;
$$;

-- Schedule cron job (runs every 5 minutes)
-- Note: Run this manually if not exists
-- SELECT cron.schedule('auto-delete-messages', '*/5 * * * *', 'SELECT public.run_auto_delete_cron()');
