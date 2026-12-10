# Edenya-Afrik — boutique en ligne

Boutique e-commerce pour le Bénin : paiement à la livraison, commande en 30 secondes, WhatsApp partout.
Site statique ultra-léger (Astro), images optimisées en WebP, commandes enregistrées dans Supabase via une fonction Netlify.

## Ce que fait le site

- **Commande express sur chaque fiche produit** : nom, téléphone (+229), ville, quartier. Pas de compte, pas de carte bancaire.
- **Panier multi-produits** et page de commande.
- **Offre « 2 achetés = 1 offert »** calculée automatiquement (blenders).
- **Repli WhatsApp** : si l'enregistrement en ligne échoue, le client envoie sa commande déjà rédigée sur WhatsApp. Aucune commande perdue.
- Avis clients, FAQ, réassurance (paiement à la livraison, vérification avant paiement).
- SEO : données structurées Produit/Avis/FAQ, sitemap, balises Open Graph pour le partage Facebook/WhatsApp.
- Pixels Meta et TikTok prêts (à activer dans `src/config.ts`).
- Les anciennes adresses YouCan (`/products/...`, `/collections/...`) restent valides.

## Espace admin : `/admin`

Connexion par e-mail + mot de passe (comptes autorisés uniquement).

- **Commandes** : chaque commande avec son statut (nouvelle → confirmée → expédiée → livrée, ou annulée / retournée), boutons d’action rapide, appel et WhatsApp en un clic, part du livreur modifiable, bénéfice calculé, note interne.
- **Produits** : ajouter / modifier un produit, ses photos, son **prix d’achat**, son **prix de vente** et la **part du livreur** (marge affichée en direct). Interrupteur pour retirer un produit de la boutique. Puis bouton **Publier sur le site** (mise à jour en 1 à 2 minutes).
- **Statistiques** : commandes, chiffre d’affaires encaissé, bénéfice net, taux de livraison, panier moyen, graphique par jour, statuts, villes, produits les plus rentables (7 j / 30 j / 3 mois / tout).

Règle de calcul : bénéfice = montant payé par le client − prix d’achat de toutes les unités (offertes comprises) − part du livreur. Seules les commandes **livrées** comptent dans le CA et le bénéfice. Les prix d’achat ne sont jamais visibles sur le site public.

## Livre comptable Google Sheets

Le dossier `google-sheets/Code.gs` contient le script qui remplit automatiquement (toutes les 10 min) un classeur : onglets **Commandes**, **Produits**, **Résumé** mensuel et **Dépenses** (à saisir à la main : publicité, transport…, déduites du résultat net). Le mode d’emploi est dans le premier onglet du classeur.

Jeton à coller dans le script : SQL Editor → `select value from settings where key = 'sheets_token';`

## Modifier le code

| Quoi | Où |
|---|---|
| Téléphone, WhatsApp, e-mail, zones de livraison, pixels | `src/config.ts` |
| Catalogue de départ (avant Supabase) | `src/data/seed-products.json` → `node scripts/make-seed.mjs` |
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
2. SQL Editor → exécuter `supabase/migrations/20261210000000_init.sql`, puis `supabase/migrations/20261210000001_grants.sql` et `supabase/seed.sql` (les 6 produits actuels).
3. Authentication → Sign In / Providers : **désactiver « Allow new users to sign up »**. Puis Users → Add user : votre e-mail + mot de passe.
4. SQL Editor : `insert into admins(email) values ('votre-email@exemple.com');` (en minuscules).
5. Authentication → URL Configuration : Site URL = l’adresse du site (pour l’e-mail « mot de passe oublié »).
6. Project Settings → API : noter l’URL, la clé **anon / publishable** et la clé **service_role** (secrète).

### 2. Netlify
1. Add new site → Import from GitHub → choisir ce dépôt. Build et dossier sont lus depuis `netlify.toml`.
2. Build & deploy → Build hooks → créer un hook « admin ».
3. Environment variables : voir `.env.example` (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NETLIFY_BUILD_HOOK`, facultatif `ORDER_WEBHOOK_URL`).
4. Redéployer. Domaine : Domain management → ajouter le domaine.
