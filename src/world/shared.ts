import * as THREE from 'three';
/** Uniformes partagés par tous les matériaux : courbure du monde, temps, brouillard, liseré lumineux. */
export const U = { uBend: { value: new THREE.Vector2(0, .00042) }, uCamZ: { value: 0 }, uTime: { value: 0 }, uFogMax: { value: .92 }, uRim: { value: new THREE.Color(.35, .4, .5) }, uFogSun: { value: new THREE.Color(1, .9, .7) }, uSunView: { value: new THREE.Vector3(0, .3, -1) }, uAlarm: { value: 0 } };
export const BEND_GLSL = `vec4 bendWorld(vec4 w){ float d = max(0., uCamZ - w.z - 9.); w.y -= d*d*uBend.y; w.x += d*d*uBend.x; return w; }`;
const HEAD = `uniform vec2 uBend; uniform float uCamZ; uniform float uTime;\n${BEND_GLSL}\n`;
const FOG = `#ifdef USE_FOG
 float ff = smoothstep(fogNear, fogFar, vFogDepth) * uFogMax; float sg = pow(max(0., dot(normalize(-vViewPosition), uSunView)), 6.);
 gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uFogSun, sg*.55), ff);
#endif`;
export interface PatchOpt { sway?: number; spin?: boolean; rim?: number; vertHead?: string; vertBody?: string; fragHead?: string; fragColor?: string; key?: string; uniforms?: Record<string, THREE.IUniform> }
/** Ajoute courbure, balancement du feuillage, rotation des pièces, liseré et brouillard teinté à un matériau standard de Three.js. */
export function patch<T extends THREE.Material>(m: T, o: PatchOpt = {}): T {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, o.uniforms);
    let v = sh.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}${o.vertHead ?? ''}`);
    let pre = o.vertBody ?? ''; if (o.spin) pre += `{ float a = uTime*3.2 + instanceMatrix[3].z*.22 + instanceMatrix[3].x*.3; float c=cos(a), s=sin(a); transformed.xz = mat2(c,-s,s,c)*transformed.xz; }\n`;
    v = v.replace('#include <begin_vertex>', `#include <begin_vertex>\n${pre}`);
    if (o.spin) v = v.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n{ float a = uTime*3.2 + instanceMatrix[3].z*.22 + instanceMatrix[3].x*.3; float c=cos(a), s=sin(a); objectNormal.xz = mat2(c,-s,s,c)*objectNormal.xz; }`);
    v = v.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.);
#ifdef USE_INSTANCING
 mvPosition = instanceMatrix * mvPosition;
#endif
 vec4 bw = modelMatrix * mvPosition;
 ${o.sway ? `{ float h = max(0., bw.y - ${'instanceMatrix[3].y'}); float w = sin(uTime*1.7 + bw.x*.35 + bw.z*.25) + .5*sin(uTime*3.1 + bw.z*.6); bw.x += w*h*${o.sway.toFixed(4)}; }` : ''}
 ${o.spin ? 'bw.y += sin(uTime*3. + bw.z*.45)*.07;' : ''}
 bw = bendWorld(bw); mvPosition = viewMatrix * bw; gl_Position = projectionMatrix * mvPosition;`);
    sh.vertexShader = v;
    let f = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uFogMax; uniform vec3 uRim; uniform vec3 uFogSun; uniform vec3 uSunView; uniform float uTime; uniform float uAlarm;\n${o.fragHead ?? ''}`).replace('#include <fog_fragment>', FOG);
    if (o.fragColor) f = f.replace('#include <map_fragment>', o.fragColor);
    if (o.rim !== 0) f = f.replace('#include <opaque_fragment>', `{ float rf = 1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.); outgoingLight += uRim * (rf*rf*rf) * ${(o.rim ?? .55).toFixed(2)} * (.35 + .65*clamp(normal.y*.5+.5, 0., 1.)); outgoingLight += diffuseColor.rgb*vec3(1.,.12,.05)*uAlarm*.35; }\n#include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => JSON.stringify([o.sway, o.spin, o.rim, o.key]); return m;
}
