// ============================================================ EFFECTS
const fxRoot = new THREE.Group(); scene.add(fxRoot);
function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = rng(5);
  for (let q = 0; q < 4; q++) {
    const ox = (q % 2) * 128 + 64, oy = (q >> 1) * 128 + 64;
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 34, s = 12 + r() * 16, px = ox + Math.cos(a) * d, py = oy + Math.sin(a) * d, b = 150 + (1 - (py - oy + 44) / 88) * 95 + r() * 20 | 0;
      const g = x.createRadialGradient(px, py - 3, 0, px, py, s); g.addColorStop(0, `rgba(${b},${b},${b},.2)`); g.addColorStop(1, `rgba(${b * .8 | 0},${b * .8 | 0},${b * .8 | 0},0)`); x.fillStyle = g; x.fillRect(px - s, py - s, s * 2, s * 2);
    }
  }
  const t = new THREE.CanvasTexture(c); return t;
}
// billows: each cell is a heap of soft lumps kept as normals, hollows and thickness, so the sun can light them
function billowTexture() {
  const S2 = 256, W = S2 * 2, D = new Uint8Array(W * W * 4), r = rng(11), H = new Float32Array(S2 * S2), na = Array.from({ length: 4096 }, () => r()), vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), h = (p, q) => na[((p * 73 + q * 151) % 4096 + 4096) % 4096]; return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); }, fb = (x, y) => vn(x, y) * .5 + vn(x * 2.1, y * 2.1) * .27 + vn(x * 4.3, y * 4.3) * .15 + vn(x * 8.7, y * 8.7) * .08;
  for (let q = 0; q < 4; q++) {
    H.fill(0); const o = q * 37.3; for (let i = 0; i < 58; i++) { const a = r() * 6.28, d = Math.pow(r(), .62) * 78, R = (15 + r() * 27) * (1 - d / 190), cx = 128 + Math.cos(a) * d, cy = 128 + Math.sin(a) * d, z = (1 - d / 100) * 26; for (let y = Math.max(0, cy - R - 6 | 0); y < Math.min(S2, cy + R + 6); y++) for (let x = Math.max(0, cx - R - 6 | 0); x < Math.min(S2, cx + R + 6); x++) { const wx = x + (vn(x * .06 + o, y * .06) - .5) * 14, wy = y + (vn(x * .06, y * .06 + o) - .5) * 14, e = R * R - (wx - cx) ** 2 - (wy - cy) ** 2; if (e > 0) { const h = Math.sqrt(e) + z, k = y * S2 + x; if (h > H[k]) H[k] = h; } } }
    for (let y = 0; y < S2; y++) for (let x = 0; x < S2; x++) H[y * S2 + x] += H[y * S2 + x] > 0 ? (fb(x * .07 + o, y * .07) - .5) * 13 : 0;
    const at = (x, y) => H[clamp(y, 0, 255) * S2 + clamp(x, 0, 255)]; for (let y = 0; y < S2; y++) for (let x = 0; x < S2; x++) { const h = at(x, y), nx = (at(x - 2, y) - at(x + 2, y)) * .2, ny = (at(x, y - 2) - at(x, y + 2)) * .2, l = Math.hypot(nx, ny, 1), big = (at(x - 9, y) + at(x + 9, y) + at(x, y - 9) + at(x, y + 9)) / 4, rr = Math.hypot(x - 128, y - 128) / 128, k = ((y + (q >> 1) * S2) * W + x + (q % 2) * S2) * 4; D[k] = 127.5 + nx / l * 120; D[k + 1] = 127.5 + ny / l * 120; D[k + 2] = clamp(.55 + (h - big) * .035 + (h - 24) * .006, 0, 1) * 255; D[k + 3] = clamp(Math.pow(clamp(h / 58, 0, 1), .8) * (1 - smooth(clamp((rr - .5) / .46, 0, 1))) * (.72 + .5 * fb(x * .045 + o, y * .045 + 9)), 0, 1) * 255; }
  }
  const t = new THREE.DataTexture(D, W, W); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
