# Rapport de performances
Mesures du 30 décembre 2026, build de production, `node tests/perf.mjs`. Données brutes : [production/mesures_perf.json](production/mesures_perf.json).

> **Ce qui n'a pas été mesuré.** Aucun essai n'a eu lieu sur un iPhone ou un Android réel. Les chiffres viennent de Chrome sur un PC (i5-12400F, RTX 4060). Le bridage « ÷4 » ralentit seulement le processeur ; la puce graphique d'un téléphone n'est pas simulée. Les 60 images/s sur iPhone 14 restent donc **un objectif, pas un résultat**.

## Fluidité (écran 390 × 844, partie jouée par le pilote automatique, 6,5 s par ligne)
| Qualité | Processeur | Images/s | Médiane | 95 % | 99 % | Calcul par image | Appels de rendu | Triangles | Résolution |
|---|---|---|---|---|---|---|---|---|---|
| Basse | normal | 56,5 | 17,6 ms | 18,3 | 18,6 | 0,8 ms | 61 | 119 000 | 424 × 917 |
| Moyenne | normal | 56,4 | 17,6 ms | 18,4 | 18,7 | 1,11 ms | 79 | 182 000 | 682 × 1477 |
| Haute | normal | 56,5 | 17,6 ms | 18,2 | 18,6 | 0,99 ms | 89 | 224 000 | 780 × 1688 |
| Basse | ÷4 | 53,8 | 17,6 ms | 18,1 | 18,6 | 4,41 ms | 63 | 115 000 | 487 × 1055 |
| Moyenne | ÷4 | 52,9 | 17,6 ms | 18,4 | 18,8 | 5,34 ms | 78 | 178 000 | 682 × 1477 |
| Haute | ÷4 | 52,8 | 17,6 ms | 18,3 | 18,6 | 5,38 ms | 86 | 214 000 | 780 × 1688 |
| Basse | ÷6 | 53,6 | 17,6 ms | 18,1 | 18,6 | 7,05 ms | 58 | 108 000 | 424 × 917 |

La cadence plafonne à environ 57 images/s parce que Chrome sans fenêtre affiche à ce rythme : la médiane est identique partout. Le chiffre utile est le **temps de calcul** : il faut rester sous 16,6 ms pour tenir 60 images/s.

## Chargement jusqu'au menu, cache vide
| Connexion | Temps | Téléchargé |
|---|---|---|
| Locale | 0,4 s | 2,76 Mo |
| 4G rapide simulée (9 Mbit/s), processeur ÷4 | 3,9 s | 2,76 Mo |
| 4G lente simulée (1,6 Mbit/s), processeur ÷4 | 16,5 s | 2,76 Mo |

Objectif de 10 Mo : tenu avec une large marge. Le serveur local n'a pas compressé le code ; un hébergeur le fait, ce qui retire environ 0,6 Mo. À la première visite, l'ouverture animée dure 2,35 s et couvre une partie du chargement.

## Autres moteurs (compatibilité, pas performance)
`node tests/browsers.mjs` : le jeu démarre, se joue et s'affiche correctement dans WebKit (moteur de Safari, version PC sans accélération graphique ni son) et dans Firefox. **Ce n'est pas un essai sur iPhone.**

## Endurance
150 secondes de jeu continu (2 598 m) par le pilote automatique : mémoire JavaScript 25,2 → 25,0 Mo, géométries graphiques 148 → 151. Aucune fuite visible sur cette durée ; aucune partie de plusieurs dizaines de minutes n'a été faite.

## Ce qui est en place
- Un seul matériau et un atlas pour tout le décor, instances regroupées : 60 à 90 appels de rendu.
- Trois qualités, choisies automatiquement ; la résolution, puis la qualité, baissent si la cadence chute.
- Pause quand l'onglet est masqué, reprise après perte du contexte graphique.
- Musiques calculées au chargement : 0 Ko téléchargé, mais quelques secondes de calcul en arrière-plan.

## À mesurer sur vrais téléphones
Ouvrir le jeu avec `?debug=1`, jouer trois minutes, puis noter images/s, qualité et résolution affichées, chaleur et batterie. Refaire l'essai avec `?q=low` et `?q=high`.
