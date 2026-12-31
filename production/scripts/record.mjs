/** Vidéo du vrai jeu : chaque séquence tourne dans Chrome avec une horloge virtuelle (images régulières), le pilote automatique joue, puis le son du jeu est remixé au même instant.
 *  node record.mjs dossier [fps] [séquence,séquence] ; ensuite encode.py assemble le MP4 dans Blender. */
import { chromium } from 'playwright'; import fs from 'node:fs';
const OUT = process.argv[2] ?? 'tmp/rec', FPS = +(process.argv[3] ?? 60), only = process.argv[4]?.split(','); const base = process.env.URL ?? 'http://localhost:4173/'; const W = 432, H = 768, DPR = 2; const PAR = +(process.env.PAR ?? 4);
const EV = "const T=s.gen.t,G=s.gen;T.obs=T.obs.filter(o=>o.s<s.b.s+20);T.coins=T.coins.filter(o=>o.s<s.b.s+20);T.evs.length=0;T.pows.length=0;T.rails.length=0;G.cur=s.b.s+22;G.nextEvent=1e9;G.lane=0;";
const go = "b.auto=true;b.play();const s=b.g.sim;"; const A = (t, a, v = '') => [t, `b.act('${a}','${v}',document.body)`];
const PROFILE = "const p=b.store.p;p.name='Turbo Plume';p.title='Terreur des quais';p.coins=5230;p.xp=2600;p.best=18450;p.bestDist=3120;p.games=14;p.tuto=9;p.skins.push('recrue','pilote');p.login.claimed=true;p.daily.list[0].prog=p.daily.list[0].goal;p.daily.list[1].prog=p.daily.list[1].goal*.4;b.home();";
export const SEQ = [
  { n: 'menu', d: 7.5, start: 0, seed: 21, js: PROFILE, at: [A(2.4, 'skins'), A(3.5, 'sel', 'pirate'), A(4.3, 'sel', 'dore'), A(5.3, 'back'), A(6.3, 'missions')] },
  { n: 'base', d: 13, start: 0, seed: 21, js: "b.auto=true;b.play();" },
  { n: 'train', d: 9, start: 900, seed: 5, js: go + EV + "G.event('trainVip');" },
  { n: 'foret', d: 8, start: 1840, seed: 33, js: go },
  { n: 'mode', d: 8.5, start: 2560, seed: 8, js: go + "s.gauge=88;" },
  { n: 'canards', d: 7, start: 2960, seed: 5, js: go + EV + "G.event('ducks');" },
  { n: 'neige', d: 8, start: 3400, seed: 12, js: go },
  { n: 'jetpack', d: 8, start: 4120, seed: 4, js: go + "s.give('jetpack',G0.t.pows[0]||{});" },
  { n: 'port', d: 7, start: 4420, seed: 17, js: go },
  { n: 'chute', d: 9, start: 1240, seed: 9, js: go + "s.score=21300;s.stats.coins=184;", at: [[1.6, 'b.g.bot=null']] },
];
const clock = `(()=>{let T=0,on=false,id=1e6;const rn=performance.now.bind(performance),rd=Date.now.bind(Date),ra=window.requestAnimationFrame.bind(window),st=window.setTimeout.bind(window),ct=window.clearTimeout.bind(window);let q=[],tm=[],t0=0,d0=0;const an=new WeakSet();
performance.now=()=>on?t0+T:rn();Date.now=()=>on?d0+T:rd();window.requestAnimationFrame=f=>{if(on){q.push(f);return ++id}return ra(t=>{if(on)q.push(f);else f(t)})};window.setTimeout=(f,ms=0,...a)=>{if(on&&typeof f==='function'){tm.push({id:++id,at:T+ms,f:()=>f(...a)});return id}return st(f,ms,...a)};window.clearTimeout=i=>{const k=tm.findIndex(x=>x.id===i);if(k>=0)tm.splice(k,1);else ct(i)};
window.__virt=()=>{t0=rn();d0=rd();on=true};window.__T=()=>T;window.__step=ms=>{T+=ms;for(;;){tm.sort((a,b)=>a.at-b.at);if(!tm.length||tm[0].at>T)break;tm.shift().f()}const l=q;q=[];for(const f of l)f(t0+T);for(const a of document.getAnimations()){const e=a.effect?.getComputedTiming().endTime;if(!an.has(a)){an.add(a);a.pause();a.currentTime=0}else{const c=(+a.currentTime||0)+ms;if(Number.isFinite(+e)&&c>=e)a.finish();else a.currentTime=c}}}})()`;
if (process.argv[1].endsWith('record.mjs')) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }); const list = SEQ.filter(s => !only || only.includes(s.n)); const t00 = Date.now();
  const one = async s => {
    const dir = `${OUT}/${s.n}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const c = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR }); const p = await c.newPage(); p.on('pageerror', e => console.log(s.n, 'ERREUR', e.message)); await p.addInitScript(clock);
    await p.goto(`${base}?q=high&debug=1&nosw=1&nofocus=1&dpr=${DPR}&seed=${s.seed}${s.start ? '&start=' + s.start : ''}`); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); await p.waitForTimeout(900);
    await p.evaluate(js => { const b = window.__br; const L = window.__log = []; const last = {}; b.audio.play = (n, o = {}) => { const t = window.__T() / 1000; if (t - (last[n] ?? -9) < (o.gap ?? .03)) return; last[n] = t; L.push({ t, n, v: o.v ?? 1, r: o.rate ?? 1, b: o.bus ?? 'sfx', p: o.pan ?? 0 }); }; let cur = ''; b.audio.music = async k => { if (k !== cur) { cur = k; L.push({ t: window.__T() / 1000, m: k }); } }; b.audio.setRate = r => { }; b.audio.lower = v => { L.push({ t: window.__T() / 1000, duck: v }); }; b.dbg.toggle(false); if (b.store.p.tuto < 9) b.store.p.tuto = 9; window.__virt(); (0, eval)(`(()=>{const b=window.__br;const G0={t:{pows:[]}};${js}})()`); }, s.js);
    const N = Math.round(s.d * FPS); const at = (s.at ?? []).slice(); for (let i = 0; i < N; i++) { while (at.length && at[0][0] * FPS <= i) await p.evaluate(j => (0, eval)(`(()=>{const b=window.__br;${j}})()`), at.shift()[1]); await p.evaluate(ms => window.__step(ms), 1000 / FPS); await p.screenshot({ path: `${dir}/${String(i + 1).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 }); }
    fs.writeFileSync(`${OUT}/${s.n}.json`, JSON.stringify(await p.evaluate(() => window.__log))); console.log(s.n, N, 'images', ((Date.now() - t00) / 1000).toFixed(0) + ' s', 'état', await p.evaluate(() => window.__br.g.state + ' ' + window.__br.g.ps.toFixed(0) + ' m')); await c.close();
  };
  const jobs = list.slice(); await Promise.all(Array.from({ length: PAR }, async () => { while (jobs.length) await one(jobs.shift()); })); await browser.close();
}
