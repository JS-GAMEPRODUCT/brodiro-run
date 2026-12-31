import * as THREE from 'three';
import { BIOME_LEN, DT, baseSpeed, biomeAt } from '../config/balance';
import { QUALITY, type QualityId } from '../config/quality';
import { Brodiro } from '../player/brodiro';
import { skinById, type Skin } from '../player/skins';
import { Bot } from '../gameplay/bot';
import { RunSim, type SimConfig, type SimEvent } from '../gameplay/sim';
import { obS, obX, type ActId } from '../gameplay/body';
import { World } from '../world/world';
import { LOOKS } from '../world/biomes';
import { CameraRig } from '../camera/rig';
import { Fx } from '../effects/fx';
import type { Assets } from './assets';
import { Engine } from './engine';

export type State = 'menu' | 'run' | 'paused' | 'countdown' | 'over';
const V = new THREE.Vector3(), V2 = new THREE.Vector3(); const IDLES = ['idle_look', 'idle_helmet', 'idle_flap', 'idle_turn', 'idle_silly']; const DEFEATS = ['def_dizzy', 'def_beak', 'def_pretend', 'def_stare'];
const DUSTS: Record<string, string[]> = { base: ['#f1ece0', '#d9d0bd'], rail: ['#d9c9ae', '#bba98a'], forest: ['#cfae7c', '#a98a58'], desert: ['#f2d79c', '#dcb671'], snow: ['#ffffff', '#e4eefb'], port: ['#e6eaee', '#c8d0d6'] };
/** Assemble simulation, monde, personnage, caméra et effets. L'interface et le son s'abonnent aux évènements. */
/** Décor du menu choisi pour sa composition : rien ne doit pousser derrière la tête de Brodiro. */
const MENU_SEED = 14;
export class Game {
  world: World; bro: Brodiro; rig: CameraRig; fx: Fx; sim: RunSim; state: State = 'menu'; skin: Skin = skinById('classic'); bot: Bot | null = null; acc = 0; ps = 0; px = 0; py = 0; onEvent?: (e: SimEvent) => void; onOver?: () => void; onStep?: (clip: string) => void; onBiome?: (id: string, name: string) => void; startAt = 0; private stepT = 0; private idleT = 3; private overT = 0; private overShown = false; private biome = ''; private deathS = 0; private vx = 0; private lx = 0; private slow = 1; menuAnim = true; spin: number | null = null; defeat = ''; time = 0; private alarmOn = false;
  constructor(public e: Engine, a: Assets) {
    this.world = new World(e.scene, a, e.q); this.fx = new Fx(e.scene, e.q, this.world.pool); this.bro = new Brodiro(a); this.bro.setEnv(e.env, e.q.normalMap); e.scene.add(this.bro.root); this.rig = new CameraRig(e.cam); this.sim = new RunSim({ seed: 1 }); this.world.onShift = d => { this.rig.shift(d); this.fx.shift(d); }; this.world.onDust = (x, y, z) => { this.fx.land(x, y, z, 1.4, DUSTS[this.biome] ?? DUSTS.base); this.rig.kick(.16); }; e.tick = dt => this.update(dt); this.toMenu();
  }
  setQuality(id: QualityId) { const q = QUALITY[id]; this.e.apply(q); this.world.applyQuality(q); this.fx.setQuality(q); this.bro.setEnv(this.e.env, q.normalMap); }
  setSkin(id: string) { this.skin = skinById(id); this.bro.setSkin(this.skin); }
  toMenu() { this.state = 'menu'; this.sim = new RunSim({ seed: 20 }); this.sim.gen.t.obs = []; this.sim.gen.t.coins = []; this.sim.gen.t.pows = []; this.world.reset(0, MENU_SEED); this.fx.clear(); this.ps = this.px = this.py = 0; this.acc = 0; this.bro.setJet(false); this.bro.model.rotation.y = 0; this.bro.scene('idle', .1); this.idleT = 3; this.rig.set('menu'); this.rig.introT = 0; this.bro.model.position.set(0, 0, 0); this.bro.flash('#fff', 0); this.vx = 0; }
  start(cfg: SimConfig, auto = false) { this.sim = new RunSim(cfg); this.bot = auto ? new Bot(this.sim) : null; if (this.startAt) this.skip(this.startAt); this.world.reset(this.sim.b.s); this.fx.clear(); this.state = 'run'; this.acc = 0; this.ps = this.sim.b.s; this.px = this.py = 0; this.lx = 0; this.vx = 0; this.bro.setJet(false); this.bro.model.rotation.y = Math.PI; this.bro.model.position.set(0, 0, 0); this.bro.release(); this.bro.play('run_slow', .12); this.rig.set('run'); this.rig.introT = 0; this.overShown = false; this.slow = 1; this.alarmOn = false; this.bro.flash('#fff', 0); }
  /** Avance rapide (tests et captures) : commence la partie à une distance donnée. */
  private skip(s: number) { const m = this.sim; m.gen.ensure(s + 230); const t = m.gen.t; t.obs = t.obs.filter(o => o.s - o.len / 2 > s + 25 && (o.k >= 0 || o.m > s + 25) && (o.k <= 0 || o.m > s + 30)); t.coins = t.coins.filter(c => c.s > s + 4); t.pows = t.pows.filter(c => c.s > s + 4); t.evs = t.evs.filter(e => e.s0 > s); m.b.s = s; m.speed = baseSpeed(s); }
  act(a: ActId) { if (this.state === 'run') this.sim.input(a); }
  pause() { if (this.state === 'run' || this.state === 'countdown') this.state = 'paused'; } resume() { if (this.state === 'paused' || this.state === 'countdown') this.state = 'run'; this.acc = 0; }
  private handle(ev: SimEvent) {
    const s = this.sim, fx = this.fx, x = this.px, y = this.py, z = this.world.z(this.ps), v = s.speed, d = DUSTS[this.biome] ?? DUSTS.base;
    switch (ev.t) {
      case 'jump': fx.dust(x, s.b.ground, z, 5, d); break; case 'land': { const k = Math.min(1.5, ev.v / 9); fx.land(x, s.b.ground, z, k, d); if (k > .9) this.rig.kick(.1 * k); break; } case 'slide': fx.dust(x, y, z, 6, d, 1.2); break; case 'roll': this.bro.roll(); this.rig.kick(.16); break;
      case 'lane': this.bro.shiftLane(ev.d); break; case 'coin': { if (ev.mag) this.world.attract(ev.c); else { this.world.coinPos(ev.c, this.ps, V); fx.coin(V.x, V.y, V.z, v * .8); } break; } case 'pow': { const cols: Record<string, string> = { magnet: '#ff5a5a', helmet: '#a8d15a', double: '#ffd23c', jetpack: '#ff9a3c', boots: '#ff6a4c', score: '#ffe27a', shield: '#5db4ff' }; fx.pick(x, y + .8, z, v * .85, cols[ev.p]); this.bro.flash(cols[ev.p], 1); this.flashT = .25; if (ev.p === 'jetpack') this.bro.setJet(true); break; }
      case 'jetEnd': this.bro.setJet(false); break; case 'near': fx.near(x, y, z, v); break; case 'bump': case 'soft': this.bro.stumble(); fx.sparks(x + (ev.t === 'bump' ? Math.sign(ev.o.lane * 2.2 - x) * .5 : 0), y, z, ev.t === 'bump' ? -Math.sign(ev.o.lane * 2.2 - x) : 0); this.rig.kick(.5); break;
      case 'smash': { const o = ev.o; const wood = /crate|log|barrier|duck/.test(o.type); fx.smash(ev.x, 0, z - 1, v, wood); if (o.kind !== 'soft') fx.debrisOf(o.type, ev.x, 0, z - 1.2, v); this.rig.kick(.42); break; } case 'saved': fx.smash(x, y, z - .8, v * .5); fx.pick(x, y + 1.2, z, v * .5, ev.by === 'helmet' ? '#a8d15a' : '#5db4ff'); this.rig.kick(.8); this.bro.stumble(); this.slow = .25; break;
      case 'mode': fx.mode(x, y, z, v * .8); this.rig.kick(.7); this.bro.play('squawk', .05, { once: true, lock: .42, ts: 1.7, restart: true }); this.slow = .3; break; case 'evStart': if (ev.e.id === 'alert') this.alarmOn = true; break; case 'evEnd': if (ev.e.id === 'alert') this.alarmOn = false; if (ev.bonus) fx.confetti(x, y + 3, z - 6, 26); break;
      case 'crash': this.die(); break;
    }
    this.onEvent?.(ev);
  }
  private flashT = 0;
  private die() { this.state = 'over'; this.overT = 0; this.overShown = false; this.deathS = this.ps; this.fx.crash(this.px, this.py, this.world.z(this.ps) - .4); this.rig.set('over'); this.rig.kick(1); this.world.clearNear(this.ps - 8, this.ps + 7); this.rig.side = this.overSide(); this.slow = .22; this.bro.setJet(false); this.bro.scene('hit', .05, true); this.defeat = DEFEATS[Math.floor(Math.random() * DEFEATS.length)]; this.alarmOn = false; }
  celebrate() { const z = this.world.z(this.ps); this.bro.scene('record_dance', .25); this.fx.confetti(this.px, 3.2, z + 1, 70); }
  update(rdt: number) {
    this.slow += (1 - this.slow) * Math.min(1, rdt * (this.state === 'over' ? 2.6 : 5)); const dt = this.state === 'paused' || this.state === 'countdown' ? 0 : rdt * this.slow; this.time += rdt; const s = this.sim, b = s.b;
    if (this.state === 'run') { this.acc = Math.min(.12, this.acc + dt); while (this.acc >= DT && !s.over) { this.bot?.update(); this.oS = b.s; this.oX = b.x; this.oY = b.y; s.step(); this.acc -= DT; } const f = s.over ? 1 : this.acc / DT; this.ps = this.oS + (b.s - this.oS) * f; this.px = this.oX + (b.x - this.oX) * f; this.py = this.oY + (b.y - this.oY) * f; for (const ev of s.drain()) this.handle(ev); }
    else if (this.state === 'over') { this.overT += rdt; const k = Math.max(0, Math.min(1, (this.overT - .75) / .55)), e = k * k * (3 - 2 * k), th = Math.PI - e * (Math.PI - this.rig.side * .55), off = this.defeat === 'def_beak' ? 0 : .92; this.bro.model.rotation.y = th; this.bro.model.position.set(Math.sin(th) * off, 0, off + Math.cos(th) * off); const gy = b.ground; this.py += (gy - this.py) * Math.min(1, dt * 9); if (!this.overShown && this.overT > 1.25) { this.overShown = true; this.bro.scene(this.defeat, .2, this.defeat === 'def_beak' || this.defeat === 'def_stare' || this.defeat === 'def_pretend'); this.onOver?.(); } }
    else if (this.state === 'menu' && this.menuAnim) { this.idleT -= dt; if (this.idleT <= 0) { if (this.bro.cur === 'idle') { const n = IDLES[Math.floor(Math.random() * IDLES.length)]; this.bro.scene(n, .25, true); this.idleT = this.bro.actions.get(n)!.getClip().duration - .2; } else { this.bro.scene('idle', .25); this.idleT = 2.5 + Math.random() * 3; } } }
    if (this.state === 'menu') { const r = this.bro.model.rotation, t = this.spin ?? 0; let d = (t - r.y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; r.y += d * Math.min(1, rdt * (this.spin === null ? 6 : 14)); }
    const z = this.world.z(this.ps), rvx = dt > 0 ? (this.px - this.lx) / dt : 0; this.lx = this.px; this.vx += (rvx - this.vx) * Math.min(1, rdt * 22); if (this.state !== 'run') this.vx *= .8; const run = this.state === 'run'; const mode = s.modeT > 0 && run, boost = s.power.boots > 0 && run;
    this.bro.root.position.set(this.px, this.py, z); this.bro.update(dt, { speed: s.speed, y: this.py, vy: run ? b.vy : 0, air: b.air, slide: b.slide > 0, fly: b.fly, mode, boost, vx: this.vx, running: run });
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.bro.flash('#fff', 0); } if (mode) this.bro.flash('#ffc21f', .35 + .25 * Math.sin(this.time * 14)); else if (s.grace > 0 && run) this.bro.flash('#ffffff', Math.sin(this.time * 30) > 0 ? .7 : 0); else if (this.flashT <= 0) this.bro.flash('#fff', 0);
    if (run && !b.air && !b.fly && b.slide <= 0) { this.stepT -= dt * s.speed; if (this.stepT <= 0) { this.stepT = 2.9; this.fx.dust(this.px + (Math.random() - .5) * .3, this.py, z + .2, 1, DUSTS[this.biome], .75); this.onStep?.(this.biome); } } else if (run && b.slide > 0 && !b.air) { this.stepT -= dt * s.speed; if (this.stepT <= 0) { this.stepT = .9; this.fx.dust(this.px, this.py, z + .1, 1, DUSTS[this.biome], .9); } }
    this.world.alarm += ((this.alarmOn ? 1 : 0) - this.world.alarm) * Math.min(1, dt * 3); this.world.update(run || this.state === 'over' || this.state === 'paused' || this.state === 'countdown' ? s : null, this.ps, this.px, this.py, dt);
    const bi = biomeAt(this.ps); if (bi !== this.biome) { const first = !this.biome; this.biome = bi; this.fx.setWeather(LOOKS[bi].weather); if (!first && run) this.onBiome?.(bi, LOOKS[bi].name); } const nz = this.world.z(this.ps);
    this.rig.update(dt || (this.state === 'menu' ? rdt : 0), { x: this.px, y: this.py, z: nz, ground: run ? b.ground : 0, speed: s.speed, boost: mode || boost ? 1 : 0, fly: b.fly, vx: this.vx, p: this.ps, dead: this.deathS, floor: run ? this.camFloor() : 0, body: this.state === 'over' && this.rig.free > 0 ? this.bro.bone('hips').getWorldPosition(V).add(this.bro.bone('head').getWorldPosition(V2)).multiplyScalar(.5) : undefined });
    this.fx.update(dt, { x: this.px, y: this.py, z: nz, ground: b.fly ? 0 : b.ground, speed: s.speed, p: this.ps, running: run, mode: mode ? s.modeT : 0, boost, shield: run ? s.power.shield : 0, fly: b.fly && run, trail: this.skin.trail, glow: this.skin.glow, px: this.e.r.domElement.height / (2 * Math.tan(this.e.cam.fov * Math.PI / 360)), pows: this.world.visiblePows(), cam: this.e.cam, blob: this.e.q.shadow ? .28 : .5 });
  }
  /** Hauteur du toit sous la caméra, pour qu'elle passe toujours au-dessus des camions et wagons. */
  /** Côté dégagé pour la caméra de chute : vers l'intérieur si possible, sinon droit derrière, là où Brodiro vient de passer. */
  private overSide() { const p = this.ps, hit = (x: number) => this.sim.t.obs.filter(o => !o.gone && o.y1 > 1.1 && o !== this.sim.killer && Math.abs(obX(o, p) - x) < 1.6 && obS(o, p) - o.len / 2 < p + 1.4 && obS(o, p) + o.len / 2 > p - 8); const a = this.px > .5 ? -1 : 1; for (const d of Math.abs(this.px) > .5 ? [a] : [a, -a]) if (!hit(this.px + d * 1.7).length) return d; for (const o of hit(this.px)) o.gone = true; return 0; }
  private camFloor() { let f = 0; const x = this.e.cam.position.x, p = this.ps; for (const o of this.sim.t.obs) { if (o.kind !== 'plat' && o.kind !== 'ramp' || o.gone) continue; const s = obS(o, p); if (s - o.len / 2 < p - 1.2 && s + o.len / 2 > p - 9 && Math.abs(obX(o, p) - x) < 1.25) f = Math.max(f, o.y1); } return f; }
  private oS = 0; private oX = 0; private oY = 0;
  get progressBiome() { return (this.ps % BIOME_LEN) / BIOME_LEN; }
}
