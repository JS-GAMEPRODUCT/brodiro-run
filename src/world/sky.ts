import * as THREE from 'three';
/** Dôme de ciel : dégradé à trois couleurs, halo solaire et voiles nuageux stylisés, sans texture. */
export class Sky {
  mesh: THREE.Mesh; u = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3(.62, .36, -1).normalize() }, uTime: { value: 0 }, uAlarmS: { value: 0 } };
  constructor(scene: THREE.Object3D) {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u, vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; }`,
      fragmentShader: `varying vec3 vD; uniform vec3 uTop, uMid, uLow, uSun, uDir; uniform float uTime, uAlarmS; void main(){ vec3 d = normalize(vD); float h = d.y + .02; vec3 c = mix(uLow, uMid, smoothstep(-.02, .20, h)); c = mix(c, uTop, smoothstep(.14, .72, h)); float s = max(0., dot(d, uDir)); c += uSun*(pow(s, 6.)*.16 + pow(s, 60.)*.28); c = mix(c, vec3(1.,.985,.93), smoothstep(.9962,.9972,s)); float a = atan(d.x, -d.z); float band = sin(a*3. + h*9. + uTime*.008)*.5 + sin(a*7.3 - h*14. - uTime*.012)*.3 + sin(a*13. + 4.*h)*.2; c = mix(c, mix(c, vec3(1.), .55), smoothstep(.35,.9,band)*smoothstep(.10,.2,h)*smoothstep(.62,.3,h)*.45); c = mix(c, vec3(.62,.16,.12), uAlarmS*.28*smoothstep(.6,.0,h)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; this.mesh.name = 'ciel'; scene.add(this.mesh);
  }
}