class Particles {
  constructor(max, additive, blood = false) {
    this.max = max; this.add = additive; this.list = []; const g = this.g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a.array; };
    this.p = at('iP', 4); this.c = at('iC', 4); this.v = at('iV', 4);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: additive ? Particles.tex ||= puffTexture() : Particles.bil ||= billowTexture() }, uSunV: { value: V(0, 1, 0) }, uSunK: { value: 1 }, uDim: { value: 1 }, fc: { value: new THREE.Color() }, fd: { value: 0 }, lit: { value: 1 } },
      vertexShader: `attribute vec4 iP,iC,iV;varying vec2 vU;varying vec4 vC;varying float vY,vD;varying float vR;varying vec2 vQ;varying vec2 vRt;uniform float fd;
      void main(){vQ=position.xy;vC=iC;vec4 mv=viewMatrix*vec4(iP.xyz,1.);vec2 q=position.xy;float s=iP.w;
       vec3 vel=mat3(viewMatrix)*iV.xyz;float L=length(vel.xy);
       if(dot(iV.xyz,iV.xyz)>.0001){vec2 d=L>1e-4?vel.xy/L:vec2(0,1);mv.xy+=d*q.y*(s+L)+vec2(-d.y,d.x)*q.x*s;}
       else{float a=iV.w;vRt=vec2(cos(a),sin(a));mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));mv.xy+=r*q*s;}
       float qd=floor(mod(iV.w*7.3,4.));vR=dot(iV.xyz,iV.xyz)>.0001?1.:0.;
       vU=vR>.5?q:(q*.5+.5)*.5+vec2(mod(qd,2.),floor(qd/2.))*.5;vD=-mv.z;
       vY=(inverse(viewMatrix)*mv).y;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: blood ? `varying vec2 vU,vQ;varying vec4 vC;varying float vR,vD;uniform vec3 fc;uniform float fd,lit;void main(){float l=length(vQ);if(l>.92)discard;float a=vC.a*smoothstep(3.,10.,vD)*smoothstep(.92,.7,l);if(a<.02)discard;vec3 c=vC.rgb*lit*(.55+.6*max(0.,vQ.y*.6+.4));c+=vec3(.5,.42,.42)*lit*smoothstep(.34,.05,length(vQ-vec2(-.25,.35)));c=mix(c,fc,1.-exp(-vD*vD*fd*fd));gl_FragColor=vec4(c,a);}` : additive ? `varying vec2 vU;varying vec4 vC;varying float vR,vD;uniform sampler2D map;uniform float fd;
      void main(){float a=vR>.5?exp(-dot(vU,vU)*vec2(3.5).x)*(1.-smoothstep(.7,1.,length(vU))):texture2D(map,vU).a;a*=vR>.5?1.:a;gl_FragColor=vec4(vC.rgb*a*vC.a*exp(-vD*vD*fd*fd),1.);
      #include <tonemapping_fragment>
      }`: `varying vec2 vU,vQ,vRt;varying vec4 vC;varying float vY,vD;uniform sampler2D map;uniform vec3 fc,uSunV;uniform float fd,uSunK,uDim;
      void main(){vec4 t=texture2D(map,vU);float e=1.-min(1.,vC.a*1.5);float a=smoothstep(e*.62,e*.62+.42,t.a)*min(1.,vC.a*1.35)*smoothstep(-1.,5.,vY)*smoothstep(3.,22.,vD);if(a<.006)discard;vec2 n2=t.rg*2.-1.;n2=mat2(vRt.x,vRt.y,-vRt.y,vRt.x)*n2;vec3 nn=vec3(n2,sqrt(max(.05,1.-dot(n2,n2))));float w=dot(nn,uSunV);float li=mix(.95,mix(.42,1.42,smoothstep(-.55,.95,w))*mix(.62,1.08,t.b),uSunK);li+=uSunK*.3*pow(max(0.,-uSunV.z),3.)*(1.-t.a);vec3 c=vC.rgb*li*uDim*mix(vec3(.93,.97,1.06),vec3(1.05,1.,.93),smoothstep(-.2,.8,w)*uSunK);c=mix(c,fc,1.-exp(-vD*vD*fd*fd));gl_FragColor=vec4(c,a);}`
    }));
    this.m.frustumCulled = false; this.m.renderOrder = additive ? 6 : 5; fxRoot.add(this.m);
  }
  emit(o) { if (this.list.length >= this.max * Math.min(1, Q().parts)) { if (Math.random() < .5) return; this.list[Math.random() * this.list.length | 0] = o; } else this.list.push(o); }
  update(dt) {
    const L = this.list; let n = 0;
    for (let i = 0; i < L.length; i++) { const o = L[i]; o.t += dt; if (o.t < o.life) L[n++] = o; } L.length = n;
    const cp = G.cam.position;
    for (const o of L) {
      const k = Math.exp(-o.drag * dt); o.vx = o.vx * k + (o.wind || 0) * Wx.push * dt; o.vy = o.vy * k - o.grav * dt; o.vz *= k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rot += o.spin * dt;
      if (o.y < .5 && o.blood !== undefined && o.vy < 0) { if (o.y > -3 && o.blood) bloodMark(o.x, o.z, rnd(2.4, 6.5) * (1 + o.s)); o.t = o.life; continue; } if (o.y < .4 && o.streak && o.vy < 0) { o.vy *= -.35; o.y = .4; o.vx *= .6; o.vz *= .6; }
      if (!this.add) { const dx = o.x - cp.x, dy = o.y - cp.y, dz = o.z - cp.z; o.d = dx * dx + dy * dy + dz * dz; }
    }
    if (!this.add) L.sort((a, b) => b.d - a.d);
    for (let i = 0; i < n; i++) {
      const o = L[i], f = o.t / o.life, j = i * 4, a = o.a * (o.fin ? Math.min(1, f / o.fin) : 1) * (1 - f) * (1 - f * .3);
      this.p[j] = o.x; this.p[j + 1] = o.y; this.p[j + 2] = o.z; this.p[j + 3] = o.s + o.grow * o.t; let r = o.r, g = o.g, b = o.b; if (o.cool) { const q = Math.max(0, 1 - f * o.cool); g *= q; b *= q * q; }
      this.c[j] = r; this.c[j + 1] = g; this.c[j + 2] = b; this.c[j + 3] = a;
      if (o.streak) { this.v[j] = o.vx * o.streak; this.v[j + 1] = o.vy * o.streak; this.v[j + 2] = o.vz * o.streak; } else { this.v[j] = this.v[j + 1] = this.v[j + 2] = 0; } this.v[j + 3] = o.rot;
    }
    this.g.instanceCount = n; for (const k of ['iP', 'iC', 'iV']) { const at = this.g.attributes[k]; at.clearUpdateRanges(); at.addUpdateRange(0, n * 4); at.needsUpdate = true; }
  }
}
const smokeP = new Particles(2200, false), glowP = new Particles(2600, true);
const part = (P, p, v, o) => P.emit(Object.assign({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, t: 0, life: 1, s: 1, grow: 0, a: 1, r: 1, g: 1, b: 1, drag: 1, grav: 0, rot: Math.random() * 6.28, spin: rnd(-.4, .4) }, o));
const _j = V();
const jit = (s, up = 0) => _j.set(rnd(-s, s), rnd(-s, s) + up, rnd(-s, s));
let dustCol = [.42, .4, .38];
function dust(p, s = 1, n = 5, up = 3) { for (let i = 0; i < n; i++) { const c = rnd(.8, 1.15); part(smokeP, { x: p.x + rnd(-s, s) * 3, y: p.y + rnd(0, s) * 2, z: p.z + rnd(-s, s) * 3 }, jit(5 * s, up), { life: rnd(2.5, 6), s: rnd(3, 6) * s, grow: rnd(1.5, 3.5) * s, a: rnd(.4, .7), r: dustCol[0] * c, g: dustCol[1] * c, b: dustCol[2] * c, drag: .9, fin: .06 }); } }
function dustRing(p, s) { const n = 22 * Q().parts | 0; for (let i = 0; i < n; i++) { const a = i / n * 6.28, v = rnd(16, 28) * s; part(smokeP, { x: p.x + Math.cos(a) * 4 * s, y: p.y + 1.5, z: p.z + Math.sin(a) * 4 * s }, { x: Math.cos(a) * v, y: rnd(.5, 3), z: Math.sin(a) * v }, { life: rnd(1.6, 3.2), s: 2.6 * s, grow: 4 * s, a: .5, r: dustCol[0], g: dustCol[1], b: dustCol[2], drag: 1.7, fin: .05 }); } }
function smoke(p, s = 1, dark = .12, life = 5) { part(smokeP, p, jit(2, 7), { life: rnd(life * .6, life), s: 2.5 * s, grow: 2.2 * s, a: .6, r: dark, g: dark, b: dark * 1.05, drag: .3, grav: -1, wind: 2.5, fin: .1 }); }
function fire(p, s = 1) { part(glowP, p, jit(1.5, 9), { life: rnd(.4, .9), s: 2 * s, grow: 1.2 * s, a: 1.6, r: 2.4, g: 1.1, b: .28, cool: 1, drag: .5 }); }
function sparks(p, n = 10, col = [3, 1.7, .6], sp = 40, dir = null) { n *= Q().parts; for (let i = 0; i < n; i++) { const v = jit(sp, sp * .3); if (dir) v.addScaledVector(dir, sp * .8); part(glowP, p, v, { life: rnd(.3, 1.1), s: .28, a: 1.6, r: col[0], g: col[1], b: col[2], drag: .5, grav: 45, streak: .035, cool: .6 }); } }
function flash(p, s, col = [3, 1.8, .8], life = .12) { const d = Math.hypot(p.x - G.cam.position.x, p.y - G.cam.position.y, p.z - G.cam.position.z), k0 = clamp(d / 70, .12, 1); let k = k0; s *= .4 + .6 * k; if (d < 48 && !outside()) { k *= .45; s *= .6; } if (!settings.flashes) { k *= .3; life *= 1.5; } col = [col[0] * k, col[1] * k, col[2] * k]; part(glowP, p, V(), { life, s: s, grow: s * 2, a: 1.4, r: col[0], g: col[1], b: col[2] }); }
function explosion(p, s = 1, col = null) {
  const c = col || [3, 1.5, .5]; flash(p, 4.4 * s, [c[0] * .8, c[1] * .8, c[2] * .8], .1); lightAt(p, col ? new THREE.Color(c[0] / 3, c[1] / 3, c[2] / 3) : 0xffa050, 9000 * s, .5, 160 * s);
  const nf = s > 1 ? 5 : 3; for (let i = 0; i < nf; i++) { const o = jit(i ? 4.2 * s : .5); fireball({ x: p.x + o.x, y: p.y + o.y * .8, z: p.z + o.z }, (i ? rnd(3.4, 5.6) : 7) * s, rnd(.75, 1.25) * Math.sqrt(s) + .1, col, i * .035); } if (s > .7) shock(p, 34 * s, .5);
  for (let i = 0; i < 5 * Q().parts; i++) part(glowP, p, jit(17 * s, 5), { life: rnd(.25, .5), s: rnd(2, 3.5) * s, grow: 5 * s, a: 1, r: c[0], g: c[1] * .8, b: c[2] * .6, cool: col ? .3 : 1, drag: 2.4 }); embers(p, 9 * s, s, c);
  for (let i = 0; i < 6 * Q().parts; i++) part(smokeP, p, jit(9 * s, 7), { life: rnd(2, 4.5), s: 3 * s, grow: 4 * s, a: .65, r: .14, g: .13, b: .13, drag: 1.4, fin: .1, grav: -1 });
  sparks(p, 14 * s, c, 55 * Math.sqrt(s)); S.boom(p, clamp(s, .5, 1.6)); shakeAt(p, .35 * s, 170 * s);
  if (s > .45) glassWave(p, 24 + 22 * s); if (p.y < 14) dustRing(V(p.x, .5, p.z), .55 * s);
}
function shakeAt(p, amt, range = 150) { const d = p.distanceTo(G.cam.position); if (d < range) addTrauma(amt * (1 - d / range)); }
function addTrauma(a) { G.trauma = Math.min(1.1, G.trauma + a); if (pad.on && a > .1) rumble(a, 180); }

// pooled lights
const lights = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffffff, 0, 200, 1.6); l.u = { t: 1, d: 1, i: 0 }; fxRoot.add(l); lights.push(l); }
function lightAt(p, col, i, d = .3, range = 160) { let b = lights[0]; for (const l of lights) if (l.intensity < b.intensity) b = l; b.position.copy(p); b.color.set(col); b.distance = range; b.u = { t: 0, d, i: i * clamp(Math.hypot(p.x - G.cam.position.x, p.y - G.cam.position.y, p.z - G.cam.position.z) / 90, .08, 1) }; }

// debris: tumbling concrete, steel and glass
function shardGeo(seed, sx, sy, sz) { const g = new THREE.BoxGeometry(1, 1, 1, 2, 1, 2).toNonIndexed(), p = g.attributes.position, m = {}, r = rng(seed); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); const o = m[k] ||= [r() * .5 - .25, r() * .4 - .2, r() * .5 - .25]; p.setXYZ(i, (p.getX(i) + o[0]) * sx, (p.getY(i) + o[1]) * sy, (p.getZ(i) + o[2]) * sz); } g.computeVertexNormals(); g.deleteAttribute('uv'); return g; }
const debris = { n: 0, kinds: [] };
{
  const mat = patchMat(new THREE.MeshStandardMaterial({ roughness: .92 }), 'debris', { vHead: 'varying vec3 vO;', vMain: 'vO=position;', fHead: 'varying vec3 vO;', color: `float dn=vn3(vO*9.);diffuseColor.rgb*=.55+.7*dn;{vec3 g=vO*9.,i=floor(g);float s=h31(i),r=length(fract(g)-.5);diffuseColor.rgb*=mix(1.,mix(.55,1.35,fract(s*13.)),step(.5,s)*smoothstep(.42,.3,r)*.7);}diffuseColor.rgb*=.85+.3*vn3(vO*27.);` });
  for (const [s, a, b, c] of [[1, 1.3, .5, 1], [2, .8, .8, .9], [3, .22, .22, 2.4], [4, 1.8, .22, 1.4]]) {
    const m = new THREE.InstancedMesh(shardGeo(s, a, b, c), mat, 650); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; fxRoot.add(m); debris.kinds.push({ m, list: [], next: 0 });
  }
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = V(), _p = V(), _c = new THREE.Color(), _ax = V();
function addDebris(p, v, size, col = .5, kind = Math.random() * 4 | 0) {
  const k = debris.kinds[kind], cap = (k.cap || 650) * Math.min(1, Q().parts) | 0; const i = k.next++ % cap; let d = k.list[i]; if (!d) d = k.list[i] = { q: new THREE.Quaternion(), ax: V() };
  d.x = p.x; d.y = p.y; d.z = p.z; d.vx = v.x; d.vy = v.y; d.vz = v.z; d.s = size; d.t = 0; d.rest = false; d.wet = 0; d.ax.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); d.w = rnd(1, 6) / Math.sqrt(size); d.q.setFromAxisAngle(d.ax, rnd(6)); d.live = true; d.life = rnd(18, 40);
  if (typeof col === 'number' && col <= 1) _c.setRGB(col, col * .96, col * .9); else _c.set(col); k.m.setColorAt(i, _c); k.m.instanceColor.needsUpdate = true; k.m.count = Math.max(k.m.count, i + 1);
}
// nothing loose is allowed to fill the canopy
const nearFade = (x, y, z, a, b) => { const c = G.cam.position; return smooth((Math.hypot(x - c.x, y - c.y, z - c.z) - a) / (b - a)); };
function updateDebris(dt) {
  for (const k of debris.kinds) {
    let dirty = false;
    for (let i = 0; i < k.list.length; i++) {
      const d = k.list[i]; if (!d || !d.live) continue; d.t += dt;
      if (d.rest) { if (d.t > d.life) { d.y -= dt * d.s * .4; if (d.t > d.life + 4) { d.live = false; d.s = 0; } } else continue; }
      else {
        d.vy -= 34 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; _q.setFromAxisAngle(d.ax, d.w * dt); d.q.premultiply(_q); const g = footH(d.x, d.z) + d.s * .25;
        if (d.y < g) { d.y = g; if (g < -3) { d.live = false; d.s = 0; if (Math.random() < .3) splash(_p.set(d.x, -3, d.z), .5); } else { if (k.gore) { if (!d.wet) { d.wet = 1; bloodMark(d.x, d.z, d.s * rnd(3.5, 7)); if (d.s > .9 && every('splat', .06)) S.splat(_p.set(d.x, d.y, d.z), Math.min(1, d.s * .45)); } d.vy *= .5; } else if (d.vy < -18 && d.s > 1.6 && Math.random() < .35) dust(_p.set(d.x, 1, d.z), .5, 1); d.vy *= -.28; d.vx *= .55; d.vz *= .55; d.w *= .5; if (Math.abs(d.vy) < 3) d.rest = true; } }
      }
      _m4.compose(_p.set(d.x, d.y, d.z), d.q, _s.setScalar(d.s * nearFade(d.x, d.y, d.z, 7, 30))); k.m.setMatrixAt(i, _m4); dirty = true;
    }
    if (dirty) k.m.instanceMatrix.needsUpdate = true;
  }
}
function clearFx() { smokeP.list.length = glowP.list.length = bloodP.list.length = pools.length = 0; for (const k of debris.kinds) { k.list.length = 0; k.next = 0; k.m.count = 0; } for (let i = 0; i < decals.count; i++) decals.setMatrixAt(i, _m4.makeScale(0, 0, 0)); decals.instanceMatrix.needsUpdate = true; for (const l of lights) l.intensity = 0; for (const b of beams) { b.t = 0; b.visible = false; } clearBlasts(); }
function splash(p, s = 1) { for (let i = 0; i < 8 * s; i++) part(smokeP, p, jit(9 * s, 20 * s), { life: rnd(.8, 1.8), s: 2.4 * s, grow: 3 * s, a: .5, r: .6, g: .7, b: .75, drag: .6, grav: 22 }); }

// ground decals: cracked footprints and scorch marks
const decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  vertexShader: `attribute float aT;varying vec2 vU;varying float vT;void main(){vU=uv*2.-1.;vT=aT;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  uniforms: { lit: { value: 1 } }, fragmentShader: NOISE + `uniform float lit;varying vec2 vU;varying float vT;void main(){float r=length(vU),a=atan(vU.y,vU.x),s=fract(vT)*50.;float o;
   if(vT<1.){float edge=.42+.1*vn2(vec2(a*2.,s));float in_=smoothstep(edge,edge-.06,r);float cr=0.;for(float i=0.;i<9.;i++){float ca=i*.698+h11(i+s)*.6+vn2(vec2(r*6.,i+s))*.5-.25;float d=abs(atan(sin(a-ca),cos(a-ca)))*r;cr=max(cr,smoothstep(.022*(1.1-r),0.,d)*step(r,.55+.45*h11(i*3.+s)));}
    float ring=smoothstep(.05,0.,abs(r-edge));o=max(in_*.55,max(cr*.85,ring*.8));}
   else if(vT<2.)o=smoothstep(1.,.15,r+.35*fbm2(vU*3.+s))*.85;
   else{float e=.36+.2*vn2(vec2(a*2.3+s,s))+.16*vn2(vec2(a*6.,s*2.));o=smoothstep(e,e-.05,r);for(float i=0.;i<7.;i++){float ca=h11(i+s)*6.28,rr=.5+.42*h11(i*3.+s);o=max(o,smoothstep(.09*(1.15-rr),.04*(1.15-rr),length(vU-vec2(cos(ca),sin(ca))*rr)));}float thick=smoothstep(e,e-.4,r);if(o<.03)discard;vec3 b=mix(vec3(.10,.004,.005),vec3(.035,.001,.002),thick)*lit;b+=vec3(.16)*lit*smoothstep(.62,.72,vn2(vU*3.+s*.7))*thick;gl_FragColor=vec4(b,o*.93);return;}
   if(o<.02)discard;gl_FragColor=vec4(vec3(.012,.011,.01),o);}`
}), 700);
decals.geometry.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(700), 1)); decals.frustumCulled = false; decals.renderOrder = 1; fxRoot.add(decals); let decN = 0;
function decal(x, z, s, scorch = false) { if (groundH(x, z) < -1 || rubH(x, z) > 1.2) return; const i = decN++ % 700; _q.setFromAxisAngle(_ax.set(0, 1, 0), rnd(6.28)); decals.setMatrixAt(i, _m4.compose(_p.set(x, .06 + (i % 20) * .004, z), _q, _s.set(s, 1, s))); decals.geometry.attributes.aT.array[i] = Math.random() * .98 + +scorch; decals.geometry.attributes.aT.needsUpdate = true; decals.instanceMatrix.needsUpdate = true; return i; }

