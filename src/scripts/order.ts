// Validation du formulaire et envoi de la commande.
import { catalog, freeUnits, fmt } from './cart';
import { track } from './track';

export type Customer = { name: string; phone: string; zone: string; zoneLabel: string; address: string; note?: string };
export type Item = { slug: string; qty: number };

/** Normalise un numéro béninois : accepte 01XXXXXXXX, 229…, +229…, et les anciens numéros à 8 chiffres. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('00229')) d = d.slice(5);
  else if (d.startsWith('229') && d.length > 10) d = d.slice(3);
  if (d.length === 8) d = '01' + d; // ancien format → nouveau format à 10 chiffres
  if (d.length !== 10 || !d.startsWith('01')) return null;
  return '+229' + d;
}

export function readCustomer(form: HTMLFormElement): Customer | null {
  const get = (n: string) => ((form.elements.namedItem(n) as HTMLInputElement | null)?.value || '').trim();
  const errors: Record<string, string> = {};
  const name = get('name');
  const phone = normalizePhone(get('phone'));
  const zone = get('zone');
  const address = get('address');
  if (name.length < 3) errors.name = 'Indiquez votre nom complet.';
  if (!phone) errors.phone = 'Numéro invalide. Exemple : 01 97 00 00 00';
  if (!zone) errors.zone = 'Choisissez votre ville.';
  if (address.length < 3) errors.address = 'Indiquez votre quartier ou un point de repère.';

  form.querySelectorAll<HTMLElement>('[data-err]').forEach((el) => {
    const key = el.dataset.err!;
    el.textContent = errors[key] || '';
    const input = form.elements.namedItem(key) as HTMLElement | null;
    input?.setAttribute('aria-invalid', errors[key] ? 'true' : 'false');
  });
  const first = Object.keys(errors)[0];
  if (first) {
    (form.elements.namedItem(first) as HTMLElement | null)?.focus();
    return null;
  }
  const sel = form.elements.namedItem('zone') as HTMLSelectElement;
  return { name, phone: phone!, zone, zoneLabel: sel.options[sel.selectedIndex].text.split(' — ')[0], address, note: get('note') || undefined };
}

function summaryText(c: Customer, items: Item[], total: number, ref?: string) {
  const cat = catalog();
  const lines = items.map((i) => {
    const free = freeUnits(cat[i.slug], i.qty);
    return `• ${cat[i.slug].name} × ${i.qty}${free ? ` (dont ${free} offert)` : ''}`;
  });
  return [
    `Bonjour Edenya-Afrik, je souhaite confirmer ma commande${ref ? ` n° ${ref}` : ''} :`,
    ...lines,
    `Total : ${fmt(total)} (paiement à la livraison)`,
    `Nom : ${c.name}`,
    `Téléphone : ${c.phone}`,
    `Livraison : ${c.zoneLabel}, ${c.address}`,
  ].join('\n');
}

export async function submitOrder(form: HTMLFormElement, items: Item[], source: 'express' | 'panier') {
  const customer = readCustomer(form);
  if (!customer || !items.length) return false;
  const btn = form.querySelector<HTMLButtonElement>('button[type=submit]');
  const label = btn?.innerHTML;
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Envoi de votre commande…';
  }

  const cat = catalog();
  const total = items.reduce((s, i) => s + (i.qty - freeUnits(cat[i.slug], i.qty)) * cat[i.slug].price, 0);
  let ref: string | undefined;
  let saved = false;
  try {
    const res = await fetch('/api/order', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ customer, items, source, website: (form.elements.namedItem('website') as HTMLInputElement | null)?.value || '' }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      ref = data.reference;
      saved = !!data.saved;
    }
  } catch {
    /* réseau indisponible : on passe par WhatsApp */
  }

  track('Purchase', { value: total, currency: 'XOF', content_ids: items.map((i) => i.slug), num_items: items.length });
  const message = summaryText(customer, items, total, ref);
  try {
    sessionStorage.setItem('edenya_last_order', JSON.stringify({ ref, saved, total, message, name: customer.name.split(' ')[0], zone: customer.zoneLabel }));
  } catch {}
  if (btn && label) btn.innerHTML = label;
  location.href = '/merci';
  return true;
}
