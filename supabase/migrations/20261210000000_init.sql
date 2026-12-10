-- Edenya-Afrik : tables des commandes
-- À exécuter dans Supabase > SQL Editor (ou via `supabase db push`).

create extension if not exists pgcrypto;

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
  delivery_fee  integer,
  total         integer not null check (total >= 0),
  source        text not null default 'express' check (source in ('express', 'panier', 'whatsapp', 'manuel')),
  status        text not null default 'nouvelle'
                check (status in ('nouvelle', 'confirmée', 'en livraison', 'livrée', 'annulée', 'injoignable', 'retournée')),
  admin_note    text,
  updated_at    timestamptz not null default now()
);

create table if not exists public.order_items (
  id            bigint generated always as identity primary key,
  order_id      uuid not null references public.orders(id) on delete cascade,
  product_slug  text not null,
  product_name  text not null,
  unit_price    integer not null check (unit_price >= 0),
  quantity      integer not null check (quantity between 1 and 20),
  free_units    integer not null default 0 check (free_units >= 0),
  line_total    integer not null check (line_total >= 0)
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_phone_idx on public.orders (phone);
create index if not exists order_items_order_idx on public.order_items (order_id);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
for each row execute function public.touch_updated_at();

-- Sécurité : RLS activé, AUCUNE politique publique.
-- Seule la fonction Netlify (clé service_role, côté serveur) peut écrire.
-- Le navigateur n'a jamais accès à ces tables.
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Vue pratique pour suivre les commandes dans le Table Editor de Supabase
create or replace view public.orders_overview with (security_invoker = true) as
select
  o.reference,
  o.created_at,
  o.status,
  o.customer_name,
  o.phone,
  o.zone_label,
  o.address,
  o.total,
  string_agg(i.product_name || ' × ' || i.quantity, ', ' order by i.id) as produits,
  o.note
from public.orders o
left join public.order_items i on i.order_id = o.id
group by o.id
order by o.created_at desc;
