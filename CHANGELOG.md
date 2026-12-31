# Journal des versions

## 1.0.0-rc.1 — 31 décembre 2026
Préparation de la mise en ligne. Direction artistique et gameplay inchangés.
- Classement commun : général, semaine (lundi à 0 h, heure de Paris, semaines passées consultables) et distance, avec podium, niveau, tenue et position du joueur.
- Sauvegarde en ligne : pseudo sans courriel, mot de passe facultatif pour changer d'appareil, file d'attente hors ligne, reprise des anciennes sauvegardes.
- Le serveur rejoue chaque partie et vérifie achats, missions et récompenses.
- Calculs identiques sur tous les navigateurs ; missions et semaines à l'heure de Paris.
- Correction de la publication : GitHub Pages servait le code source au lieu du jeu compilé (écran bleu, logo cassé).
- Démarrage surveillé : message clair et bouton « Réessayer » si un fichier manque, si le réseau coupe ou si la 3D est indisponible.
- Mises à jour automatiques en bloc ; version publique allégée ; vérifications GitHub Actions.

## 0.9.1 — 31 décembre 2026
Position des interfaces sur ordinateur. Aucun changement sur téléphone, ni dans le gameplay, les modèles ou le graphisme.
- Cause : les blocs étaient accrochés au bord droit par `calc(50vw - 47em)`. Comme `em` suit la taille du texte de chaque élément, la phrase et le panneau recevaient des marges différentes, et le tout se collait au bord sous 1 900 px de large.
- Menu : logo, statistiques, JOUER et boutons sur un même axe à 75 % de la largeur ; marges communes ; espaces verticaux rééquilibrés.
- Fin de partie : panneau centré dans la fenêtre, phrase et bandeau sur le même axe. Le cadre est décalé pour garder Brodiro visible à gauche, sans changer sa taille ni l'angle de vue.
- Missions, classement, succès, paramètres, pause et pseudo : centrés dans les deux sens. Vestiaire et boutique : colonne de droite, centrée verticalement.
- Notifications : elles ne couvrent plus les titres, la croix ni la phrase de fin.
- Netteté du rendu recalculée quand le zoom du navigateur change.
- Nouveaux tests : `tests/interface_pc.mjs` et `tests/fenetre_pc.mjs`.

## 0.9.0 — 30 décembre 2026
Première version complète jouable en local.
- Brodiro : modèle, textures, squelette, 33 animations, 10 tenues.
- Course : trois voies, saut, glissade, plongeon, toits praticables, chocs latéraux, vitesse progressive.
- Monde : six environnements reliés par des tunnels, 42 obstacles, 82 décors, six évènements.
- Huit bonus améliorables et Mode Brodiro.
- Menu, vestiaire, boutique, missions, succès, niveaux, solde sur 7 jours, records, paramètres.
- Trois musiques et 32 bruitages synthétisés à l'exécution.
- Trois qualités graphiques, résolution adaptative, reprise après perte du contexte graphique.
- Sauvegarde avec contrôle d'intégrité, copie de secours, migration, export et import.
- Jeu disponible hors ligne après la première visite (build de production, en HTTPS ou en local).
- Ouverture animée réglée dans After Effects et rejouée en direct par le jeu.
- Serveur de classement avec vérification par rejeu : testé en local, non déployé.

### Corrigé pendant la vérification
- Bec : pointe sombre aplatie, conforme au dessin officiel.
- Caméra de chute qui pouvait entrer dans une rampe voisine.
- Pointes sonores limitées ; volume général relevé.
- Relance hors ligne impossible à cause d'un en-tête `Vary` du serveur.
