// Fonction Netlify : reçoit une commande, recalcule le total côté serveur
// et l'enregistre dans Supabase (tables orders + order_items).
// Variables d'environnement (Netlify > Site configuration > Environment variables) :
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// Facultatif : ORDER_WEBHOOK_URL (reçoit une copie JSON de chaque commande, ex. Make/Zapier)
import catalogJson from '../../src/data/catalog.json' with { type: 'json' };

const CATALOG = catalogJson.products;
const ZONES = new Set(['cotonou', 'calavi', 'porto-novo', 'ouidah', 'seme', 'autre']);

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

function makeReference() {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ED-${ymd}-${rnd}`;
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'method' });

  let body;
  try {
    body = await req.json();
  } catch {
    return json(400, { ok: false, error: 'json' });
  }

  // Pot de miel anti-robots
  if (body.website) return json(200, { ok: true, reference: makeReference(), saved: false });

  const c = body.customer || {};
  const name = clean(c.name, 80);
  const phone = clean(c.phone, 20);
  const zone = clean(c.zone, 20);
  const zoneLabel = clean(c.zoneLabel, 60);
  const address = clean(c.address, 160);
  const note = clean(c.note, 200);
  if (name.length < 3 || !/^\+2290\d{9}$/.test(phone) || !ZONES.has(zone) || address.length < 3) {
    return json(422, { ok: false, error: 'customer' });
  }

  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
  const items = [];
  for (const it of rawItems) {
    const p = CATALOG[it?.slug];
    const qty = Math.trunc(Number(it?.qty));
    if (!p || !(qty >= 1 && qty <= 20)) return json(422, { ok: false, error: 'items' });
    const free = p.offer === 'buy2get1' ? Math.floor(qty / 3) : 0;
    items.push({ product_slug: it.slug, product_name: p.name, unit_price: p.price, quantity: qty, free_units: free, line_total: (qty - free) * p.price });
  }
  if (!items.length) return json(422, { ok: false, error: 'empty' });

  const subtotal = items.reduce((s, i) => s + i.line_total, 0);
  const reference = makeReference();
  const order = {
    reference,
    customer_name: name,
    phone,
    zone,
    zone_label: zoneLabel,
    address,
    note: note || null,
    subtotal,
    total: subtotal,
    source: body.source === 'panier' ? 'panier' : 'express',
    status: 'nouvelle',
  };

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let saved = false;

  if (url && key) {
    const headers = { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json', prefer: 'return=representation' };
    try {
      const r = await fetch(`${url}/rest/v1/orders`, { method: 'POST', headers, body: JSON.stringify(order) });
      if (!r.ok) throw new Error(`orders ${r.status}: ${await r.text()}`);
      const [row] = await r.json();
      const r2 = await fetch(`${url}/rest/v1/order_items`, {
        method: 'POST',
        headers: { ...headers, prefer: 'return=minimal' },
        body: JSON.stringify(items.map((i) => ({ ...i, order_id: row.id }))),
      });
      if (!r2.ok) throw new Error(`order_items ${r2.status}: ${await r2.text()}`);
      saved = true;
    } catch (e) {
      console.error('Enregistrement Supabase impossible', e);
    }
  } else {
    console.warn('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY non configurés : commande non enregistrée', reference);
  }

  if (process.env.ORDER_WEBHOOK_URL) {
    try {
      await fetch(process.env.ORDER_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...order, items }) });
    } catch (e) {
      console.error('Webhook commande en échec', e);
    }
  }

  return json(200, { ok: true, reference, saved, total: subtotal });
};

export const config = { path: '/api/order' };
