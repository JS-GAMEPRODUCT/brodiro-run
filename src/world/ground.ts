import * as THREE from 'three';
import { BIOMES, BIOME_LEN, type BiomeId } from '../config/balance';
import { LOOKS } from './biomes';
import { U, patch } from './shared';

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const biomeOf = (s: number): BiomeId => BIOMES[((Math.floor(s / BIOME_LEN) % 6) + 6) % 6];
/** Hauteur du terrain : même formule que dans le shader du sol, pour poser les décors exactement dessus. */
export function groundHeight(x: number, s: number) {
  const ax = Math.abs(x); const b = Math.round(s / BIOME_LEN) * BIOME_LEN; const side = x < 0 ? 0 : 1; const w = smooth(b - 1, b + 1, s); const A = LOOKS[biomeOf(b - 5)], B = LOOKS[biomeOf(b + 5)];
  const one = (l: typeof A) => l.sea[side] ? -5 * smooth(l.name === 'Port militaire' ? 7.6 : 19, l.name === 'Port militaire' ? 8.1 : 27, ax) : l.hills * smooth(13, 46, ax) * (3.2 + 2.6 * Math.sin(s * .043 + x * .05) + 1.7 * Math.sin(s * .021 - x * .083 + 2)) + l.hills * .22 * smooth(6, 11, ax) * Math.sin(s * .23 + x * .31);
  let h = one(A) * (1 - w) + one(B) * w; if (b > 0) { const r = smooth(26.5, 23, Math.abs(s - b)) * smooth(5.6, 8.6, ax); h = h * (1 - r) + r * (8.6 + 4.6 * smooth(8, 34, ax) + 1.6 * Math.sin(x * .19 + s * .11)); } return h;
}
export function noiseTexture(size = 256) {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const grid = (n: number) => Float32Array.from({ length: n * n }, rnd); const data = new Uint8Array(size * size * 4);
  const sample = (g: Float32Array, n: number, x: number, y: number) => { const fx = x / size * n, fy = y / size * n, x0 = Math.floor(fx), y0 = Math.floor(fy); let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty); const a = g[(y0 % n) * n + x0 % n], b = g[(y0 % n) * n + (x0 + 1) % n], c = g[((y0 + 1) % n) * n + x0 % n], d = g[((y0 + 1) % n) * n + (x0 + 1) % n]; return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty; };
  const g4 = grid(6), g8 = grid(13), g16 = grid(28), g32 = grid(64), g64 = grid(128), h8 = grid(11), h16 = grid(23);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4; data[i] = 255 * (.5 * sample(g4, 6, x, y) + .3 * sample(g8, 13, x, y) + .2 * sample(g16, 28, x, y)); data[i + 1] = 255 * (.5 * sample(g32, 64, x, y) + .5 * sample(g64, 128, x, y)); data[i + 2] = 255 * (.6 * sample(h8, 11, x, y) + .4 * sample(h16, 23, x, y)); data[i + 3] = 255 * sample(g64, 128, x, y); }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const PAL = ['road0', 'road1', 'line', 'edge', 'side0', 'side1', 'side2'] as const;
