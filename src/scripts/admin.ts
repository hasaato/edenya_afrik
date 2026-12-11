// Espace admin Edenya-Afrik : connexion, commandes, produits, statistiques.
import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';

type Boot = {
  supabaseUrl: string;
  supabaseKey: string;
  categories: { slug: string; name: string }[];
  zones: { id: string; label: string }[];
  assets: Record<string, string>;
};
type Item = { id: number; product_slug: string; product_name: string; unit_price: number; quantity: number; free_units: number; line_total: number; purchase_price: number };
type Order = {
  id: string; reference: string; created_at: string; customer_name: string; phone: string; zone: string; zone_label: string | null;
  address: string; note: string | null; total: number; delivery_cost: number; source: string; status: Status; admin_note: string | null;
  delivered_at: string | null; order_items: Item[];
};
type Costs = { purchase_price: number; delivery_cost: number };
type ProductRow = {
  slug: string; name: string; short_name: string; category: string; price: number; compare_at: number | null; offer: string | null;
  badge: string | null; featured: boolean; active: boolean; sort_order: number; images: string[]; image_alts: string[]; promise: string;
  highlights: string[]; description: string; specs: [string, string][]; in_box: string[]; usage: string[]; faq: [string, string][];
  rating: number; reviews: { name: string; place?: string | null; text: string; rating: number }[];
  product_costs: Costs | Costs[] | null;
};
type Status = 'nouvelle' | 'confirmée' | 'expédiée' | 'livrée' | 'annulée' | 'retournée';

const STATUSES: { id: Status; label: string }[] = [
  { id: 'nouvelle', label: 'Nouvelle' },
  { id: 'confirmée', label: 'Confirmée' },
  { id: 'expédiée', label: 'Expédiée' },
  { id: 'livrée', label: 'Livrée' },
  { id: 'annulée', label: 'Annulée' },
  { id: 'retournée', label: 'Retournée' },
];
const STATUS_COLORS: Record<Status, string> = {
  nouvelle: '#e8772e', confirmée: '#2f6bd1', expédiée: '#7b4fd6', livrée: '#1fa855', annulée: '#c0392b', retournée: '#8a3a30',
};

const boot: Boot = JSON.parse(document.getElementById('admin-boot')!.textContent || '{}');
const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
const $$ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const money = (n: number) => `${Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' ')} F`;
const fdate = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const costsOf = (p: ProductRow): Costs => (Array.isArray(p.product_costs) ? p.product_costs[0] : p.product_costs) ?? { purchase_price: 0, delivery_cost: 0 };
const imgUrl = (ref: string) => (ref.startsWith('asset:') ? boot.assets[ref.slice(6)] ?? '' : ref);
const purchaseOf = (o: Order) => o.order_items.reduce((s, i) => s + i.purchase_price * i.quantity, 0);
const profitOf = (o: Order) => o.total - purchaseOf(o) - o.delivery_cost;

let sb: SupabaseClient;
let session: Session | null = null;
let orders: Order[] = [];
let productsList: ProductRow[] = [];
let statusFilter: Status | 'toutes' = 'toutes';
let search = '';
let period = 30;

function show(view: 'login' | 'config' | 'denied' | 'app') {
  $$('[data-view]').forEach((el) => (el.hidden = el.dataset.view !== view));
}

let toastTimer: number | undefined;
function toast(msg: string) {
  const t = $('[data-toast]');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (t.hidden = true), 3200);
}

function setDirty(on: boolean) {
  try { on ? localStorage.setItem('edenya_admin_dirty', '1') : localStorage.removeItem('edenya_admin_dirty'); } catch {}
  $('[data-dirty]').hidden = !on;
}

// ---------------------------------------------------------------- Démarrage
async function start() {
  if (!boot.supabaseUrl || !boot.supabaseKey) return show('config');
  sb = createClient(boot.supabaseUrl, boot.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
  const { data } = await sb.auth.getSession();
  session = data.session;
  sb.auth.onAuthStateChange((_e, s) => { session = s; });
  if (!session) return show('login');
  await enter();
}

async function enter() {
  const { data, error } = await sb.rpc('is_admin');
  if (error || !data) return show('denied');
  show('app');
  try { $('[data-dirty]').hidden = localStorage.getItem('edenya_admin_dirty') !== '1'; } catch {}
  await Promise.all([loadOrders(), loadProducts()]);
  // Rafraîchissement automatique des commandes toutes les 60 s
  setInterval(() => { if (!document.hidden) loadOrders(); }, 60_000);
}

$('[data-login]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget as HTMLFormElement;
  const email = (f.elements.namedItem('email') as HTMLInputElement).value.trim();
  const password = (f.elements.namedItem('password') as HTMLInputElement).value;
  const err = $('[data-login-err]');
  err.textContent = '';
  const btn = $<HTMLButtonElement>('button[type=submit]', f);
  btn.disabled = true;
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  btn.disabled = false;
  if (error) { err.textContent = 'E-mail ou mot de passe incorrect.'; return; }
  session = data.session;
  await enter();
});

$('[data-forgot]').addEventListener('click', async () => {
  const email = ($('#l-email') as HTMLInputElement).value.trim();
  if (!email) { $('[data-login-err]').textContent = 'Saisissez d’abord votre e-mail.'; return; }
  await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/admin' });
  $('[data-login-err]').textContent = 'Si ce compte existe, un e-mail de réinitialisation vient d’être envoyé.';
});

$$('[data-logout]').forEach((b) => b.addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); }));

