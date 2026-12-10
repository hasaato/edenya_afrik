-- =====================================================================
-- Edenya-Afrik : schéma complet (produits, coûts, commandes, admins,
-- export comptable Google Sheets).
-- À exécuter une fois dans Supabase > SQL Editor.
-- Ensuite : exécuter supabase/seed.sql pour charger les 6 produits.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Administrateurs : seuls les e-mails listés ici accèdent à /admin
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create policy "admins: lecture par un admin" on public.admins
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- Produits (informations publiques, affichées sur le site)
-- ---------------------------------------------------------------------
create table if not exists public.products (
  slug        text primary key check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  short_name  text not null,
  category    text not null,
  price       integer not null check (price >= 0),        -- prix de vente
  compare_at  integer check (compare_at is null or compare_at >= 0), -- prix barré
  offer       text check (offer is null or offer in ('buy2get1')),
  badge       text,
  featured    boolean not null default false,
  active      boolean not null default true,
  sort_order  integer not null default 100,
  images      text[] not null default '{}',
  image_alts  text[] not null default '{}',
  promise     text not null default '',
  highlights  text[] not null default '{}',
  description text not null default '',
  specs       jsonb not null default '[]',   -- [["Clé","Valeur"], ...]
  in_box      text[] not null default '{}',
  usage       text[] not null default '{}',
  faq         jsonb not null default '[]',   -- [["Question","Réponse"], ...]
  rating      numeric(2,1) not null default 5 check (rating between 0 and 5),
  reviews     jsonb not null default '[]',   -- [{"name","place","text","rating"}]
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.products enable row level security;

create policy "produits: lecture publique des produits actifs" on public.products
  for select to anon, authenticated using (active or public.is_admin());
create policy "produits: écriture admin" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Coûts produits (PRIVÉ : jamais visible sur le site)
-- ---------------------------------------------------------------------
create table if not exists public.product_costs (
  slug           text primary key references public.products(slug) on update cascade on delete cascade,
  purchase_price integer not null default 0 check (purchase_price >= 0), -- prix d'achat unitaire
  delivery_cost  integer not null default 0 check (delivery_cost >= 0),  -- part du livreur par livraison
  updated_at     timestamptz not null default now()
);
alter table public.product_costs enable row level security;
create policy "coûts: admin uniquement" on public.product_costs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Commandes
-- ---------------------------------------------------------------------
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  reference     text not null unique,
  created_at    timestamptz not null default now(),
  customer_name text not null,
  phone         text not null,
  zone          text not null,
  zone_label    text,
  address       text not null,
  note          text,
  subtotal      integer not null check (subtotal >= 0),
  total         integer not null check (total >= 0),        -- encaissé à la livraison
  delivery_cost integer not null default 0 check (delivery_cost >= 0), -- payé au livreur
  source        text not null default 'express' check (source in ('express', 'panier', 'whatsapp', 'manuel')),
  status        text not null default 'nouvelle'
                check (status in ('nouvelle', 'confirmée', 'expédiée', 'livrée', 'annulée', 'retournée')),
  confirmed_at  timestamptz,
  shipped_at    timestamptz,
  delivered_at  timestamptz,
  cancelled_at  timestamptz,
  admin_note    text,
  updated_at    timestamptz not null default now()
);

