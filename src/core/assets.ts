import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface KitModel { geo: THREE.BufferGeometry; base: THREE.Matrix4; tris: number; size: THREE.Vector3; box: THREE.Box3 }
/** Fichier du jeu impossible à obtenir après trois tentatives. */
export class Missing extends Error { }
export interface Assets { brodiro: GLTF; kit: Map<string, KitModel>; tex: Record<string, THREE.Texture>; bytes: number; ms: number }
const B = import.meta.env.BASE_URL + 'assets/';
const MODELS = ['brodiro', 'obstacles', 'scenery', 'items'] as const;
const TEX = ['atlas', 'brodiro_body_color', 'brodiro_body_normal', 'brodiro_body_orm', 'brodiro_gear_color', 'brodiro_gear_normal', 'brodiro_gear_orm'];

/** Charge tous les fichiers en parallèle, avec progression réelle en octets et nouvelles tentatives. */
export async function loadAssets(progress: (f: number) => void): Promise<Assets> {
  const t0 = performance.now(); const urls = [...MODELS.map(m => `${B}models/${m}.glb`), ...TEX.map(t => `${B}textures/${t}.webp`)]; const EST = 2.35e6; let got = 0;
  const fetchBuf = async (u: string) => { let err: unknown; for (let a = 0; a < 3; a++) { let mine = 0; try { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); if (!r.body) return await r.arrayBuffer(); const rd = r.body.getReader(), parts: Uint8Array[] = []; for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); mine += value.length; got += value.length; progress(Math.min(.96, got / EST)); } const out = new Uint8Array(mine); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer; } catch (e) { err = e; got -= mine; await new Promise(r => setTimeout(r, 400 * (a + 1))); } } throw new Missing(`Fichier : ${u.split('/').pop()} (${/^\d{3} /.test((err as Error)?.message) ? 'erreur ' + (err as Error).message.slice(0, 3) : 'connexion coupée'})`); };
  const bufs = await Promise.all(urls.map(fetchBuf)); const bytes = got;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); const gltfs = await Promise.all(bufs.slice(0, MODELS.length).map(b => loader.parseAsync(b, '')));
  const tex: Record<string, THREE.Texture> = {}; await Promise.all(TEX.map(async (n, i) => { const bmp = await createImageBitmap(new Blob([bufs[MODELS.length + i]], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); const t = new THREE.Texture(bmp); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = n === 'atlas' ? 4 : 2; t.colorSpace = n.endsWith('color') || n === 'atlas' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; tex[n] = t; }));
  const kit = new Map<string, KitModel>(); for (const g of gltfs.slice(1)) { g.scene.updateMatrixWorld(true); g.scene.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.computeBoundingBox(); const box = m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld); kit.set(m.name, { geo: m.geometry, base: m.matrixWorld.clone(), tris: (m.geometry.index?.count ?? 0) / 3, size: box.getSize(new THREE.Vector3()), box }); }); }
  progress(1); return { brodiro: gltfs[0], kit, tex, bytes, ms: performance.now() - t0 };
}
