-- =============================================================================
-- Gestion de Stock — rôles sur les paramètres partagés (app_settings)
-- Projet : xcmmkypxmxizwsavxxnd (Akwa Informatique)
-- À appliquer après 20261221150000_app_settings.sql.
--
-- Le gérant peut modifier tous les réglages de la boutique.
-- Un employé peut uniquement modifier ses préférences d'affichage et
-- d'appareil (liste blanche ci-dessous) ; toute modification d'un réglage
-- partagé (seuil par défaut, catégories, unité, alertes globales, etc.)
-- est refusée par la base.
-- =============================================================================

create or replace function public.guard_app_settings_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old jsonb := coalesce(old.data, '{}'::jsonb);
  v_new jsonb := coalesce(new.data, '{}'::jsonb);
  v_key text;
  v_employee_keys text[] := array[
    'langue',
    'formatDate',
    'tailleTexte',
    'theme',
    'notifRupture',
    'notifSeuilBas',
    'recapQuotidien',
    'recapHeure',
    'pushToken',
    'scanSon',
    'scanVibration',
    'lastBackup'
  ];
begin
  if auth.uid() is not null
     and coalesce(public.current_user_role(), '') <> 'gerant' then
    for v_key in select jsonb_object_keys(v_old || v_new)
    loop
      if not (v_key = any (v_employee_keys))
         and coalesce(v_old -> v_key, 'null'::jsonb) is distinct from coalesce(v_new -> v_key, 'null'::jsonb) then
        raise exception 'Action réservée au gérant.' using errcode = '42501';
      end if;
    end loop;
  end if;

  new.updated_by := auth.uid();
  return new;
end;
$$;

drop trigger if exists app_settings_guard_update on public.app_settings;
create trigger app_settings_guard_update
  before update on public.app_settings
  for each row execute function public.guard_app_settings_update();

-- L'insertion initiale (id = 'default') reste réservée au gérant / service_role.
drop policy if exists app_settings_insert_authenticated on public.app_settings;
create policy app_settings_insert_authenticated
  on public.app_settings for insert
  to authenticated
  with check (id = 'default' and public.current_user_role() = 'gerant');
