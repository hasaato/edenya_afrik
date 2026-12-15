// Fonction Netlify : reçoit un avis client depuis une page produit et l'envoie par e-mail à la boutique.
// Rien n'est publié automatiquement : la boutique relit l'avis, puis le colle dans l'admin
// (Produits → Modifier → « Avis clients ») et clique sur « Publier sur le site ».
// Variables d'environnement : RESEND_API_KEY (+ ORDER_EMAIL_TO, ORDER_EMAIL_FROM), SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

const SITE = 'https://edenya-afrik.netlify.app';
const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function productName(slug) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const r = await fetch(`${url}/rest/v1/products?select=short_name,active&slug=eq.${encodeURIComponent(slug)}`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) return null;
  const [p] = await r.json();
  return p && p.active ? p.short_name : null;
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'method' });
  let b;
  try {
    b = await req.json();
  } catch {
    return json(400, { ok: false, error: 'json' });
  }
  if (b.website) return json(200, { ok: true }); // piège à robots
  const slug = clean(b.slug, 120);
  const name = clean(b.name, 40);
  const place = clean(b.place, 40);
  const text = clean(b.text, 600);
  const rating = Math.round(Number(b.rating));
  if (!slug || name.length < 2 || text.length < 10 || !(rating >= 1 && rating <= 5)) return json(422, { ok: false, error: 'fields' });

  const product = await productName(slug).catch(() => null);
  if (!product) return json(422, { ok: false, error: 'product' });

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error('Avis reçu mais RESEND_API_KEY absente', { slug, name, rating });
    return json(503, { ok: false, error: 'mail' });
  }
  const line = `${name} | ${place} | ${rating} | ${text}`;
  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:540px;color:#16201e;font-size:15px;line-height:1.5">
  <p style="margin:0;color:#e8772e;font-weight:bold">Nouvel avis client · à relire avant publication</p>
  <h2 style="margin:4px 0 2px;color:#0e5a5f">${esc(product)}</h2>
  <p style="font-size:22px;color:#f5a623;margin:0 0 10px">${stars} <span style="font-size:14px;color:#555">${rating}/5</span></p>
  <p style="margin:0 0 4px"><b>${esc(name)}</b>${place ? ` — ${esc(place)}` : ''}</p>
  <p style="margin:0 0 16px">« ${esc(text)} »</p>
  <p style="margin:0 0 6px;color:#555;font-size:13px">Pour le publier : admin → Produits → « Modifier » sur ce produit → collez cette ligne dans « Avis clients », Enregistrez, puis « Publier sur le site ».</p>
  <pre style="background:#f3f5f4;padding:10px;border-radius:8px;white-space:pre-wrap;font-size:13px">${esc(line)}</pre>
  <p style="margin:14px 0 0"><a href="${SITE}/admin" style="display:inline-block;background:#e8772e;color:#fff;padding:11px 18px;border-radius:22px;text-decoration:none;font-weight:bold">Ouvrir l’admin</a></p>
</div>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ORDER_EMAIL_FROM || 'Edenya-Afrik <onboarding@resend.dev>',
        to: [process.env.ORDER_EMAIL_TO || 'mehintomarion503@gmail.com'],
        subject: `⭐ Avis ${rating}/5 — ${product} — ${name}`,
        html,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      console.error('E-mail d’avis refusé', r.status, await r.text());
      return json(502, { ok: false, error: 'mail' });
    }
  } catch (e) {
    console.error('E-mail d’avis en échec', e);
    return json(502, { ok: false, error: 'mail' });
  }
  return json(200, { ok: true });
};