// Menu (Accueil, Commandes, Produits, Statistiques)
type Tab = 'home' | 'orders' | 'products' | 'stats';
function goTo(tab: Tab, status?: Status | 'toutes') {
  $$<HTMLButtonElement>('[data-tab]').forEach((x) => {
    const on = x.dataset.tab === tab;
    x.setAttribute('aria-selected', String(on));
    x.classList.toggle('on', on);
    if (on) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current');
  });
  $$('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== tab));
  if (tab === 'orders' && status) { statusFilter = status; search = ''; $<HTMLInputElement>('[data-order-search]').value = ''; renderOrders(); }
  if (tab === 'stats') renderStats();
  if (tab === 'home') renderHome();
  window.scrollTo(0, 0);
}
$$<HTMLButtonElement>('[data-tab]').forEach((b) => b.addEventListener('click', () => goTo(b.dataset.tab as Tab)));

// Publication du site
$('[data-publish]').addEventListener('click', async (e) => {
  const btn = e.currentTarget as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = 'Publication…';
  try {
    const r = await fetch('/api/publish', { method: 'POST', headers: { authorization: `Bearer ${session?.access_token}` } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Erreur ${r.status}`);
    setDirty(false);
    toast('Mise à jour lancée : la boutique sera à jour dans 1 à 2 minutes.');
  } catch (err) {
    toast(`Publication impossible : ${(err as Error).message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Publier sur le site';
  }
});

// ---------------------------------------------------------------- Commandes
async function loadOrders() {
  const { data, error } = await sb.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(2000);
  if (error) { toast('Erreur de chargement des commandes'); return; }
  orders = (data as Order[]) ?? [];
  const n = orders.filter((o) => o.status === 'nouvelle').length;
  const badge = $('[data-new-count]');
  badge.hidden = !n;
  badge.textContent = String(n);
  renderOrders();
  if (!$('[data-panel=stats]').hidden) renderStats();
  if (!$('[data-panel=home]').hidden) renderHome();
}

function renderOrders() {
  const chips = $('[data-status-chips]');
  const count = (s: Status) => orders.filter((o) => o.status === s).length;
  chips.innerHTML = [`<button class="chip ${statusFilter === 'toutes' ? 'active' : ''}" data-filter="toutes">Toutes<span class="n">${orders.length}</span></button>`]
    .concat(STATUSES.map((s) => `<button class="chip ${statusFilter === s.id ? 'active' : ''}" data-filter="${s.id}">${s.label}<span class="n">${count(s.id)}</span></button>`))
    .join('');

  const q = search.toLowerCase().replace(/\s/g, '');
  const list = orders.filter((o) =>
    (statusFilter === 'toutes' || o.status === statusFilter) &&
    (!q || `${o.reference}${o.customer_name}${o.phone}${o.zone_label}${o.address}`.toLowerCase().replace(/\s/g, '').includes(q)));

  const root = $('[data-orders]');
  if (!list.length) {
    root.innerHTML = `<div class="empty-state">${orders.length ? 'Aucune commande ne correspond.' : 'Aucune commande pour le moment. Elles apparaîtront ici dès qu’un client commandera.'}</div>`;
    return;
  }
  root.innerHTML = list.map((o) => {
    const purchase = purchaseOf(o);
    const profit = profitOf(o);
    const wa = `https://wa.me/${o.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour ${o.customer_name.split(' ')[0]}, c’est Edenya-Afrik. Je vous contacte pour confirmer votre commande ${o.reference} de ${money(o.total)}.`)}`;
    const quick =
      o.status === 'nouvelle' ? `<button class="qbtn confirm" data-set="confirmée">✓ Confirmer</button><button class="qbtn cancel" data-set="annulée">Annuler</button>` :
      o.status === 'confirmée' ? `<button class="qbtn ship" data-set="expédiée">Expédier</button><button class="qbtn cancel" data-set="annulée">Annuler</button>` :
      o.status === 'expédiée' ? `<button class="qbtn deliver" data-set="livrée">✓ Livrée et payée</button><button class="qbtn cancel" data-set="retournée">Retour</button>` : '';
    return `
    <article class="order-card is-${o.status}" data-id="${o.id}">
      <div class="oc-top">
        <div><span class="oc-ref">${esc(o.reference)}</span> · <span class="oc-date">${fdate(o.created_at)}</span></div>
        <span class="st st-${o.status}">${STATUSES.find((s) => s.id === o.status)?.label}</span>
      </div>
      <div class="oc-grid">
        <div>
          <h4>Client</h4>
          <p><strong>${esc(o.customer_name)}</strong><br>${esc(o.phone)}<br>${esc(o.zone_label || o.zone)} — ${esc(o.address)}</p>
          ${o.note ? `<p class="muted">« ${esc(o.note)} »</p>` : ''}
          <div class="oc-contact"><a href="tel:${esc(o.phone)}">Appeler</a><a class="wa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a></div>
        </div>
        <div>
          <h4>Produits</h4>
          <p>${o.order_items.map((i) => `${esc(i.product_name)} × ${i.quantity}${i.free_units ? ` <span class="muted">(${i.free_units} offert)</span>` : ''} — ${money(i.line_total)}`).join('<br>')}</p>
        </div>
        <dl class="money">
          <dt>Montant client</dt><dd>${money(o.total)}</dd>
          <dt>Coût d’achat</dt><dd>− ${money(purchase)}</dd>
          <dt>Part livreur</dt><dd><input type="number" min="0" step="50" value="${o.delivery_cost}" data-delivery aria-label="Part du livreur"></dd>
          <dt>Bénéfice</dt><dd class="${profit >= 0 ? 'profit' : 'loss'}">${money(profit)}</dd>
        </dl>
      </div>
      <div class="oc-actions">
        ${quick}
        <select data-status aria-label="Statut">${STATUSES.map((s) => `<option value="${s.id}" ${s.id === o.status ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
        <input class="oc-note" placeholder="Note interne (ex. rappeler à 18 h)" value="${esc(o.admin_note)}" data-note maxlength="300">
      </div>
    </article>`;
  }).join('');
}

async function updateOrder(id: string, patch: Partial<Order>) {
  const { error } = await sb.from('orders').update(patch).eq('id', id);
  if (error) { toast('Enregistrement impossible'); return false; }
  const o = orders.find((x) => x.id === id);
  if (o) Object.assign(o, patch);
  return true;
}

$('[data-status-chips]').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-filter]');
  if (!b) return;
  statusFilter = b.dataset.filter as Status | 'toutes';
  renderOrders();
});
$('[data-order-search]').addEventListener('input', (e) => { search = (e.target as HTMLInputElement).value; renderOrders(); });
$('[data-refresh]').addEventListener('click', () => loadOrders());

$('[data-orders]').addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-set]');
  if (!b) return;
  const id = b.closest<HTMLElement>('[data-id]')!.dataset.id!;
  const status = b.dataset.set as Status;
  if ((status === 'annulée' || status === 'retournée') && !confirm(`Passer cette commande en « ${status} » ?`)) return;
  if (await updateOrder(id, { status })) { toast(`Commande ${status}`); loadOrders(); }
});
$('[data-orders]').addEventListener('change', async (e) => {
  const el = e.target as HTMLInputElement | HTMLSelectElement;
  const id = el.closest<HTMLElement>('[data-id]')?.dataset.id;
  if (!id) return;
  if (el.matches('[data-status]')) { if (await updateOrder(id, { status: el.value as Status })) { toast('Statut mis à jour'); loadOrders(); } }
  if (el.matches('[data-delivery]')) { if (await updateOrder(id, { delivery_cost: Math.max(0, Math.round(Number(el.value) || 0)) })) { toast('Part livreur enregistrée'); renderOrders(); } }
  if (el.matches('[data-note]')) { if (await updateOrder(id, { admin_note: el.value.trim() || null })) toast('Note enregistrée'); }
});