const VH = `uniform float uOrigin; uniform float uBound; uniform vec4 uTerA; uniform vec4 uTerB; varying vec2 vW; varying float vSea;
float sm(float a, float b, float x){ float t = clamp((x-a)/(b-a), 0., 1.); return t*t*(3.-2.*t); }
float terr(float x, float s, vec4 T){ float ax = abs(x); float sea = x < 0. ? T.x : T.y; float port = T.w;
 float hs = -5.*sm(mix(19., 7.6, port), mix(27., 8.1, port), ax);
 float hl = T.z*sm(13.,46.,ax)*(3.2 + 2.6*sin(s*.043+x*.05) + 1.7*sin(s*.021-x*.083+2.)) + T.z*.22*sm(6.,11.,ax)*sin(s*.23+x*.31);
 return mix(hl, hs, sea); }
float ridge(float x, float s){ return uBound > 0. ? sm(26.5, 23., abs(s-uBound))*sm(5.6, 8.6, abs(x)) : 0.; }
float hgt(float x, float s){ float w = sm(uBound-1., uBound+1., s); float h = mix(terr(x,s,uTerA), terr(x,s,uTerB), w); float r = ridge(x,s); return mix(h, 8.6 + 4.6*sm(8.,34.,abs(x)) + 1.6*sin(x*.19+s*.11), r); }`;
const VB = `{ vec4 gw = modelMatrix*vec4(position,1.); float gs = uOrigin - gw.z; vW = vec2(gw.x, gs); transformed.y += hgt(gw.x, gs); vSea = 0.; }`;
const FH = `varying vec2 vW; varying float vSea; uniform sampler2D uNoise; uniform vec3 uPalA[7]; uniform vec3 uPalB[7]; uniform vec4 uKA; uniform vec4 uKB; uniform float uBound; uniform vec2 uRailK; uniform vec2 uSeaL; uniform vec2 uSeaR;
float aa(float e, float x){ float w = fwidth(x)*.8 + .002; return smoothstep(e-w, e+w, x); }
float band(float x, float c, float h){ return aa(c-h, x)*(1.-aa(c+h, x)); }`;
const FC = `{
 float s = vW.y, x = vW.x, ax = abs(x); vec4 n1 = texture2D(uNoise, vW*.021), n2 = texture2D(uNoise, vW*.13 + .37), n3 = texture2D(uNoise, vW*.0061);
 float bsel = step(uBound + (n2.g-.5)*2., s); vec4 K = mix(uKA, uKB, bsel); float rail = mix(uRailK.x, uRailK.y, bsel);
 #define P(i) mix(uPalA[i], uPalB[i], bsel)
 // Bas-côtés
 float g = n1.r*.6 + n3.b*.4; vec3 side = mix(P(5), P(4), smoothstep(.36, .62, g + (n2.g-.5)*.22)); side *= .93 + .14*smoothstep(.45,.6,n2.a)*step(.3, n2.r) + .06*(n2.b-.5);
 side = mix(side, P(6), smoothstep(.60, .70, n1.b + (n2.g-.5)*.2)*.75); float foot = 1.-smoothstep(5.2, 7.2 + n2.r*2., ax); side = mix(side, P(6), foot*.65);
 float sea = x < 0. ? mix(uSeaL.x, uSeaL.y, bsel) : mix(uSeaR.x, uSeaR.y, bsel); vec3 beach = vec3(.93,.82,.58); side = mix(side, beach, sea*(1.-uSeaL.y*bsel - uSeaL.x*(1.-bsel))*smoothstep(15.5, 19., ax + n2.r*2.));
 float rd = uBound > 0. ? smoothstep(28., 26., abs(s-uBound))*smoothstep(4.3, 4.6, ax) : 0.; side = mix(side, mix(vec3(.50,.45,.40), vec3(.38,.34,.31), n2.r), rd*smoothstep(.35,.6,n1.g+.15));
 // Chaussée
 vec3 road = mix(P(1), P(0), smoothstep(.3, .7, n1.g*.35 + n2.r*.4 + n1.r*.35)); road *= .95 + .1*n2.a;
 float lane = abs(abs(x) - 1.1), lx = mod(x + 1.1, 2.2) - 1.1; float trk = 1.-smoothstep(.0, .34, abs(abs(lx)-.5)); road *= 1. - K.y*trk*(.10 + .55*smoothstep(.35,.7,n2.b)*(.5+n1.r));
 float slab = min(abs(mod(s, 5.) - 2.5) , 9.); float joint = 1.-aa(.035, abs(mod(s+2.5, 5.)-2.5)); road = mix(road, road*.72, joint*K.z); road = mix(road, road*.8, K.z*(1.-aa(.03, abs(ax-3.3)))*.7);
 float crack = 1.-smoothstep(.0, .018, abs(n1.r - .5)); road = mix(road, road*.76, crack*K.z*.7*step(.5, n3.r + .1));
 float wearL = .72 + .28*smoothstep(.35, .55, n2.g); float dash = step(mod(s, 4.4), 2.5); float ln = band(lane, 0., .065)*dash; road = mix(road, P(2), ln*K.x*wearL);
 road = mix(road, mix(P(6), P(4), .55), smoothstep(.62-.16*K.w, .70, n1.b*.55 + n2.r*.45)*K.w); road = mix(road, mix(P(6), P(5), .3), K.w*smoothstep(3.1, 4.1, ax + n2.g*.7)*.8);
 // Voies ferrées : ballast
 vec4 n4 = texture2D(uNoise, vW*.41); float bal = smoothstep(.3, .7, n4.a*.6 + n4.g*.4); road = mix(road, mix(P(1)*.74, P(0)*1.16, bal), rail*.85);
 // Bordure
 float hard = step(.5, K.z + rail); float eg = band(ax, 3.98, .16); float haz = step(.5, fract((s + x)*.42)); vec3 ec = mix(P(3), mix(P(3), vec3(.16,.16,.18), haz), step(.5, K.x)); road = mix(road, ec, eg*hard*wearL);
 float edge = 4.2 + (1.-hard)*(n2.r*.9 - .35); float inr = 1.-aa(edge, ax); float curb = band(ax, 4.34, .13)*hard; vec3 col = mix(side, road, inr); col = mix(col, vec3(.80,.78,.73), curb*(1.-rail*.4)); col *= 1. - .32*hard*(1.-smoothstep(0., .5, abs(ax-4.62)))*step(4.47, ax);
 diffuseColor.rgb = col;
}`;
/** Sol infini en un seul appel de dessin ; route, bas-côtés, plages et raccords sont calculés dans le shader. */
export class Ground {
  mesh: THREE.Mesh; water: THREE.Mesh; u: Record<string, THREE.IUniform>; bound = -1; wu: Record<string, THREE.IUniform>;
  constructor(scene: THREE.Object3D) {
    const xs: number[] = [0, 2.2, 4.2, 4.5, 5.6, 6.6, 7.5, 7.65, 7.9, 8.15, 9, 10.5, 13, 16, 19, 22, 25, 28, 33, 40, 48, 58, 72, 90, 120, 160]; const X = [...xs.slice(1).reverse().map(v => -v), ...xs]; const zs: number[] = []; for (let z = 16; z > -100; z -= 2.5) zs.push(z); for (let z = -100; z >= -400; z -= 7) zs.push(z);
    const pos = new Float32Array(X.length * zs.length * 3), nor = new Float32Array(pos.length); let i = 0; for (const z of zs) for (const x of X) { pos[i] = x; pos[i + 1] = 0; pos[i + 2] = z; nor[i + 1] = 1; i += 3; } const idx: number[] = []; const w = X.length; for (let r = 0; r < zs.length - 1; r++) for (let c = 0; c < w - 1; c++) { const a = r * w + c; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); const noise = noiseTexture();
    const pal = () => PAL.map(() => new THREE.Color()); this.u = { uOrigin: { value: 0 }, uBound: { value: 0 }, uTerA: { value: new THREE.Vector4() }, uTerB: { value: new THREE.Vector4() }, uNoise: { value: noise }, uPalA: { value: pal() }, uPalB: { value: pal() }, uKA: { value: new THREE.Vector4() }, uKB: { value: new THREE.Vector4() }, uRailK: { value: new THREE.Vector2() }, uSeaL: { value: new THREE.Vector2() }, uSeaR: { value: new THREE.Vector2() } };
    const nrm = `objectNormal = vec3(0.,1.,0.); { vec4 q = modelMatrix*vec4(position,1.); float qs = uOrigin - q.z; float e = .8; float hx = hgt(q.x+e,qs)-hgt(q.x-e,qs), hs = hgt(q.x,qs+e)-hgt(q.x,qs-e); if(abs(q.x)>4.6) objectNormal = normalize(vec3(-hx, 2.*e, hs)); }`;
    const m = patch(new THREE.MeshLambertMaterial({ color: 0xffffff }), { rim: 0, vertHead: VH, vertBody: VB, fragHead: FH, fragColor: FC, key: 'ground', uniforms: this.u }); const obc = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { obc.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${nrm}`); };
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.name = 'sol'; scene.add(this.mesh);
    this.wu = { uOrigin: this.u.uOrigin, uNoise: this.u.uNoise, uWater: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uFogC: { value: new THREE.Color() }, uFogR: { value: new THREE.Vector2(60, 240) }, ...U };
    const wm = new THREE.ShaderMaterial({ uniforms: this.wu, vertexShader: `uniform float uOrigin; uniform vec2 uBend; uniform float uCamZ; varying vec2 vW; varying vec3 vV; varying float vD; vec4 bendWorld(vec4 w){ float d = max(0., uCamZ - w.z - 9.); w.y -= d*d*uBend.y; w.x += d*d*uBend.x; return w; } void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = vec2(w.x, uOrigin - w.z); w = bendWorld(w); vV = cameraPosition - w.xyz; vec4 mv = viewMatrix*w; vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime; uniform vec3 uWater, uSky, uFogC, uFogSun, uSunView; uniform vec2 uFogR; uniform float uFogMax; varying vec2 vW; varying vec3 vV; varying float vD; void main(){ vec3 v = normalize(vV); float f = pow(1.-max(v.y,0.), 4.); vec2 p = vW*.035; float a = texture2D(uNoise, p + vec2(uTime*.012, uTime*.008)).r, b = texture2D(uNoise, p*1.9 - vec2(uTime*.015, uTime*.004)).b; float w = a*.55+b*.45; vec3 c = mix(uWater*.82, uWater*1.22, smoothstep(.35,.65,w)); c = mix(c, uSky, f*.6); float foam = smoothstep(.014,.0,abs(w-.5))*.5 + smoothstep(.63,.69,w)*.4; c = mix(c, vec3(1.), foam*(1.-smoothstep(30.,150.,vD))*.75); float gl = smoothstep(.74,.8, texture2D(uNoise, vW*.12 + uTime*.03).a*.5 + texture2D(uNoise, vW*.09 - uTime*.024).g*.5); c += gl*.55*(1.-smoothstep(50.,200.,vD)); float ff = smoothstep(uFogR.x, uFogR.y, vD)*uFogMax; gl_FragColor = vec4(mix(c, uFogC, ff*.85), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` });
    const wg = new THREE.PlaneGeometry(420, 440, 16, 60); wg.rotateX(-Math.PI / 2); wg.translate(0, -1.7, -190); this.water = new THREE.Mesh(wg, wm); this.water.frustumCulled = false; this.water.name = 'mer'; scene.add(this.water);
  }
  /** `p` = distance du joueur, `origin` = distance correspondant à z = 0. */
  update(p: number, origin: number) {
    this.u.uOrigin.value = origin; const z = -(p - origin); this.mesh.position.z = Math.round(z / 2.5) * 2.5; this.water.position.z = Math.round(z / 8) * 8; const b = Math.max(0, Math.round((p + 60) / BIOME_LEN)) * BIOME_LEN; if (b === this.bound) return; this.bound = b; const A = LOOKS[biomeOf(b - 5)], B = LOOKS[biomeOf(b + 5)]; this.u.uBound.value = b;
    const fill = (l: typeof A, P: THREE.Color[], K: THREE.Vector4, T: THREE.Vector4) => { [l.road[0], l.road[1], l.line, l.edge, l.side[0], l.side[1], l.side[2]].forEach((c, i) => P[i].set(c)); K.set(l.lineK, l.tracks, l.slabs, l.patch); T.set(l.sea[0] ? 1 : 0, l.sea[1] ? 1 : 0, l.hills, l.name === 'Port militaire' ? 1 : 0); };
    fill(A, this.u.uPalA.value, this.u.uKA.value, this.u.uTerA.value); fill(B, this.u.uPalB.value, this.u.uKB.value, this.u.uTerB.value); this.u.uRailK.value.set(A.rails ? 1 : 0, B.rails ? 1 : 0); this.u.uSeaL.value.set(A.sea[0] ? 1 : 0, B.sea[0] ? 1 : 0); this.u.uSeaR.value.set(A.sea[1] ? 1 : 0, B.sea[1] ? 1 : 0);
    this.water.visible = A.sea[0] || A.sea[1] || B.sea[0] || B.sea[1];
  }
}
