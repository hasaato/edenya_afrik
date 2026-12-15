import { add, catalog } from './cart';
import { track } from './track';

let timer: number | undefined;
export function toast(html: string) {
  const el = document.querySelector<HTMLElement>('[data-toast]');
  if (!el) return;
  el.innerHTML = html;
  el.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (el.hidden = true), 3500);
}

export function addAndNotify(slug: string, qty = 1) {
  const item = catalog()[slug];
  if (!item || item.soldOut) return toast('Désolé, ce produit est en rupture de stock.');
  add(slug, qty);
  track('AddToCart', { content_ids: [slug], value: item.price * qty, currency: 'XOF' });
  toast(`✓ ${item.name} ajouté <a href="/panier">Voir le panier</a>`);
}

// Boutons « Ajouter au panier » des cartes produit
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-add]');
  if (!btn) return;
  addAndNotify(btn.dataset.add!);
});
