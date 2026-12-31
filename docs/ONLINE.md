# Classement et sauvegarde en ligne

État au 31 décembre 2026 : écrit et testé sur PC avec un serveur imité (vraie base PostgreSQL, vraies règles d'accès, vraie fonction). Voir [PROJECT_STATUS.md](../PROJECT_STATUS.md) pour l'état de la mise en ligne.

## Principe
Le jeu applique chaque action tout de suite, la garde dans une file sur l'appareil, puis l'envoie. Le serveur refait le calcul avec les mêmes règles et renvoie le profil qui fait foi. Le navigateur ne peut rien écrire lui-même dans la base.

| Fichier | Rôle |
|---|---|
| `src/progression/ops.ts` | actions du joueur, règles communes au jeu et au serveur |
| `src/network/cloud.ts` | file d'attente, connexion anonyme, reprise après coupure |
| `server/api.ts`, `verify.ts`, `names.ts` | fonction serveur : rejeu des parties, achats, récompenses, pseudos, mots de passe |
| `supabase/migrations/` | tables, droits d'accès, fonctions de la base |
| `server/emulateur.mjs` | Supabase imité sur ce PC, pour les tests |

## Classements
- **Général** : meilleur score de chaque joueur. **Distance** : plus longue course. **Semaine** : nouvelle période le lundi à 0 h 00, heure de Paris ; les semaines passées restent consultables avec les flèches.
- 100 premiers, une ligne par joueur, plus la ligne du joueur s'il est au-delà.
- Une course est classée si son parcours a été tiré par le serveur. Le jeu en garde trois d'avance : une coupure passagère ne fait rien perdre. Après trois courses sans réseau, les suivantes comptent pour la progression seulement.

## Sauvegarde
- Pseudo sans courriel. Un pseudo déjà pris reçoit un numéro.
- « Protéger mon profil » (Paramètres) ajoute un mot de passe ; « Récupérer un profil » le retrouve sur un autre appareil. Sans mot de passe, le profil reste lié au navigateur.
- Une ancienne sauvegarde locale est reprise une seule fois par profil, avec des montants plafonnés. Ses records restent personnels.
- « Effacer » supprime le profil en ligne et ses scores.

## Protection contre la triche
Le serveur rejoue chaque partie à partir des commandes et recalcule score, distance et pièces. Il refuse un score inventé, un parcours choisi, une partie plus longue que le temps écoulé, une amélioration non achetée et un double envoi.

**Ce que cela n'empêche pas** : un programme qui joue à la place d'un humain, ou un jeu modifié pour se dérouler au ralenti. Ces parties sont valides pour le serveur. Le recours est de retirer le joueur à la main (ci-dessous).

## Entretien (tableau de bord Supabase, « SQL Editor »)
```sql
-- Retirer un joueur du classement (remettre false pour l'y rendre)
update public.players set banned = true where name = 'Pseudo';
-- Corriger un pseudo gênant
update public.players set name = 'Recrue 77', name_key = public.bd_cle('Recrue 77') where name = 'Pseudo';
-- Parties refusées récemment : utile pour repérer une triche ou un bogue
select p.name, r.why, r.detail, r.created_at from public.rejects r join public.players p on p.id = r.player_id order by r.id desc limit 50;
-- Copie de secours : exporter chaque table en CSV depuis « Table Editor » (l'offre gratuite n'a pas de sauvegarde automatique)
```
Mot de passe oublié : aucun courriel ne peut partir. Vérifier l'identité du joueur dans l'alliance, puis changer son mot de passe dans Authentication → Users (l'identifiant se trouve dans la table `players`).

## Changer les règles du jeu
Toute modification de la vitesse, des parcours, des bonus ou des points change le résultat d'une partie rejouée. Il faut alors :
1. augmenter `RULES_VERSION` dans `src/progression/ops.ts` ;
2. publier la fonction : `npm run server:deploy` ;
3. publier le jeu juste après.

Une nouvelle tenue ou un changement de prix demande seulement les étapes 2 et 3.

## Limites de l'offre gratuite Supabase
Lues le 31 décembre 2026 : 500 Mo de base, 5 Go de trafic par mois, 50 000 joueurs actifs par mois, 500 000 appels de fonction par mois, deux projets actifs, pas de sauvegarde automatique, mise en pause après une semaine sans activité. Sources : [tarifs](https://supabase.com/pricing), [facturation](https://supabase.com/docs/guides/platform/billing-on-supabase). Un dépassement restreint le service, il n'est pas facturé sur cette offre. Si le serveur s'arrête, le jeu continue et garde les scores à envoyer.

## Développement local
`npm run server:local`, copier `.env.example` en `.env.local`, puis `npm run dev`.
