# À mettre en ligne

Modifications prêtes sur le Mac mais **pas encore en ligne**.

**Blocage actuel :** le compte GitHub `47ny24dc9j-sketch` n'a que le droit de **lecture** sur le dépôt `hasaato/edenya_afrik`. Il faut que le propriétaire transfère le dépôt ou donne le droit d'écriture (**Write**).

## En attente

- [ ] **Version 17 · `3dacaf0`** (branche `retire-whatsapp-et-retours`) : encadré WhatsApp retiré, retours retirés, menu admin flottant. Contient aussi, dans les commits suivants de la même branche : la correction des étoiles « 5 · 0 avis », le thème « Indigo & Mangue », le nouveau logo, l'image de partage du lien et le retrait de « N°1 des ventes ».

## Procédure, une fois l'accès obtenu

1. Vérifier l'accès : `gh repo view <dépôt> --json viewerPermission` doit afficher `WRITE` ou `ADMIN`.
2. Si le dépôt a été transféré : mettre à jour l'adresse du dépôt sur le Mac, puis rattacher le nouveau dépôt dans Netlify (**Project configuration → Build & deploy → Continuous deployment**).
3. Récupérer la dernière version en ligne, puis y ajouter toutes les modifications en attente (dans l'ordre de cette liste).
4. `npm run build` sans erreur, puis envoi sur la branche `main` : Netlify met le site en ligne.
5. Vérifier sur le site en ligne, sur ordinateur et sur téléphone.
6. Cocher la ligne ici, la retirer, et passer la version à « ✅ En ligne » dans `historique.md`.
