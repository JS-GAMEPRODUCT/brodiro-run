#!/bin/bash
# usage: ./run_blender.sh fichier.blend|- script.py [args...]   (Blender en arriere-plan, processus independant)
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; f="$1"; s="$2"; shift 2
if [ "$f" = "-" ]; then "$B" -b --factory-startup --python-exit-code 1 -P "$s" -- "$@" 2>&1; else "$B" -b "$f" --python-exit-code 1 -P "$s" -- "$@" 2>&1; fi | grep -vE "^$|QuadriFlow|HIPEW|Blender quit|hash 6dba|^Fra:|Removed|Saved as|Saved:|Read blend|Time:"
