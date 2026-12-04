-- More intake answers (extra sizes, "please don't buy", allergies, family contact, and organizer-defined questions).
-- One JSON object per child and per family, keyed by field id. Which keys sponsors may see is decided in code
-- (lib/intake.ts): everything not on that short allow-list stays organizer-only.
-- Both tables are server-only (RLS on, no policies), so nothing here is readable by the public API.
alter table public.children add column if not exists extra jsonb not null default '{}'::jsonb
  check (jsonb_typeof(extra) = 'object' and pg_column_size(extra) <= 8192);
alter table public.families add column if not exists extra jsonb not null default '{}'::jsonb
  check (jsonb_typeof(extra) = 'object' and pg_column_size(extra) <= 8192);
