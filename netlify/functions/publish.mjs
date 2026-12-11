// Fonction Netlify : « Publier sur le site » depuis /admin.
// Vérifie que l'appelant est connecté ET administrateur, puis déclenche une reconstruction
// du site (qui relit les produits dans Supabase).
// Variables : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, NETLIFY_BUILD_HOOK
const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export default async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false });
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const hook = process.env.NETLIFY_BUILD_HOOK;
  const missing = [['SUPABASE_URL', url], ['SUPABASE_SERVICE_ROLE_KEY', key], ['NETLIFY_BUILD_HOOK', hook]].filter(([, v]) => !v).map(([n]) => n);
  if (missing.length) return json(500, { ok: false, error: `variable Netlify manquante : ${missing.join(', ')}` });

  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json(401, { ok: false, error: 'Non connecté' });

  // Qui est connecté ?
  const u = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, authorization: `Bearer ${token}` } });
  if (!u.ok) return json(401, { ok: false, error: 'Session expirée' });
  const user = await u.json();
  const email = String(user.email || '').toLowerCase();

  // Est-il administrateur ?
  const a = await fetch(`${url}/rest/v1/admins?select=email&email=eq.${encodeURIComponent(email)}`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
  });
  const admins = a.ok ? await a.json() : [];
  if (!email || !admins.length) return json(403, { ok: false, error: 'Accès refusé' });

  const r = await fetch(hook, { method: 'POST' });
  if (!r.ok) return json(502, { ok: false, error: `Build hook ${r.status}` });
  return json(200, { ok: true });
};

export const config = { path: '/api/publish' };
