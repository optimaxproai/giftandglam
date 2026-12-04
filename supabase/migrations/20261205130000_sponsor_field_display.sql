-- Choose, per sponsor, which parts appear on The Tree page. Defaults are on so sponsors already
-- marked Display look exactly as before. "display" stays the master switch.
alter table public.sponsor_contacts
  add column if not exists show_name boolean not null default true,
  add column if not exists show_org boolean not null default true,
  add column if not exists show_links boolean not null default true,
  add column if not exists show_logo boolean not null default true;
