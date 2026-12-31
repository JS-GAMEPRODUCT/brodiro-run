# État du projet — 31 décembre 2026, version 1.0.0-rc.1

**Le jeu est complet. Le classement commun et la sauvegarde en ligne sont écrits et testés avec un serveur imité sur ce PC. Le jeu est publié à https://js-gameproduct.github.io/brodiro-run/ depuis un dépôt GitHub public. Le classement commun n'est pas encore relié : il reste à créer la base Supabase. Aucun essai sur un vrai téléphone.**

## Lancer
`npm run build`, puis `npm run preview` → http://localhost:4173 (ou `npm run dev` → http://localhost:5173).

## Fonctionnalités vérifiées
| Domaine | Contenu | Vérification |
|---|---|---|
| Commandes | gestes, double appui, clavier, pause, compte à rebours | 18 contrôles Chrome |
| Course | trois voies, saut, glissade, plongeon, toits, trébuchement, vitesse progressive | 13 tests unitaires |
| Génération | infinie, six environnements, six évènements | 1 840 parcours franchissables avec les vitesses actuelles (6 320 km, dont 240 de 9 km), 0 échec ; 3 180 autres avant réglage |
| Obstacles | 42 modèles, aucun chevauchement | 30 000 obstacles contrôlés |
| Bonus | huit bonus et Mode Brodiro | tests et contrôle visuel |
| Progression | boutique, 10 tenues, améliorations, missions, succès, niveaux, solde quotidien | 9 tests unitaires |
| Sauvegarde | contrôle d'intégrité, copie de secours, migration, export et import | tests unitaires et Chrome |
| Robustesse | pause automatique, redimensionnement, perte du contexte graphique, hors ligne | 13 contrôles + test hors ligne |
| Affichage | 8 formats d'écran, portrait et paysage | 16 contrôles Chrome |
| Interfaces PC | 16 états d'écran, de 1280 × 720 à 3440 × 1440, zoom 50 à 200 %, plein écran, redimensionnement | 272 relevés de position + 36 contrôles de fenêtre dans Chrome ; Firefox et WebKit sur une partie |
| Navigateurs | Chrome complet ; WebKit et Firefox : démarrage, course, affichage | tests sur PC |
| Son | sortie réelle mesurée : présente, plafonnée à 0,98 curseurs au maximum | mesure Chrome, pas d'écoute |
| Classement et sauvegarde en ligne | général, semaine, distance ; deux joueurs ; coupures ; triche ; mot de passe ; reprise d'une ancienne sauvegarde | 17 tests du serveur + 22 contrôles dans Chrome, avec le serveur **imité** |
| Même score partout | course de 40 s dans Chrome, Firefox et WebKit, rejouée par le serveur | identique dans les trois |
| Mises à jour | remplacement en bloc, progression gardée | 6 contrôles Chrome |

## Reste à faire
Voir [ROADMAP.md](ROADMAP.md).
- Essais sur vrais iPhone et Android.
- Écoute du mixage par une oreille humaine : les niveaux ont été réglés par calcul.
- Équilibrage avec de vrais joueurs.
- Créer le projet Supabase, publier la fonction, renseigner les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_KEY` du dépôt, republier, puis lancer `node tests/site.mjs`.
- Retirer les fichiers de l'ancien serveur local, remplacés : `server/local.ts`, `server/run-local.mjs`, `server/supabase/`, `tests/online.mjs`, `src/network/leaderboard.ts`.

## Limites connues
- Safari réel non testé. Le moteur WebKit l'a été sur PC, sans son ni accélération graphique : le son sur iPhone reste donc à vérifier.
- Vibrations : iPhone ne les propose pas aux sites web.
- Sans mot de passe, un profil reste lié à son navigateur.
- Le rejeu des parties n'arrête pas un programme qui jouerait à la place du joueur.
- Les musiques sont calculées au chargement : sur un téléphone lent, elles peuvent commencer après quelques secondes.

## Reprendre le travail
Lire [CLAUDE.md](CLAUDE.md). Tests : `npm test`, puis `npm run test:e2e`, `node tests/offline.mjs`, `node tests/browsers.mjs`, `node tests/audio.mjs`, `node tests/perf.mjs` (le serveur `npm run preview` doit tourner).
Vidéo : `record.mjs` → `mix.mjs` → `encode.py`, dans `production/scripts`.
After Effects : passer par `production/scripts/ae_projet.sh`, qui ouvre une instance séparée. Ne jamais exécuter les scripts de Brodiro Run dans la fenêtre After Effects de l'utilisateur : elle peut contenir un autre projet.
