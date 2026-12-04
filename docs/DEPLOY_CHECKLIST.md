# Rhythm Deployment Checklist

Order of prerequisites for a Supabase + Vercel deployment of Rhythm. Keep all secrets out of git; configure keys only in Vercel Environment Variables and `.env.local`.

---

## 1. Supabase Database Migrations (in order)

Run via `supabase db push` or the Supabase SQL Editor:

1. **`supabase/migrations/0001_init.sql`**
   - Extensions: `uuid-ossp`, `pgcrypto`.
   - Enums: `habit_kind`, `goal_type`, `recurrence_type`, `checkin_status`.
   - Tables (22):
     - User & settings: `profiles`
     - Habits & organization: `labels`, `habits`, `habit_labels`, `habit_links`, `habit_link_members`, `tasks`, `routines`, `routine_items`
     - Tracking & logs: `check_ins`, `streak_saver_events`, `tracked_states`, `mood_logs`
     - Gamification & catalog: `user_progress`, `achievements`, `user_achievements`, `templates`
     - Notifications, sharing & data portability: `reminders`, `push_subscriptions`, `share_cards`, `data_export_log`, `data_import_log`
   - Triggers & functions: `handle_new_user()` (`on_auth_user_created` on `auth.users`), `set_updated_at()` (`set_updated_at_profiles`, `set_updated_at_habits`).
   - RLS: Enabled on all 22 tables with owner-scoped policies (`auth.uid() = user_id` / `auth.uid() = id`), join-table ownership policies, `user_achievements_select_own` (service-role inserts only), and public read-only policies on `templates` and `achievements`.

2. **`supabase/migrations/0002_momentum_recovery.sql`**
   - Alters `public.check_ins`: adds `completion_mode` (`primary` | `fallback` | `rescheduled`) and `fallback_for_habit_id`.
   - Creates tables (`IF NOT EXISTS`): `habit_fallbacks`, `daily_energy`, `friction_entries`, `recovery_actions`.
   - Trigger: `set_daily_energy_updated_at()` (`set_updated_at_daily_energy`).
   - RLS: Enabled on all 4 tables; adds `*_all_own` policies and tightens cross-row ownership policies on `check_ins`, `habit_labels`, `habit_link_members`, and `routine_items`.

3. **`supabase/migrations/0003_energy_checkins.sql` & `supabase/migrations/0004_recovery_friction.sql`**
   - Note: These define `daily_energy` (`0003`) and `friction_entries` / `recovery_actions` (`0004`) without `IF NOT EXISTS`. If `0002_momentum_recovery.sql` was already applied, these tables and RLS policies already exist—verify they are present rather than re-running conflicting `CREATE TABLE` statements.

4. **`supabase/migrations/0005_profile_enhancements.sql`**
   - Alters `public.profiles`: adds `avatar_url` and `user_status`.
   - Replaces `public.handle_new_user()` to populate `display_name`, `avatar_url`, `timezone` (default `'UTC'`), and `is_guest` (default `false`) from `raw_user_meta_data`.

---

## 2. Seed Data

Run `supabase/seed.sql` (idempotent via `on conflict do nothing`):

- **`public.achievements`** — 7 rows: `first_checkin`, `streak_3`, `streak_7`, `streak_30`, `streak_100`, `perfect_day`, `mood_week`.
- **`public.templates`** — 6 starter templates: `Steady Hydration` (`hydration`), `Calm Mind Starter` (`meditation`), `Daily Pages` (`reading`), `Move Daily` (`fitness`), `Wind Down` (`sleep`), `Daily Reflection` (`mental_wellbeing`).

---

## 3. Supabase Auth & Redirect Settings

Based on `src/app/auth/callback/route.ts`, `src/components/AuthForm.tsx`, and `src/lib/supabase/*`:

- `AuthForm.tsx` sends `redirectTo: ${window.location.origin}/auth/callback` for Google OAuth, and uses `signUp` / `signInWithPassword` for email auth.
- `src/app/auth/callback/route.ts` exchanges the `code` query parameter via `supabase.auth.exchangeCodeForSession(code)` and redirects to `${origin}${next}` (defaulting `next` to `/today`).

Configure in **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL**: `https://habit-tracker-taupe-five.vercel.app`
- **Redirect URLs** (add all that apply):
  - `https://habit-tracker-taupe-five.vercel.app/auth/callback`
  - `https://habit-tracker-*.vercel.app/auth/callback` (if testing Vercel Preview deployments)
  - `http://localhost:3000/auth/callback` (for local development)

Configure in **Supabase Dashboard → Authentication → Providers**:

- **Email**: Enabled. (If **Confirm email** is enabled, users must confirm their email before receiving a session.)
- **Google**: Enabled with valid OAuth Client ID/Secret if Google sign-in is offered.

---

## 4. Vercel Environment Variables

Required by `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, and `src/lib/supabase/admin.ts`:

| Variable | Scope | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview, Development | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production, Preview, Development | Supabase `anon` public key |
| `NEXT_PUBLIC_SITE_URL` | Production, Preview, Development | Public site URL (e.g. `https://habit-tracker-taupe-five.vercel.app`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Production, Preview (server-only) | Required for `createAdminClient()` (account deletion, server jobs); never expose to client |
