// One scene render, then one full-screen pass that reads its colour and depth.
// Scan, signal rings, flashlight beam, depth of field and lens distortion all share that pass,
// and each is skipped by a uniform branch when idle.
import * as THREE from 'three';

const FRAG = /* glsl */`
varying vec2 vUv;
uniform sampler2D tColor, tDepth, tMask;
uniform mat4 invProj, camWorld; uniform vec3 camPos; uniform vec2 px; uniform float time, aspect;
uniform float scanOn, scanR; uniform vec3 scanO;
uniform float sigOn, sigRate; uniform vec3 sigO, sigC;
uniform float beamOn, beamLen, beamCos; uniform vec3 beamO, beamD;
uniform float beamFall, beamNear, mistOn, mistY, grain, black;
uniform float focus, aperture, shift, pulse, grey;
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1)),f.x),f.y),f.z); }
vec3 viewAt(vec2 uv){ vec4 v = invProj * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2. - 1., 1.); return v.xyz / v.w; }
vec3 grab(vec2 uv){ if (shift <= 0.) return texture2D(tColor, uv).rgb; vec2 d = (uv - .5) * shift; return vec3(texture2D(tColor, uv + d).r, texture2D(tColor, uv).g, texture2D(tColor, uv - d).b); }
void main(){
  vec3 v = viewAt(vUv); float dist = length(v); vec3 w = (camWorld * vec4(v, 1.)).xyz; vec3 ray = normalize(w - camPos);
  vec3 c = grab(vUv);
  if (aperture > .001) {                                   // depth of field: golden-angle disc
    float coc = clamp(abs(-v.z - focus) / max(focus, .2), 0., 1.) * aperture; vec3 s = c; float n = 1.;
    for (int i = 1; i < 28; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) / 28.) * coc * .022; vec2 q = vUv + vec2(cos(a) / aspect, sin(a)) * r;
      float qc = clamp(abs(-viewAt(q).z - focus) / max(focus, .2), 0., 1.) * aperture; float k = qc * .022 >= r * .6 ? 1. : .08; s += grab(q) * k; n += k; }
    c = s / n;
  }
  if (sigOn > .001) {                                      // sonar rings projected on whatever surface is there
    vec3 d = w - sigO; float r = length(d.xz); vec3 nrm = normalize(cross(dFdx(w), dFdy(w))); float flatness = smoothstep(.55, .85, abs(nrm.y));
    float ph = fract(r * .42 - time * sigRate); float ring = smoothstep(.0, .06, ph) * smoothstep(.2, .06, ph) * smoothstep(9., 1., r) * smoothstep(.12, .5, r);
    c += sigC * ring * sigOn * flatness * smoothstep(1.7, .6, abs(d.y)) * .55;
  }
  if (mistOn > .001) {                                     // drifting ground mist
    float end = min(dist, 150.), st = end / 11., t = st * h3(vec3(gl_FragCoord.xy, fract(time) * 60.)), a = 0.;
    for (int i = 0; i < 11; i++) { vec3 p = camPos + ray * t; float hh = exp(-max(0., p.y - mistY) * .42); if (hh > .02) { float n = n3(p * vec3(.055, .16, .055) + vec3(time * .05, 0., time * .025)) * .65 + n3(p * vec3(.17, .3, .17) - vec3(time * .07, 0., time * .03)) * .35; a += hh * smoothstep(.36, .74, n) * st; } t += st; }
    c = mix(c, vec3(.16, .2, .25), (1. - exp(-a * .05 * mistOn)) * .85);
  }
  if (beamOn > .001) {                                     // light cone, marched up to the nearest surface
    float end = min(dist, beamLen + 6.), st = end / 14., t = st * h3(vec3(gl_FragCoord.xy, fract(time) * 60.)), a = 0.;
    for (int i = 0; i < 14; i++) { vec3 p = camPos + ray * t; vec3 q = p - beamO; float l = length(q); float k = dot(q / max(l, .001), beamD);
      float cone = smoothstep(beamCos, mix(beamCos, 1., .75), k) * smoothstep(beamLen, beamLen * .15, l) * smoothstep(.15, beamNear, l);
      if (cone > .001) a += cone / (1. + l * l * beamFall) * (.45 + .9 * n3(p * 1.7 + vec3(time * .12, -time * .05, time * .08))); t += st; }
    c += vec3(1., .85, .62) * (1. - exp(-a * st * .3)) * .42 * beamOn;
  }
  if (scanOn > .001) {
    float sd = distance(w, scanO); float in_ = smoothstep(scanR, scanR - 1.5, sd) * scanOn; float g = dot(c, vec3(.3, .59, .11));
    c = mix(c, vec3(g) * vec3(.62, .82, .86) * .7, in_ * .88);
    float band = smoothstep(1.6, 0., abs(sd - scanR)) * step(sd, 90.); float grid = .55 + .45 * step(.5, fract(w.y * 3.)); c += vec3(.35, .8, .85) * band * band * grid * scanOn * .8;
    vec2 m = texture2D(tMask, vUv).rg; vec2 lo = m, hi = m; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; vec2 q = texture2D(tMask, vUv + vec2(cos(a), sin(a)) * px * 1.6).rg; lo = min(lo, q); hi = max(hi, q); }
    vec2 e = hi - lo; c += vec3(1., .68, .25) * (e.x * 1.5 + m.x * .16) * scanOn + vec3(.55, .95, 1.) * (e.y * .9 + m.y * .3) * scanOn;
  }
  c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), grey);
  if (pulse > .001) c *= 1. - pulse * smoothstep(.25, .8, length(vUv - .5));
  c *= 1. - black; if (grain > .001) c *= 1. + (h3(vec3(gl_FragCoord.xy, fract(time * 7.) * 97.)) - .5) * .16 * grain;
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Pipeline {
  constructor(renderer, scene, cam) {
    Object.assign(this, { renderer, scene, cam }); const v3 = () => new THREE.Vector3();
    this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) }); this.mask = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false });
    const val = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
    this.u = val({ tColor: this.rt.texture, tDepth: this.rt.depthTexture, tMask: this.mask.texture, invProj: new THREE.Matrix4(), camWorld: new THREE.Matrix4(), camPos: v3(), px: new THREE.Vector2(), time: 0, aspect: 1, scanOn: 0, scanR: 0, scanO: v3(), sigOn: 0, sigRate: 1, sigO: v3(), sigC: new THREE.Color(), beamOn: 0, beamLen: 17, beamCos: Math.cos(0.4), beamFall: 0.06, beamNear: 1.1, mistOn: 0, mistY: 0, grain: 0, black: 0, beamO: v3(), beamD: v3(), focus: 1, aperture: 0, shift: 0, pulse: 0, grey: 0 });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, fragmentShader: FRAG, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }' })); this.quad.frustumCulled = false; this.fs = new THREE.Scene(); this.fs.add(this.quad); this.ortho = new THREE.Camera();
    this.maskMat = new THREE.MeshBasicMaterial({ color: 0xff0000, fog: false, side: THREE.DoubleSide }); this.size();
  }
  size() { const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.rt.setSize(s.x, s.y); this.mask.setSize(s.x, s.y); this.u.px.value.set(1 / s.x, 1 / s.y); this.u.aspect.value = s.x / s.y; }
  render() {
    const { renderer: r, scene, cam, u } = this; r.setRenderTarget(this.rt); r.render(scene, cam);
    if (u.scanOn.value > 0.001) {
      const bg = scene.background, auto = r.shadowMap.autoUpdate, tone = r.toneMapping; scene.background = null; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.mask); r.setClearColor(0, 0); r.clear(); r.autoClear = false; scene.overrideMaterial = this.maskMat;
      cam.layers.set(1); this.maskMat.color.setRGB(1, 0, 0); r.render(scene, cam); cam.layers.set(2); this.maskMat.color.setRGB(0, 1, 0); r.render(scene, cam);
      cam.layers.set(0); scene.overrideMaterial = null; scene.background = bg; r.shadowMap.autoUpdate = auto; r.toneMapping = tone; r.autoClear = true;
    }
    u.invProj.value.copy(cam.projectionMatrixInverse); u.camWorld.value.copy(cam.matrixWorld); u.camPos.value.copy(cam.position); r.setRenderTarget(null); r.render(this.fs, this.ortho);
  }
}
