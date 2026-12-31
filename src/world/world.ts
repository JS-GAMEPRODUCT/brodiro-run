import * as THREE from 'three';
import { BIOMES, BIOME_LEN, GEN, LANE_W, biomeAt, type BiomeId } from '../config/balance';
import type { Quality } from '../config/quality';
import type { Assets } from '../core/assets';
import { Rng } from '../core/rng';
import { obS, obX, obY, type Ob } from '../gameplay/body';
import { OB } from '../obstacles/defs';
import type { RunSim } from '../gameplay/sim';
import type { Coin, Pow } from '../generation/generator';
import { FOLIAGE, LOOKS, type BiomeLook, type Layer } from './biomes';
import { Ground, groundHeight } from './ground';
import { Pool, type Handle } from './pool';
import { U, patch } from './shared';
import { Sky } from './sky';

interface ObView { o: Ob; h: Handle; extra?: Handle; ring?: Handle; moving: boolean; landed: boolean }
interface Deco { h: Handle; s1: number }
interface Flyer { h: Handle; x: number; y: number; s: number; vx: number; vs: number; ry: number; life: number; flap: boolean }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C1 = new THREE.Color(), C2 = new THREE.Color();
const compose = (x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0, sy = s) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(s, sy, s));
const POW_MODEL: Record<string, string> = { magnet: 'pw_magnet', helmet: 'pw_helmet', double: 'pw_double', jetpack: 'pw_jetpack', boots: 'pw_boots', score: 'pw_score', shield: 'pw_shield', crate: 'pw_crate' };
const OBN = new Set(Object.keys(OB)); const DYN = new Set(['duckling', 'barrel_roll', 'gate_auto', 'crate_drop']);

