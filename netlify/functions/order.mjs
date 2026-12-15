// Fonction Netlify : reçoit une commande, recalcule le total côté serveur avec les prix
// de la base, et l'enregistre dans Supabase (orders + order_items) avec le prix d'achat
// et la part du livreur du moment (pour la comptabilité).
// Variables d'environnement : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// E-mail de commande : RESEND_API_KEY (+ facultatif ORDER_EMAIL_TO, par défaut l'e-mail de la boutique)
// Attention : avec l'expéditeur d'essai onboarding@resend.dev, Resend n'envoie QU'À l'adresse du compte Resend (Gmail).
// Pour recevoir sur une autre adresse : faire suivre depuis Gmail, ou créer le compte Resend avec cette adresse.
// Facultatif : ORDER_WEBHOOK_URL (copie JSON de chaque commande vers Make, Zapier, n8n…)
import seed from '../../src/data/seed-products.json' with { type: 'json' };

const ZONES = new Set(['cotonou', 'calavi', 'porto-novo', 'ouidah', 'seme', 'autre']);

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fcfa = (n) => `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} F`;
const SITE = 'https://edenya-afrik.netlify.app';

/** E-mail « nouvelle commande » envoyé à la boutique via Resend. */
async function sendOrderEmail(order, items) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const to = process.env.ORDER_EMAIL_TO || 'mehintomarion503@gmail.com';
  const tel = order.phone.replace(/^\+229(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5');
  const rows = items.map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">${esc(i.product_name)} × ${i.quantity}${i.free_units ? ` <span style="color:#1fa855">(${i.free_units} offert)</span>` : ''}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${fcfa(i.line_total)}</td></tr>`).join('');
  const btn = (href, label, bg) => `<a href="${href}" style="display:inline-block;background:${bg};color:#fff;padding:11px 18px;border-radius:22px;text-decoration:none;font-weight:bold;margin:0 6px 8px 0">${label}</a>`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:540px;color:#16201e;font-size:15px;line-height:1.5">
  <p style="margin:0;color:#e8772e;font-weight:bold">Nouvelle commande · à confirmer par téléphone</p>
  <h2 style="margin:4px 0 2px;color:#0e5a5f">${esc(order.reference)}</h2>
  <p style="font-size:24px;font-weight:bold;margin:0 0 14px">${fcfa(order.total)} <span style="font-size:14px;font-weight:normal;color:#555">à encaisser à la livraison</span></p>
  <table style="width:100%;border-collapse:collapse;margin-bottom:14px">${rows}</table>
  <p style="margin:0 0 4px"><b>${esc(order.customer_name)}</b></p>
  <p style="margin:0 0 4px">📞 <a href="tel:${esc(order.phone)}" style="color:#0e5a5f;font-weight:bold">${esc(tel)}</a></p>
  <p style="margin:0 0 4px">📍 ${esc(order.zone_label || order.zone)} — ${esc(order.address)}</p>
  ${order.note ? `<p style="margin:0 0 4px;color:#555">📝 « ${esc(order.note)} »</p>` : ''}
  <p style="margin:18px 0 0">${btn(`tel:${esc(order.phone)}`, 'Appeler le client', '#0e5a5f')}${btn(`${SITE}/admin`, 'Ouvrir l’admin', '#e8772e')}</p>
</div>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ORDER_EMAIL_FROM || 'Edenya-Afrik <onboarding@resend.dev>',
        to: [to],
        subject: `🛒 ${order.reference} — ${fcfa(order.total)} — ${order.zone_label || order.zone}`,
        html,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error('E-mail de commande refusé', r.status, await r.text());
    return r.ok;
  } catch (e) {
    console.error('E-mail de commande en échec', e);
    return false;
  }
}

function makeReference() {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ED-${ymd}-${rnd}`;
}

/** Prix et coûts des produits demandés : depuis Supabase si configuré, sinon fichier de départ. */
async function loadCatalog(slugs, url, headers) {
  if (!url) {
    return Object.fromEntries(seed.filter((p) => slugs.includes(p.slug)).map((p) => [p.slug, { name: p.short_name, price: p.price, offer: p.offer, purchase: 0, delivery: 0 }]));
  }
  const list = slugs.map((s) => `"${s.replace(/"/g, '')}"`).join(',');
  const r = await fetch(`${url}/rest/v1/products?select=slug,short_name,price,offer,active,badge,product_costs(purchase_price,delivery_cost)&slug=in.(${encodeURIComponent(list)})`, { headers });
  if (!r.ok) throw new Error(`products ${r.status}: ${await r.text()}`);
  const rows = await r.json();
  return Object.fromEntries(
    rows.filter((p) => p.active && !/rupture|[ée]puis[ée]/i.test(p.badge ?? '')).map((p) => {
      const c = Array.isArray(p.product_costs) ? p.product_costs[0] : p.product_costs;
      return [p.slug, { name: p.short_name, price: p.price, offer: p.offer, purchase: c?.purchase_price ?? 0, delivery: c?.delivery_cost ?? 0 }];
    }),
  );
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
  const requested = [];
  for (const it of rawItems) {
    const qty = Math.trunc(Number(it?.qty));
    if (typeof it?.slug !== 'string' || !/^[a-z0-9-]{1,120}$/.test(it.slug) || !(qty >= 1 && qty <= 20)) {
      return json(422, { ok: false, error: 'items' });
    }
    requested.push({ slug: it.slug, qty });
  }
  if (!requested.length) return json(422, { ok: false, error: 'empty' });

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = url && key ? { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' } : null;

  let catalog;
  try {
    catalog = await loadCatalog(requested.map((r) => r.slug), headers ? url : null, headers);
  } catch (e) {
    console.error('Lecture du catalogue impossible', e);
    return json(503, { ok: false, error: 'catalog' });
  }

  const items = [];
  for (const r of requested) {
    const p = catalog[r.slug];
    if (!p) return json(422, { ok: false, error: 'items' });
    const free = p.offer === 'buy2get1' ? Math.floor(r.qty / 3) : 0;
    items.push({
      product_slug: r.slug,
      product_name: p.name,
      unit_price: p.price,
      quantity: r.qty,
      free_units: free,
      line_total: (r.qty - free) * p.price,
      purchase_price: p.purchase,
      _delivery: p.delivery,
    });
  }

  const subtotal = items.reduce((s, i) => s + i.line_total, 0);
  // Une seule course de livreur par commande : on retient la part la plus élevée parmi les produits.
  const deliveryCost = Math.max(0, ...items.map((i) => i._delivery));
  items.forEach((i) => delete i._delivery);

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
    delivery_cost: deliveryCost,
    source: body.source === 'panier' ? 'panier' : 'express',
    status: 'nouvelle',
  };

  let saved = false;
  if (headers) {
    try {
      const r = await fetch(`${url}/rest/v1/orders`, { method: 'POST', headers: { ...headers, prefer: 'return=representation' }, body: JSON.stringify(order) });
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

  let notified = await sendOrderEmail(order, items);
  if (process.env.ORDER_WEBHOOK_URL) {
    try {
      const w = await fetch(process.env.ORDER_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...order, saved, items: items.map(({ purchase_price, ...i }) => i) }),
        signal: AbortSignal.timeout(8000),
      });
      notified = notified || w.ok;
    } catch (e) {
      console.error('Webhook commande en échec', e);
    }
  }

  // Commande perdue si elle n'est ni enregistrée ni envoyée par e-mail : le client doit réessayer.
  if (!saved && !notified) return json(503, { ok: false, error: 'unavailable' });
  return json(200, { ok: true, reference, saved, total: subtotal });
};

export const config = { path: '/api/order' };
