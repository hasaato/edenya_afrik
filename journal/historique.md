# Historique des versions

Légende : ✅ En ligne · ⏳ Prête, pas encore en ligne

---

## Version 22 · 15/12/2026 · ✅ En ligne

Avis clients depuis la page produit.
- Sous « Avis clients », un bouton « ✍️ Donner mon avis » ouvre un petit formulaire : note en étoiles, prénom, ville (facultatif), avis.
- L'avis n'est **pas publié tout seul** : il arrive par e-mail à la boutique, avec une ligne prête à copier.
- Pour le publier : admin → Produits → « Modifier » sur le produit → coller la ligne dans « Avis clients » → Enregistrer → « Publier sur le site ».
- Si l'e-mail n'arrive pas, vérifier la variable RESEND_API_KEY dans Netlify (la même que pour les commandes).

## Version 21 · `5302de5` · 15/12/2026 · ✅ En ligne

Rupture de stock.
- Pour mettre un produit en rupture : admin → Produits → Modifier → champ « Étiquette » : écrire **Rupture de stock**, Enregistrer, puis « Publier sur le site ».
- Le produit reste visible (en fin de liste), marqué « Rupture de stock », sans bouton de commande ; il est retiré des paniers et la commande est refusée côté serveur.
- Pour le remettre en vente : vider l'étiquette (ou remettre « Nouveau »), Enregistrer, Publier.
- Projecteur M300 mis en rupture de stock.

## Version 20 · 15/12/2026 · ✅ En ligne

**Drone : vraies photos, une seule caméra, petite vidéo**

- Le vrai drone n'a qu'**une caméra** : « double caméra » retiré partout (fiche drone, pack, pubs).
- Les photos du drone sont remplacées par les **vraies** (kit complet sur fond propre, décollage depuis la main, en vol). Le pack a une nouvelle image avec le vrai drone.
- Nouvelle adresse de la page : `/products/drone-e99-camera/`. L'ancienne (`…/drone-e99-double-camera/`) redirige vers la nouvelle.
- **Courte vidéo** (12 s, sans son, en boucle, avec le logo Edenya-Afrik à la fin) en 2e position dans la galerie du drone. Elle se lance seule quand on arrive dessus. Fichiers : `public/videos/drone-e99.mp4` et `drone-e99.jpg`.
- **Bannière vidéo en haut de l'accueil** : « Cette année, offrez le ciel. », « Le cadeau star des fêtes », prix, bouton « Je le veux » vers le drone, et la vidéo. Elle **disparaît toute seule à partir du 1er janvier 2027** (à la première publication après cette date), et l'accueil d'origine revient. Réglages : `homeBanner` dans `src/data/products.ts`.
- **« Nos produits du moment »** montre maintenant le drone **et** la tondeuse côte à côte (case « Mettre en avant sur l'accueil » cochée pour la tondeuse dans l'admin). Avec 2 ou 3 produits cochés, les cartes gardent une taille normale sur ordinateur.
  - Pour ajouter une vidéo à un autre produit : mettre le fichier dans `public/videos/` et ajouter une ligne dans `productVideos` (`src/data/products.ts`). Si on change l'adresse du produit dans l'admin, il faut aussi changer la clé à cet endroit.

## Version 19 · 13/12/2026 · ✅ En ligne

**Catégorie « Offres spéciales »**

- nouvelle catégorie 🎁 « Offres spéciales », en premier sur l'accueil, dans le menu et sur la page des produits (adresse `/collections/offres-speciales`) ;
- elle se remplit toute seule : un produit y apparaît (en plus de sa vraie catégorie) s'il a un **prix barré**, l'offre **« 2 achetés = 1 offert »**, ou une **étiquette** contenant Noël, Promo, Offre, Spécial, Pack, Soldes ou Black Friday ;
- pour retirer un produit des offres : enlever son prix barré et changer son étiquette (ex. « Nouveau ») dans l'admin ;
- sur l'accueil, la carte « Offres spéciales » a un contour orange et montre la photo de la dernière offre.

---

## Version 18 · `cb99c65` · 13/12/2026 · ✅ En ligne

**Accueil : « Paiement à la réception » dans le bandeau du haut**

- la ligne « Livré chez vous au Bénin · Paiement à la réception » au-dessus du titre est retirée ;
- le bandeau vert affiche « Livraison gratuite à Cotonou & Calavi » puis, juste en dessous, « Paiement à la réception » (aussi sur téléphone).
- Mis en ligne en même temps, depuis l'admin : offre de Noël jusqu'au 31/12/2026 (drone à 14 000 F « Spécial Noël », nouveau produit « Pack Noël drone + tondeuse » à 21 000 F). **À défaire le 1er janvier** : drone à 15 000 F, pack désactivé.

---

## Version 17 · `3dacaf0` · 13/12/2026 · ✅ En ligne

**Retrait de l'encadré WhatsApp et des retours, menu admin flottant**

- **Accueil** : l'encadré « Une question avant de commander ? » (bouton WhatsApp) est retiré du bas de la page.
- **Retours** : la boutique n'accepte plus de retours de colis.
  - lien « Retours » retiré du pied de page et du menu sur téléphone ;
  - page « Retours » supprimée ; son ancienne adresse renvoie vers « Commander et payer » ;
  - mentions des retours retirées des Conditions générales et de la FAQ.
