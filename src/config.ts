// Réglages de la boutique : c'est ici qu'on change le téléphone, les zones de livraison, etc.

export const site = {
  name: 'Edenya-Afrik',
  tagline: 'Des produits utiles, payés à la livraison',
  description:
    "Edenya-Afrik : électroménager, cuisine, maison et bien-être au Bénin. Livraison gratuite à Cotonou et Abomey-Calavi, paiement à la réception.",
  url: 'https://edenya-afrik.netlify.app',
  currency: 'FCFA',
  country: 'Bénin',
  phoneDisplay: '+229 01 53 59 68 24',
  phoneTel: '+2290153596824',
  // Numéro WhatsApp au format international, sans + ni espaces
  whatsapp: '2290153596824',
  email: '', // à compléter : adresse e-mail de contact
  hours: 'Lun – Sam, 8h – 20h',
  social: {
    facebook: '', // ex. https://facebook.com/edenyafrik
    instagram: '',
    tiktok: '',
  },
  // Identifiants publicitaires (laisser vide pour désactiver)
  metaPixelId: '',
  tiktokPixelId: '',
};

// Zones de livraison proposées au moment de la commande.
// fee = 0 : gratuit ; fee = null : frais annoncés par téléphone à la confirmation.
export const deliveryZones = [
  { id: 'cotonou', label: 'Cotonou', fee: 0, delay: '24 h' },
  { id: 'calavi', label: 'Abomey-Calavi', fee: 0, delay: '24 h' },
  { id: 'porto-novo', label: 'Porto-Novo', fee: null, delay: '24 – 48 h' },
  { id: 'ouidah', label: 'Ouidah', fee: null, delay: '24 – 48 h' },
  { id: 'seme', label: 'Sèmè-Kpodji', fee: null, delay: '24 – 48 h' },
  { id: 'autre', label: 'Autre ville du Bénin', fee: null, delay: '48 – 72 h' },
] as const;

export const formatPrice = (n: number) =>
  `${n.toLocaleString('fr-FR').replace(/ | /g, ' ')} ${site.currency}`;

export const waLink = (text: string) =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
