// Génère supabase/seed.sql à partir de src/data/seed-products.json
//   node scripts/make-seed.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const products = JSON.parse(readFileSync(new URL('../src/data/seed-products.json', import.meta.url), 'utf8'));
const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${a.map(q).join(', ')}]::text[]`;
const js = (v) => `${q(JSON.stringify(v))}::jsonb`;

const rows = products.map((p) =>
  `  (${[
    q(p.slug), q(p.name), q(p.short_name), q(p.category), p.price, p.compare_at ?? 'null', q(p.offer), q(p.badge),
    p.featured, p.active, p.sort_order, arr(p.images), arr(p.image_alts), q(p.promise), arr(p.highlights),
    q(p.description), js(p.specs), arr(p.in_box), arr(p.usage), js(p.faq), p.rating, js(p.reviews),
  ].join(', ')})`,
);

const sql = `-- Produits de départ (générés par scripts/make-seed.mjs). Ré-exécutable sans risque.
insert into public.products (slug, name, short_name, category, price, compare_at, offer, badge, featured, active, sort_order,
  images, image_alts, promise, highlights, description, specs, in_box, usage, faq, rating, reviews)
values
${rows.join(',\n')}
on conflict (slug) do nothing;

-- Coûts à compléter depuis /admin (prix d'achat, part du livreur)
insert into public.product_costs (slug)
select slug from public.products
on conflict (slug) do nothing;
`;
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql);
console.log(`supabase/seed.sql : ${products.length} produits`);
