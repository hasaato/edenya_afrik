# À mettre en ligne

Modifications prêtes sur le Mac mais **pas encore en ligne**.

## En attente

Rien pour l'instant. (Version 17 mise en ligne le 13/12/2026.)

## Procédure, une fois l'accès obtenu

1. Vérifier l'accès : `gh repo view <dépôt> --json viewerPermission` doit afficher `WRITE` ou `ADMIN`.
2. Si le dépôt a été transféré : mettre à jour l'adresse du dépôt sur le Mac, puis rattacher le nouveau dépôt dans Netlify (**Project configuration → Build & deploy → Continuous deployment**).
3. Récupérer la dernière version en ligne, puis y ajouter toutes les modifications en attente (dans l'ordre de cette liste).
4. `npm run build` sans erreur, puis envoi sur la branche `main` : Netlify met le site en ligne.
5. Vérifier sur le site en ligne, sur ordinateur et sur téléphone.
6. Cocher la ligne ici, la retirer, et passer la version à « ✅ En ligne » dans `historique.md`.