// energy beams
const beams = []; {
  const g = new THREE.CylinderGeometry(1, 1, 1, 12, 90, true).translate(0, .5, 0);
  for (let i = 0; i < 22; i++) { const b = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 }, L: { value: 1 }, w: { value: 1 }, nr: { value: .16 }, t: U.uTime }, vertexShader: `varying vec3 n,v;varying float y,g,nf;uniform float L,w,t,nr;void main(){n=normalize(normalMatrix*normal);g=atan(position.x,position.z);vec3 q=position;float yl=q.y*L;q.xz*=.72+.28*sin(yl*.9-t*46.)*sin(yl*.23+t*19.)+.5*exp(-yl/(w*3.+.1))+.5*exp(-(L-yl)/(w*3.+.1));vec4 m=modelViewMatrix*vec4(q,1.);v=normalize(-m.xyz);y=yl;nf=mix(nr,1.,smoothstep(12.,110.,-m.z));gl_Position=projectionMatrix*m;}`, fragmentShader: NOISE + `uniform vec3 c;uniform float a,t,w;varying vec3 n,v;varying float y,g,nf;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.5);float s=y/(w+.3);float e=vn2(vec2(s*.55-t*34.,g*1.6))*.6+vn2(vec2(s*1.7-t*61.,g*3.+9.))*.4;float fi=smoothstep(.55,.72,vn2(vec2(s*.9-t*25.,g*2.2+t*5.)));gl_FragColor=vec4((c*(f*(.7+2.6*e)+fi*f*1.7)+vec3(1.)*pow(f,6.)*(1.+e))*a*nf,1.);}` })); b.visible = false; b.frustumCulled = false; b.renderOrder = 7; b.t = 0; fxRoot.add(b); beams.push(b); }
}
function beam(a, b, w, col, dur = .05, key = null, nr = .16) { let m = key && beams.find(x => x.key === key && x.visible) || beams.find(x => !x.visible); if (!m) return; m.key = key; m.visible = true; m.t = m.d = dur; m.position.copy(a); _p.subVectors(b, a); const L = _p.length(); m.quaternion.setFromUnitVectors(_ax.set(0, 1, 0), _p.normalize()); m.scale.set(w, L, w); m.w = w; m.material.uniforms.L.value = L; m.material.uniforms.nr.value = nr; m.material.uniforms.w.value = w; m.material.uniforms.c.value.set(col); m.material.uniforms.a.value = 1; }
function updateFx(dt) {
  smokeP.update(dt); glowP.update(dt); updateBlasts(dt); updateDebris(dt); updateGore(dt); decals.material.uniforms.lit.value = lerp(1, .22, U.uNight.value);
  for (const l of lights) { l.u.t += dt; l.intensity = l.u.i * Math.max(0, 1 - l.u.t / l.u.d) ** 2; }
  for (const b of beams) if (b.visible) { b.t -= dt; const k = clamp(b.t / b.d, 0, 1); b.material.uniforms.a.value = k; b.scale.x = b.scale.z = b.w * (.4 + .6 * k); if (b.t <= 0) b.visible = false; }
}
