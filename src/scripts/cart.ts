// Panier stocké dans le navigateur (localStorage), partagé par toutes les pages.

export type CatalogItem = {
  slug: string;
  name: string;
  price: number;
  compareAt?: number;
  offer?: 'buy2get1';
  image: string;
  url: string;
  soldOut?: boolean;
};
export type CartLine = { slug: string; qty: number };

const KEY = 'edenya_cart_v1';
let catalogCache: Record<string, CatalogItem> | null = null;

export function catalog(): Record<string, CatalogItem> {
  if (catalogCache) return catalogCache;
  const el = document.getElementById('catalog');
  const list: CatalogItem[] = el ? JSON.parse(el.textContent || '[]') : [];
  catalogCache = Object.fromEntries(list.map((p) => [p.slug, p]));
  return catalogCache;
}

export function read(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    const cat = catalog();
    return Array.isArray(raw) ? raw.filter((l) => cat[l.slug] && !cat[l.slug].soldOut && l.qty > 0) : [];
  } catch {
    return [];
  }
}

function write(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {}
  document.dispatchEvent(new CustomEvent('cart:change'));
}

export function add(slug: string, qty = 1) {
  const lines = read();
  const l = lines.find((x) => x.slug === slug);
  if (l) l.qty = Math.min(20, l.qty + qty);
  else lines.push({ slug, qty: Math.min(20, qty) });
  write(lines);
}

export function setQty(slug: string, qty: number) {
  write(read().map((l) => (l.slug === slug ? { ...l, qty: Math.max(1, Math.min(20, qty)) } : l)));
}

export function remove(slug: string) {
  write(read().filter((l) => l.slug !== slug));
}

export function clear() {
  write([]);
}

export function count(lines = read()) {
  return lines.reduce((n, l) => n + l.qty, 0);
}

/** Unités offertes : 1 offerte pour 3 dans le panier (« 2 achetés = 1 offert »). */
export function freeUnits(item: CatalogItem, qty: number) {
  return item.offer === 'buy2get1' ? Math.floor(qty / 3) : 0;
}

export function totals(lines = read()) {
  const cat = catalog();
  let subtotal = 0;
  let savings = 0;
  const detailed = lines.map((l) => {
    const item = cat[l.slug];
    const free = freeUnits(item, l.qty);
    const lineTotal = (l.qty - free) * item.price;
    subtotal += lineTotal;
    savings += free * item.price + (item.compareAt ? (item.compareAt - item.price) * l.qty : 0);
    return { ...l, item, free, lineTotal };
  });
  return { lines: detailed, subtotal, savings, count: count(lines) };
}

export const fmt = (n: number) => `${n.toLocaleString('fr-FR').replace(/ | /g, ' ')} FCFA`;
