# Direction artistique

Cartoon 3D premium, militaire humoristique, couleurs riches, formes arrondies, lumière chaude, ciel bleu.

## À éviter
Formes cubiques brutes, décors vides, gris dominants, photoréalisme, interface générique, emoji en guise d'icônes, toute ressemblance avec un jeu commercial.

## Brodiro
Tête noire à reflet vert-bleu, bec jaune vif, collerette blanche, corps brun, poitrail brun chaud, ailes brunes nuancées, queue courte, pattes palmées orange. Casque olive à étoile dorée, lunettes d'aviateur cerclées d'or, sangles de cuir, écharpe rouge flottante, petit sac militaire à écusson 5LE. Il doit être beau **de dos** : c'est ce que le joueur voit.
Expression : arrogant, vexé, attachant. Référence utilisée : description écrite et Brodiro 2D officiel (l'image jointe au cahier des charges n'est pas parvenue).

## Palette
Marine `#14264f` · encre `#0c1836` · crème `#fff6e0` · jaune `#ffc21f` · orange `#ff8a14` · rouge `#ee4b38` · vert `#74c23f` · bleu `#3f9bff` · olive `#5d7d2e`.
Chaque environnement a sa palette dans `src/world/biomes.ts`.

## Interface
Boutons épais, contour marine, reflet haut, lèvre basse, enfoncement au toucher. Titres en Lilita One, textes en Baloo 2. Icônes SVG originales à contour marine ; bonus et monnaie rendus en 3D dans Blender.

## Rendu
Un matériau partagé (atlas 1024 × couleurs de sommets avec occlusion précalculée), liseré lumineux, brouillard teinté par le soleil, courbure du monde, ciel et sol calculés en shader.
