// Catalogue produits.
// En production, les produits sont lus dans Supabase au moment de la construction du site
// (ils se modifient depuis /admin, puis « Publier sur le site »).
// Sans Supabase configuré (développement local), on utilise seed-products.json.
import type { ImageMetadata } from 'astro';
import seed from './seed-products.json';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/products/*', { eager: true });

export type ImageSrc = ImageMetadata | string;

/** « asset:nom.jpg » = photo livrée avec le site ; sinon URL (photo envoyée depuis l'admin). */
export function resolveImage(ref: string): ImageSrc {
  if (!ref.startsWith('asset:')) return ref;
  const name = ref.slice(6);
  const hit = Object.entries(files).find(([p]) => p.endsWith('/' + name));
  if (!hit) throw new Error(`Image introuvable : ${name}`);
  return hit[1].default;
}

export type Category = { slug: string; name: string; short: string; blurb: string; emoji: string };

export const categories: Category[] = [
  { slug: 'electromenager', name: 'Électroménager', short: 'Électroménager', blurb: 'Des appareils fiables pour gagner du temps chaque jour.', emoji: '⚡' },
  { slug: 'cuisine-and-accessoires', name: 'Cuisine & accessoires', short: 'Cuisine', blurb: 'Jus frais, smoothies et petits plats, sans effort.', emoji: '🥤' },
  { slug: 'sante-bien-etre', name: 'Santé & bien-être', short: 'Bien-être', blurb: 'Prenez soin de votre dos et de votre corps à la maison.', emoji: '🌿' },
  { slug: 'maison-eclairage-solaire', name: 'Maison & loisirs', short: 'Maison', blurb: 'Rangement, divertissement et confort pour toute la famille.', emoji: '🏠' },
];

export type Review = { name: string; place?: string | null; text: string; rating: number };
export type Offer = { type: 'buy2get1'; label: string };

export type Product = {
  slug: string;
  name: string;
  shortName: string;
  category: string;
  price: number;
  compareAt?: number;
  badge?: string;
  offer?: Offer;
  images: ImageSrc[];
  imageAlts: string[];
  promise: string;
  highlights: string[];
  description: string[];
  specs: [string, string][];
  inBox?: string[];
  usage?: string[];
  faq?: [string, string][];
  rating: number;
  reviews: Review[];
  featured?: boolean;
};

/** Forme d'une ligne de la table Supabase « products » (et du fichier seed). */
export type ProductRow = {
  slug: string; name: string; short_name: string; category: string; price: number; compare_at: number | null;
  offer: string | null; badge: string | null; featured: boolean; active: boolean; sort_order: number;
  images: string[]; image_alts: string[]; promise: string; highlights: string[]; description: string;
  specs: [string, string][]; in_box: string[]; usage: string[]; faq: [string, string][]; rating: number; reviews: Review[];
};

const BUY2GET1: Offer = { type: 'buy2get1', label: '2 achetés = 1 offert' };

async function loadRows(): Promise<ProductRow[]> {
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return seed as ProductRow[];
  const res = await fetch(`${url}/rest/v1/products?select=*&active=eq.true&order=sort_order.asc,created_at.asc`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
  });
  // En cas d'erreur, on fait échouer la construction : Netlify garde alors la version en ligne précédente.
  if (!res.ok) throw new Error(`Lecture des produits Supabase impossible (${res.status}) : ${await res.text()}`);
  const rows = (await res.json()) as ProductRow[];
  if (!rows.length) throw new Error('Aucun produit actif dans Supabase : exécutez supabase/seed.sql');
  return rows;
}

