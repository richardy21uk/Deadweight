// ============================================================ CORE
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const yawDir = (y, out = V()) => out.set(-Math.sin(y), 0, -Math.cos(y));      // yaw 0 looks toward -Z
const dirYaw = (x, z) => Math.atan2(-x, -z);
const aimVec = (yaw, pitch, out = V()) => out.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));

// ---- settings (remembered per browser)
const settings = { quality: 'high', steering: 'assist', sens: 50, invert: false, music: 45, sfx: 80, shake: 100, voice: true, blur: true, flashes: true, caps: true, hudall: false, test: false, fps: false, flow: true, gore: true, fov: 66, diff: 'veteran', binds: {}, seen: {}, time: 'map', weather: 'auto', map: 'harbour', mech: 'vanguard', mode: 'siege', foe: 'mawler', name: '' };
try { Object.assign(settings, JSON.parse(localStorage.getItem('deadweight') || '{}')); settings.name = String(settings.name || '').slice(0, 14); } catch (e) { }
const saveSettings = () => { try { localStorage.setItem('deadweight', JSON.stringify(settings)); } catch (e) { } };
const QUALITY = {
  low: { pr: .7, shadow: 0, bloom: false, parts: .45, msaa: 0, fx: 0 },
  medium: { pr: .9, shadow: 1536, bloom: true, parts: .7, msaa: 2, fx: 1 },
  high: { pr: 1.25, shadow: 3072, bloom: true, parts: 1, msaa: 4, fx: 2 },
  ultra: { pr: 2, shadow: 4096, bloom: true, parts: 1.4, msaa: 4, fx: 2 }
};
const Q = () => QUALITY[settings.quality] || QUALITY.high;

// ---- renderer
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(66, 1, 1, 5000);
const cockScene = new THREE.Scene();
const cockCam = new THREE.PerspectiveCamera(72, 1, .02, 20);
cockScene.add(cockCam);

const G = {                       // live game state
  state: 'menu', time: 0, dt: 0, slow: 1, slowT: 0, stop: 0, units: [], shots: [], player: null, target: null,
  map: null, wave: 0, collateral: 0, kills: 0, buildings: 0, trauma: 0, chroma: 0, hurt: 0, third: false, cam: camera
};

// ---- shared shader clock/weather
const U = { uTime: { value: 0 }, uNight: { value: 1 }, uWet: { value: 1 }, uFlash: { value: 0 }, uSnow: { value: 0 }, uWindV: { value: .3 }, uRain: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uRimC: { value: new THREE.Color(.3, .4, .55) } };

const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn2(p);p=p*2.03+17.;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+17.;a*=.5;}return s;}
`;
// settled snow: whitens whatever faces up, on every patched material
const SNOW = `if(uSnow>.01){vec3 sW=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;float sU=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)+(vn2(sW.xz*.9)-.5)*.3;float sk=smoothstep(.5,.78,sU)*smoothstep(0.,.3,uSnow*1.25-.75*vn2(sW.xz*.11)-.2*vn2(sW.xz*.7));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),sk*.93);roughnessFactor=mix(roughnessFactor,.82,sk);metalnessFactor*=1.-sk;}`;
// patch a standard material: inject code at the usual hooks
const BUMP = '{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt_=dot(sx,r1);vec3 gd=sign(dt_)*(pB.x*r1+pB.y*r2),bn=abs(dt_)*normal-gd*.8;float bl=dot(bn,bn);if(bl>1e-14&&bl<1e12)normal=bn/sqrt(bl);}';
function patchMat(mat, key, { vHead = '', vMain = '', fHead = '', color = '', rough = '', metal = '', normal = '', emissive = '', occ = '' }, uniforms = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vHead).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vMain);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime,uNight,uWet,uFlash,uSnow;uniform vec3 uTint;\n' + NOISE + fHead)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + color)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + metal)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emissive + (/water|skin/.test(key) ? '' : SNOW)).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + (occ && `{float oK=${occ};reflectedLight.indirectDiffuse*=oK;reflectedLight.indirectSpecular*=oK*oK;reflectedLight.directSpecular*=.35+.65*oK;}`));
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

// ---- post processing
let composer, bloomPass, finalPass, dynPR = 1;
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uC: { value: 0 }, uHurt: { value: 0 }, uHeat: { value: 0 }, uPower: { value: 1 }, uPx: { value: new THREE.Vector2(1 / 1600, 1 / 900) }, uShT: { value: new THREE.Vector3(1, 1, 1) }, uHiT: { value: new THREE.Vector3(1, 1, 1) }, uCon: { value: 1 }, uSat: { value: 1.08 } },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uT,uC,uHurt,uHeat,uPower,uCon,uSat;uniform vec2 uPx;uniform vec3 uShT,uHiT;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*(r*.006+uC*.03);
   vec2 uv=vUv; if(uC>.25){uv.x+=(h(vec2(floor(uv.y*60.),floor(uT*30.)))-.5)*.02*(uC-.25);}
   vec3 c=vec3(texture2D(tDiffuse,uv+o).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-o).b);
   vec3 bl=(texture2D(tDiffuse,uv+vec2(uPx.x,0.)).rgb+texture2D(tDiffuse,uv-vec2(uPx.x,0.)).rgb+texture2D(tDiffuse,uv+vec2(0.,uPx.y)).rgb+texture2D(tDiffuse,uv-vec2(0.,uPx.y)).rgb)*.25;c=max(c+clamp((c-bl)*.45,-.06,.06),0.);
   float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,uSat);c*=mix(uShT,uHiT,smoothstep(.04,.7,g));c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),uCon);
   c*=1.-r*.75;c+=(h(vUv+fract(uT))-.5)*.022;
   c=mix(c,vec3(.75,.05,.02)*(.35+g),clamp(uHurt*r*2.6,0.,.8));
   c=mix(c,vec3(1.,.35,.05)*(.3+g),clamp(uHeat*r*1.3,0.,.45));
   gl_FragColor=vec4(c*uPower,1.);}` };
