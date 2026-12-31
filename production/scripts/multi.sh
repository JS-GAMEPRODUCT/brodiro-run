#!/bin/bash
# multi.sh sortie LxH colonnes "requête|temps" ... : captures en parallèle assemblées en planche
out=$1; W=${2%x*}; H=${2#*x}; C=$3; shift 3; i=0; for a in "$@"; do i=$((i+1)); (node production/scripts/shot.mjs tmp/_m$i.png $W $H "${a%|*}" "${a#*|}" "$JS" > tmp/_m$i.log 2>&1) & done; wait
node -e "const s=require('sharp');(async()=>{const n=$i,C=$C,d=+(process.env.DPR??1),W=$W*d,H=$H*d;await s({create:{width:W*C,height:H*Math.ceil(n/C),channels:3,background:'#222'}}).composite([...Array(n)].map((_,k)=>({input:'tmp/_m'+(k+1)+'.png',left:(k%C)*W,top:Math.floor(k/C)*H}))).png().toFile('$out')})()"
cat tmp/_m*.log | grep -v 404 | cut -c1-260 | sort | uniq | head -${LOG:-8}; rm -f tmp/_m*
