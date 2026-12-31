# Brodiro Run — consignes pour Claude Code

Endless runner 3D (Three.js + TypeScript + Vite) pour l'alliance 5LE. Répondre à l'utilisateur en **français**.

## Règles du projet (données par l'utilisateur)
- Ne modifier aucun autre projet de l'utilisateur ni les configurations globales (détails propres à ce PC : CLAUDE.local.md, non publié).
- Aucun achat, aucun compte externe, aucune publication sur Internet sans son accord explicite.
- Aucun secret administrateur dans le client. Ne désactiver aucune protection du système.
- Vérifier le projet ouvert dans Blender / After Effects avant toute modification ; ne jamais fermer un projet non sauvegardé ; travailler sur des fichiers propres à Brodiro Run.
- Ne jamais annoncer un test sur iPhone réel si c'était une simulation, ni une performance non mesurée, ni une fonction qui ne marche pas.
- Assets originaux uniquement. Style : cartoon 3D premium, militaire humoristique, couleurs vives. Pas d'emoji comme icône.
- Mettre à jour PROJECT_STATUS.md à chaque phase et faire un commit local.

## Commandes
`npm run dev` (5173) · `npm run build` · `npm run preview` (4173) · `npm test` (unitaires) · `npm run test:e2e` (Chrome, nécessite preview) · `npm run assets` (GLB et textures bruts → public/assets)

Adresses utiles : `?debug=1` (panneau technique, aussi F3) · `?q=low|medium|high` · `?auto=1` (pilote automatique) · `?seed=N` · `?start=N` (mètres) · `viewer.html` (Brodiro seul).

## Architecture
- `src/gameplay` : simulation **déterministe** à 120 Hz, sans Three.js (`body.ts` cinématique et collisions, `sim.ts` partie, `bot.ts` pilote). Ne jamais y utiliser `Math.random`, `Date` ou le DOM.
- `src/generation` : `generator.ts` (motifs autour d'une voie sûre), `validator.ts` (recherche d'un chemin avec la vraie physique). Toute modification impose de relancer `tests/generation.test.ts` sur plusieurs milliers de parcours.
- `src/config/balance.ts` : tous les paramètres d'équilibrage. `src/config/texts.ts` : textes.
- `src/progression/ops.ts` : actions du profil, communes au jeu et au serveur. Toute modification du profil passe par `App.do()` ou `applyOp`, jamais par une écriture directe : sinon le serveur l'annule.
- `src/network/cloud.ts` (file et synchronisation), `server/` (fonction Supabase, émulateur), `supabase/` (base). Lire `docs/ONLINE.md`. **Augmenter `RULES_VERSION` dès que le déroulement d'une partie change.** Pas de `Math.exp`/`Math.pow` dans la simulation : `src/core/dmath.ts`.
- `src/world` : rendu (pool d'instances, sol calculé en shader, biomes, courbure du monde dans `shared.ts`).
- `src/core/game.ts` relie simulation et rendu ; `src/core/app.ts` relie interface, son, sauvegarde.
- Les mouvements d'obstacles dépendent de la **distance** parcourue, pas du temps : c'est ce qui garantit les parcours.

## Production Blender (arrière-plan, n'ouvre pas la fenêtre de l'utilisateur)
`bash production/scripts/run_blender.sh <fichier.blend|-> production/scripts/blender/<script>.py -- ...`
Chaîne personnage : brodiro_model → brodiro_texture → brodiro_rig (+ brodiro_clips). Kits : kit_obstacles, kit_scenery, kit_items. Puis `npm run assets`.
Repère : avant = -Y dans Blender = +Z dans Three.js (vers la caméra) ; le joueur court vers -Z.

## After Effects
Ne jamais exécuter de script dans la fenêtre After Effects de l'utilisateur : elle contient souvent un autre projet. Passer par `bash production/scripts/ae_projet.sh` (instance séparée, protégée par la variable `BRODIRO_AE`), puis `aerender`.

## Interface sur ordinateur
Les règles PC sont dans un seul bloc `@media` de `src/ui/style.css` (paysage et `pointer:fine`), séparé du mobile. Placer les blocs en % de la fenêtre avec `--mg` pour les marges ; ne jamais aligner deux blocs avec des marges en `em` (chaque élément a sa propre taille de texte). Après toute modification : `node tests/interface_pc.mjs` et `node tests/fenetre_pc.mjs`.

## Vérifications avant de livrer
`npm test`, `npm run test:e2e`, puis `node tests/interface_pc.mjs`, `fenetre_pc.mjs`, `offline.mjs`, `browsers.mjs`, `audio.mjs`, `perf.mjs`. En ligne (après `npm run server:build`) : `en_ligne.mjs`, `moteurs.mjs`, `maj.mjs`, `site.mjs --local`. Avant publication : `npm run build:public`, `node tests/build.mjs`, `node tests/fumee.mjs` ; démarrage en panne : `node tests/chargement.mjs`. Après publication : `node tests/public.mjs`, puis `node tests/site.mjs` si le classement est relié. GitHub Pages doit rester sur la source « GitHub Actions ». Toujours regarder les images produites : plusieurs défauts (cadrage vidéo, caméra de chute) n'étaient visibles que là.
