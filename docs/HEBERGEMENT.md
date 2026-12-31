# Hébergement et mises à jour

Le site est statique : 3,6 Mo, 45 fichiers, servi par GitHub Pages à l'adresse `/brodiro-run/`. Il ne dépend pas de ce PC. Limites de GitHub Pages : site de 1 Go, environ 100 Go de trafic par mois ([source](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)).

## Réglage indispensable
Dans le dépôt : Settings → Pages → Source = **GitHub Actions**. Avec « Deploy from a branch », GitHub publie le code source au lieu du jeu compilé : écran bleu et logo cassé (panne du 31 décembre 2026).

## Publier une mise à jour
1. Modifier le jeu, puis lancer `npm test` et `npm run build:public`.
2. Envoyer sur la branche `main`. GitHub vérifie, compile, publie, puis contrôle chaque fichier servi à l'adresse publique (`tests/en_direct.mjs`).
3. Lancer `node tests/public.mjs` : partie réelle à l'adresse publique, dans Chrome et WebKit, sur PC et mobile simulé. Quand le classement est relié, ajouter `node tests/site.mjs` (deux profils, supprimés à la fin).

Si les règles du jeu ont changé, suivre d'abord « Changer les règles du jeu » dans [ONLINE.md](ONLINE.md).

## Comment les joueurs reçoivent la mise à jour
Le jeu gardé en cache démarre aussitôt et télécharge la nouvelle version en arrière-plan, en entier. Il se recharge ensuite tout seul au menu, jamais pendant une course. Test : `node tests/maj.mjs`.

## Si le jeu ne démarre pas
Un message et un bouton « Réessayer » s'affichent, avec le nom du fichier en cause. Le bouton vide le cache du jeu sans toucher à la sauvegarde. Cette surveillance est écrite dans `index.html` pour fonctionner même si aucun autre fichier ne se charge. Test : `node tests/chargement.mjs`.

## Revenir en arrière
Annuler le commit fautif (`git revert`), puis l'envoyer sur `main`.
