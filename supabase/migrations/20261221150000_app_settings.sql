-- =============================================================================
-- Gestion de Stock — paramètres partagés (app_settings) + permissions
-- Projet : xcmmkypxmxizwsavxxnd (Akwa Informatique)
-- À appliquer après 20261221130000_init.sql.
-- =============================================================================

create table if not exists public.app_settings (
  id text primary key default 'default' check (id = 'default'),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users (id) on delete set null
);

drop trigger if exists app_settings_set_updated_at on public.app_settings;
create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

alter table public.app_settings enable row level security;

revoke all on public.app_settings from anon;
grant select, insert, update on public.app_settings to authenticated;
grant all privileges on public.app_settings to service_role;

drop policy if exists app_settings_select_authenticated on public.app_settings;
create policy app_settings_select_authenticated
  on public.app_settings for select
  to authenticated
  using (true);

drop policy if exists app_settings_insert_authenticated on public.app_settings;
create policy app_settings_insert_authenticated
  on public.app_settings for insert
  to authenticated
  with check (id = 'default');

drop policy if exists app_settings_update_authenticated on public.app_settings;
create policy app_settings_update_authenticated
  on public.app_settings for update
  to authenticated
  using (id = 'default')
  with check (id = 'default');

-- Valeurs par défaut partagées (identiques à src/services/settings.js)
insert into public.app_settings (id, data)
values (
  'default',
  '{
    "langue": "fr",
    "monnaie": "FCFA",
    "formatDate": "FR",
    "tailleTexte": "normal",
    "theme": "system",
    "notifRupture": true,
    "notifSeuilBas": true,
    "recapQuotidien": false,
    "recapHeure": "20:00",
    "pushToken": null,
    "stockMinDefaut": 2,
    "alertesActive": true,
    "categories": ["PC"],
    "uniteDefaut": "pièce",
    "scanSon": true,
    "scanVibration": true,
    "lastBackup": null
  }'::jsonb
)
on conflict (id) do nothing;
