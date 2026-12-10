# Edenya-Afrik — boutique en ligne

Boutique e-commerce pour le Bénin : paiement à la livraison, commande en 30 secondes, WhatsApp partout.
Site statique ultra-léger (Astro), images optimisées en WebP, commandes enregistrées dans Supabase via une fonction Netlify.

## Ce que fait le site

- **Commande express sur chaque fiche produit** : nom, téléphone (+229), ville, quartier. Pas de compte, pas de carte bancaire.
- **Panier multi-produits** et page de commande.
- **Offre « 2 achetés = 1 offert »** calculée automatiquement (blenders).
- **Repli WhatsApp** : si l'enregistrement en ligne échoue, le client envoie sa commande déjà rédigée sur WhatsApp. Aucune commande perdue.
- Avis clients, FAQ, réassurance (paiement à la livraison, vérification avant paiement, échange 7 jours).
- SEO : données structurées Produit/Avis/FAQ, sitemap, balises Open Graph pour le partage Facebook/WhatsApp.
- Pixels Meta et TikTok prêts (à activer dans `src/config.ts`).
- Les anciennes adresses YouCan (`/products/...`, `/collections/...`) restent valides.

## Modifier la boutique

| Quoi | Où |
|---|---|
| Prix, prix barrés, offres | `src/data/catalog.json` |
| Textes produits, avis, photos | `src/data/products.ts` + images dans `src/assets/products/` |
| Téléphone, WhatsApp, e-mail, zones de livraison, pixels | `src/config.ts` |
| Pages Livraison, Retours, FAQ… | `src/pages/pages/[slug].astro` |
| Couleurs | `src/styles/global.css` (variables en haut) |

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # génère dist/
```

## Mise en ligne

### 1. Supabase
1. Créer un projet Supabase.
2. SQL Editor → coller et exécuter `supabase/migrations/20261210000000_init.sql`.
3. Project Settings → API : noter l'**URL du projet** et la clé **service_role** (secrète, jamais dans le code).

### 2. Netlify
1. Add new site → Import from GitHub → choisir ce dépôt. Build et dossier sont lus depuis `netlify.toml`.
2. Site configuration → Environment variables :
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - (facultatif) `ORDER_WEBHOOK_URL` pour recevoir chaque commande ailleurs (Make, Zapier, n8n…)
3. Redéployer. Domaine : Domain management → ajouter `edenya-afrik.com`.

### Suivre les commandes
Supabase → Table Editor → vue **orders_overview** (ou table `orders`). Changer la colonne `status` :
`nouvelle → confirmée → en livraison → livrée` (ou `annulée`, `injoignable`, `retournée`).
