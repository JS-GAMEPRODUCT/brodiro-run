import * as THREE from 'three';
import type { KitModel } from '../core/assets';
export interface Handle { kind: Kind; i: number }
const M = new THREE.Matrix4();
/** Toutes les copies d'un même modèle sont dessinées en un seul appel ; les emplacements sont recyclés sans allocation. */
export class Kind {
  mesh: THREE.InstancedMesh; owners: Handle[] = []; n = 0; dirty = false;
  constructor(public name: string, public model: KitModel, public mat: THREE.Material, scene: THREE.Object3D, cap = 8, public cast = false) { this.mesh = this.make(cap); scene.add(this.mesh); }
  private make(cap: number) { const m = new THREE.InstancedMesh(this.model.geo, this.mat, cap); m.name = this.name; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; m.receiveShadow = true; m.castShadow = this.cast; return m; }
  add(): Handle { if (this.n >= this.mesh.instanceMatrix.count) { const old = this.mesh, nw = this.make(old.instanceMatrix.count * 2); nw.instanceMatrix.array.set(old.instanceMatrix.array as Float32Array); nw.castShadow = old.castShadow; nw.receiveShadow = old.receiveShadow; old.parent!.add(nw); old.removeFromParent(); old.dispose(); this.mesh = nw; } const h: Handle = { kind: this, i: this.n++ }; this.owners[h.i] = h; this.dirty = true; return h; }
  set(h: Handle, m: THREE.Matrix4) { M.multiplyMatrices(m, this.model.base); M.toArray(this.mesh.instanceMatrix.array as Float32Array, h.i * 16); this.dirty = true; }
  remove(h: Handle) { const last = --this.n; if (h.i !== last) { const a = this.mesh.instanceMatrix.array as Float32Array; a.copyWithin(h.i * 16, last * 16, last * 16 + 16); const o = this.owners[last]; o.i = h.i; this.owners[h.i] = o; } this.owners.length = last; h.i = -1; this.dirty = true; }
  shift(dz: number) { const a = this.mesh.instanceMatrix.array as Float32Array; for (let i = 0; i < this.n; i++) a[i * 16 + 14] += dz; this.dirty = true; }
  flush() { if (!this.dirty) return; this.dirty = false; this.mesh.count = this.n; this.mesh.visible = this.n > 0; const im = this.mesh.instanceMatrix; im.clearUpdateRanges(); im.addUpdateRange(0, this.n * 16); im.needsUpdate = true; }
}
export class Pool {
  kinds = new Map<string, Kind>();
  constructor(public scene: THREE.Object3D, public kit: Map<string, KitModel>, public matFor: (name: string) => THREE.Material) { }
  kind(name: string, cast = false, mat?: THREE.Material, key = name): Kind { let k = this.kinds.get(key); if (!k) { const m = this.kit.get(name); if (!m) throw new Error('modèle inconnu : ' + name); k = new Kind(key, m, mat ?? this.matFor(name), this.scene, 8, cast); this.kinds.set(key, k); } return k; }
  add(name: string, m: THREE.Matrix4, cast = false) { const k = this.kind(name, cast), h = k.add(); k.set(h, m); return h; }
  flush() { for (const k of this.kinds.values()) k.flush(); }
  shift(dz: number) { for (const k of this.kinds.values()) k.shift(dz); }
  get instances() { let n = 0; for (const k of this.kinds.values()) n += k.n; return n; }
}