// ---------------------------------------------------------------- Produits
async function loadProducts() {
  const { data, error } = await sb.from('products').select('*, product_costs(purchase_price, delivery_cost)').order('sort_order').order('created_at');
  if (error) { toast('Erreur de chargement des produits'); return; }
  productsList = (data as ProductRow[]) ?? [];
  renderProducts();
  if (!$('[data-panel=home]').hidden) renderHome();
}

function renderProducts() {
  const catName = (s: string) => boot.categories.find((c) => c.slug === s)?.name ?? s;
  $('[data-products]').innerHTML = productsList.map((p) => {
    const c = costsOf(p);
    const margin = p.price - c.purchase_price - c.delivery_cost;
    return `<tr data-slug="${esc(p.slug)}">
      <td><div class="pcell"><img src="${esc(imgUrl(p.images[0] ?? ''))}" alt="" loading="lazy"><div><strong>${esc(p.short_name)}</strong><small>${esc(catName(p.category))}${p.offer ? ' · 2 achetés = 1 offert' : ''}</small></div></div></td>
      <td class="num">${money(p.price)}${p.compare_at ? `<br><small class="muted"><s>${money(p.compare_at)}</s></small>` : ''}</td>
      <td class="num">${c.purchase_price ? money(c.purchase_price) : '<span class="warn">À renseigner</span>'}</td>
      <td class="num">${money(c.delivery_cost)}</td>
      <td class="num"><strong style="color:${margin >= 0 ? '#157a3c' : '#a8291c'}">${money(margin)}</strong>${p.price ? `<br><small class="muted">${Math.round((margin / p.price) * 100)} %</small>` : ''}</td>
      <td><label class="switch" title="En ligne"><input type="checkbox" data-toggle-active ${p.active ? 'checked' : ''}><span></span></label></td>
      <td><button class="btn btn-ghost btn-sm" data-edit>Modifier</button></td>
    </tr>`;
  }).join('');
}

$('[data-products]').addEventListener('click', (e) => {
  const tr = (e.target as HTMLElement).closest<HTMLElement>('tr[data-slug]');
  if (tr && (e.target as HTMLElement).closest('[data-edit]')) openProduct(productsList.find((p) => p.slug === tr.dataset.slug)!);
});
$('[data-products]').addEventListener('change', async (e) => {
  const el = e.target as HTMLInputElement;
  if (!el.matches('[data-toggle-active]')) return;
  const slug = el.closest<HTMLElement>('tr')!.dataset.slug!;
  const { error } = await sb.from('products').update({ active: el.checked }).eq('slug', slug);
  if (error) { toast('Modification impossible'); el.checked = !el.checked; return; }
  productsList.find((p) => p.slug === slug)!.active = el.checked;
  setDirty(true);
  toast(el.checked ? 'Produit remis en ligne' : 'Produit retiré de la boutique');
});
$('[data-new-product]').addEventListener('click', () => openProduct(null));

// --- Formulaire produit
const dialog = $<HTMLDialogElement>('[data-product-dialog]');
const pf = $<HTMLFormElement>('[data-product-form]');
const field = <T extends HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(n: string) => pf.elements.namedItem(n) as T;
let editing: ProductRow | null = null;
let photos: string[] = [];
let slugTouched = false;

$('[data-pf-cats]').innerHTML = boot.categories.map((c) => `<option value="${c.slug}">${esc(c.name)}</option>`).join('');

const slugify = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

function openProduct(p: ProductRow | null) {
  editing = p;
  slugTouched = !!p;
  pf.reset();
  $('[data-pf-err]').textContent = '';
  $('[data-pf-title]').textContent = p ? `Modifier : ${p.short_name}` : 'Nouveau produit';
  const c = p ? costsOf(p) : { purchase_price: 0, delivery_cost: 0 };
  const set = (n: string, v: unknown) => (field(n).value = v === null || v === undefined ? '' : String(v));
  set('name', p?.name); set('short_name', p?.short_name); set('category', p?.category ?? boot.categories[0].slug);
  set('slug', p?.slug); set('price', p?.price); set('compare_at', p?.compare_at);
  set('purchase_price', c.purchase_price || ''); set('delivery_cost', c.delivery_cost || '');
  set('promise', p?.promise); set('highlights', (p?.highlights ?? []).join('\n'));
  set('description', p?.description); set('specs', (p?.specs ?? []).map(([k, v]) => `${k} : ${v}`).join('\n'));
  set('in_box', (p?.in_box ?? []).join('\n')); set('usage', (p?.usage ?? []).join('\n'));
  set('faq', (p?.faq ?? []).map(([q, a]) => `${q} | ${a}`).join('\n'));
  set('reviews', (p?.reviews ?? []).map((r) => `${r.name} | ${r.place ?? ''} | ${r.rating} | ${r.text}`).join('\n'));
  set('badge', p?.badge); set('sort_order', p?.sort_order ?? (productsList.length + 1) * 10);
  field<HTMLInputElement>('offer').checked = p?.offer === 'buy2get1';
  field<HTMLInputElement>('featured').checked = !!p?.featured;
  field<HTMLInputElement>('active').checked = p ? p.active : true;
  field<HTMLInputElement>('slug').readOnly = false;
  photos = [...(p?.images ?? [])];
  renderPhotos();
  updateMargin();
  dialog.showModal();
}