- **Admin** : le menu n'est plus caché par le badge « Powered by Netlify ».
  - sur téléphone : barre arrondie flottante, au-dessus du badge ;
  - sur ordinateur : carte flottante à gauche, toujours visible.
- **Fiche produit** (ajouté le 13/12/2026) : plus d'étoiles « 5 · 0 avis » quand un produit n'a encore aucun avis.
  - les étoiles sous le titre sont cachées ;
  - la partie « Avis clients » affiche « Pas encore d'avis sur ce produit. » ;
  - la note n'est plus envoyée à Google tant qu'il n'y a pas d'avis.
- **Couleurs** (ajouté le 13/12/2026) : mêmes couleurs que Naya Market, à la place de « Soleil ».
  - vert profond `#01563b`, orange vif `#fb7b28`, haut de l'accueil crème `#f9f5ec`, encadrés vert très clair, pied de page vert foncé ;
  - mêmes couleurs dans l'admin (barre du haut, graphiques), le logo, l'icône de l'onglet et l'image de partage ;
  - graphique de l'admin : chiffre d'affaires en vert, bénéfice en orange.
- **Logo** (ajouté le 13/12/2026) : nouveau logo « fleur en mouvement ».
  - 4 pétales identiques qui tournent (vert) et un cœur orange, à la place de l'ancienne fleur à 8 pétales ;
  - nouvelle icône d'onglet (fleur blanche sur carré vert) et icône pour l'écran d'accueil des téléphones (`apple-touch-icon.png`).
- **Partage du lien** (ajouté le 13/12/2026) : quand on partage le lien de la boutique (WhatsApp, Facebook…), l'image affichée est maintenant `public/partage.jpg` (logo, nom, slogan, « Paiement à la livraison · Livraison gratuite Cotonou & Calavi »), et non plus la photo du premier produit.
  - les pages produit gardent la photo de leur produit.
- **Accueil** (ajouté le 13/12/2026) : plus d'affirmations de ventes tant qu'il n'y en a pas.
  - l'étiquette « N°1 des ventes » sur le produit mis en avant est remplacée par l'étiquette choisie dans l'admin (ex. « Nouveau ») ;
  - « Nos meilleures ventes / Les coups de cœur de nos clients » devient « Notre sélection / Nos produits du moment » ;
  - l'ancienne page « Meilleures ventes » s'appelle maintenant « Notre sélection ».

---

## Version 16 · `ad7b135` · 11/12/2026 · ✅ En ligne

Publication : le message d'erreur du bouton « Publier sur le site » indique le réglage Netlify manquant.

## Version 15 · `dc88317` · 11/12/2026 · ✅ En ligne

Admin : nouveau tableau de bord (accueil avec chiffres clés et courbe des ventes, menu latéral, version téléphone).

## Version 14 · `86b7c5d` · 11/12/2026 · ✅ En ligne

Thème « Soleil » : orange vif et jaune, formes arrondies, boutons « pilule », polices Poppins et Nunito.

## Version 13 · `86922f0` · 10/12/2026 · ✅ En ligne

Accueil : badge « ★ N°1 des ventes » sur la photo du best-seller.

## Version 12 · `e2c4c74` · 10/12/2026 · ✅ En ligne

« Comment commander ? » déplacé de l'accueil vers la FAQ.

## Version 11 · `9ea3d38` · 10/12/2026 · ✅ En ligne

Accueil : étiquette du produit placée sous la photo (elle cachait l'image).

## Version 10 · `fcb33fd` · 10/12/2026 · ✅ En ligne

Design épuré (style Naya Market) et catalogue réduit au fer à repasser.

## Version 9 · `358e727` · 10/12/2026 · ✅ En ligne

E-mail de commande envoyé directement depuis Netlify (Resend).

## Version 8 · `ef2f206` · 10/12/2026 · ✅ En ligne

Commande sans WhatsApp : rappel téléphonique, e-mail, message d'erreur clair si l'envoi échoue.

## Version 7 · `b7f89fd` · 10/12/2026 · ✅ En ligne

Adresse edenya-afrik.netlify.app et e-mail à chaque commande.

## Version 6 · `9b56731` · 10/12/2026 · ✅ En ligne

Droits d'accès aux tables de la base de données (Supabase).

## Version 5 · `fca896d` · 10/12/2026 · ✅ En ligne

Fusion avec le dépôt GitHub initial.

## Version 4 · `858d4b0` · 10/12/2026 · ✅ En ligne

Espace admin (commandes, produits, statistiques), catalogue dans Supabase, livre comptable Google Sheets (ce dernier ne fonctionne pas encore).

## Version 3 · `93af455` · 10/12/2026 · ✅ En ligne

Création du dépôt GitHub.

## Version 2 · `d904a42` · 10/12/2026 · ✅ En ligne

Retrait de la garantie d'échange sous 7 jours.

## Version 1 · `316150a` · 10/12/2026 · ✅ En ligne

Nouvelle boutique Edenya-Afrik (Astro, Netlify, Supabase), en remplacement de l'ancienne boutique YouCan.
