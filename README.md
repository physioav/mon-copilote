# Mon copilote

Application web personnelle pour iPhone : tâches, agenda, repas, courses, ménage et achats. Sans IA, sans compte, hors ligne.

## Confidentialité
Ce dépôt ne contient que le code. Les données restent sur l'iPhone et ne sont envoyées nulle part.
Avec le mot de passe (Réglages → Protection), elles sont chiffrées (AES-256), ainsi que les sauvegardes. Sans le mot de passe ni le code de secours, elles sont irrécupérables.
Pense à faire une copie : Réglages → Créer une sauvegarde → Enregistrer dans Fichiers.

## Installation sur l'iPhone
1. Ouvrir l'adresse de l'application dans **Safari**.
2. **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
3. Ouvrir l'application **depuis son icône** : elle ne partage pas ses données avec Safari.

## Fichiers
- `coffre.js` : chiffrement et mot de passe.
- `app.js` : écrans, agenda, enregistrement. `plan.js` : compréhension des phrases, menus, étapes. `recettes.js` : recettes de base.
- À chaque modification, augmenter la version `V` dans `sw.js`, sinon l'iPhone garde l'ancienne.