function updateMargin() {
  const price = Number(field('price').value) || 0;
  const buy = Number(field('purchase_price').value) || 0;
  const liv = Number(field('delivery_cost').value) || 0;
  const m = price - buy - liv;
  const box = $('[data-pf-margin]');
  box.classList.toggle('bad', m < 0);
  box.textContent = price
    ? `Bénéfice par commande d’une unité : ${money(m)} (${Math.round((m / price) * 100)} % du prix de vente)`
    : 'Renseignez le prix de vente pour voir la marge.';
}
['price', 'purchase_price', 'delivery_cost'].forEach((n) => field(n).addEventListener('input', updateMargin));
field('name').addEventListener('input', () => { if (!slugTouched) field('slug').value = slugify(field('name').value); });
field('slug').addEventListener('input', () => (slugTouched = true));

function renderPhotos() {
  $('[data-pf-photos]').innerHTML = photos.map((ref, i) => `
    <div class="photo ${i === 0 ? 'main' : ''}" data-i="${i}">
      <img src="${esc(imgUrl(ref))}" alt="">
      <div class="ph-actions">
        <button type="button" data-ph="left" title="Déplacer à gauche" ${i === 0 ? 'disabled' : ''}>◀</button>
        <button type="button" data-ph="del" title="Retirer">✕</button>
      </div>
    </div>`).join('') || '<p class="muted">Aucune photo.</p>';
}
$('[data-pf-photos]').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-ph]');
  if (!b) return;
  const i = Number(b.closest<HTMLElement>('[data-i]')!.dataset.i);
  if (b.dataset.ph === 'del') photos.splice(i, 1);
  if (b.dataset.ph === 'left' && i > 0) [photos[i - 1], photos[i]] = [photos[i], photos[i - 1]];
  renderPhotos();
});
$<HTMLInputElement>('[data-pf-upload]').addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  const slug = field('slug').value || 'produit';
  for (const file of [...(input.files ?? [])]) {
    if (file.size > 8 * 1024 * 1024) { toast(`${file.name} : photo trop lourde (8 Mo max)`); continue; }
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${slug}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    $('[data-pf-photos]').insertAdjacentHTML('beforeend', '<div class="photo uploading">Envoi…</div>');
    const { error } = await sb.storage.from('products').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
    if (error) { toast(`Envoi impossible : ${error.message}`); continue; }
    photos.push(sb.storage.from('products').getPublicUrl(path).data.publicUrl);
    renderPhotos();
  }
  input.value = '';
});

pf.addEventListener('submit', async (e) => {
  const submitter = (e as SubmitEvent).submitter as HTMLButtonElement | null;
  if (submitter?.value !== 'save') return; // fermeture : laisser faire
  e.preventDefault();
  const err = $('[data-pf-err]');
  err.textContent = '';
  const slug = slugify(field('slug').value);
  const name = field('name').value.trim();
  const price = Math.round(Number(field('price').value));
  if (!name || !slug || !(price >= 0) || field('price').value === '') { err.textContent = 'Nom, adresse de la page et prix de vente sont obligatoires.'; return; }
  if (!photos.length) { err.textContent = 'Ajoutez au moins une photo.'; return; }
  if ((!editing || editing.slug !== slug) && productsList.some((p) => p.slug === slug)) { err.textContent = 'Cette adresse de page est déjà utilisée par un autre produit.'; return; }

  const reviews = lines(field('reviews').value).map((l) => {
    const [n, place, rating, ...rest] = l.split('|').map((x) => x.trim());
    return { name: n, place: place || null, rating: Math.min(5, Math.max(1, Number(rating) || 5)), text: rest.join(' | ') };
  }).filter((r) => r.name && r.text);
  const avg = reviews.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : 5;
  const compare = field('compare_at').value ? Math.round(Number(field('compare_at').value)) : null;
  const shortName = field('short_name').value.trim() || name;

  const row = {
    slug, name, short_name: shortName, category: field('category').value, price,
    compare_at: compare && compare > price ? compare : null,
    offer: field<HTMLInputElement>('offer').checked ? 'buy2get1' : null,
    badge: field('badge').value.trim() || null,
    featured: field<HTMLInputElement>('featured').checked,
    active: field<HTMLInputElement>('active').checked,
    sort_order: Math.round(Number(field('sort_order').value) || 100),
    images: photos,
    image_alts: photos.map((_, i) => editing?.image_alts?.[editing.images.indexOf(photos[i])] || shortName),
    promise: field('promise').value.trim(),
    highlights: lines(field('highlights').value),
    description: field('description').value.trim(),
    specs: lines(field('specs').value).map((l) => { const k = l.indexOf(':'); return k > 0 ? [l.slice(0, k).trim(), l.slice(k + 1).trim()] : [l, '']; }),
    in_box: lines(field('in_box').value),
    usage: lines(field('usage').value),
    faq: lines(field('faq').value).map((l) => { const k = l.indexOf('|'); return k > 0 ? [l.slice(0, k).trim(), l.slice(k + 1).trim()] : [l, '']; }),
    reviews,
    rating: avg,
  };
  const costs = {
    purchase_price: Math.max(0, Math.round(Number(field('purchase_price').value) || 0)),
    delivery_cost: Math.max(0, Math.round(Number(field('delivery_cost').value) || 0)),
  };

  const btn = $<HTMLButtonElement>('[data-pf-save]');
  btn.disabled = true;
  try {
    if (editing && editing.slug !== slug) {
      // changement d'adresse : la clé étrangère des coûts suit automatiquement (on update cascade)
      const { error } = await sb.from('products').update(row).eq('slug', editing.slug);
      if (error) throw error;
    } else {
      const { error } = await sb.from('products').upsert(row, { onConflict: 'slug' });
      if (error) throw error;
    }
    const { error: e2 } = await sb.from('product_costs').upsert({ slug, ...costs }, { onConflict: 'slug' });
    if (e2) throw e2;
    dialog.close();
    setDirty(true);
    toast('Produit enregistré. Pensez à « Publier sur le site ».');
    await loadProducts();
  } catch (ex) {
    err.textContent = `Enregistrement impossible : ${(ex as Error).message}`;
  } finally {
    btn.disabled = false;
  }
});