/** Traduit l'état de la simulation en images : décors recyclés, obstacles, pièces, lumière et transitions d'environnement. */
export class World {
  pool: Pool; ground: Ground; sky: Sky; origin = 0; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; fog: THREE.Fog; back: THREE.Group; onDust?: (x: number, y: number, z: number) => void; onRing?: (o: Ob) => void;
  private obs = new Map<number, ObView>(); private coins = new Map<number, { c: Coin; h: Handle; near: boolean }>(); private pows = new Map<number, { c: Pow; h: Handle }>(); private deco: Deco[] = []; private cursors: number[][] = []; private overCur = 60; private tunCur = 1; private rng = new Rng(11); private railCur = 0; private railSeen = new Set<number>(); private flyers: Flyer[] = []; private nextFly = 2; private clouds: { h: Handle; x: number; y: number; z: number; v: number; s: number }[] = []; private backBiome = ''; private mats: Record<string, THREE.Material>; private flying: { h: Handle; x: number; y: number; z: number; t: number }[] = []; alarm = 0; time = 0; tunnelK = 0;
  constructor(public scene: THREE.Scene, public a: Assets, public q: Quality) {
    const atlas = a.tex.atlas; const lam = (o = {}) => new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, ...o });
    this.mats = { std: patch(lam(), { key: 'std' }), coin: patch(new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, emissive: '#d08a00', emissiveIntensity: .5 }), { spin: true, rim: .5, key: 'coin' }), pow: patch(new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, emissive: '#ffffff', emissiveMap: atlas, emissiveIntensity: .12 }), { spin: true, rim: .7, key: 'pow' }), cloud: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#c3d6e6', emissiveIntensity: .5, fog: false }), back: new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true }) }; const fol: Record<string, THREE.Material> = {};
    this.pool = new Pool(scene, a.kit, n => n in FOLIAGE ? (fol[FOLIAGE[n]] ??= patch(lam(), { sway: FOLIAGE[n], key: 'f' })) : n === 'coin' || n === 'coin_low' ? this.mats.coin : n.startsWith('pw_') ? this.mats.pow : n.startsWith('cloud') ? this.mats.cloud : this.mats.std);
    this.ground = new Ground(scene); this.sky = new Sky(scene); this.fog = new THREE.Fog('#bfe3f7', 60, 240); scene.fog = this.fog; this.hemi = new THREE.HemisphereLight('#fff', '#987', 1.4); scene.add(this.hemi); this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.position.set(-7, 14, 8); scene.add(this.sun, this.sun.target); this.back = new THREE.Group(); scene.add(this.back); this.applyQuality(q);
    const r = new Rng(3); for (let i = 0; i < 12; i++) { const k = i % 2 ? 'cloud_a' : 'cloud_b'; this.clouds.push({ h: this.pool.add(k, compose(0, 0, 0)), x: r.range(-150, 150), y: r.range(38, 78), z: -r.range(90, 330), v: r.range(.6, 1.8), s: r.range(1.6, 3.6) }); }
  }
  applyQuality(q: Quality) {
    this.q = q; const sh = this.sun.shadow; this.sun.castShadow = q.shadow > 0; if (q.shadow) { sh.mapSize.set(q.shadowSize, q.shadowSize); const c = sh.camera; c.left = -15; c.right = 15; c.top = 24; c.bottom = -13; c.near = 1; c.far = 70; c.updateProjectionMatrix(); sh.bias = -.0006; sh.normalBias = .035; sh.radius = 2.2; sh.map?.dispose(); sh.map = null; } for (const k of this.pool.kinds.values()) k.mesh.castShadow = k.cast && q.shadow > 0;
  }
  /** Envoie tous les modèles à la carte graphique pendant le chargement, pour éviter les saccades en course. */
  warm() { const hs: Handle[] = []; for (const n of this.a.kit.keys()) if (!/^(hat|face|back|chest)_/.test(n)) hs.push(this.pool.add(n, compose(0, -60, -30), OBN.has(n))); this.pool.flush(); return () => { for (const h of hs) h.kind.remove(h); this.pool.flush(); }; }
  z(s: number) { return -(s - this.origin); }
  reset(start = 0, seed = 11) {
    for (const v of this.obs.values()) this.dropOb(v); this.obs.clear(); for (const c of this.coins.values()) c.h.kind.remove(c.h); this.coins.clear(); for (const c of this.pows.values()) c.h.kind.remove(c.h); this.pows.clear(); for (const f of this.flying) f.h.kind.remove(f.h); this.flying.length = 0; for (const d of this.deco) d.h.kind.remove(d.h); this.deco.length = 0; for (const f of this.flyers) f.h.kind.remove(f.h); this.flyers.length = 0;
    this.origin = start; this.rng = new Rng(seed); this.railSeen.clear(); this.cursors = BIOMES.map(b => LOOKS[b].layers.map(() => -1)); this.overCur = Math.max(64, start + 40); this.tunCur = Math.floor(start / BIOME_LEN) + 1; this.railCur = Math.floor(start / 8) * 8 - 16; this.ground.bound = -1; this.alarm = 0;
  }
  // ---- décors
  private place(name: string, x: number, s: number, ry: number, sc = 1, cast = false, y?: number) { const h = this.pool.add(name, compose(x, y ?? groundHeight(x, s) - .02, this.z(s), ry, sc), cast && this.q.shadow > 0); const md = this.a.kit.get(name)!; this.deco.push({ h, s1: s + Math.max(md.size.x, md.size.z) * sc * .5 }); }
  private scenery(p: number) {
    const lim = p + this.q.view, start = Math.max(-14, p - 16), n0 = Math.floor(Math.max(0, start) / BIOME_LEN), n1 = Math.floor(lim / BIOME_LEN);
    for (let n = n0; n <= n1; n++) { const id = BIOMES[n % 6], bi = n % 6, look = LOOKS[id], a = n * BIOME_LEN + (n ? 4 : -14), b = (n + 1) * BIOME_LEN - 4; look.layers.forEach((l, li) => { let c = this.cursors[bi][li]; if (c < a || c > b + 400) c = Math.max(a, start); const end = Math.min(b, lim); while (c < end) c += this.spawnLayer(l, c, look); this.cursors[bi][li] = c; }); }
    const ol = Math.min(lim, p + 185); while (this.overCur < ol) { const s = this.overCur, look = LOOKS[biomeAt(s)], m = s % BIOME_LEN; if (m > 50 && m < BIOME_LEN - 50 && !this.roofNear(s)) { const k = this.rng.pick(look.over); this.place(k, 0, s, 0, 1, false, k === 'bridge_over' ? -.05 : 0); } this.overCur += this.rng.range(look.overStep[0], look.overStep[1]); }
    while (this.railCur < lim) { const s = this.railCur + 4, m = s % BIOME_LEN; if (LOOKS[biomeAt(s)].rails && m > 28 && m < BIOME_LEN - 28) for (let i = -1; i <= 1; i++) this.place('rails', i * LANE_W, s, 0, 1, false, -.075); this.railCur += 8; }
    while (this.tunCur * BIOME_LEN - 30 < lim) { const b = this.tunCur * BIOME_LEN; if (b > p - 40) { this.place('tunnel', 0, b - 25, 0, 1, false, 0); this.place('tunnel', 0, b + 25, Math.PI, 1, false, 0); for (let i = 0; i < 6; i++) this.place('tunnel_ring', 0, b - 20.5 + i * 8.2, 0, 1.03, false, -.05); } this.tunCur++; }
  }
  /** Aucun portique au-dessus d'un toit praticable : la caméra passerait au travers. */
  private roofNear(s: number) { const t = this.sim?.t; if (!t) return false; for (const o of t.obs) if (o.kind === 'plat' || o.kind === 'ramp') { const a = o.k > 0 ? o.m - 45 : o.s - o.len / 2, b = o.k > 0 ? o.m + 110 : o.s + o.len / 2; if (s > a - 9 && s < b + 12) return true; } return false; }
  private sim: RunSim | null = null;
  private spawnLayer(l: Layer, s: number, look: BiomeLook) {
    const r = this.rng, name = r.weighted(l.items), side = l.side || (r.chance(.5) ? 1 : -1), md = this.a.kit.get(name)!; const sc = l.scale ? r.range(l.scale[0], l.scale[1]) : 1; const face = l.face ?? 'any'; let ry = r.range(0, Math.PI * 2), along = Math.max(md.size.x, md.size.z), depth = along / 2; const x0 = r.range(l.x[0], l.x[1]);
    if (face === 'road') { ry = -side * (Math.PI / 2 - (md.size.x > 5 ? .32 : .55)); along = md.size.x; depth = md.box.max.z; } else if (face === 'along') { ry = Math.PI / 2 * (name === 'fence' ? 1 : 0); along = name === 'fence' ? md.size.x : md.size.z; depth = name === 'fence' ? 0 : md.size.x / 2; } else if (face === 'cam') { ry = -side * .35; along = 1; depth = 0; } else if (md.size.x < 3) depth = 0;
    const step = Math.max(r.range(l.step[0], l.step[1]) / (l.face === 'any' && !l.far ? this.q.scenery : 1), along * sc * .98); const pos = s + (along * sc) / 2; const x = side * (x0 + depth * sc); const m = (pos % BIOME_LEN), nearTun = pos > 100 && (m < 34 || m > BIOME_LEN - 34); if (l.skip && r.chance(l.skip)) return step; if (nearTun && (face !== 'any' || Math.abs(x) < 24)) return step;
    const seaSide = side < 0 ? look.sea[0] : look.sea[1]; const floats = name === 'ship' || name === 'buoy' || name === 'island' || name === 'lighthouse'; let y: number | undefined; if (seaSide && floats) y = name === 'ship' ? -2.4 : name === 'lighthouse' ? 1.2 : -1.6; else if (seaSide && groundHeight(x, pos) < -.7) return step; if (name === 'ship') ry = r.chance(.5) ? .25 + r.range(-.3, .3) : Math.PI + r.range(-.3, .3); if (l.far) ry = r.range(-.5, .5);
    this.place(name, x, pos, ry, l.far ? r.range(1.1, 1.7) : sc, Math.abs(x) < 13 && this.q.shadow > 1 && !(name in FOLIAGE && md.size.y < 1.2), y); return step;
  }
  private backdrop(id: BiomeId) {
    if (this.backBiome === id) return; this.backBiome = id; const l = LOOKS[id]; for (const c of this.back.children) (c as THREE.InstancedMesh).dispose?.(); this.back.clear(); const r = new Rng(id.length * 77); const put = (name: string, x: number, y: number, z: number, s: number) => { const m = this.a.kit.get(name)!; const mesh = new THREE.Mesh(m.geo, this.mats.back); mesh.matrixAutoUpdate = false; compose(x, y, z, r.range(-.3, .3), s); mesh.matrix.multiplyMatrices(M, m.base); mesh.frustumCulled = false; this.back.add(mesh); };
    const y = -46; for (let i = 0; i < 5; i++) { const x = -260 + i * 130 + r.range(-25, 25); if (l.sea[1] && x > 60) continue; if (l.sea[0] && x < -60) continue; put(l.mountains, x, y, -330 - r.range(0, 40), r.range(1.35, 1.95)); } if (!l.sea[0]) { put(l.mountains, -205, -20, -190, 1.25); put(l.mountains, -190, -12, -60, 1.05); } if (!l.sea[1]) { put(l.mountains, 205, -20, -200, 1.25); put(l.mountains, 190, -12, -70, 1.05); }
  }
  private look(p: number, dt: number) {
    const n = Math.max(1, Math.round((p + 0) / BIOME_LEN)), b = n * BIOME_LEN; const A = LOOKS[biomeAt(b - 5)], B = LOOKS[biomeAt(b + 5)]; const t = Math.max(0, Math.min(1, (p - (b - 14)) / 22)); const mix = (o: THREE.Color, a: string, c: string) => o.copy(C1.set(a)).lerp(C2.set(c), t); const lerp = (a: number, c: number) => a + (c - a) * t; const d = Math.abs(p - b); this.tunnelK = Math.max(0, Math.min(1, (27 - d) / 8)); const tk = this.tunnelK; const u = this.sky.u;
    mix(u.uTop.value, A.sky[0], B.sky[0]); mix(u.uMid.value, A.sky[1], B.sky[1]); mix(u.uLow.value, A.sky[2], B.sky[2]); mix(u.uSun.value, A.sun, B.sun); mix(this.fog.color, A.fog, B.fog); const vk = this.q.view / 215; this.fog.near = lerp(A.fogR[0], B.fogR[0]) * vk; this.fog.far = lerp(A.fogR[1], B.fogR[1]) * (.25 + .75 * vk); mix(this.sun.color, A.sun, B.sun); this.sun.intensity = lerp(A.sunI, B.sunI) * (1 - tk * .62) * (1 - this.alarm * .25); mix(this.hemi.color, A.amb, B.amb); mix(this.hemi.groundColor, A.gnd, B.gnd); this.hemi.intensity = lerp(A.ambI, B.ambI) * (1 - tk * .3); mix(U.uRim.value, A.rim, B.rim); mix(U.uFogSun.value, A.sun, B.sun);
    const wu = this.ground.wu; mix(wu.uWater.value, A.water, B.water); wu.uSky.value.copy(u.uLow.value); wu.uFogC.value.copy(this.fog.color); wu.uFogR.value.set(this.fog.near, this.fog.far * 1.3); if (this.alarm > 0) this.fog.color.lerp(C1.set('#d9705c'), this.alarm * .3); (this.mats.back as THREE.MeshLambertMaterial).emissive.copy(this.fog.color); (this.mats.back as THREE.MeshLambertMaterial).emissiveIntensity = .5; (this.mats.back as THREE.MeshLambertMaterial).color.copy(this.fog.color).multiplyScalar(.8); mix((this.mats.cloud as THREE.MeshLambertMaterial).color, A.cloud, B.cloud); this.backdrop(p < b - 3 ? biomeAt(b - 5) : biomeAt(b + 5)); void dt;
  }
  get lookNow() { return LOOKS[biomeAt(this.origin)]; }
  // ---- objets de jeu
  private dropOb(v: ObView) { v.h.kind.remove(v.h); if (v.extra) v.extra.kind.remove(v.extra); if (v.ring) v.ring.kind.remove(v.ring); }
  private syncOb(v: ObView, p: number, t: number) {
    const o = v.o, x = obX(o, p), y = obY(o, p), z = this.z(obS(o, p)); let ry = o.flip ? Math.PI : 0, rx = 0, rz = 0, yy = y;
    if (o.type === 'duckling') { const dir = Math.sign(o.lane - o.x0 / LANE_W) || 1; ry = dir * Math.PI / 2; const w = t * 11 + o.id; yy += Math.abs(Math.sin(w)) * .1; rz = Math.sin(w) * .12; } else if (o.type === 'barrel_roll') { const r = .42, a = obS(o, p) / r; const cy = r, dy = cy - Math.cos(a) * cy, dz = -Math.sin(a) * cy; compose(x, dy, z + dz, 0, 1, a); v.h.kind.set(v.h, M); return; }
    else if (o.k < 0 && p > o.m - o.D && !o.type.startsWith('wagon')) { yy += Math.abs(Math.sin(t * 17 + o.id)) * .035; rz = Math.sin(t * 13 + o.id) * .008; if (o.pb > o.pa) { const d = obX(o, p + 2) - x; ry = d * .16; rz += Math.sin(t * 9) * .03; } }
    if (o.drop > 0 && y > 0) { ry = Math.sin(t * 1.4 + o.id) * .3; rz = Math.sin(t * 2.1 + o.id) * .1; }
    v.h.kind.set(v.h, compose(x, yy, z, ry, 1, rx, rz));
    if (o.type === 'gate_auto' && v.extra) { const k = Math.max(0, Math.min(1, (p - (o.s - 34)) / 17)); const a = (1 - k * k * (3 - 2 * k)) * 1.35 + Math.max(0, .05 * Math.sin((p - o.s + 17) * 1.5)) * k; v.extra.kind.set(v.extra, compose(x - 1.05, 1.16, z, 0, 1, 0, a)); }
    if (o.drop > 0) { if (y > 0) { v.extra?.kind.set(v.extra, compose(x, y, z, ry, 1, 0, rz)); v.ring?.kind.set(v.ring, compose(x, .04, z, t * 1.5, .85 + .12 * Math.sin(t * 9))); } else if (!v.landed) { v.landed = true; if (v.extra) { v.extra.kind.remove(v.extra); v.extra = undefined; } if (v.ring) { v.ring.kind.remove(v.ring); v.ring = undefined; } this.onDust?.(x, .1, z); this.onRing?.(o); } }
  }
  /** Fait converger une pièce attirée vers le joueur. */
  attract(c: Coin) { const e = this.coins.get(c.id); if (!e) return; const p = this.origin; void p; const im = e.h.kind.mesh.instanceMatrix.array as Float32Array, i = e.h.i * 16; this.flying.push({ h: e.h, x: im[i + 12], y: im[i + 13], z: im[i + 14], t: 0 }); this.coins.delete(c.id); }
  coinPos(c: Coin, p: number, out: THREE.Vector3) { const s = c.k ? c.s + c.k * Math.max(-c.D, Math.min(90, p - c.m)) : c.s; return out.set(c.x, c.y, this.z(s)); }
  update(sim: RunSim | null, p: number, px: number, py: number, dt: number) {
    this.time += dt; this.sim = sim; const t = this.time; U.uTime.value = t; if (p - this.origin > 400) { const d = Math.floor((p - this.origin) / 200) * 200; this.origin += d; this.pool.shift(d); this.onShift?.(d); } const pz = this.z(p);
    this.scenery(p); this.ground.update(p, this.origin); this.look(p, dt); this.sky.u.uTime.value = t; this.sky.u.uAlarmS.value = this.alarm * (.6 + .4 * Math.sin(t * 7)); U.uAlarm.value = this.alarm * Math.max(0, Math.sin(t * 7));
    this.back.position.set(px * .4, 0, pz); this.sun.position.set(px * .5 - 8, 16, pz + 7); this.sun.target.position.set(px * .5, 0, pz - 4); this.sun.target.updateMatrixWorld();
    for (let i = this.deco.length - 1; i >= 0; i--) if (this.deco[i].s1 < p - 9) { const h = this.deco[i].h; h.kind.remove(h); this.deco[i] = this.deco[this.deco.length - 1]; this.deco.pop(); }
    for (const c of this.clouds) { c.x += c.v * dt; if (c.x > 190) c.x = -190; c.h.kind.set(c.h, compose(c.x, c.y, pz + c.z, .3, c.s)); }
    this.nextFly -= dt; if (this.nextFly < 0) { this.nextFly = 3.5 + Math.random() * 5; this.spawnFlyer(p); } for (let i = this.flyers.length - 1; i >= 0; i--) { const f = this.flyers[i]; f.x += f.vx * dt; f.s += f.vs * dt; f.life -= dt; if (f.life < 0) { f.h.kind.remove(f.h); this.flyers.splice(i, 1); continue; } f.h.kind.set(f.h, compose(f.x, f.y + (f.flap ? Math.sin(t * 2 + i) * .5 : 0), this.z(f.s), f.ry, f.flap ? 1.2 : 1.1, 0, f.flap ? 0 : -.12, f.flap ? 1.2 + Math.sin(t * 13 + i * 2) * 2.2 : 1.1)); }
    if (sim) this.syncSim(sim, p, t); for (let i = this.flying.length - 1; i >= 0; i--) { const f = this.flying[i]; f.t += dt / .2; if (f.t >= 1) { f.h.kind.remove(f.h); this.flying.splice(i, 1); continue; } const k = f.t * f.t, s = 1 - k * .5; f.h.kind.set(f.h, compose(f.x + (px - f.x) * k, f.y + (py + .8 - f.y) * k + Math.sin(f.t * 3.14) * .5, f.z + (pz - f.z) * k, 0, s)); }
    this.pool.flush();
  }
  onShift?: (d: number) => void;
  private spawnFlyer(p: number) { const r = Math.random(), side = Math.random() < .5 ? -1 : 1, look = LOOKS[biomeAt(p)]; if (r < .6) { const n = 3 + Math.floor(Math.random() * 4), y = 11 + Math.random() * 9; for (let i = 0; i < n; i++) this.flyers.push({ h: this.pool.add('bird', compose(0, -50, 0)), x: side * (34 + i * 2.2), y: y + (i % 3), s: p + 70 + i * 2.6, vx: -side * 6, vs: 7, ry: side * -1.1, life: 13, flap: true }); } else if (look !== LOOKS.forest) this.flyers.push({ h: this.pool.add('plane', compose(0, -50, 0)), x: side * 120, y: 34 + Math.random() * 16, s: p + 150, vx: -side * 34, vs: 6, ry: -side * Math.PI / 2 + Math.PI * 0, life: 8, flap: false }); }
  private syncSim(sim: RunSim, p: number, t: number) {
    const tr = sim.t, lim = p + this.q.view; for (const o of tr.obs) { if (o.gone || this.obs.has(o.id)) continue; const os = obS(o, p); if (os > lim || os < p - 14) continue; const v: ObView = { o, h: this.pool.add(o.type, compose(0, -99, 0), true), moving: o.k !== 0 || o.pb > o.pa || o.drop > 0 || DYN.has(o.type), landed: false }; if (o.type === 'gate_auto') v.extra = this.pool.add('gate_arm', compose(0, -99, 0), true); if (o.drop > 0 && obY(o, p) > 0) { v.extra = this.pool.add('chute', compose(0, -99, 0), true); v.ring = this.pool.add('ring_marker', compose(0, -99, 0)); } this.obs.set(o.id, v); this.syncOb(v, p, t); }
    for (const [id, v] of this.obs) { const os = obS(v.o, p); if (v.o.gone || os + v.o.len / 2 < p - 9) { this.dropOb(v); this.obs.delete(id); continue; } if (v.moving) this.syncOb(v, p, t); }
    for (const c of tr.coins) { if (c.taken || this.coins.has(c.id)) continue; this.coinPos(c, p, P); const d = -P.z + this.z(p); if (d > this.q.view * .72 || d < -8) continue; const h = this.pool.add('coin_low', compose(P.x, P.y, P.z)); this.coins.set(c.id, { c, h, near: false }); }
    const lod = this.q.coinLod; for (const [id, e] of this.coins) { const c = e.c; if (c.taken) { e.h.kind.remove(e.h); this.coins.delete(id); continue; } const s = c.k ? c.s + c.k * Math.max(-c.D, Math.min(90, p - c.m)) : c.s; if (s < p - 8) { e.h.kind.remove(e.h); this.coins.delete(id); continue; } if (!e.near && s - p < lod) { e.h.kind.remove(e.h); e.h = this.pool.add('coin', compose(c.x, c.y, this.z(s))); e.near = true; } else if (c.k) e.h.kind.set(e.h, compose(c.x, c.y, this.z(s))); }
    for (const c of tr.pows) { if (c.taken || this.pows.has(c.id) || c.s > lim || c.s < p - 8) continue; this.pows.set(c.id, { c, h: this.pool.add(POW_MODEL[c.type], compose(c.x, c.y - .45, this.z(c.s), 0, 1.25)) }); }
    for (const [id, e] of this.pows) { const c = e.c, s = c.k ? c.s + c.k * Math.max(-c.D, Math.min(90, p - c.m)) : c.s; if (c.taken || s < p - 8) { e.h.kind.remove(e.h); this.pows.delete(id); continue; } if (c.k) e.h.kind.set(e.h, compose(c.x, c.y - .45, this.z(s), 0, 1.25)); }
    for (const r of tr.rails) { if (this.railSeen.has(r.id) || r.s0 > lim) continue; this.railSeen.add(r.id); for (let s = r.s0; s < r.s1; s += 8) { if (LOOKS[biomeAt(s)].rails) continue; this.place('rails', r.lane * LANE_W, s + 4, 0, 1, false, -.1); } }
  }
  /** Retire pièces et bonus proches de la caméra au moment de la chute. */
  clearNear(a: number, b: number) { for (const [id, e] of this.coins) if (e.c.s > a && e.c.s < b || e.c.k) { e.h.kind.remove(e.h); this.coins.delete(id); e.c.taken = true; } }
  /** Liste des bonus visibles, pour les halos. */
  *visiblePows() { for (const e of this.pows.values()) yield e; }
  get counts() { return { obstacles: this.obs.size, pieces: this.coins.size, decors: this.deco.length, instances: this.pool.instances }; }
}
export const TUNNEL = GEN.tunnel;
