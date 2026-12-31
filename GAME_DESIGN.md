# Game design

## Intention
Partie lancée en un geste, relance immédiate, humour à chaque chute. Course infinie en arcade avec progression, collection et classement.

## Course
Valeurs réelles dans `src/config/balance.ts`.

| Paramètre | Valeur |
|---|---|
| Vitesse | 10,5 m/s au départ, tend vers 24 m/s (constante 2 100 m) |
| Changement de voie | 0,21 s → 0,16 s selon la vitesse |
| Saut | 1,72 m, 0,75 s |
| Glissade | 0,65 s |
| Mémorisation d'une commande | 0,2 s |

Collisions légèrement permissives : bords d'obstacles raccourcis, frôlement toléré, choc latéral = trébuchement ; deux chocs latéraux en 4,5 s = chute. Les tenues ne changent jamais la zone de collision.

## Langage visuel des obstacles
- **Jaune et noir, bas** : sauter. **Rouge et blanc, suspendu** : glisser dessous. **Gros volume plein** : esquiver.
- Rampe jaune : monter sur les toits (conteneurs, wagons, camions) — plus de pièces, plus de risque.
- Boue et canetons : font trébucher sans éliminer.

## Bonus (règle de cumul : un même bonus se recharge, il ne s'additionne pas ; des bonus différents se cumulent)
| Bonus | Effet | Durée | Amélioration (5 niveaux) |
|---|---|---|---|
| Aimant | attire les pièces à 8,5 m | 10 s | +1,5 s |
| Casque renforcé | absorbe un choc | jusqu'au choc | – |
| Pièces doublées | pièces ×2 | 15 s | +2 s |
| Jetpack | vol, chemin de pièces aérien, atterrissage dégagé | 7 s | +0,8 s |
| Bottes de sprint | vitesse ×1,5, invincible | 5 s | +0,7 s |
| Score ×2 | points doublés | 15 s | +2 s |
| Bouclier 5LE | invulnérable | 8 s | +1 s |
| Caisse surprise | un bonus au hasard | – | – |

**Mode Brodiro** (6 s) : jauge remplie par les pièces, les esquives de justesse et la distance. Cri, invincibilité, obstacles pulvérisés, pièces attirées, score ×2. Un obstacle trop massif (conteneur, wagon) fait bondir Brodiro sur son toit. Une seconde de protection à la sortie.

## Évènements (tous les 380 à 560 m, à partir de 420 m)
Train rouillé, Train VIP (toits couverts d'or), Parachutage, Alerte générale (+50 pièces), Invasion de canards, Conducteur absent. Récompense de survie : 250 points, +20 pièces sans choc.

## Environnements (800 m chacun, reliés par un tunnel)
Base 5LE → Gare ferroviaire → Forêt militaire → Désert → Base enneigée → Port militaire, puis boucle.

## Génération
Le chemin praticable est choisi d'abord, les obstacles ensuite. Chaque parcours dépend d'une seed. Un validateur utilisant la vraie physique cherche un trajet sans aucun choc, avec une décision au plus toutes les 0,1 s.

## Économie
Tenues : 0, 500, 1 000, 2 000, 4 000, 6 000, 8 000, 12 000, 20 000, 30 000 pièces. Améliorations : 300, 800, 1 800, 3 500, 7 000. Aucune monnaie réelle.

## Progression
XP = 0,25/m + 0,6/pièce ; niveau n → n+1 : 220 × n^1,42. 3 missions par jour, 3 par semaine, 14 succès avec titres, solde quotidien sur 7 jours (100 → 1 000).

## Score
1 point/m, 5 par pièce, 25 × combo par esquive de justesse, 20 par obstacle pulvérisé, multiplicateurs ×2 (bonus) et ×2 (Mode Brodiro).