// ---------------------------------------------------------------- Statistiques
$('[data-periods]').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-period]');
  if (!b) return;
  period = Number(b.dataset.period);
  $$('[data-period]').forEach((x) => x.classList.toggle('active', x === b));
  renderStats();
});

function renderStats() {
  const since = period ? Date.now() - period * 86400000 : 0;
  const list = orders.filter((o) => new Date(o.created_at).getTime() >= since);
  const delivered = list.filter((o) => o.status === 'livrée');
  const closed = list.filter((o) => ['livrée', 'annulée', 'retournée'].includes(o.status));
  const pipeline = list.filter((o) => ['nouvelle', 'confirmée', 'expédiée'].includes(o.status));
  const ca = delivered.reduce((s, o) => s + o.total, 0);
  const profit = delivered.reduce((s, o) => s + profitOf(o), 0);
  const purchases = delivered.reduce((s, o) => s + purchaseOf(o), 0);
  const deliveryPaid = delivered.reduce((s, o) => s + o.delivery_cost, 0);
  const avg = delivered.length ? ca / delivered.length : 0;
  const deliveryRate = closed.length ? (delivered.length / closed.length) * 100 : 0;
  const pipelineValue = pipeline.reduce((s, o) => s + o.total, 0);
  const missingCosts = productsList.filter((p) => !costsOf(p).purchase_price).length;

  // Série journalière
  const days = period || Math.max(7, Math.ceil((Date.now() - Math.min(...list.map((o) => +new Date(o.created_at)), Date.now())) / 86400000) + 1);
  const series: { d: Date; n: number; ca: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
    series.push({ d, n: 0, ca: 0 });
  }
  const key = (d: Date) => d.toDateString();
  const idx = new Map(series.map((s, i) => [key(s.d), i]));
  list.forEach((o) => {
    const d = new Date(o.created_at); d.setHours(0, 0, 0, 0);
    const i = idx.get(key(d));
    if (i === undefined) return;
    series[i].n++;
    if (o.status === 'livrée') series[i].ca += o.total;
  });

  // Produits
  const prod = new Map<string, { name: string; qty: number; ca: number; profit: number }>();
  delivered.forEach((o) => {
    const share = o.delivery_cost / Math.max(1, o.order_items.length);
    o.order_items.forEach((i) => {
      const p = prod.get(i.product_slug) ?? { name: i.product_name, qty: 0, ca: 0, profit: 0 };
      p.qty += i.quantity; p.ca += i.line_total; p.profit += i.line_total - i.purchase_price * i.quantity - share;
      prod.set(i.product_slug, p);
    });
  });
  const topProducts = [...prod.values()].sort((a, b) => b.ca - a.ca);

  // Villes
  const cities = new Map<string, number>();
  list.forEach((o) => cities.set(o.zone_label || o.zone, (cities.get(o.zone_label || o.zone) ?? 0) + 1));
  const topCities = [...cities.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const statusCounts = STATUSES.map((s) => ({ ...s, n: list.filter((o) => o.status === s.id).length }));
  const maxStatus = Math.max(1, ...statusCounts.map((s) => s.n));
  const maxCity = Math.max(1, ...topCities.map((c) => c[1]));

  $('[data-stats]').innerHTML = `
    ${missingCosts ? `<p class="dirty" style="border-radius:12px;margin-bottom:12px">${missingCosts} produit(s) sans prix d’achat : le bénéfice est surestimé. Complétez-les dans l’onglet Produits.</p>` : ''}
    <div class="kpis">
      <div class="kpi"><span>Commandes reçues</span><strong>${list.length}</strong><small>${pipeline.length} en cours · ${money(pipelineValue)}</small></div>
      <div class="kpi"><span>Chiffre d’affaires encaissé</span><strong>${money(ca)}</strong><small>${delivered.length} commandes livrées</small></div>
      <div class="kpi good"><span>Bénéfice net</span><strong>${money(profit)}</strong><small>achats ${money(purchases)} · livreurs ${money(deliveryPaid)}</small></div>
      <div class="kpi"><span>Taux de livraison</span><strong>${Math.round(deliveryRate)} %</strong><small>panier moyen ${money(avg)}</small></div>
    </div>
    <div class="cards2">
      <div class="box">
        <h3>Commandes et chiffre d’affaires par jour</h3>
        ${chart(series)}
        <div class="legend"><span><i style="background:#0e5a5f"></i>CA livré</span><span><i style="background:#e8772e"></i>Commandes reçues</span></div>
      </div>
      <div class="box">
        <h3>Statut des commandes</h3>
        <div class="bars">${statusCounts.map((s) => `<div class="bar-row"><span>${s.label}</span><div class="bar-track"><div class="bar-fill" style="width:${(s.n / maxStatus) * 100}%;background:${STATUS_COLORS[s.id]}"></div></div><b>${s.n}</b></div>`).join('')}</div>
        <h3 style="margin-top:20px">Villes</h3>
        <div class="bars">${topCities.map(([c, n]) => `<div class="bar-row"><span>${esc(c)}</span><div class="bar-track"><div class="bar-fill" style="width:${(n / maxCity) * 100}%;background:#0e5a5f"></div></div><b>${n}</b></div>`).join('') || '<p class="muted">Pas encore de données.</p>'}</div>
      </div>
    </div>
    <div class="box table-wrap">
      <h3>Produits vendus (commandes livrées)</h3>
      <table class="tbl"><thead><tr><th>Produit</th><th class="num">Unités</th><th class="num">CA</th><th class="num">Bénéfice</th><th class="num">Marge</th></tr></thead>
      <tbody>${topProducts.map((p) => `<tr><td>${esc(p.name)}</td><td class="num">${p.qty}</td><td class="num">${money(p.ca)}</td><td class="num">${money(p.profit)}</td><td class="num">${p.ca ? Math.round((p.profit / p.ca) * 100) : 0} %</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Aucune vente livrée sur la période.</td></tr>'}</tbody></table>
    </div>`;
}

function chart(series: { d: Date; n: number; ca: number }[]) {
  const W = 640, H = 220, P = { l: 8, r: 8, t: 10, b: 24 };
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const maxCa = Math.max(1, ...series.map((s) => s.ca));
  const maxN = Math.max(1, ...series.map((s) => s.n));
  const bw = iw / series.length;
  const bars = series.map((s, i) => {
    const h = (s.ca / maxCa) * ih;
    return `<rect x="${P.l + i * bw + bw * 0.15}" y="${P.t + ih - h}" width="${Math.max(1, bw * 0.7)}" height="${h}" rx="2" fill="#0e5a5f"><title>${s.d.toLocaleDateString('fr-FR')} : ${money(s.ca)} livrés, ${s.n} commande(s)</title></rect>`;
  }).join('');
  const dots = series.map((s, i) => (s.n ? `<circle cx="${P.l + i * bw + bw / 2}" cy="${P.t + ih - (s.n / maxN) * ih}" r="4" fill="#e8772e" stroke="#fff" stroke-width="1.5"><title>${s.d.toLocaleDateString('fr-FR')} : ${s.n} commande(s)</title></circle>` : '')).join('');
  const step = Math.ceil(series.length / 7);
  const labels = series.map((s, i) => (i % step === 0 ? `<text x="${P.l + i * bw + bw / 2}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#5b6764">${s.d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</text>` : '')).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution des commandes">
    <line x1="${P.l}" x2="${W - P.r}" y1="${P.t + ih}" y2="${P.t + ih}" stroke="#e7e0d4"/>${bars}${dots}${labels}</svg>`;
}


// ---------------------------------------------------------------- Accueil (tableau de bord)
const TZ = 'Africa/Porto-Novo';
const dayKey = (d: string | Date) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ }); // AAAA-MM-JJ
const shiftDay = (key: string, n: number) => { const d = new Date(`${key}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const shortDate = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
type HomePeriod = 'today' | '7' | '30' | 'month';
const HOME_PERIODS: [HomePeriod, string][] = [['today', "Aujourd'hui"], ['7', '7 jours'], ['30', '30 jours'], ['month', 'Ce mois-ci']];
let homePeriod: HomePeriod = '30';
const isLive = (o: Order) => o.status !== 'annulée' && o.status !== 'retournée';

// Intervalle [début, fin] de la période et de la période précédente de même longueur.
function homeRanges(p: HomePeriod, today: string) {
  if (p === 'today') return { cur: [today, today], prev: [shiftDay(today, -1), shiftDay(today, -1)] };
  if (p === 'month') {
    const start = `${today.slice(0, 8)}01`;
    const n = Number(today.slice(8));
    const prevStart = `${shiftDay(start, -1).slice(0, 8)}01`;
    const prevEnd = shiftDay(prevStart, n - 1) < start ? shiftDay(prevStart, n - 1) : shiftDay(start, -1);
    return { cur: [start, today], prev: [prevStart, prevEnd] };
  }
  const n = Number(p);
  return { cur: [shiftDay(today, -(n - 1)), today], prev: [shiftDay(today, -(2 * n - 1)), shiftDay(today, -n)] };
}
function summarize(list: Order[]) {
  const done = list.filter((o) => o.status === 'livrée');
  const live = list.filter(isLive);
  const ca = done.reduce((s, o) => s + o.total, 0);
  const profit = done.reduce((s, o) => s + profitOf(o), 0);
  const value = live.reduce((s, o) => s + o.total, 0);
  return { ca, profit, count: live.length, avg: live.length ? value / live.length : 0 };
}
function delta(cur: number, prev: number, unit: '%' | 'n' = '%') {
  if (unit === 'n') { const d = cur - prev; return d === 0 ? null : { up: d > 0, text: `${d > 0 ? '▲' : '▼'} ${Math.abs(d)}` }; }
  if (!prev) return null;
  const d = Math.round(((cur - prev) / prev) * 100);
  return d === 0 ? null : { up: d > 0, text: `${d > 0 ? '▲' : '▼'} ${Math.abs(d)} %` };
}
function sparkPath(values: number[], w = 160, h = 34) {
  if (values.length < 2) return '';
  const max = Math.max(...values); const min = Math.min(...values);
  return values.map((v, i) => `${i ? 'L' : 'M'}${((i * w) / (values.length - 1)).toFixed(1)} ${(h - 3 - ((v - min) / (max - min || 1)) * (h - 6)).toFixed(1)}`).join(' ');
}
function salesChart(days: { key: string; ca: number; profit: number }[]) {
  const w = 700, h = 230, left = 44, top = 16, bottom = 200;
  const max = Math.max(1, ...days.flatMap((d) => [d.ca, d.profit]));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const niceMax = Math.ceil(max / step) * step;
  const X = (i: number) => left + (days.length === 1 ? (w - left) / 2 : (i * (w - left - 10)) / (days.length - 1));
  const Y = (v: number) => bottom - (Math.max(0, v) / niceMax) * (bottom - top);
  const line = (k: 'ca' | 'profit') => days.map((d, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(d[k]).toFixed(1)}`).join(' ');
  const every = Math.max(1, Math.ceil(days.length / 6));
  const fmt = new Intl.NumberFormat('fr-FR', { notation: 'compact' });
  const grid = [0, 1, 2, 3].map((t) => `<line x1="${left}" x2="${w}" y1="${Y((niceMax / 3) * t)}" y2="${Y((niceMax / 3) * t)}" stroke="#f1e4d8"/><text x="${left - 8}" y="${Y((niceMax / 3) * t) + 4}" text-anchor="end" font-size="11" fill="#6b605a">${fmt.format((niceMax / 3) * t)}</text>`).join('');
  const pts = days.map((d, i) => `<g><title>${shortDate(d.key)} — Chiffre d’affaires : ${money(d.ca)} · Bénéfice : ${money(d.profit)}</title><circle cx="${X(i)}" cy="${Y(d.ca)}" r="6" fill="transparent"/>${i % every === 0 || i === days.length - 1 ? `<text x="${X(i)}" y="${h - 8}" text-anchor="${i === days.length - 1 && days.length > 1 ? 'end' : 'middle'}" font-size="11" fill="#6b605a">${shortDate(d.key)}</text>` : ''}</g>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Chiffre d’affaires et bénéfice par jour" class="dash-chart">${grid}
    <path d="${line('ca')} L${X(days.length - 1)} ${bottom} L${X(0)} ${bottom} Z" fill="#ef5b2a" fill-opacity="0.1"/>
    <path d="${line('ca')}" fill="none" stroke="#ef5b2a" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="${line('profit')}" fill="none" stroke="#1d7a55" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>${pts}</svg>`;
}
const LANE_LABELS: Partial<Record<Status, string>> = { nouvelle: 'Nouvelles', confirmée: 'Confirmées', expédiée: 'Expédiées', livrée: 'Livrées' };
const imageOfSlug = (slug: string) => imgUrl(productsList.find((p) => p.slug === slug)?.images[0] ?? '');
const orderImage = (o: Order) => imageOfSlug(o.order_items[0]?.product_slug ?? '');
const orderWhat = (o: Order) => o.order_items.map((i) => `${i.product_name}${i.quantity > 1 ? ` × ${i.quantity}` : ''}`).join(', ');
const thumb = (src: string) => (src ? `<img src="${esc(src)}" alt="" loading="lazy">` : '<img alt="">');

function renderHome() {
  const root = $('[data-home]');
  const today = dayKey(new Date());
  const { cur, prev } = homeRanges(homePeriod, today);
  const inRange = ([a, b]: string[]) => (o: Order) => { const k = dayKey(o.created_at); return k >= a && k <= b; };
  const list = orders.filter(inRange(cur));
  const now = summarize(list);
  const before = summarize(orders.filter(inRange(prev)));

  // Courbe : au moins 7 jours pour rester lisible
  const start = homePeriod === 'today' ? shiftDay(today, -6) : cur[0];
  const days: { key: string; ca: number; profit: number; count: number; value: number }[] = [];
  for (let k = start; k <= today; k = shiftDay(k, 1)) days.push({ key: k, ca: 0, profit: 0, count: 0, value: 0 });
  const byDay = new Map(days.map((x) => [x.key, x]));
  orders.forEach((o) => {
    const x = byDay.get(dayKey(o.created_at)); if (!x) return;
    if (isLive(o)) { x.count += 1; x.value += o.total; }
    if (o.status === 'livrée') { x.ca += o.total; x.profit += profitOf(o); }
  });

  const byProduct = new Map<string, { slug: string; name: string; units: number; ca: number }>();
  list.filter((o) => o.status === 'livrée').forEach((o) => o.order_items.forEach((i) => {
    const p = byProduct.get(i.product_slug) ?? { slug: i.product_slug, name: i.product_name, units: 0, ca: 0 };
    p.units += i.quantity; p.ca += i.line_total; byProduct.set(i.product_slug, p);
  }));
  const top = [...byProduct.values()].sort((a, b) => b.ca - a.ca).slice(0, 5);
  const topMax = top[0]?.ca || 1;
  const count = (st: Status) => orders.filter((o) => o.status === st).length;

  const kpis = [
    { label: 'Chiffre d’affaires', hint: 'commandes livrées', value: money(now.ca), d: delta(now.ca, before.ca), spark: sparkPath(days.map((x) => x.ca)) },
    { label: 'Bénéfice net', hint: 'après achats et livreur', value: money(now.profit), d: delta(now.profit, before.profit), spark: sparkPath(days.map((x) => x.profit)) },
    { label: 'Commandes', hint: 'reçues, hors annulées et retours', value: String(now.count), d: delta(now.count, before.count, 'n'), spark: sparkPath(days.map((x) => x.count)) },
    { label: 'Panier moyen', hint: 'par commande', value: money(Math.round(now.avg)), d: delta(now.avg, before.avg), spark: sparkPath(days.map((x) => (x.count ? x.value / x.count : 0))) },
  ];

  const noCost = productsList.filter((p) => p.active && !costsOf(p).purchase_price);
  const noDelivery = orders.filter((o) => o.status === 'livrée' && !o.delivery_cost).length;
  const todos = [
    { n: count('nouvelle'), title: 'Commandes à confirmer', sub: 'Appeler les clients', tone: 'orange', go: 'nouvelle' },
    { n: count('confirmée'), title: 'Commandes à expédier', sub: 'Confirmées, pas encore parties', tone: 'blue', go: 'confirmée' },
    { n: count('expédiée'), title: 'En cours de livraison', sub: 'À marquer « Livrée » à la réception', tone: 'purple', go: 'expédiée' },
    { n: noDelivery, title: 'Parts livreur à renseigner', sub: 'Pour un bénéfice exact', tone: 'grey', go: 'livrée' },
    { n: noCost.length, title: noCost.length > 1 ? 'Produits sans prix d’achat' : 'Produit sans prix d’achat', sub: noCost.map((p) => p.short_name).join(', '), tone: 'grey', go: 'products' },
  ].filter((x) => x.n > 0);

  const lanes = (['nouvelle', 'confirmée', 'expédiée', 'livrée'] as Status[]).map((st) => ({ st, n: count(st), list: orders.filter((o) => o.status === st).slice(0, 3) }));
  const recent = orders.slice(0, 6);
  const periodLabel = HOME_PERIODS.find(([k]) => k === homePeriod)![1].toLowerCase();

  root.innerHTML = `
  <div class="dash-home">
    <div class="dash-head">
      <div><h2>Bonjour</h2><p>Voici ce qui se passe dans votre boutique.</p></div>
      <div class="dash-periods" role="group" aria-label="Période">
        ${HOME_PERIODS.map(([k, label]) => `<button type="button" data-home-period="${k}" aria-pressed="${homePeriod === k}" class="${homePeriod === k ? 'on' : ''}">${label}</button>`).join('')}
        <button type="button" class="dash-icon" data-home-refresh aria-label="Actualiser" title="Actualiser">↻</button>
      </div>
    </div>

    <section class="dash-card dash-kpis" aria-label="Chiffres clés">
      ${kpis.map((k) => `<div class="dash-kpi"><span title="${esc(k.hint)}">${k.label}</span><div><strong>${k.value}</strong>${k.d ? `<em class="${k.d.up ? 'up' : 'down'}">${k.d.text}</em>` : ''}</div><svg viewBox="0 0 160 34" preserveAspectRatio="none" aria-hidden="true"><path d="${k.spark}" fill="none" stroke="#ef5b2a" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></div>`).join('')}
    </section>

    <div class="dash-row">
      <section class="dash-card dash-main">
        <div class="dash-card-head">
          <h3>Ventes ${homePeriod === 'today' ? 'des 7 derniers jours' : `— ${periodLabel}`}</h3>
          <div class="dash-legend"><span><i class="ca"></i>Chiffre d’affaires</span><span><i class="pr"></i>Bénéfice net</span></div>
        </div>
        ${salesChart(days)}
        <p class="dash-note">Une vente compte quand la commande est « Livrée », à la date de la commande.</p>
      </section>
      <section class="dash-card dash-side">
        <h3>À faire</h3>
        ${todos.length ? todos.map((x) => `<button type="button" class="dash-todo ${x.tone === 'orange' ? 'hot' : ''}" data-home-go="${x.go}"><b class="tone-${x.tone}">${x.n}</b><span><strong>${x.title}</strong><small>${esc(x.sub)}</small></span><span aria-hidden="true" class="chev">›</span></button>`).join('') : '<p class="dash-note">Rien à faire pour l’instant. Tout est à jour.</p>'}
      </section>
    </div>

    <section class="dash-card">
      <div class="dash-card-head"><h3>Suivi des commandes</h3><button type="button" class="dash-link" data-home-go="toutes">Ouvrir les commandes</button></div>
      <div class="dash-lanes">
        ${lanes.map((l) => `<button type="button" class="dash-lane lane-${l.st}" data-home-go="${l.st}"><span class="dash-lane-head"><span>${LANE_LABELS[l.st]}</span><strong>${l.n}</strong></span>${l.list.map((o) => `<span class="dash-lane-card">${thumb(orderImage(o))}<span><strong>${esc(o.customer_name)}</strong><small>${money(o.total)}</small></span></span>`).join('')}</button>`).join('')}
      </div>
    </section>

    <div class="dash-row">
      <section class="dash-card dash-main dash-flush">
        <div class="dash-card-head"><h3>Dernières commandes</h3><button type="button" class="dash-link" data-home-go="toutes">Tout voir</button></div>
        ${recent.length ? `<ul class="dash-orders">${recent.map((o) => `<li>${thumb(orderImage(o))}<span class="who"><strong>${esc(o.customer_name)}</strong><small>${esc(orderWhat(o))} · ${new Date(o.created_at).toLocaleString('fr-FR', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></span><span class="amt"><strong>${money(o.total)}</strong><span class="st st-${o.status}">${STATUSES.find((x) => x.id === o.status)?.label}</span></span></li>`).join('')}</ul>` : '<p class="dash-note">Aucune commande pour le moment.</p>'}
      </section>
      <section class="dash-card dash-side">
        <h3>Meilleurs produits</h3>
        ${top.length ? top.map((p) => `<div class="dash-top">${thumb(imageOfSlug(p.slug))}<span class="name"><strong>${esc(p.name)}</strong><i><b style="width:${Math.max(4, Math.round((p.ca / topMax) * 100))}%"></b></i></span><span class="amt"><strong>${money(p.ca)}</strong><small>${p.units} vendu${p.units > 1 ? 's' : ''}</small></span></div>`).join('') : '<p class="dash-note">Aucune vente livrée sur cette période.</p>'}
      </section>
    </div>
  </div>`;
}

$('[data-home]').addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const per = t.closest<HTMLButtonElement>('[data-home-period]');
  if (per) { homePeriod = per.dataset.homePeriod as HomePeriod; renderHome(); return; }
  if (t.closest('[data-home-refresh]')) { Promise.all([loadOrders(), loadProducts()]); return; }
  const go = t.closest<HTMLButtonElement>('[data-home-go]')?.dataset.homeGo;
  if (!go) return;
  if (go === 'products') goTo('products'); else goTo('orders', go as Status | 'toutes');
});

start();
