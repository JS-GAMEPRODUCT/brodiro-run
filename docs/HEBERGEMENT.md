# Hébergement et mises à jour

Le site est statique : 3,6 Mo, 45 fichiers, servi par GitHub Pages à l'adresse `/brodiro-run/`. Il ne dépend pas de ce PC. Limites de GitHub Pages : site de 1 Go, environ 100 Go de trafic par mois ([source](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)).

## Publier une mise à jour
1. Modifier le jeu, puis lancer `npm test` et `npm run build:public`.
2. Envoyer sur la branche `main`. GitHub vérifie les types, les règles, le serveur, le contenu du site et son démarrage dans Chrome.
3. Lancer `node tests/site.mjs` : essai réel à l'adresse publique, avec deux profils supprimés à la fin.

Si les règles du jeu ont changé, suivre d'abord « Changer les règles du jeu » dans [ONLINE.md](ONLINE.md).

## Comment les joueurs reçoivent la mise à jour
Le jeu gardé en cache démarre aussitôt et télécharge la nouvelle version en arrière-plan, en entier. Il se recharge ensuite tout seul au menu, jamais pendant une course. Test : `node tests/maj.mjs`.

## Revenir en arrière
Annuler le commit fautif (`git revert`), puis l'envoyer sur `main`.