create table if not exists public.order_items (
  id             bigint generated always as identity primary key,
  order_id       uuid not null references public.orders(id) on delete cascade,
  product_slug   text not null,
  product_name   text not null,
  unit_price     integer not null check (unit_price >= 0),
  quantity       integer not null check (quantity between 1 and 50),
  free_units     integer not null default 0 check (free_units >= 0),
  line_total     integer not null check (line_total >= 0),
  purchase_price integer not null default 0 check (purchase_price >= 0) -- prix d'achat au moment de la commande
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists order_items_order_idx on public.order_items (order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
-- Écriture des nouvelles commandes : uniquement par la fonction Netlify (clé service_role).
create policy "commandes: admin" on public.orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "lignes: admin" on public.order_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Horodatages automatiques
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function public.stamp_order_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.status is distinct from old.status then
    if new.status = 'confirmée' and new.confirmed_at is null then new.confirmed_at := now(); end if;
    if new.status = 'expédiée'  and new.shipped_at   is null then new.shipped_at   := now(); end if;
    if new.status = 'livrée'    and new.delivered_at is null then new.delivered_at := now(); end if;
    if new.status in ('annulée', 'retournée') and new.cancelled_at is null then new.cancelled_at := now(); end if;
  end if;
  return new;
end $$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
drop trigger if exists costs_touch on public.product_costs;
create trigger costs_touch before update on public.product_costs for each row execute function public.touch_updated_at();
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders for each row execute function public.stamp_order_status();

-- ---------------------------------------------------------------------
-- Livre comptable : une ligne par commande
-- CA et bénéfice ne sont comptés que pour les commandes livrées.
-- ---------------------------------------------------------------------
create or replace view public.ledger with (security_invoker = true) as
select
  o.id,
  o.reference,
  o.created_at,
  o.delivered_at,
  o.status,
  o.customer_name,
  o.phone,
  o.zone_label,
  o.address,
  coalesce(string_agg(i.product_name || ' × ' || i.quantity, ', ' order by i.id), '') as produits,
  coalesce(sum(i.quantity), 0)::int                                    as articles,
  o.total                                                              as montant_commande,
  coalesce(sum(i.purchase_price * i.quantity), 0)::int                 as cout_achat,
  o.delivery_cost                                                      as part_livreur,
  (o.total - coalesce(sum(i.purchase_price * i.quantity), 0) - o.delivery_cost)::int as benefice_prevu,
  case when o.status = 'livrée' then o.total else 0 end                as ca_encaisse,
  case when o.status = 'livrée'
       then (o.total - coalesce(sum(i.purchase_price * i.quantity), 0) - o.delivery_cost)::int
       else 0 end                                                      as benefice_reel
from public.orders o
left join public.order_items i on i.order_id = o.id
group by o.id;

-- ---------------------------------------------------------------------
-- Export Google Sheets : appelé par le script Apps Script avec un jeton secret
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  key   text primary key,
  value text not null
);
alter table public.settings enable row level security;  -- aucune politique : invisible depuis l'API

insert into public.settings (key, value)
values ('sheets_token', encode(gen_random_bytes(24), 'hex'))
on conflict (key) do nothing;

create or replace function public.ledger_export(p_token text)
returns table (
  reference text, date_commande timestamptz, date_livraison timestamptz, statut text,
  client text, telephone text, ville text, adresse text, produits text, articles int,
  montant_commande int, cout_achat int, part_livreur int, benefice_prevu int,
  ca_encaisse int, benefice_reel int
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_token is null or p_token <> (select s.value from public.settings s where s.key = 'sheets_token') then
    raise exception 'jeton invalide' using errcode = '28000';
  end if;
  return query
    select l.reference, l.created_at, l.delivered_at, l.status, l.customer_name, l.phone,
           l.zone_label, l.address, l.produits, l.articles, l.montant_commande, l.cout_achat,
           l.part_livreur, l.benefice_prevu, l.ca_encaisse, l.benefice_reel
    from public.ledger l
    order by l.created_at;
end $$;

revoke all on function public.ledger_export(text) from public;
grant execute on function public.ledger_export(text) to anon, authenticated;

-- Le stock de produits (catalogue avec coûts) pour l'onglet « Produits » du Google Sheet
create or replace function public.products_export(p_token text)
returns table (slug text, produit text, actif boolean, prix_vente int, prix_barre int, prix_achat int, part_livreur int, marge_unitaire int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_token is null or p_token <> (select s.value from public.settings s where s.key = 'sheets_token') then
    raise exception 'jeton invalide' using errcode = '28000';
  end if;
  return query
    select p.slug, p.short_name, p.active, p.price, p.compare_at,
           coalesce(c.purchase_price, 0), coalesce(c.delivery_cost, 0),
           p.price - coalesce(c.purchase_price, 0) - coalesce(c.delivery_cost, 0)
    from public.products p
    left join public.product_costs c on c.slug = p.slug
    order by p.sort_order, p.slug;
end $$;

revoke all on function public.products_export(text) from public;
grant execute on function public.products_export(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Stockage des photos produits (bucket public en lecture, écriture admin)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing;

create policy "photos: envoi admin" on storage.objects
  for insert to authenticated with check (bucket_id = 'products' and public.is_admin());
create policy "photos: modif admin" on storage.objects
  for update to authenticated using (bucket_id = 'products' and public.is_admin());
create policy "photos: suppression admin" on storage.objects
  for delete to authenticated using (bucket_id = 'products' and public.is_admin());
