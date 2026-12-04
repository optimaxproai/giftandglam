-- Sponsors appear on The Tree page only when an organizer ticks "Display", and may carry a logo.
-- Logos are small images stored like flyers (base64, <= 1 MB) and are served publicly only for displayed sponsors.
alter table public.sponsor_contacts
  add column if not exists display boolean not null default false,
  add column if not exists logo_type text check (logo_type in ('image/png', 'image/jpeg', 'image/webp')),
  add column if not exists logo_data text check (length(logo_data) <= 1398102);
alter table public.sponsor_contacts drop constraint if exists sponsor_contacts_logo_pair;
alter table public.sponsor_contacts add constraint sponsor_contacts_logo_pair
  check ((logo_type is null and logo_data is null) or (logo_type is not null and logo_data is not null));
