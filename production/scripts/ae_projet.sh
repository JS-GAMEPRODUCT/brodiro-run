#!/bin/bash
# Lance une instance d'After Effects séparée et sans fenêtre (-m -noui) : le projet éventuellement ouvert par l'utilisateur n'est jamais touché.
R="$(cd "$(dirname "$0")/../.." && pwd -W)"; rm -f "$R/tmp/ae.log"; mkdir -p "$R/tmp/ae_out"
BRODIRO_AE=1 BRODIRO_ROOT="$R" MSYS2_ARG_CONV_EXCL='*' "/c/Program Files/Adobe/Adobe After Effects 2022/Support Files/AfterFX.com" -m -noui -r "${1:-$(cygpath -w "$R/production/after-effects/jsx/creer.jsx")}"
