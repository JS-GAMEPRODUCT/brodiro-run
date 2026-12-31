#!/bin/bash
# captures ciblées : évènement ou état forcé. events.sh sortie LxH colonnes
out=$1; W=${2%x*}; H=${2#*x}; C=${3:-6}; i=0
ev() { i=$((i+1)); (node production/scripts/shot.mjs tmp/_e$i.png $W $H "?q=medium&nofocus=1&seed=5&start=$1" "$3" "const b=window.__br;b.auto=true;b.play();const s=b.g.sim,G=s.gen;$2" > tmp/_e$i.log 2>&1) & }
EV="const T=G.t;T.obs=T.obs.filter(o=>o.s<s.b.s+20);T.coins=T.coins.filter(o=>o.s<s.b.s+20);T.evs.length=0;T.pows.length=0;T.rails.length=0;G.cur=s.b.s+22;G.nextEvent=1e9;G.lane=0;"
ev 60 "$EV G.event('trainRust');" 3.6; ev 900 "$EV G.event('trainVip');" 6.5; ev 1700 "$EV G.event('drop');" 4; ev 2500 "$EV G.event('alert');" 3.4; ev 3300 "$EV G.event('ducks');" 3; ev 4100 "$EV G.event('runaway');" 3.6
ev 120 "s.give('jetpack',G.t.pows[0]||{});" 3; ev 1720 "s.gauge=100;setTimeout(()=>s.input(5),900);" 2.6; ev 950 "s.give('shield',{});s.give('magnet',{});" 2; ev 2450 "s.give('boots',{});" 2.2; ev 140 "$EV G.roofs();" 3; ev 60 "b.auto=false;b.g.bot=null;setTimeout(()=>{b.store.p.best=1;s.score=900},300);" 6; wait
node -e "const s=require('sharp');(async()=>{const n=$i,C=$C,W=$W,H=$H;await s({create:{width:W*C,height:H*Math.ceil(n/C),channels:3,background:'#222'}}).composite([...Array(n)].map((_,k)=>({input:'tmp/_e'+(k+1)+'.png',left:(k%C)*W,top:Math.floor(k/C)*H}))).png().toFile('$out')})()"; grep -hv '^{' tmp/_e*.log | sort | uniq -c | head; rm -f tmp/_e*
