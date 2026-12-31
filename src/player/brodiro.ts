import * as THREE from 'three';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { JUMP_V } from '../config/balance';
import type { Assets } from '../core/assets';
import { patch, U } from '../world/shared';
import REST from './rest.json';
import { SKINS, type Skin, type Tint } from './skins';

export interface PlayerPose { speed: number; y: number; vy: number; air: boolean; slide: boolean; fly: boolean; mode: boolean; boost: boolean; vx: number; running: boolean }
const RUNS: [string, number, number][] = [['run_slow', 0, 10], ['run', 11.2, 13.6], ['run_fast', 16, 18.5], ['sprint', 21.4, 24]];
const Q1 = new THREE.Quaternion(), E1 = new THREE.Euler();
interface TintU { uTint: { value: THREE.Color }; uTintK: { value: number }; uTintHi: { value: number }; uEye: { value: THREE.Vector2 }; uFlash: { value: THREE.Color }; uFlashK: { value: number } }

/** Personnage : squelette, enchaînement des animations, mouvements secondaires et tenues interchangeables. */
export class Brodiro {
  root = new THREE.Group(); tilt = new THREE.Group(); model: THREE.Object3D; mixer: THREE.AnimationMixer; actions = new Map<string, THREE.AnimationAction>(); cur = ''; bones: Record<string, THREE.Bone> = {}; meshes: Record<string, THREE.SkinnedMesh> = {}; private mats: Record<string, { m: THREE.MeshStandardMaterial; u: TintU }> = {}; private wear: THREE.Object3D[] = []; private wearMat: THREE.Material; private lock = 0; private was = { air: false, slide: false, fly: false }; private sp = { x: 0, v: 0, y: 0, vy: 0 }; private jet: THREE.Object3D | null = null; skin: Skin = SKINS[0]; private hold = false; yaw = Math.PI; phase = 0; private rollNext = false; bend: boolean;
  constructor(public a: Assets, o: { bend?: boolean } = {}) {
    this.bend = o.bend ?? true; this.model = skClone(a.brodiro.scene); this.root.add(this.tilt); this.tilt.add(this.model); this.model.rotation.y = Math.PI; const T = a.tex;
    const make = (g: string) => { const u: TintU = { uTint: { value: new THREE.Color(1, 1, 1) }, uTintK: { value: 0 }, uTintHi: { value: 2 }, uEye: { value: new THREE.Vector2(-1, -1) }, uFlash: { value: new THREE.Color(1, .8, .2) }, uFlashK: { value: 0 } }; const m = new THREE.MeshStandardMaterial({ map: T[`brodiro_${g}_color`], normalMap: T[`brodiro_${g}_normal`], roughnessMap: T[`brodiro_${g}_orm`], metalnessMap: T[`brodiro_${g}_orm`], aoMap: T[`brodiro_${g}_orm`], metalness: 1, roughness: 1, envMapIntensity: .75 }); m.aoMap!.channel = 0;
      patch(m, { rim: .42, key: 'bro', uniforms: u as unknown as Record<string, THREE.IUniform>, vertHead: 'uniform vec2 uEye; varying float vEye;', vertBody: 'vEye = (abs(skinIndex.x-uEye.x) < .5 || abs(skinIndex.x-uEye.y) < .5) ? 1. : 0.;', fragHead: 'varying float vEye; uniform vec3 uTint; uniform float uTintK, uTintHi; uniform vec3 uFlash; uniform float uFlashK;', fragColor: `#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3,.55,.15)); vec3 tc = uTint*(.22 + 1.15*pow(l, .62)); diffuseColor.rgb = mix(diffuseColor.rgb, tc, uTintK*(1.-step(.5, vEye))*(1.-smoothstep(uTintHi, uTintHi+.12, l))); diffuseColor.rgb = mix(diffuseColor.rgb, uFlash, uFlashK*.45); }` }); return { m, u }; };
    this.model.traverse(n => { const b = n as THREE.Bone; if (b.isBone) this.bones[b.name.replace('.', '')] = b; const s = n as THREE.SkinnedMesh; if (s.isSkinnedMesh) { const k = s.name.replace('Brodiro_', ''); this.meshes[k] = s; const mt = make(k === 'body' ? 'body' : 'gear'); s.material = mt.m; this.mats[k] = mt; s.castShadow = true; s.receiveShadow = true; s.frustumCulled = false; mt.u.uEye.value.set(s.skeleton.bones.findIndex(q => q.name === 'eyeL'), s.skeleton.bones.findIndex(q => q.name === 'eyeR')); } });
    this.wearMat = patch(new THREE.MeshStandardMaterial({ map: a.tex.atlas, vertexColors: true, roughness: .55, metalness: .05, envMapIntensity: .7 }), { rim: .42, key: 'wear' });
    this.mixer = new THREE.AnimationMixer(this.model); for (const c of a.brodiro.animations) { const act = this.mixer.clipAction(c); this.actions.set(c.name, act); } this.play('idle', 0);
  }
  bone(n: string) { return this.bones[n]; }
  setEnv(t: THREE.Texture | null, normal: boolean) { for (const { m } of Object.values(this.mats)) { m.envMap = t; m.normalMap = normal ? m.normalMap ?? null : m.normalMap; m.normalScale.setScalar(normal ? 1 : 0); m.needsUpdate = true; } (this.wearMat as THREE.MeshStandardMaterial).envMap = t; }
  private attach(name: string, bone: string) { const k = this.a.kit.get(name)!, m = new THREE.Mesh(k.geo, this.wearMat); m.matrixAutoUpdate = false; m.matrix.fromArray((REST as Record<string, number[]>)[bone]).multiply(k.base); m.castShadow = true; m.frustumCulled = false; this.bones[bone].add(m); return m; }
  setSkin(s: Skin) {
    this.skin = s; for (const w of this.wear) w.removeFromParent(); this.wear = s.wear.map(([n, b]) => this.attach(n, b)); for (const k of ['helmet', 'goggles', 'scarf', 'pack']) this.meshes[k].visible = !s.hide.includes(k); const set = (k: string, t?: Tint) => { const u = this.mats[k].u; u.uTintK.value = t ? t.k : 0; u.uTintHi.value = t?.hi ?? 2; if (t) u.uTint.value.set(t.c); }; set('body', s.body); set('scarf', s.scarf); set('pack', s.pack); set('helmet', s.helmet); set('goggles'); const bm = this.mats.body.m; bm.metalnessMap = s.metal ? null : this.a.tex.brodiro_body_orm; bm.metalness = s.metal ?? 1; bm.roughness = s.metal ? .62 : 1; bm.envMapIntensity = s.metal ? 1.35 : .75; bm.needsUpdate = true;
  }
  setJet(on: boolean) { if (on && !this.jet) { this.jet = this.attach('back_jetpack', 'pack'); this.meshes.pack.visible = false; for (const w of this.wear) if (w.parent === this.bones.pack) w.visible = false; } else if (!on && this.jet) { this.jet.removeFromParent(); this.jet = null; this.meshes.pack.visible = !this.skin.hide.includes('pack'); for (const w of this.wear) w.visible = true; } }
  flash(c: string, k: number) { for (const { u } of Object.values(this.mats)) { u.uFlash.value.set(c); u.uFlashK.value = k; } }
  /** Lance un clip avec fondu ; `once` fige la dernière image, `lock` empêche la logique de course de l'interrompre. */
  play(name: string, fade = .12, o: { once?: boolean; ts?: number; lock?: number; sync?: boolean; restart?: boolean } = {}) {
    const a = this.actions.get(name); if (!a) return; if (this.cur === name && !o.restart) { if (o.ts) a.timeScale = o.ts; return; } const prev = this.actions.get(this.cur); a.enabled = true; const ratio = o.sync && prev ? (prev.time / prev.getClip().duration) % 1 : 0; a.reset(); a.time = ratio * a.getClip().duration; a.setEffectiveTimeScale(o.ts ?? 1); a.setEffectiveWeight(1); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once; if (prev && prev !== a && fade > 0) { a.crossFadeFrom(prev, fade, false); } else if (prev && prev !== a) prev.stop(); a.play(); this.cur = name; this.lock = o.lock ?? 0; this.hold = false;
  }
  /** Animation imposée (menu, défaite, victoire). */
  scene(name: string, fade = .2, once = false, ts = 1) { this.play(name, fade, { once, ts, restart: true }); this.hold = true; }
  release() { this.hold = false; }
  shiftLane(d: number) { if (!this.was.air && !this.was.slide && !this.was.fly && !this.hold) this.play(d < 0 ? 'shift_left' : 'shift_right', .05, { once: true, lock: .2, restart: true, ts: 1.15 }); }
  roll() { this.rollNext = true; } stumble() { this.play('stumble', .06, { once: true, lock: .5, restart: true }); }
  update(dt: number, p: PlayerPose) {
    this.lock -= dt;
    if (!this.hold && p.running) {
      const w = this.was;
      if (p.fly) { if (!w.fly) this.play('fly', .2); }
      else if (p.slide && !p.air) { if (this.rollNext) { this.play('roll', .05, { once: true, lock: .46, ts: 1.05, restart: true }); this.rollNext = false; } else if (!w.slide || (this.cur !== 'slide' && this.cur !== 'slide_in' && this.lock <= 0)) { this.play(w.slide ? 'slide' : 'slide_in', w.slide ? .08 : .05, { once: !w.slide, lock: w.slide ? 0 : .12 }); } else if (this.cur === 'slide_in' && this.lock <= 0) this.play('slide', .06); }
      else if (p.air) { if (!w.air && p.vy > 2) this.play('jump_start', .04, { once: true, lock: .1, restart: true }); else if (this.lock <= 0) this.play(p.vy > JUMP_V * .38 ? 'jump_rise' : p.vy > -JUMP_V * .3 ? 'jump_hang' : 'jump_fall', .1); }
      else { if (w.air && !p.slide && this.lock <= 0) this.play('land', .04, { once: true, lock: .11, restart: true, ts: 1.3 }); if (w.slide && !w.air) this.play('slide_out', .05, { once: true, lock: .1, restart: true, ts: 1.3 }); if (this.lock <= 0) { if (p.mode) this.play('brodiro_mode', .15, { ts: 1.05 }); else { let i = p.boost ? 3 : 0; if (!p.boost) while (i < 3 && p.speed > RUNS[i + 1][1]) i++; const [n, , nom] = RUNS[i]; this.play(n, .22, { sync: RUNS.some(r => r[0] === this.cur), ts: Math.max(.8, Math.min(1.35, p.speed / nom)) }); } } }
      w.air = p.air; w.slide = p.slide && !p.air; w.fly = p.fly;
    }
    this.mixer.update(dt);
    // Mouvements secondaires : ressort latéral et vertical sur l'écharpe, le sac, la queue et le casque
    const s = this.sp, ax = p.vx - s.x, ay = p.vy * .5 - s.y; s.v += (ax * 190 - s.v * 16) * dt; s.x += s.v * dt; s.vy += (ay * 170 - s.vy * 14) * dt; s.y += s.vy * dt; const lx = Math.max(-1, Math.min(1, (p.vx - s.x * .2) * .055)), lv = Math.max(-1, Math.min(1, s.v * .006)), up = Math.max(-1, Math.min(1, p.vy * .06));
    const rot = (n: string, x: number, y: number, z: number) => { const b = this.bones[n]; if (b) b.quaternion.multiply(Q1.setFromEuler(E1.set(x, y, z))); }; for (const k of ['scarfA1', 'scarfB1', 'scarfA2', 'scarfB2']) rot(k, -up * .28, 0, lx * .5 + lv * .3); rot('pack', -up * .05, 0, -lv * .16); rot('helmet', up * .04, 0, lv * .07); rot('tail', -up * .25, lv * .3, 0); rot('belly', 0, 0, -lv * .1);
    this.tilt.rotation.z += (-lx * .34 - this.tilt.rotation.z) * Math.min(1, dt * 14); this.tilt.rotation.y += (-lx * .55 - this.tilt.rotation.y) * Math.min(1, dt * 14); void U;
  }
}
