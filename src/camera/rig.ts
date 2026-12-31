import * as THREE from 'three';
import { U } from '../world/shared';
export type CamMode = 'menu' | 'intro' | 'run' | 'over' | 'shop';
const V = new THREE.Vector3(), W = new THREE.Vector3();
/** Caméra : suivi amorti, anticipation latérale, champ de vision lié à la vitesse, secousses réglables, plans du menu et de la défaite. */
export class CameraRig {
  mode: CamMode = 'menu'; pos = new THREE.Vector3(0, 1.4, 4.4); look = new THREE.Vector3(0, 1, 0); fov = 45; shake = 0; punch = 0; t = 0; reduce = false; private y = 0; private x = 0; private bendX = 0; private roll = 0; introT = 0; side = 1; /** Place voulue pour Brodiro en fraction de la largeur, quand un panneau occupe le centre (0 : cadrage habituel). */ free = 0; private sh = 0; private fl = 0;
  constructor(public cam: THREE.PerspectiveCamera) { }
  set(m: CamMode) { this.mode = m; this.t = 0; }
  kick(v: number) { this.shake = Math.min(1, this.shake + (this.reduce ? v * .2 : v)); }
  update(dt: number, s: { x: number; y: number; z: number; ground: number; speed: number; boost: number; fly: boolean; vx: number; p: number; dead: number; floor: number; body?: THREE.Vector3 }) {
    this.t += dt; const a = this.cam.aspect, port = Math.max(0, Math.min(1, (1.25 - a) / .75)); const sp = Math.max(0, Math.min(1, (s.speed - 9) / 15)); const lerp = (x: number, y: number, t: number) => x + (y - x) * t; let tp = V, tl = W, fov = 50, k = 6;
    const run = () => { const ty = s.fly ? s.y - .4 : Math.max(s.ground, Math.min(s.y, s.ground + 1.2) * .45 + s.ground * .55); this.y += (ty - this.y) * Math.min(1, dt * (s.fly ? 4 : 7)); this.x += (s.x * lerp(.74, .86, port) - this.x) * Math.min(1, dt * 11); const dist = lerp(4.75, 5.6, port) + sp * .7 + s.boost * .75 + (s.fly ? 1.4 : 0), h = lerp(2.85, 3.7, port) + sp * .25 + (s.fly ? .9 : 0); this.fl += (s.floor - this.fl) * Math.min(1, dt * 15); tp.set(this.x, Math.max(this.y + h, this.fl > .3 ? this.fl + 1.7 : 0), s.z + dist); tl.set(this.x * .92 + s.vx * .035, this.y + lerp(1.15, 1.05, port), s.z - lerp(5.4, 5.2, port) - sp * 1.4); fov = lerp(60, 66, port) + sp * 7 + s.boost * (this.reduce ? 3 : 9); };
    if (this.mode === 'run') { run(); this.introT = Math.min(1, this.introT + dt / 1.05); const e = this.introT; k = e < 1 ? 3 + e * e * 30 : 60; }
    else if (this.mode === 'intro') { run(); k = 3.4; }
    else if (this.mode === 'menu') { const sw = Math.sin(this.t * .22) * .22; tp.set(s.x + lerp(1.5, .35, port) + sw * 2.4, 1.32 + Math.sin(this.t * .31) * .1, s.z + lerp(4.3, 6.7, port)); tl.set(s.x + lerp(.95, 0, port), lerp(1.18, .98, port), s.z); fov = lerp(42, 46, port); k = 5; }
    else if (this.mode === 'shop') { tp.set(s.x + lerp(1.05, 0, port), 1.35, s.z + lerp(4.3, 6.4, port)); tl.set(s.x + lerp(1.05, 0, port), lerp(.95, .28, port), s.z); fov = lerp(38, 42, port); k = 6; }
    else { const e = Math.min(1, this.t / 1.3), q = 1 - (1 - e) ** 3, an = this.side * (.35 + q * .4); tp.set(s.x + Math.sin(an) * lerp(4.6, 4.7, port), s.ground + lerp(1.55, 1.95, port), s.z + 1 + Math.cos(an) * lerp(4.6, 6.7, port)); tl.set(s.x + lerp(1.15 * Math.cos(an), 0, port), s.ground + lerp(.75, -.72, port), s.z + .9 - lerp(1.15 * Math.sin(an), 0, port)); fov = 47; k = 5; }
    const f = 1 - Math.exp(-dt * k); this.pos.lerp(tp, f); this.look.lerp(tl, f); if (this.mode === 'run' && this.introT >= 1) { this.pos.copy(tp); this.look.copy(tl); } this.fov += (fov - this.fov) * (1 - Math.exp(-dt * 5)); this.shake = Math.max(0, this.shake - dt * 2.4); const q = this.shake * this.shake * .22, t = this.t * 43; this.cam.position.copy(this.pos); this.cam.position.x += Math.sin(t) * q; this.cam.position.y += Math.sin(t * 1.31 + 1) * q; this.cam.lookAt(this.look.x + Math.sin(t * .9) * q * .6, this.look.y, this.look.z); this.roll += ((this.reduce || this.mode !== 'run' ? 0 : -s.vx * .0032) - this.roll) * Math.min(1, dt * 8); this.cam.rotateZ(this.roll);
    if (Math.abs(this.cam.fov - this.fov) > .01) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } U.uCamZ.value = this.cam.position.z; const target = this.mode === 'run' ? Math.sin(s.p * .0052) * .00042 + Math.sin(s.p * .0021 + 1) * .00026 : 0; this.bendX += (target - this.bendX) * Math.min(1, dt * .8); U.uBend.value.set(this.reduce ? this.bendX * .4 : this.bendX, .00042); this.cam.updateMatrixWorld();
    /* Place Brodiro à côté d'un panneau centré en décalant le cadre, pas la caméra : même angle, même taille, aucune déformation. */
    let sh = 0; if (this.free > 0 && (this.mode === 'menu' || this.mode === 'over')) { if (s.body) V.copy(s.body); else V.set(s.x, 1, s.z); V.applyMatrix4(this.cam.matrixWorldInverse); sh = .5 + .5 * V.x / (-V.z * Math.tan(this.cam.fov * Math.PI / 360) * a) - this.free; }
    this.sh += (sh - this.sh) * (1 - Math.exp(-dt * 6)); if (Math.abs(this.sh) > .0005) this.cam.setViewOffset(a, 1, this.sh * a, 0, a, 1); else if (this.cam.view?.enabled) this.cam.clearViewOffset();
    U.uSunView.value.set(.62, .36, -1).normalize().transformDirection(this.cam.matrixWorldInverse);
  }
  /** Décalage d'origine du monde : la caméra suit sans à-coup. */
  shift(dz: number) { this.pos.z += dz; this.look.z += dz; }
}
