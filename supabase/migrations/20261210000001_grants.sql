-- Les nouveaux projets Supabase n'accordent plus d'accès automatique aux tables.
-- Les droits ci-dessous ouvrent l'accès ; les règles RLS du fichier précédent décident ensuite qui voit quoi.
grant usage on schema public to anon, authenticated, service_role;

-- Visiteurs : lecture du catalogue (seulement les produits en ligne, via RLS)
grant select on public.products to anon;

-- Admin connecté : gestion complète (RLS : réservé aux e-mails de la table admins)
grant select, insert, update, delete on public.products, public.product_costs, public.orders, public.order_items to authenticated;
grant select on public.admins to authenticated;

-- Fonctions serveur (commandes, publication)
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.ledger_export(text), public.products_export(text) to anon;

-- Prise en compte immédiate par l'API
notify pgrst, 'reload schema';
