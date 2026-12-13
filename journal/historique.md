# Historique des versions

Légende : ✅ En ligne · ⏳ Prête, pas encore en ligne

---

## Version 17 · `3dacaf0` · 12/12/2026 · ⏳ Prête, pas encore en ligne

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
- **Couleurs** (ajouté le 13/12/2026) : nouveau thème « Indigo & Mangue », à la place de « Soleil ».
  - couleur principale bleu indigo `#2a3fa8`, accent orange mangue `#ff9a1f`, fond bleu très clair, pied de page bleu nuit ;
  - mêmes couleurs dans l'admin (barre du haut, graphiques) et dans l'icône de l'onglet ;
  - graphique de l'admin : courbe du bénéfice en orange, pour la distinguer du chiffre d'affaires (bleu).
- **Logo** (ajouté le 13/12/2026) : nouveau logo « fleur en mouvement ».
  - 4 pétales identiques qui tournent (bleu indigo) et un cœur orange mangue, à la place de l'ancienne fleur à 8 pétales ;
  - nouvelle icône d'onglet (fleur blanche sur carré bleu) et icône pour l'écran d'accueil des téléphones (`apple-touch-icon.png`).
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
