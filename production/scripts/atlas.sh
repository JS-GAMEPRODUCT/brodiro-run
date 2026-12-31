#!/bin/bash
# atlas.json + atlas.html -> production/textures/atlas.png
cd "$(dirname "$0")/../.."; mkdir -p tmp
node -e "const f=require('fs');const a=JSON.parse(f.readFileSync('production/textures/src/atlas.json'));f.writeFileSync('production/textures/src/_atlas.html',f.readFileSync('production/textures/src/atlas.html','utf8').replace('/*ATLAS*/null',JSON.stringify(a.r)))"
node production/scripts/render_html.mjs production/textures/src/_atlas.html production/textures/atlas.png 1024 1024; rm production/textures/src/_atlas.html
