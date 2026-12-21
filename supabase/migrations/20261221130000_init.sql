-- =============================================================================
-- Gestion de Stock — schéma initial Supabase
-- Projet : xcmmkypxmxizwsavxxnd (Akwa Informatique)
-- À appliquer via Supabase SQL Editor ou `supabase db push`.
-- =============================================================================

-- ── Helpers ──────────────────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── Profils utilisateurs (rôle gérant / employé) ────────────────────────────

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  role text not null default 'employe' check (role in ('gerant', 'employe')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
begin
  v_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    split_part(new.email, '@', 1)
  );

  if exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    v_username := v_username || '_' || substr(new.id::text, 1, 6);
  end if;

  insert into public.profiles (id, username, role)
  values (new.id, v_username, 'employe')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to authenticated;

-- Empêche un utilisateur de s'auto-promouvoir gérant.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and coalesce(public.current_user_role(), '') <> 'gerant' then
    raise exception 'Seul un gérant peut modifier les rôles';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- Connexion par identifiant ou e-mail : renvoie l'e-mail Auth correspondant.
create or replace function public.email_for_login(p_identifier text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select u.email::text
  from auth.users u
  left join public.profiles p on p.id = u.id
  where lower(u.email) = lower(trim(p_identifier))
     or lower(p.username) = lower(trim(p_identifier))
  limit 1;
$$;

revoke all on function public.email_for_login(text) from public;
grant execute on function public.email_for_login(text) to anon, authenticated, service_role;

-- ── Produits ────────────────────────────────────────────────────────────────

create table if not exists public.products (
  id text primary key,
  nom text not null,
  marque text not null default '',
  caracteristiques text not null default '',
  reference text not null default '',
  prix numeric(14, 2) not null default 0 check (prix >= 0),
  prix_achat numeric(14, 2) not null default 0 check (prix_achat >= 0),
  prix_vente numeric(14, 2) not null default 0 check (prix_vente >= 0),
  stock_min numeric(14, 2) not null default 1 check (stock_min >= 0),
  categorie text not null default 'PC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_created_at_idx on public.products (created_at);
create index if not exists products_marque_idx on public.products (lower(marque));

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ── Mouvements de stock ─────────────────────────────────────────────────────

create table if not exists public.movements (
  id text primary key,
  produit_id text not null references public.products (id) on delete restrict,
  type text not null check (type in ('entree', 'sortie', 'ajustement')),
  quantite numeric(14, 2) not null,
  prix_unitaire numeric(14, 2) not null default 0 check (prix_unitaire >= 0),
  prix_total numeric(14, 2) not null default 0 check (prix_total >= 0),
  date timestamptz not null default now(),
  note text not null default '',
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create index if not exists movements_produit_id_idx on public.movements (produit_id);
create index if not exists movements_date_idx on public.movements (date desc);

-- Mouvement atomique : vérifie le stock sous verrou du produit.
create or replace function public.create_movement(
  p_id text,
  p_produit_id text,
  p_type text,
  p_quantite numeric,
  p_prix_unitaire numeric default 0,
  p_prix_total numeric default 0,
  p_note text default ''
)
returns public.movements
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stock numeric;
  v_row public.movements;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  if p_type not in ('entree', 'sortie', 'ajustement') then
    raise exception 'Type de mouvement invalide';
  end if;

  if p_quantite is null or p_quantite = 0 then
    raise exception 'La quantité doit être différente de 0';
  end if;

  if p_type <> 'ajustement' and p_quantite < 0 then
    raise exception 'La quantité doit être supérieure à 0';
  end if;

  perform 1 from public.products where id = p_produit_id for update;
  if not found then
    raise exception 'Produit non trouvé';
  end if;

  select coalesce(sum(
    case
      when type = 'entree' then quantite
      when type = 'sortie' then -quantite
      when type = 'ajustement' then quantite
      else 0
    end
  ), 0)
  into v_stock
  from public.movements
  where produit_id = p_produit_id;

  if p_type = 'sortie' and p_quantite > v_stock then
    raise exception 'Stock insuffisant';
  end if;

  if p_type = 'ajustement' and v_stock + p_quantite < 0 then
    raise exception 'Cet ajustement ne peut pas rendre le stock négatif';
  end if;

  insert into public.movements (
    id, produit_id, type, quantite, prix_unitaire, prix_total, date, note, created_by
  )
  values (
    p_id, p_produit_id, p_type, p_quantite,
    coalesce(p_prix_unitaire, 0), coalesce(p_prix_total, 0),
    now(), coalesce(p_note, ''), auth.uid()
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.create_movement(text, text, text, numeric, numeric, numeric, text) from public;
grant execute on function public.create_movement(text, text, text, numeric, numeric, numeric, text) to authenticated, service_role;

-- ── Commandes / réassort ────────────────────────────────────────────────────

create table if not exists public.orders (
  id text primary key,
  type text not null check (type in ('achat', 'commande')),
  marque text not null,
  caracteristiques text not null default '',
  quantite numeric(14, 2) not null check (quantite > 0),
  prix_estime numeric(14, 2) not null default 0 check (prix_estime >= 0),
  client text not null default '',
  date_prevue timestamptz not null,
  statut text not null default 'prevu' check (statut in ('prevu', 'termine')),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_date_prevue_idx on public.orders (date_prevue);
create index if not exists orders_statut_idx on public.orders (statut);

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ── RLS ─────────────────────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.movements enable row level security;
alter table public.orders enable row level security;

revoke all on public.profiles, public.products, public.movements, public.orders from anon;
grant select, insert, update, delete on public.profiles, public.products, public.movements, public.orders to authenticated;
grant all privileges on public.profiles, public.products, public.movements, public.orders to service_role;

-- Profils : lecture pour l'équipe, mise à jour de son propre profil (rôle protégé).
drop policy if exists profiles_select_authenticated on public.profiles;
create policy profiles_select_authenticated
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists profiles_update_gerant on public.profiles;
create policy profiles_update_gerant
  on public.profiles for update
  to authenticated
  using (public.current_user_role() = 'gerant')
  with check (public.current_user_role() = 'gerant');

-- Produits : lecture/écriture pour tout utilisateur connecté, suppression gérant.
drop policy if exists products_select_authenticated on public.products;
create policy products_select_authenticated
  on public.products for select
  to authenticated
  using (true);

drop policy if exists products_insert_authenticated on public.products;
create policy products_insert_authenticated
  on public.products for insert
  to authenticated
  with check (true);

drop policy if exists products_update_authenticated on public.products;
create policy products_update_authenticated
  on public.products for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists products_delete_gerant on public.products;
create policy products_delete_gerant
  on public.products for delete
  to authenticated
  using (public.current_user_role() = 'gerant');

-- Mouvements : création/lecture connectés, suppression gérant.
drop policy if exists movements_select_authenticated on public.movements;
create policy movements_select_authenticated
  on public.movements for select
  to authenticated
  using (true);

drop policy if exists movements_insert_authenticated on public.movements;
create policy movements_insert_authenticated
  on public.movements for insert
  to authenticated
  with check (true);

drop policy if exists movements_delete_gerant on public.movements;
create policy movements_delete_gerant
  on public.movements for delete
  to authenticated
  using (public.current_user_role() = 'gerant');

-- Commandes : lecture/écriture connectés, suppression gérant.
drop policy if exists orders_select_authenticated on public.orders;
create policy orders_select_authenticated
  on public.orders for select
  to authenticated
  using (true);

drop policy if exists orders_insert_authenticated on public.orders;
create policy orders_insert_authenticated
  on public.orders for insert
  to authenticated
  with check (true);

drop policy if exists orders_update_authenticated on public.orders;
create policy orders_update_authenticated
  on public.orders for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists orders_delete_gerant on public.orders;
create policy orders_delete_gerant
  on public.orders for delete
  to authenticated
  using (public.current_user_role() = 'gerant');

-- ── Realtime (les écrans se rafraîchissent aussi au focus) ──────────────────

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'movements'
  ) then
    alter publication supabase_realtime add table public.movements;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end;
$$;
