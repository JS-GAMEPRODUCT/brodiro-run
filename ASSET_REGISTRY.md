# Registre des assets
Tous les modèles, textures, icônes, musiques et bruitages ont été créés pour ce projet. Seules ressources tierces : polices Lilita One et Baloo 2 (licence OFL).

| Asset | Source | Script | Fichier livré |
|---|---|---|---|
| Brodiro (21 668 triangles, 36 os, 33 animations) | `production/blender/brodiro_01…03*.blend` | brodiro_model / texture / rig / clips | `models/brodiro.glb` 573 Ko |
| 42 obstacles et véhicules | `production/blender/kit_obstacles.blend` | kit_obstacles | `models/obstacles.glb` 426 Ko |
| 82 décors | `production/blender/kit_scenery.blend` | kit_scenery | `models/scenery.glb` 553 Ko |
| 30 objets (pièce, bonus, tenues) | `production/blender/kit_items.blend` | kit_items | `models/items.glb` 184 Ko |
| Textures de Brodiro (couleur, relief, ORM) | `production/textures/brodiro_*.png` | brodiro_texture | 6 WebP, 454 Ko |
| Atlas du monde 1024² | `production/textures/src/atlas.html` | atlas.sh | `textures/atlas.webp` 86 Ko |
| Logo | `production/blender/logo.blend` | logo | `ui/logo.webp` 60 Ko |
| Icônes de bonus et pièce | kit_items.blend | icons | `ui/*.webp` ≈ 45 Ko |
| Vignettes des tenues | `viewer.html?portrait=` | portraits.mjs | `ui/skin_*.webp` ≈ 80 Ko |
| Musiques (menu, course, évènement) et 32 bruitages | `src/audio/synth.ts` | synthèse à l'exécution | 0 Ko |
| Vidéo 360° | brodiro_03_rigged.blend | turntable | `production/renders/brodiro_360.mp4` |
| Animations After Effects (ouverture, éclat de record, début et fin de vidéo) | `production/after-effects/brodiro_fx.aep` | `after-effects/jsx/creer.jsx`, `ae_projet.sh` | rejouée par `src/ui/logo.ts` avec `ui/logo_parts.webp` 66 Ko |
| Vidéo de jeu (90 s) | jeu réel, pilote automatique | record, mix, encode | `production/renders/brodiro_gameplay.mp4` |
| Icônes d'interface | `src/ui/icons.ts` | SVG intégrés | – |

Les fichiers `.blend` et `.aep` ne sont jamais copiés dans le build.
