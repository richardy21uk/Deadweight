// ============================================================ BLASTS: rolling fireballs, muzzle flame, electric arcs, pressure waves
const shocks = []; let shN = 0;
function shock(p, s, d = .45) { shocks[shN++ % 4] = { p: V(p.x, p.y, p.z), s, d, t: 0 }; }
const instA = (g, n, s, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
// fireballs: a lumpy sphere that starts white hot, rolls, and burns down to soot
const FBL = { n: 44, L: [] }; {
  const g = new THREE.IcosahedronGeometry(1, 9); FBL.a = instA(g, FBL.n, 4, 'aF'); FBL.c = instA(g, FBL.n, 3, 'aC');
  FBL.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { fc: { value: null }, amb: { value: new THREE.Color() }, fd: { value: 0 } },
    vertexShader: NOISE + `attribute vec4 aF;attribute vec3 aC;varying vec3 vO,vN,vV,vC;varying vec4 vF;varying float vD;void main(){vF=aF;vC=aC;float t=aF.x;vec3 q=position*1.7+aF.y+vec3(0.,-t*1.4,0.);float b=fbm3(q)-.47,e=vn3(q*3.6)-.5;vec3 p=position*(1.+b*(1.1+t*.5)+e*.26);vO=position*1.7+aF.y;vN=normalize(normalMatrix*mat3(instanceMatrix)*normalize(position+vec3(e,b,-e)*.5));vec4 m=modelViewMatrix*instanceMatrix*vec4(p,1.);vV=normalize(-m.xyz);vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: NOISE + `varying vec3 vO,vN,vV,vC;varying vec4 vF;varying float vD;uniform vec3 fc,amb;uniform float fd;void main(){float t=vF.x;vec3 q=vO+vec3(0.,-t*1.4,0.);float n=fbm3(q*2.3+vec3(0.,-t*1.6,0.)),n2=vn3(q*7.);float f=abs(dot(normalize(vN),normalize(vV)));float h=1.25-t*1.75+(n-.47)*2.1+(n2-.5)*.35;
      vec3 hot=mix(vC*vec3(1.,.42,.12),vC*vec3(1.6,1.15,.75),smoothstep(.25,.75,h));hot=mix(hot,vec3(3.2,2.7,1.9)*max(max(vC.r,vC.g),vC.b)*.4+vC*.45,smoothstep(.75,1.15,h));vec3 soot=(amb*(.55+.6*smoothstep(-.3,.9,vN.y))+.012)*(.6+.8*n);vec3 c=mix(soot,hot*(.35+.95*n2),smoothstep(.02,.34,h));
      float a=smoothstep(.08,.5,f)*(1.-smoothstep(.35,1.,t+(n-.5)*.7))*smoothstep(4.,26.,vD)*min(1.,t*18.);if(a<.01)discard;c=mix(c,fc,1.-exp(-vD*vD*fd*fd));gl_FragColor=vec4(c,a*.96);}` }), FBL.n);
  FBL.m.frustumCulled = false; FBL.m.renderOrder = 5; FBL.m.count = 0; FBL.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); fxRoot.add(FBL.m);
}
function fireball(p, s, life = .9, col = null, delay = 0) { if (FBL.L.length >= FBL.n * Math.min(1, Q().parts + .1)) FBL.L.shift(); FBL.L.push({ x: p.x, y: p.y, z: p.z, s, life, t: -delay, r: Math.random() * 40, c: col || [2.6, 1.25, .5], ax: Math.random() * 6 }); }
// muzzle flame: crossed licks of fire along the barrel plus a star facing the camera
const MZL = { n: 24, L: [] }; {
  const parts = []; for (let i = 0; i < 4; i++) parts.push(new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5).rotateZ(i * Math.PI / 4)); const g = mergeGeometries(parts); MZL.a = instA(g, MZL.n, 4, 'aF');
  MZL.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 aF;varying vec2 u;varying vec4 vF;void main(){u=vec2(position.x*1.4142,position.z);u=vec2(length(position.xy)*sign(position.x+position.y*.001),position.z);vF=aF;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: NOISE + `varying vec2 u;varying vec4 vF;void main(){float x=abs(u.x)*2.,z=u.y,t=vF.x;float w=(.16+.75*z)*exp(-z*1.7)*1.5;float n=vn2(vec2(u.x*9.+vF.y,z*7.-t*6.+vF.y))*.65+vn2(vec2(u.x*22.,z*17.-t*12.+vF.y))*.35;float a=smoothstep(w,w*.15,x+(n-.5)*.4*(z+.2))*smoothstep(1.,.35,z+(n-.5)*.7)*smoothstep(0.,.02,z)*(1.-t);vec3 c=mix(vec3(3.2,1.1,.25),vec3(6.,4.6,2.8),smoothstep(.25,.8,a));if(vF.z>.5)c=mix(vec3(.4,1.,3.6),vec3(3.6,4.6,6.),a);gl_FragColor=vec4(c*a*vF.w,1.);}` }), MZL.n);
  MZL.m.frustumCulled = false; MZL.m.renderOrder = 6; MZL.m.count = 0; fxRoot.add(MZL.m);
}
const fromSeat = p => !outside() && p.distanceTo(G.cam.position) < 48;   // a shot going off beside your own canopy: keep the punch, lose the white-out
function muzzle(p, d, len, wid, life = .07, blue = 0) { const seat = fromSeat(p); if (seat) { len *= .7; wid *= .5; } if (MZL.L.length >= MZL.n) MZL.L.shift(); MZL.L.push({ p: p.clone(), d: d.clone(), len, wid, life, t: 0, blue, r: rnd(50), roll: rnd(6.28), k: (settings.flashes ? 1 : .35) * clamp(p.distanceTo(G.cam.position) / 55, .4, 1) * (seat ? .5 : 1) }); }
// electric arcs: jagged ribbons with forks, used by lightning, the railgun, the lance and wrecked reactors
const ARCS = []; {
  const N_ = 260, idx = []; for (let i = 0; i < N_; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  for (let i = 0; i < 12; i++) {
    const g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['tn', 3], ['sd', 2]]) { const a = new THREE.BufferAttribute(new Float32Array(N_ * 4 * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.setIndex(idx); g.setDrawRange(0, 0);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: V(4, 5, 8) }, a: { value: 1 }, w: { value: 1 } }, vertexShader: `attribute vec3 tn;attribute vec2 sd;uniform float w;varying vec2 u;varying float nf;void main(){u=sd;vec4 m=modelViewMatrix*vec4(position,1.);nf=mix(.3,1.,smoothstep(10.,80.,-m.z));vec3 t=mat3(modelViewMatrix)*tn;vec2 d=t.xy*-m.z+m.xy*t.z;float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);m.xy+=vec2(-d.y,d.x)*sd.x*max(w,-m.z*.0011)*5.*abs(sd.y);gl_Position=projectionMatrix*m;}`, fragmentShader: `uniform vec3 c;uniform float a;varying vec2 u;varying float nf;void main(){float x=abs(u.x);float k=smoothstep(.2,.1,x)*1.6+pow(1.-x,3.)*.22;gl_FragColor=vec4(mix(c,vec3(max(c.r,max(c.g,c.b))),smoothstep(.2,.05,x)*.7)*k*a*nf*abs(u.y),1.);}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; m.t = 0; m.N = N_; fxRoot.add(m); ARCS.push(m);
  }
}
function zap(a, b, { w = .3, col = [2.5, 3.6, 7], dur = .12, jag = .18, n = 4, forks = 2 } = {}) {
  let m = ARCS.find(x => !x.visible); if (!m) m = ARCS.reduce((p, q) => p.t < q.t ? p : q); const P = m.geometry.attributes.position.array, T = m.geometry.attributes.tn.array, D = m.geometry.attributes.sd.array; let q = 0;
  const line = (A, B, n, k) => { let L = [A, B]; const len = A.distanceTo(B); let j = len * jag; for (let i = 0; i < n; i++) { const o = [L[0]]; for (let e = 1; e < L.length; e++) { const c = V().lerpVectors(L[e - 1], L[e], rnd(.4, .6)); c.x += rnd(-j, j); c.y += rnd(-j, j) * .5; c.z += rnd(-j, j); o.push(c, L[e]); } L = o; j *= .5; }
    for (let e = 1; e < L.length && q < m.N; e++, q++) { const x = L[e - 1], y = L[e], tx = y.x - x.x, ty = y.y - x.y, tz = y.z - x.z, f0 = k * (k < 1 ? 1 - (e - 1) / L.length : 1), f1 = k * (k < 1 ? 1 - e / L.length : 1); for (let v = 0; v < 4; v++) { const r = v < 2 ? x : y, i = q * 4 + v; P[i * 3] = r.x; P[i * 3 + 1] = r.y; P[i * 3 + 2] = r.z; T[i * 3] = tx; T[i * 3 + 1] = ty; T[i * 3 + 2] = tz; D[i * 2] = v % 2 ? 1 : -1; D[i * 2 + 1] = v < 2 ? f0 : f1; } } return L; };
  const L = line(a.clone(), b.clone(), n, 1), len = a.distanceTo(b); for (let i = 0; i < forks; i++) { const e = 1 + Math.random() * (L.length - 2) | 0, s = L[e]; line(s, V().copy(s).addScaledVector(V().subVectors(b, a).normalize(), len * rnd(.08, .26)).add(jit(len * .13)), Math.max(1, n - 2), rnd(.35, .6)); }
  for (const k of ['position', 'tn', 'sd']) m.geometry.attributes[k].needsUpdate = true; m.geometry.setDrawRange(0, q * 6); m.visible = true; m.t = m.d = dur; m.material.uniforms.w.value = w; m.material.uniforms.c.value.set(...col).multiplyScalar(settings.flashes ? 1 : .5);
}
// hot flecks that hang in the air after a hit
function embers(p, n, s = 1, c = [3, 1.5, .5]) { n *= Q().parts; for (let i = 0; i < n; i++) part(glowP, { x: p.x + rnd(-3, 3) * s, y: p.y + rnd(-2, 3) * s, z: p.z + rnd(-3, 3) * s }, jit(12 * s, 12), { life: rnd(1.2, 3.4), s: rnd(.12, .3), a: 1.5, r: c[0], g: c[1] * .7, b: c[2] * .5, cool: .5, drag: 1.5, grav: rnd(-2, 5), wind: 4 }); }
function shrapnel(p, d, n, col = .5) { const o = V().copy(d).negate(); for (let i = 0; i < n * Q().parts; i++) addDebris(p, V(rnd(-14, 14), rnd(2, 18), rnd(-14, 14)).addScaledVector(o, rnd(6, 24)), rnd(.25, .9), col * rnd(.7, 1.2)); }
const _yy = V(0, 1, 0), _zz = V(0, 0, 1), _ww = V();
function updateBlasts(dt) { gunSound(); voiceTick(dt);
  for (const s of shocks) if (s) s.t += dt;
  const u = FBL.m.material.uniforms; u.fc.value = scene.fog.color; u.fd.value = scene.fog.density; u.amb.value.copy(Wx.hor).multiplyScalar(.3 * Math.max(.6, Wx.H * .7)).addScalar(U.uFlash.value * .2); let n = 0; const cp = G.cam.position;
  for (const f of FBL.L) { f.t += dt; f.q = (f.x - cp.x) ** 2 + (f.y - cp.y) ** 2 + (f.z - cp.z) ** 2; } FBL.L = FBL.L.filter(f => f.t < f.life).sort((a, b) => b.q - a.q);
  for (const f of FBL.L) { if (f.t < 0) continue; const k = f.t / f.life, s = f.s * (.25 + .95 * (1 - Math.exp(-k * 7)) + k * .55); _q.setFromAxisAngle(_yy, f.ax); FBL.m.setMatrixAt(n, _m4.compose(_p.set(f.x + Wx.push * k * f.life, f.y + k * k * 7 + k * 4, f.z), _q, _s.setScalar(s))); FBL.a.array.set([k, f.r, 0, 0], n * 4); FBL.c.array.set(f.c, n * 3); n++; }
  FBL.m.count = n; if (n) { FBL.m.instanceMatrix.needsUpdate = FBL.a.needsUpdate = FBL.c.needsUpdate = true; }
  n = 0; for (const f of MZL.L) f.t += dt; MZL.L = MZL.L.filter(f => f.t < f.life); for (const f of MZL.L) { _q.setFromUnitVectors(_zz, f.d); _q2.setFromAxisAngle(_zz, f.roll); _q.multiply(_q2); const k = f.t / f.life; MZL.m.setMatrixAt(n, _m4.compose(f.p, _q, _s.set(f.wid * (1 + k * .5), f.wid * (1 + k * .5), f.len * (.75 + k * .5)))); MZL.a.array.set([k, f.r, f.blue, f.k], n * 4); n++; } MZL.m.count = n; if (n) MZL.m.instanceMatrix.needsUpdate = MZL.a.needsUpdate = true;
  for (const m of ARCS) if (m.visible) { m.t -= dt; const k = clamp(m.t / m.d, 0, 1); m.material.uniforms.a.value = k * (.65 + .35 * Math.random()); if (m.t <= 0) m.visible = false; }
}
function clearBlasts() { FBL.L.length = MZL.L.length = shocks.length = 0; FBL.m.count = MZL.m.count = 0; for (const m of ARCS) m.visible = false; }
