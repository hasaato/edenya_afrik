import type { ImageMetadata } from 'astro';
import catalogJson from './catalog.json';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/products/*', { eager: true });
const img = (name: string): ImageMetadata => {
  const hit = Object.entries(files).find(([p]) => p.endsWith('/' + name));
  if (!hit) throw new Error(`Image introuvable : ${name}`);
  return hit[1].default;
};

export type Category = {
  slug: string;
  name: string;
  short: string;
  blurb: string;
  emoji: string;
};

export const categories: Category[] = [
  { slug: 'electromenager', name: 'Électroménager', short: 'Électroménager', blurb: 'Des appareils fiables pour gagner du temps chaque jour.', emoji: '⚡' },
  { slug: 'cuisine-and-accessoires', name: 'Cuisine & accessoires', short: 'Cuisine', blurb: 'Jus frais, smoothies et petits plats, sans effort.', emoji: '🥤' },
  { slug: 'sante-bien-etre', name: 'Santé & bien-être', short: 'Bien-être', blurb: 'Prenez soin de votre dos et de votre corps à la maison.', emoji: '🌿' },
  { slug: 'maison-eclairage-solaire', name: 'Maison & loisirs', short: 'Maison', blurb: 'Rangement, divertissement et confort pour toute la famille.', emoji: '🏠' },
];

export type Review = { name: string; place?: string; text: string; rating: number };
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
  images: ImageMetadata[];
  imageAlts: string[];
  promise: string; // phrase d'accroche sous le titre
  highlights: string[]; // 3 à 5 bénéfices clés
  description: string[]; // paragraphes
  specs: [string, string][];
  inBox?: string[];
  usage?: string[];
  faq?: [string, string][];
  rating: number;
  reviews: Review[];
  featured?: boolean;
};

const BUY2GET1: Offer = { type: 'buy2get1', label: '2 achetés = 1 offert' };

type Raw = Omit<Product, 'price' | 'compareAt' | 'offer'>;

const raw: Raw[] = [
  {
    slug: 'projecteur-m300-4k-cinema-a-domicile-ultra-hd-gaming-films-and-football',
    name: 'Projecteur M300 – Cinéma à domicile, gaming et football',
    shortName: 'Projecteur M300',
    category: 'maison-eclairage-solaire',
    badge: 'Best-seller',
    featured: true,
    images: [img('projecteur-2.jpg'), img('projecteur-1.webp'), img('projecteur-3.webp')],
    imageAlts: ['Projecteur M300 avec ses 2 manettes, sa télécommande et son câble', 'Projecteur M300 avec applications de streaming intégrées', 'Projecteur M300 déballé avec ses accessoires'],
    promise: 'Un écran géant jusqu’à 130 pouces dans votre salon, avec Netflix et YouTube intégrés et 2 manettes offertes.',
    highlights: [
      'Image jusqu’à 130 pouces sur un mur ou un plafond',
      'Wi-Fi, Bluetooth et Play Store intégrés : Netflix, YouTube sans téléphone',
      'HDMI : branchez PS4, PS5, Xbox, décodeur Canal+ ou PC',
      '2 manettes sans fil et télécommande incluses',
      'Compact, se range dans un sac, support rotatif à 180°',
    ],
    description: [
      'Transformez votre salon en salle de cinéma. Le M300 projette une image grand format pour les films, les séries, les matchs de football et les jeux vidéo, sans acheter de grand téléviseur.',
      'Il suffit de le brancher, de le connecter à votre Wi-Fi (ou au partage de connexion de votre téléphone) et de régler la netteté avec la molette. Vos applications sont déjà installées.',
    ],
    specs: [
      ['Résolution', 'Native 720p — lit les vidéos 1080p et 4K'],
      ['Taille d’image', '40 à 130 pouces'],
      ['Distance de projection', '0,5 à 3 m (idéal : 1,25 m)'],
      ['Luminosité', '1000 lumens — à utiliser dans une pièce sombre'],
      ['Connectique', 'HDMI, Wi-Fi, Bluetooth'],
      ['Son', 'Haut-parleur intégré, ventilateur < 28 dB'],
      ['Alimentation', 'Sur secteur (pas de batterie)'],
    ],
    inBox: ['1 projecteur M300', '1 télécommande', '2 manettes sans fil', '1 câble d’alimentation', '1 manuel d’utilisation'],
    faq: [
      ['Netflix et YouTube fonctionnent-ils ?', 'Oui, ils sont intégrés. Il faut une connexion Wi-Fi ou un partage de connexion.'],
      ['Puis-je brancher mon téléphone ?', 'Oui, Android et iPhone sont compatibles, ainsi que les consoles et décodeurs via HDMI.'],
      ['Fonctionne-t-il sans électricité ?', 'Non, il doit être branché sur une prise ou un onduleur.'],
      ['Est-ce adapté au football et aux jeux ?', 'Oui, l’image est fluide et le grand format rend les matchs très immersifs.'],
    ],
    rating: 4.5,
    reviews: [
      { name: 'Marius Glidja', rating: 5, text: 'Vu le prix je ne m’y attendais pas. J’arrive à connecter tous mes appareils, surtout ma PS4. La luminosité et la taille se règlent. Un bon achat.' },
      { name: 'Djivoh', rating: 5, text: 'Agréablement surpris par la netteté. Pour mes présentations de conférencier, ça me facilite la tâche.' },
      { name: 'Wilfried', rating: 5, text: 'Netflix marche et YouTube aussi, comme promis. Je recommande.' },
      { name: 'Thomas Gbaguidi', rating: 4, text: 'Vraiment performant, je le connecte à mon Canal+ et à mon PC.' },
      { name: 'Murielle Aguemon', rating: 4, text: 'Acheté pour mes fils, ils sont ravis.' },
      { name: 'Romuald Daouda', rating: 4, text: 'Le projecteur est efficace avec une bonne netteté.' },
    ],
  },
  {
    slug: 'mini-blender',
    name: 'Mini blender USB rechargeable 380 ml – 6 lames',
    shortName: 'Mini blender 6 lames',
    category: 'cuisine-and-accessoires',
    badge: 'Offre',
    featured: true,
    images: [img('mini-blender-1.png'), img('mini-blender-2.jpg'), img('mini-blender-3.jpg')],
    imageAlts: ['Mini blender USB rechargeable', 'Mini blender avec fruits', 'Mini blender détail des lames'],
    promise: 'Smoothies, jus frais et compotes pour bébé, partout, sans prise électrique.',
    highlights: [
      '6 lames en acier inoxydable : fruits, légumes et glaçons',
      'Recharge USB : 2 h de charge = 10 à 12 utilisations',
      'Sert aussi de gourde : mixez et buvez directement',
      'Se nettoie en 10 secondes : un peu d’eau, on mixe, c’est propre',
    ],
    description: [
      'Compact et léger, il se glisse dans un sac pour le bureau, la salle de sport ou les sorties. Idéal pour les smoothies, milkshakes, jus détox, protéines après le sport et compotes pour bébé.',
    ],
    specs: [
      ['Capacité', '380 ml'],
      ['Lames', '6 lames en acier inoxydable'],
      ['Matériaux', 'Verre borosilicaté et plastique alimentaire'],
      ['Batterie', 'Rechargeable par USB, câble inclus'],
      ['Autonomie', '10 à 12 utilisations par charge'],
    ],
    inBox: ['1 mini blender', '1 câble de recharge USB'],
    rating: 4.8,
    reviews: [
      { name: 'Jaurelle Djimandja', rating: 5, text: 'Service efficace et livraison rapide. Essayé après quelques minutes de charge, franchement satisfaite. Je repasse commande pour ma sœur.' },
      { name: 'Sokou Bernadette', rating: 5, text: 'Le produit est génial et conforme à l’annonce. Je recommande !' },
      { name: 'Ligan Crépin', rating: 5, text: 'Merci pour l’efficacité de votre service, j’ai bien reçu le mini blender et j’en suis satisfait.' },
      { name: 'Julien Dohou', rating: 5, text: 'Très efficace, je le recommande.' },
      { name: 'Théodose Mehou', rating: 4, text: 'Satisfait de ma commande, merci.' },
    ],
  },
  {
    slug: 'fer-a-repasser',
    name: 'Fer à repasser vapeur RAF 1200 W',
    shortName: 'Fer à repasser RAF',
    category: 'electromenager',
    featured: true,
    images: [img('fer-1.png'), img('fer-4.jpg'), img('fer-2.jpg'), img('fer-3.jpg')],
    imageAlts: ['Fer à repasser vapeur RAF', 'Fer RAF en utilisation', 'Fer RAF vue de côté', 'Semelle du fer RAF'],
    promise: 'Chauffe en quelques secondes et efface les plis en un seul passage, même sur le pagne et le wax.',
    highlights: [
      'Chauffe ultra-rapide, prêt en quelques secondes',
      'Vapeur puissante + jet de vapeur pour les plis tenaces',
      'Semelle antiadhésive : ne colle pas, n’abîme pas les tissus',
      'Thermostat réglable : coton, wax, soie, laine…',
      'Vapeur verticale pour rideaux et vêtements suspendus',
    ],
    description: [
      'Fini le fer à charbon et les vêtements froissés. Le RAF est léger, puissant et facile à manier : idéal pour les couturiers, les familles, les étudiants et les professionnels.',
      'Sa fonction auto-nettoyage limite le calcaire et prolonge la durée de vie de l’appareil.',
    ],
    specs: [
      ['Puissance', '1200 W'],
      ['Fonctions', 'Repassage à sec, pulvérisation, vapeur'],
      ['Semelle', 'Téflon antiadhésif'],
      ['Réglages', 'Thermostat et débit de vapeur variables'],
      ['Entretien', 'Auto-nettoyage anticalcaire'],
    ],
    rating: 4.3,
    reviews: [
      { name: 'Fatoumata D.', place: 'Couturière à Cotonou', rating: 5, text: 'J’utilisais encore le fer à charbon. Celui-ci chauffe vite et repasse super bien mes pagnes et tissus wax. Je recommande à tous les couturiers !' },
      { name: 'Jacob A.', place: 'Styliste à Abomey-Calavi', rating: 5, text: 'Enfin un fer qui ne colle pas et qui fait sortir une vraie vapeur. Mes clients sont contents, moi aussi.' },
      { name: 'Richard T.', place: 'Porto-Novo', rating: 5, text: 'Léger, vapeur puissante, ça glisse facilement. Livraison rapide aussi.' },
      { name: 'Nadine K.', place: 'Maman de 3 enfants', rating: 4, text: 'Très pratique pour les habits des enfants le matin. Je gagne du temps.' },
      { name: 'Samira B.', place: 'Étudiante à Parakou', rating: 4, text: 'Petit, pratique et efficace. Il ne prend pas de place dans mon studio.' },
    ],
  },
  {
    slug: 'civiere-dorsale',
    name: 'Civière dorsale 3 niveaux – Soulagez votre dos',
    shortName: 'Civière dorsale',
    category: 'sante-bien-etre',
    featured: true,
    images: [img('civiere-1.jpg'), img('civiere-2.jpg')],
    imageAlts: ['Civière dorsale 3 niveaux de réglage', 'Civière dorsale en utilisation'],
    promise: '5 minutes par jour pour détendre le dos, soulager les lombaires et retrouver une bonne posture.',
    highlights: [
      'Soulage les douleurs lombaires et les tensions musculaires',
      'Aide à redresser la posture au fil des jours',
      '3 niveaux d’étirement, du plus doux au plus intense',
      'Sans pile ni électricité : votre poids fait le travail',
    ],
    description: [
      'Conçue pour les personnes qui passent leurs journées assises, au bureau ou au volant, et pour les parents qui se plaignent du dos. Elle étire la colonne en douceur et masse les muscles grâce à ses points d’acupression.',
    ],
    usage: [
      'Posez la civière au sol, partie arquée vers le haut.',
      'Choisissez le niveau (commencez par le plus bas).',
      'Allongez-vous doucement en commençant par le bas du dos.',
      'Levez les bras au-dessus de la tête et respirez. 5 minutes suffisent.',
    ],
    specs: [
      ['Dimensions', '38 × 25 cm'],
      ['Matériaux', 'Plastique ABS + mousse de confort'],
      ['Réglage', '3 niveaux'],
      ['Pour qui', 'Adultes de tous âges'],
    ],
    rating: 4.8,
    reviews: [
      { name: 'Yves Loko', rating: 5, text: 'J’en ai pris pour mon père et ma mère qui se plaignaient tout le temps. Après une semaine, les douleurs diminuent.' },
      { name: 'Adrien Davodoun', rating: 5, text: 'Vraiment satisfait, mon dos me fait de moins en moins mal.' },
      { name: 'Julienne T.', rating: 5, text: 'Super produit pour moi qui passe mes journées au bureau.' },
      { name: 'Mohamed M.', rating: 4, text: 'Très efficace, j’ai beaucoup moins mal au dos dans la journée.' },
    ],
  },
  {
    slug: 'etagere-a-chaussures-en-metal-6-niveaux',
    name: 'Étagère à chaussures en métal – 6 niveaux',
    shortName: 'Étagère à chaussures',
    category: 'maison-eclairage-solaire',
    images: [img('etagere-1.jpg'), img('etagere-3.jpg'), img('etagere-2.jpg')],
    imageAlts: ['Étagère à chaussures 6 niveaux', 'Étagère remplie de chaussures', 'Détail du montage'],
    promise: 'Jusqu’à 24 paires bien rangées, montée en quelques minutes, sans outil.',
    highlights: [
      'Range 18 à 24 paires selon la taille',
      'Montage sans outil en quelques minutes',
      'Structure métallique robuste, résiste à l’humidité',
      'Pieds antidérapants, reste stable même pleine',
    ],
    description: [
      'Gagnez de la place au sol et retrouvez vos chaussures d’un coup d’œil. Sobre et moderne, elle trouve sa place dans une chambre, un couloir ou une entrée.',
    ],
    specs: [
      ['Niveaux', '6'],
      ['Dimensions', 'Hauteur 1,2 m × largeur 55 cm'],
      ['Capacité', '18 à 24 paires'],
      ['Matériaux', 'Métal + connecteurs en plastique'],
    ],
    inBox: ['12 barres métalliques', '4 pieds antidérapants', 'Connecteurs latéraux', 'Notice de montage'],
    rating: 5,
    reviews: [
      { name: 'Urielle Akpakpo', rating: 5, text: 'J’ai déjà testé d’autres étagères, celle-ci est vraiment solide et facile à monter comme promis.' },
      { name: 'Pamela Louha', rating: 5, text: 'Rien à redire. Mes chaussures sont bien rangées et ça me fait de l’espace.' },
      { name: 'Arielle Tomavo', rating: 5, text: 'Très facile à monter, sans outil en plus.' },
      { name: 'Emmanuel Aguemon', rating: 5, text: 'Pour un amoureux du rangement comme moi, je suis ravi.' },
      { name: 'Aaron', rating: 5, text: 'Efficace pour mettre de l’ordre chez soi, et ça ajoute une touche de beauté.' },
    ],
  },
  {
    slug: 'blender-portable',
    name: 'Blender portable rechargeable 380 ml',
    shortName: 'Blender portable',
    category: 'cuisine-and-accessoires',
    badge: 'Offre',
    images: [img('blender-portable-1.png'), img('blender-portable-4.jpg'), img('blender-portable-2.jpg'), img('blender-portable-3.jpg')],
    imageAlts: ['Blender portable rechargeable', 'Blender portable avec jus', 'Blender portable en extérieur', 'Blender portable détail'],
    promise: 'Votre jus frais en 30 secondes, à la maison, au bureau ou en déplacement.',
    highlights: [
      'Sans fil : fonctionne sans prise électrique',
      'Recharge USB : 2 h de charge = 10 à 12 utilisations',
      'Lames en acier inoxydable, mixe même les glaçons',
      'Se transforme en gourde avec sa poignée',
    ],
    description: [
      'Léger et élégant, ce blender vous suit partout pour vos smoothies, milkshakes, jus et shakes protéinés.',
    ],
    specs: [
      ['Capacité', '380 ml'],
      ['Batterie', 'Rechargeable par USB'],
      ['Lames', 'Acier inoxydable'],
      ['Entretien', 'Démontable, nettoyage rapide'],
    ],
    rating: 5,
    reviews: [
      { name: 'Thomas Guedou', rating: 5, text: 'Vraiment pratique, je l’emporte partout. Merci pour la qualité du service.' },
      { name: 'Lyne Allofa', rating: 5, text: 'Super blender, merci pour la livraison très rapide.' },
      { name: 'Mariette Aguemon', rating: 5, text: 'Mes filles l’adorent, je recommande.' },
      { name: 'Mario Lohou', rating: 5, text: 'Excellent produit, je recommande.' },
    ],
  },
];

const prices = catalogJson.products as Record<string, { price: number; compareAt?: number; offer?: string }>;

export const products: Product[] = raw.map((p) => {
  const c = prices[p.slug];
  if (!c) throw new Error(`Prix manquant dans catalog.json : ${p.slug}`);
  return { ...p, price: c.price, compareAt: c.compareAt, offer: c.offer === 'buy2get1' ? BUY2GET1 : undefined };
});

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const byCategory = (slug: string) => products.filter((p) => p.category === slug);
export const discountPct = (p: Product) =>
  p.compareAt && p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : 0;
export const totalReviews = products.reduce((n, p) => n + p.reviews.length, 0);