function setupComposer() {
  const q = Q(), w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio * (q.pr > 1 ? 1 : q.pr), q.pr) * dynPR);
  renderer.setSize(w, h);
  if (composer) composer.dispose();
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: q.msaa, ...(q.fx ? { depthTexture: new THREE.DepthTexture(size.x, size.y, THREE.UnsignedIntType) } : {}) }));
  composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
  composer.addPass(composer.world = new RenderPass(scene, camera));
  composer.fx?.dispose(); if (q.fx) composer.addPass(composer.fx = new WorldFX(q));
  const cp = new RenderPass(cockScene, cockCam); cp.clear = false; cp.clearDepth = true; composer.addPass(composer.cock = cp);
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: FinalShader.vertexShader, fragmentShader: `uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);if(!(c.r+c.g+c.b<1e6))c=vec4(0.,0.,0.,1.);gl_FragColor=vec4(clamp(c.rgb,0.,14.),1.);}` }));
  if (q.bloom) { bloomPass = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .42, .55, .95); composer.addPass(bloomPass); }
  composer.addPass(new OutputPass());
  composer.addPass(finalPass = new ShaderPass(FinalShader));
  finalPass.uniforms.uPx.value.set(1 / size.x, 1 / size.y); if (city.map) gradeFor(city.map);
  for (const c of [camera, cockCam]) { c.aspect = w / h; c.updateProjectionMatrix(); }
  const hud = $('hud2d'); const r = Math.min(devicePixelRatio, 1.5); hud.width = w * r; hud.height = h * r;
}

// ---- input
const keys = {}, mouse = { dx: 0, dy: 0, l: false, r: false, m: false, locked: false }, pressed = {};
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
  if (G.menuOpen) return; pad.used = false; const code = toAction(e.code); if (!code) return; if (!e.repeat) { pressed[code] = true; } keys[code] = true;
  if (G.state === 'play' && ['Tab', 'Space', 'AltLeft', 'KeyT', 'KeyF', 'KeyE', 'ArrowUp', 'ArrowDown'].includes(code) || G.state === 'play' && e.code === 'Tab') e.preventDefault();
});
addEventListener('keyup', e => { if (G.state === 'play' && e.code === 'AltLeft') e.preventDefault(); keys[toAction(e.code) || e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = mouse.side = false; });
addEventListener('mousemove', e => { if (G.state === 'play' && (mouse.locked || mouse.free)) { mouse.dx += e.movementX; mouse.dy += e.movementY; } });
addEventListener('mousedown', e => {
  if (G.state !== 'play' || G.menuOpen) return;
  if (!mouse.locked) { lockMouse(); if (!mouse.free) return; }
  if (e.button === 0) mouse.l = true; if (e.button === 2) mouse.r = true; if (e.button === 1) { pressed.MMB = true; e.preventDefault(); } if (e.button > 2) { mouse.side = true; e.preventDefault(); }
});
addEventListener('mouseup', e => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; if (e.button > 2) { mouse.side = false; e.preventDefault(); } });
addEventListener('contextmenu', e => { if (e.target.type !== 'text') e.preventDefault(); });
document.addEventListener('pointerlockchange', () => {
  mouse.locked = document.pointerLockElement === renderer.domElement; if (mouse.locked) mouse.free = false;
  if (!mouse.locked && G.state === 'play' && !mouse.free) { if (performance.now() - (G.lockAt || 0) < 700) mouse.free = true; else pauseGame(); }
});
function lockMouse() {
  G.lockAt = performance.now();
  try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => { mouse.free = true; }); } catch (e) { mouse.free = true; }
}
const pad = { on: false, lx: 0, ly: 0, rx: 0, ry: 0, b: [], prev: [] };
function readPad() {
  const gp = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected);
  pad.on = !!gp; pad.prev = pad.b; pad.b = []; pad.lx = pad.ly = pad.rx = pad.ry = 0;
  if (!gp) return;
  const dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
  pad.lx = dz(gp.axes[0] || 0); pad.ly = dz(gp.axes[1] || 0); pad.rx = dz(gp.axes[2] || 0); pad.ry = dz(gp.axes[3] || 0);
  pad.b = gp.buttons.map(b => b.value > .4); if (pad.b.some(Boolean) || pad.lx || pad.ly || pad.rx || pad.ry) pad.used = true;
}
const padHit = i => pad.b[i] && !pad.prev[i];
const hit = c => { const v = pressed[c]; pressed[c] = false; return v; };
function rumble(s, ms) { try { const g = [...navigator.getGamepads()].find(p => p); g?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(s, 0, 1), weakMagnitude: clamp(s * .6, 0, 1) }); } catch (e) { } }