const toProduct = (r: ProductRow): Product => ({
  slug: r.slug,
  name: r.name,
  shortName: r.short_name || r.name,
  category: r.category,
  price: r.price,
  compareAt: r.compare_at ?? undefined,
  badge: r.badge ?? undefined,
  offer: r.offer === 'buy2get1' ? BUY2GET1 : undefined,
  images: (r.images.length ? r.images : ['asset:projecteur-2.jpg']).map(resolveImage),
  imageAlts: r.images.map((_, i) => r.image_alts?.[i] || r.short_name || r.name),
  promise: r.promise,
  highlights: r.highlights ?? [],
  description: (r.description || '').split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
  specs: (r.specs ?? []).filter((s) => s?.[0]),
  inBox: r.in_box?.length ? r.in_box : undefined,
  usage: r.usage?.length ? r.usage : undefined,
  faq: r.faq?.length ? r.faq : undefined,
  rating: Number(r.rating) || 5,
  reviews: r.reviews ?? [],
  featured: r.featured,
});

/**
 * Rupture de stock : dans l'admin, écrire « Rupture de stock » (ou « Épuisé ») dans le champ « Étiquette ».
 * Le produit reste visible, marqué « Rupture de stock », mais on ne peut plus le commander. Vider l'étiquette pour le remettre en vente.
 */
export const isSoldOut = (p: { badge?: string | null }) => /rupture|[ée]puis[ée]/i.test(p.badge ?? '');

// Les produits en rupture passent en fin de liste.
export const products: Product[] = (await loadRows()).map(toProduct).sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)));

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
/**
 * Catégorie « Offres spéciales » : elle n'est pas choisie dans l'admin, elle se remplit toute seule.
 * Un produit y apparaît (en plus de sa vraie catégorie) s'il a un prix barré, l'offre « 2 achetés = 1 offert »,
 * ou une étiquette contenant Noël, Promo, Offre, Spécial, Pack, Soldes ou Black Friday.
 */
export const promoCategory: Category = { slug: 'offres-speciales', name: 'Offres spéciales', short: 'Offres', blurb: 'Nos offres du moment : prix de fête, packs et bons plans, pour une durée limitée.', emoji: '🎁' };
const PROMO_BADGE = /no[eë]l|promo|offre|sp[ée]cial|pack|solde|black friday/i;
export const isPromo = (p: Product) => (p.compareAt ?? 0) > p.price || !!p.offer || PROMO_BADGE.test(p.badge ?? '');
export const byCategory = (slug: string) =>
  slug === promoCategory.slug ? products.filter(isPromo) : products.filter((p) => p.category === slug);
export const discountPct = (p: Product) =>
  p.compareAt && p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : 0;
export const totalReviews = products.reduce((n, p) => n + p.reviews.length, 0);
/** Propriétés à passer à <Image> / getImage selon que la photo est locale ou distante. */
export const imgProps = (src: ImageSrc) => (typeof src === 'string' ? { src, inferSize: true } : { src });

/** Catégories qui ont au moins un produit en ligne (menus, accueil), « Offres spéciales » en premier. */
export const shownCategories = [promoCategory, ...categories].filter((c) => byCategory(c.slug).length > 0);

/**
 * Courtes vidéos affichées dans la galerie d'une fiche produit (2e position, sans son, en boucle).
 * Fichiers dans `public/videos/`. La clé est l'adresse (slug) du produit : à mettre à jour si on la change dans l'admin.
 */
export const productVideos: Record<string, { src: string; poster: string; label: string }> = {
  'drone-e99-camera': { src: '/videos/drone-e99.mp4', poster: '/videos/drone-e99.jpg', label: 'Vidéo : le drone décolle de la main puis vole, puis le logo Edenya-Afrik' },
};

/**
 * Bannière vidéo en haut de l'accueil (remplace le titre « Le bon produit, livré chez vous. »).
 * S'affiche seulement si le produit est en ligne et a une vidéo dans `productVideos`, et jusqu'à la date `until` (exclue) :
 * à la première publication après cette date, l'accueil d'origine revient tout seul. Mettre `null` pour la retirer.
 */
export const homeBanner: { slug: string; kicker: string; title: [string, string]; lead: string; cta: string; until: string } | null = {
  slug: 'drone-e99-camera',
  kicker: 'Le cadeau star des fêtes',
  title: ['Cette année,', 'offrez le ciel.'],
  lead: 'Mini drone avec caméra, facile à piloter, livré dans sa sacoche avec 2 batteries.',
  cta: 'Je le veux',
  until: '2027-01-01',
};
