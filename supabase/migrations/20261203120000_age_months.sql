-- Babies: age stays whole years (0 for a baby) so the age limit, filters and duplicate checks keep working.
-- age_months (1-11) is stored only when age = 0, so "6 months old" can be shown and printed.
alter table public.children
  add column if not exists age_months smallint
  check (age_months is null or (age_months between 1 and 11 and age = 0));
