// ============================================================ RIGS: procedural mechs and kaiju
const flatN = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
// chamfered box, optionally tapered: tx/tz scale the top face, bx/bz the bottom
function cbox(w, h, d, c = .4, tx = 1, tz = 1, bx = 1, bz = 1, shz = 0) {
  const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(c, w * .45, h * .45, d * .45)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h + .5; p.setX(i, p.getX(i) * lerp(bx, tx, k)); p.setZ(i, p.getZ(i) * lerp(bz, tz, k) + shz * (k - .5)); } return flatN(g);
}
const cy = (a, b, h, s = 14) => flatN(new THREE.CylinderGeometry(a, b, h, s)), sph = (r, a = 14, b = 10) => { const g = new THREE.SphereGeometry(r, a, b).toNonIndexed(); g.deleteAttribute('uv'); return g; }, tor = (r, t, a = 8, b = 20) => { const g = new THREE.TorusGeometry(r, t, a, b).toNonIndexed(); g.deleteAttribute('uv'); return g; };
function hose(pts, r) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 14, r, 6).toNonIndexed(); g.deleteAttribute('uv'); return g; }

const PAINT_F = `varying vec3 vO,vON;uniform vec3 uA;uniform vec3 uRimC;uniform float uPanel,uWear,uHurtM,uHitM;vec3 pEm;float pRo,pMe;vec2 pB;`;
function paint(color, { metal = .35, rough = .5, panel = 2.4, wear = .5, dry = false, plates = null } = {}) {
  const u = { uPanel: { value: panel }, uWear: { value: wear }, uHurtM: { value: 0 }, uHitM: { value: 0 } }; if (dry) { u.uWet = { value: 0 }; u.uSnow = { value: 0 }; }
  if (plates) u.uPl = plates; const P_ = plates ? PLATE_V : { h: '', m: '' };
  const m = patchMat(new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough }), plates ? 'paintP' : 'paint', {
    vHead: 'varying vec3 vO,vON;' + P_.h, vMain: 'vO=position;vON=normal;' + P_.m, fHead: PAINT_F.replace('uniform vec3 uA;', '') + (plates ? 'flat varying vec4 vPl;' : ''),
    normal: plates ? 'if(vPl.x>.12){vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));vec3 cr=vec3(vn3(vO*1.6),vn3(vO*1.6+9.),vn3(vO*1.6+21.))-.5;normal=normalize(mix(normal,fn,min(1.,vPl.x*1.6))+cr*vPl.x*.9);}' : '',
    color: `{vec3 n=abs(vON);vec2 q=n.x>n.y&&n.x>n.z?vO.zy:n.y>n.z?vO.xz:vO.xy;float fw=max(fwidth(q.x),fwidth(q.y));float lod=1.-smoothstep(.06,.4,fw);pEm=vec3(0);
    vec2 g=q/uPanel;vec2 id=floor(g),f=fract(g);vec2 mg=vec2(floor(q.x/(uPanel*3.)),floor(q.y/(uPanel*2.)));
    vec2 e=vec2(min(h21(vec2(id.x,mg.y)+.5)>.52?f.x:9.,h21(vec2(id.x+1.,mg.y)+.5)>.52?1.-f.x:9.),min(h21(vec2(id.y,mg.x)+7.5)>.5?f.y:9.,h21(vec2(id.y+1.,mg.x)+7.5)>.5?1.-f.y:9.))*uPanel;float ed=min(e.x,e.y);float line=1.-smoothstep(.018,.018+max(.045,fw),ed);
    float h=h21(id);vec3 c=diffuseColor.rgb*(.95+.08*h);c=mix(c,c*.62,step(.94,h));
    vec2 rv=abs(e-.2);float riv=1.-smoothstep(.05,.08,length(min(rv,vec2(1.))));c*=1.-.25*riv*lod*step(.6,h);
    float gr=fbm3(vO*.35),fi=fbm3(vO*2.3);float chip=smoothstep(.76-uWear*.08,.78,fi+(1.-smoothstep(0.,.4,ed))*.2*uWear);
    pRo=roughnessFactor0;pMe=metalnessFactor0;
    c=mix(c,vec3(.36,.36,.37),chip*.85);pMe=mix(pMe,.9,chip);pRo=mix(pRo,.42,chip);
    float str=smoothstep(.5,.8,fbm2(vec2(q.x*1.6,q.y*.18)+7.));c*=1.-.4*str*gr*1.4;c=mix(c,c*vec3(.55,.42,.32),smoothstep(.55,.8,gr)*.5);
    c*=1.-.6*line*lod;pRo=mix(pRo,.9,line*lod);
    float sc=smoothstep(1.05-uHurtM,.95-uHurtM*.6,fbm3(vO*.5+5.));c=mix(c,vec3(.02,.018,.016),sc*.9*step(.02,uHurtM));pRo=mix(pRo,.95,sc*step(.02,uHurtM));
    float hot=smoothstep(.025,0.,abs(fbm3(vO*.5+5.)-(1.-uHurtM*.75)))*step(.25,uHurtM);pEm+=vec3(2.6,.7,.12)*hot*(.6+.4*sin(uTime*5.+vO.y));
    pEm+=vec3(1.,.85,.6)*step(.975,h21(id*1.7+9.))*step(max(abs(f.x-.5),abs(f.y-.5)),.13)*lod*mix(.3,1.6,uNight);pEm+=vec3(1.,.8,.6)*uHitM*.3;float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.5);pEm+=c*uRimC*(.35+3.*rim);
    float rnl=smoothstep(.55,.75,vn2(vec2(q.x*2.,q.y*.5+uTime*1.3)));pRo=mix(pRo,.16,uWet*(.45+.4*rnl));c*=1.-.25*uWet;
    PLATEX diffuseColor.rgb=c;}`.replace('PLATEX', plates ? 'float bu=smoothstep(1.02-vPl.x*.75,.98-vPl.x*.45,fbm3(vO*.75+3.)+.12*vPl.x)*step(.05,vPl.x);c=mix(c,vec3(.03,.026,.022),bu);pRo=mix(pRo,.95,bu);pMe=mix(pMe,.2,bu);float hn=fbm3(vO*.75+3.);pEm+=vec3(2.6,.62,.1)*vPl.w*smoothstep(.09,0.,abs(hn-(.98-vPl.x*.5)))*(.3+fi)+vec3(1.1,.22,.03)*vPl.w*smoothstep(.5,.75,hn)*.8;' : '').replace(/roughnessFactor0/g, 'roughness').replace(/metalnessFactor0/g, 'metalness'),
    rough: 'roughnessFactor=pRo;', metal: 'metalnessFactor=pMe;', emissive: 'totalEmissiveRadiance+=pEm;'
  }, u); m.u = u; return m;
}
// one texel per armour plate: x dent, y gone, z hanging loose, w heat
const PLATE_V = { h: 'attribute float aPl;attribute vec3 aPc;uniform sampler2D uPl;flat varying vec4 vPl;', m: `{vec4 ps=texelFetch(uPl,ivec2(int(aPl+.5),0),0);vPl=ps;vec3 dn=normalize(vec3(aPc.x,0.,aPc.z)+1e-3);transformed+=sin(position.yzx*1.9+aPl*2.3)*ps.x*.42-dn*ps.x*.25;if(ps.z>.001){vec3 rl=transformed-aPc;float a=ps.z,cs=cos(a),sn=sin(a);rl=vec3(rl.x,rl.y*cs-rl.z*sn,rl.y*sn+rl.z*cs);a*=.6;cs=cos(a);sn=sin(a);rl=vec3(rl.x*cs-rl.y*sn,rl.x*sn+rl.y*cs,rl.z);transformed=aPc+rl+dn*ps.z*1.4-vec3(0.,ps.z*1.6,0.);}if(ps.y>.5)transformed=aPc;}` };
function plateDepth(uPl) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.uniforms.uPl = uPl; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PLATE_V.h.replace('flat varying vec4 vPl;', '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PLATE_V.m.replace('vPl=ps;', '')); }; m.customProgramCacheKey = () => 'plateDepth'; return m; }
// armour box built from separate panels with a hollow inside
function shell(w, h, d, { tx = 1, tz = 1, bx = 1, bz = 1, shz = 0, cell = 5, t = .75, top = true } = {}) {
  const out = [], n = l => Math.max(1, Math.round(l / cell)), fix = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = clamp(p.getY(i) / h + .5, 0, 1); p.setX(i, p.getX(i) * lerp(bx, tx, k)); p.setZ(i, p.getZ(i) * lerp(bz, tz, k) + shz * (k - .5)); } g.computeVertexNormals(); out.push(g); };
  const face = (U_, V_, place) => { const a = n(U_), b = n(V_); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) fix(place(U_ / a - .1, V_ / b - .1, (i + .5) / a * U_ - U_ / 2, (j + .5) / b * V_ - V_ / 2)); };
  for (const s of [-1, 1]) { face(w, h, (a, b, u, v) => cbox(a, b, t, .22).translate(u, v, s * (d / 2 - t / 2))); face(d - t * 2, h, (a, b, u, v) => cbox(t, b, a, .22).translate(s * (w / 2 - t / 2), v, u)); }
  if (top) face(w - t * 2, d - t * 2, (a, b, u, v) => cbox(a, t, b, .22).translate(u, h / 2 - t / 2, v)); return out;
}
const glowMat = (c, i = 3) => { const m = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: i, roughness: .4 }); m.base = i; return m; };

class Builder {        // collects parts per bone + material, then welds each set into one mesh
  constructor(plateMats = null) { this.b = {}; this.pm = plateMats; this.plates = []; }
  add(bone, mat, g, p = [0, 0, 0], r = [0, 0, 0], s = null) { if (s) g.scale(...s); g.applyMatrix4(_m4.makeRotationFromEuler(new THREE.Euler(...r))); g.translate(...p); if (this.pm?.includes(mat) && this.plates.length < 510) this.tag(bone, mat, g); ((this.b[bone] ||= {})[mat] ||= []).push(g); return this; }
  tag(bone, mat, g) { g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(V()), s = b.getSize(V()), n = g.attributes.position.count, id = this.plates.length, a = new Float32Array(n).fill(id), q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q[i * 3] = c.x; q[i * 3 + 1] = c.y; q[i * 3 + 2] = c.z; } g.setAttribute('aPl', new THREE.BufferAttribute(a, 1)); g.setAttribute('aPc', new THREE.BufferAttribute(q, 3)); this.plates.push({ id, bone, mat, geo: g, c, r: Math.max(s.x, s.y, s.z) / 2, x: 0, gone: false, z: 0, zv: 0 }); }
  shell(bone, mat, dims, o, p, r) { for (const g of shell(...dims, o)) this.add(bone, mat, g, p, r); return this; }
  both(bone, mat, mk, p, r = [0, 0, 0]) { this.add(bone, mat, mk(), p, r); this.add(bone, mat, mk(), [-p[0], p[1], p[2]], [r[0], -r[1], -r[2]]); }
  greeble(bone, mat, seed, n, c, sz, ax) { const R = rng(seed); for (let i = 0; i < n; i++) { const w = .3 + R() * 1.3, h = .3 + R() * 1.3, d = .25 + R() * .6; const p = [c[0] + (R() - .5) * sz[0], c[1] + (R() - .5) * sz[1], c[2] + (R() - .5) * sz[2]]; this.add(bone, mat, R() < .7 ? cbox(ax === 0 ? d : w, ax === 1 ? d : h, ax === 2 ? d : w, .08) : cy(.25 + R() * .3, .3 + R() * .3, d + .4, 8), p, ax === 2 ? [1.57 * (R() < .3), 0, 0] : [0, 0, 0]); } }
  weld(bone, mats, node) { for (const k in this.b[bone] || {}) { const m = new THREE.Mesh(mergeGeometries(this.b[bone][k]), mats[k]); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (this.pm?.includes(k)) m.customDepthMaterial = this.depth; if (k === 'K') { this.bi = this.bi || {}; const id = this.bi[bone] ??= Object.keys(this.bi).length, c = m.geometry.attributes.position.count; m.geometry.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(c).fill(id), 1)); } node.add(m); } }
}
// two-bone solve in the parent's space; limbs are modelled hanging down -Y with their front on the pole side
const _u = V(), _w = V(), _k = V(), _bx = V(), _by = V(), _bz = V(), _bm = new THREE.Matrix4();
function orient(node, from, to, pole) { _by.subVectors(from, to).normalize(); _bz.copy(pole).addScaledVector(_by, -pole.dot(_by)).normalize().negate(); _bx.crossVectors(_by, _bz); _bm.makeBasis(_bx, _by, _bz); node.quaternion.setFromRotationMatrix(_bm); node.position.copy(from); }
function solveLimb(up, lo, H, T, L1, L2, pole) {
  _u.subVectors(T, H); let d = clamp(_u.length(), Math.abs(L1 - L2) + .1, (L1 + L2) * .999); _u.normalize(); const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); _w.copy(pole).addScaledVector(_u, -pole.dot(_u)).normalize();
  _k.copy(H).addScaledVector(_u, a).addScaledVector(_w, h); const K = _k.clone(), E = V().copy(H).addScaledVector(_u, d); orient(up, H, K, pole); orient(lo, K, E, pole); return E;
}

// ---- MECHS. Metres. A stock frame stands about 72 m to the crown.
const CHASSIS = {
  vanguard: { name: 'VG-7 Vanguard', role: 'All-rounder', desc: '203 mm autocannon, plasma lance, chainblade. The one on the poster.', A: 0x24405f, B: 0xb5bcc4, C: 0xc4511f, glow: 0x59c8ff, core: 0xffa640, bulk: 1, speed: 21, turn: 1.5, hp: 1, gun: 'cannon', scale: 1 },
  bulwark: { name: 'BW-2 Bulwark', role: 'Assault', desc: 'Slowest and toughest. A coilgun that shoots through buildings.', A: 0x4c5138, B: 0x2c2f2c, C: 0xd0a018, glow: 0xffc04a, core: 0xff7a30, bulk: 1.22, speed: 15.5, turn: 1.15, hp: 1.4, gun: 'rail', scale: 1.06 },
  striker: { name: 'ST-9 Striker', role: 'Skirmisher', desc: 'Light frame, fast feet, twin-barrel rotary gun. Do not stand still.', A: 0x8d1f1c, B: 0x33363b, C: 0xd8d8d4, glow: 0x7dffb0, core: 0x7dffb0, bulk: .84, speed: 27, turn: 2, hp: .78, gun: 'gat', scale: .95 },
  jackal: { name: 'Jackal', role: 'Raider mech', A: 0x4a463e, B: 0x1d1d1f, C: 0x8c2a1c, glow: 0xff4030, core: 0xff4030, bulk: .82, speed: 22, turn: 1.3, hp: .55, gun: 'gat', scale: .9, foe: 'mech' },
  warden: { name: 'Warden', role: 'Line mech', A: 0x35383f, B: 0x6d6f73, C: 0xb06a10, glow: 0xff5a28, core: 0xff5a28, bulk: 1, speed: 15, turn: .95, hp: .95, gun: 'cannon', scale: 1, foe: 'mech' },
  goliath: { name: 'Goliath', role: 'Assault mech', A: 0x2a1f25, B: 0x57545a, C: 0xa01828, glow: 0xff2050, core: 0xff2050, bulk: 1.28, speed: 11.5, turn: .75, hp: 1.6, gun: 'rail', scale: 1.14, foe: 'mech' }
};
function plateTex() { const t = new THREE.DataTexture(new Float32Array(512 * 4), 512, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return { value: t }; }
const partBones = (b) => ({ hd: ['head', 'neck', 'jaw'], ct: ['torso', 'hip'], la: ['uaL', 'laL'], ra: ['uaR', 'laR'], ll: ['thL', 'shL', 'ftL'], rl: ['thR', 'shR', 'ftR'], tl: ['tl0', 'tl1', 'tl2', 'tl3', 'tl4', 'tl5', 'tl6', 'tl7', 'tl8'] });
function buildMech(sp) {
  const k = sp.bulk, B = new Builder(['A', 'B', 'C']), uPl = plateTex(), root = new THREE.Group(), n = {};
  const mats = { A: paint(sp.A, { plates: uPl }), B: paint(sp.B, { panel: 1.8, plates: uPl }), C: paint(sp.C, { panel: 3, plates: uPl }), H: new THREE.MeshStandardMaterial({ color: 0xa8401a, roughness: .7 }), Y: new THREE.MeshStandardMaterial({ color: 0x9a7a1c, roughness: .6, metalness: .3 }), M: paint(0x2b2d31, { metal: .85, rough: .45, panel: 1.3, wear: .3 }), S: paint(0x8b8f94, { metal: 1, rough: .28, panel: 5, wear: .2 }), G: glowMat(sp.glow, 4), R: glowMat(sp.core, 5), T: glowMat(0xff7a30, 0), L: glowMat(0xfff0d0, 6) };
  for (const b of ['hip', 'waist', 'torso', 'head', 'uaL', 'uaR', 'laL', 'laR', 'thL', 'thR', 'shL', 'shR', 'ftL', 'ftR', 'blade']) n[b] = new THREE.Group();
  root.add(n.hip, n.thL, n.thR, n.shL, n.shR, n.ftL, n.ftR); n.hip.add(n.waist); n.waist.add(n.torso); n.torso.add(n.head, n.uaL, n.uaR, n.laL, n.laR); n.laR.add(n.blade); n.waist.position.y = 5;
  // hips
  B.add('hip', 'M', cbox(13 * k, 7, 9 * k, 1)).add('hip', 'A', cbox(7 * k, 9, 3, .8, 1, 1, .5, 1), [0, -1.5, -5.2 * k]).add('hip', 'A', cbox(8 * k, 8, 2.4, .8, 1, 1, .6, 1), [0, -1, 5.2 * k]).add('hip', 'C', cbox(3 * k, 5, .8, .3, 1, 1, .4, 1), [0, -1.5, -6.9 * k]).add('hip', 'S', cy(4.4 * k, 5 * k, 4, 20), [0, 4, 0]);
  B.both('hip', 'M', () => cy(3.4 * k, 3.4 * k, 5, 18), [7 * k, 0, 0], [0, 0, 1.57]); B.both('hip', 'A', () => cbox(2.2, 9, 8.5 * k, .7, 1, 1, .85, .7), [10.4 * k, -1, 0], [0, 0, .14]); B.greeble('hip', 'M', 5, 14, [0, 1, 5.2 * k], [10, 4, 1], 2);
  // torso
  B.add('torso', 'M', cy(4.6 * k, 5.2 * k, 6, 18), [0, 2, 0]).add('torso', 'M', cbox(12 * k, 6, 9 * k, 1, 1.2, 1.1), [0, 5, 0]);
  for (let i = 0; i < 3; i++) B.add('torso', 'B', cbox(10 * k - i * .8, 1.9, 10.5 * k, .5), [0, 7 - i * 2.1, -.3]);
  B.both('torso', 'S', () => cy(.55, .55, 8, 10), [4.6 * k, 4, -3.6 * k], [.1, 0, -.18]);
  B.shell('torso', 'A', [22 * k, 11, 13 * k], { tx: 1, tz: .9, bx: .62, bz: .8, cell: 5.4, t: .95 }, [0, 14, -.5]); B.shell('torso', 'A', [24.6 * k, 3.6, 9.4 * k], { cell: 6.4, t: .8 }, [0, 18.4, .8]);
  // under the plates: spine, ribs, reactor, plumbing
  B.add('torso', 'M', cbox(22 * k, 2.2, 3.4, .5), [0, 17.6, 1.6]).add('torso', 'R', sph(3.5 * k, 18, 12), [0, 12.4, -1.6]).add('torso', 'S', tor(4 * k, .45, 6, 20), [0, 12.4, -1.6]).add('torso', 'S', tor(4 * k, .45, 6, 20), [0, 12.4, -1.6], [0, 1.57, 0]).add('torso', 'M', cy(2.6 * k, 2.6 * k, 5.4, 16), [0, 12.4, -5.6 * k], [1.57, 0, 0]);
  for (let i = 0; i < 6; i++) B.add('torso', 'S', cy(1.5, 1.5, 1.3, 10), [0, 6.6 + i * 2.1, 4 * k]); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) B.add('torso', 'M', hose([[0, 9 + i * 2.5, 4 * k], [s * 6 * k, 9.4 + i * 2.5, 2.6 * k], [s * (7.4 + i * .7) * k, 9 + i * 2.5, -1.5], [s * 4.6 * k, 8.4 + i * 2.5, -4.6 * k]], .42)); B.add('torso', 'H', hose([[s * 2, 6, 3], [s * 5 * k, 10, 1], [s * 4.4 * k, 14, -2.4], [s * 8 * k, 17, 0]], .36)).add('torso', 'Y', hose([[s * 3, 6, 2], [s * 7 * k, 11, 2], [s * 6 * k, 16, -1]], .28)).add('torso', 'H', hose([[s * 3 * k, 12, -3], [s * 6.4 * k, 11, -4], [s * 8.4 * k, 14, -2.6], [s * 11 * k, 17, 0]], .3)).add('torso', 'S', cy(.6, .6, 8, 8), [s * 8 * k, 13, 1.5], [.1, 0, s * -.35]); }
  B.greeble('torso', 'M', 61, 20, [0, 11, 2], [11 * k, 7, 3], 2);
  B.both('torso', 'A', () => cbox(8.6 * k, 9, 5, 1.1, 1.05, .8, .7, .8), [5.6 * k, 14.6, -7 * k], [-.18, -.28, 0]); B.both('torso', 'B', () => cbox(6 * k, 3.2, 3, .7), [6.4 * k, 19.4, -5.6 * k], [.35, -.2, .06]); B.both('torso', 'C', () => cbox(1, 6.5, .7, .2), [9 * k, 14.8, -8.9 * k], [-.18, -.28, 0]);
  B.add('torso', 'S', tor(3.5 * k, .8, 8, 24), [0, 12.4, -8.7 * k]).add('torso', 'R', cy(2.9 * k, 2.9 * k, .8, 24), [0, 12.4, -8.4 * k], [1.57, 0, 0]).add('torso', 'M', tor(1.7 * k, .25, 6, 20), [0, 12.4, -8.95 * k]); for (let i = 0; i < 6; i++) B.add('torso', 'M', cbox(.4, 3 * k, .5, .1), [Math.cos(i * 1.047) * 1.9 * k, 12.4 + Math.sin(i * 1.047) * 1.9 * k, -9 * k], [0, 0, i * 1.047 + 1.57]);
  B.add('torso', 'A', cbox(9 * k, 4, 7, 1, .8, .8), [0, 21, 1.2]); B.both('torso', 'M', () => hose([[2.5, 8, -5.5 * k], [5, 9.5, -7.4 * k], [7, 8, -5]], .4), [0, 0, 0]);
  // reactor pack, exhausts
  B.add('torso', 'M', cbox(13 * k, 13, 6, 1, .85, .8), [0, 14, 8.4 * k]).add('torso', 'B', cbox(6 * k, 14, 3.4, .8, .8), [0, 14.5, 11 * k]); B.both('torso', 'M', () => cy(2.4 * k, 3 * k, 7, 16), [4.8 * k, 10, 11 * k], [-.5, 0, 0]); B.both('torso', 'T', () => cy(2.3 * k, 2.3 * k, .3, 16), [4.8 * k, 6.7, 12.9 * k], [-.5, 0, 0]); B.both('torso', 'S', () => cy(.7, .9, 9, 10), [2.2 * k, 23, 10 * k], [.25, 0, .1]); B.greeble('torso', 'M', 8, 26, [0, 14, 11.4 * k], [13 * k, 11, 1], 2);
  // shoulder racks: missiles and floodlights
  B.both('torso', 'B', () => cbox(6.4 * k, 5, 7.5, .6), [10.5 * k, 23.4, 3]); B.both('torso', 'M', () => cbox(5.8 * k, 4.4, .6, .2), [10.5 * k, 23.4, -.9]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) B.add('torso', 'C', cy(.62, .62, .5, 10), [s * (10.5 * k + (i - 1) * 1.75 * k), 22.4 + j * 1.9, -1.2], [1.57, 0, 0]);
  B.both('torso', 'L', () => cbox(1.6, .8, .3, .1), [10 * k, 20.3, -4.9 * k]);
  // head
  B.add('head', 'M', cy(2.2, 2.8, 4, 12), [0, 1, 0]).add('head', 'A', cbox(5.4, 5.6, 6.4, 1, .75, .8), [0, 4.6, -.6]).add('head', 'B', cbox(3.6, 2.4, 2, .5, 1, 1, .7, .7), [0, 2.6, -3.6]).add('head', 'G', cbox(4.5, .9, .9, .2), [0, 4.9, -3.55]).add('head', 'A', cbox(5, 1.4, 3, .4, .8, .6), [0, 6.3, -2.5], [.25, 0, 0]).add('head', 'C', cbox(.7, 2.8, 5, .2, 1, .5), [0, 8, .2]); B.both('head', 'M', () => cbox(1, 3, 3.4, .3), [3, 4.4, 0]); B.both('head', 'S', () => cy(.08, .16, 6, 6), [3.2, 8, 1.2], [.2, 0, -.15]);
  // arms
  for (const s of ['L', 'R']) {
    const m = s === 'L' ? -1 : 1, u = 'ua' + s, l = 'la' + s;
    B.add(u, 'M', sph(3.5 * k, 16, 12)).add(u, 'M', cy(2.2 * k, 1.9 * k, 11, 14), [0, -6, 0]).shell(u, 'A', [9 * k, 8.6, 10 * k], { tx: .72, tz: .75, bx: 1.05, cell: 4.7, t: .85 }, [m * 1.6 * k, 1.4, 0], [0, 0, m * -.12]).add(u, 'C', cbox(1, 5, 7 * k, .3, 1, .7), [m * 6.3 * k, 1, 0], [0, 0, m * -.12]).add(u, 'B', cbox(8 * k, 1.4, 8.6 * k, .4), [m * 2.2 * k, 6, 0], [0, 0, m * -.12]).shell(u, 'B', [4.8 * k, 5.6, 4.8 * k], { cell: 5.5, t: .5, top: false }, [0, -7.4, 0]).add(u, 'H', hose([[1.8 * k, -1, 1.6], [2.3 * k, -5, 2], [1.4 * k, -11, 1.8]], .26)).add(u, 'S', cy(.5, .5, 8, 8), [2 * k, -6, 1.8 * k]).add(u, 'S', cy(.5, .5, 8, 8), [-2 * k, -6, 1.8 * k]);
    B.add(l, 'M', cy(2.6 * k, 2.6 * k, 6.4 * k, 16), [0, 0, 0], [0, 0, 1.57]).shell(l, 'A', [6.4 * k, 12, 6.8 * k], { tx: .85, tz: .85, bx: 1.05, cell: 4.4, t: .7 }, [0, -7.4, 0]).shell(l, 'B', [7.6 * k, 4.6, 8 * k], { cell: 4.2, t: .6, top: false }, [0, -10.8, 0]).add(l, 'M', cy(1.5 * k, 1.8 * k, 14, 12), [0, -7, 0]).add(l, 'S', cy(.42, .42, 11, 8), [1.7 * k, -7, 1.5 * k]).add(l, 'S', cy(.42, .42, 11, 8), [-1.7 * k, -7, 1.5 * k]).add(l, 'S', cy(.42, .42, 11, 8), [0, -7, -2 * k]).add(l, 'H', hose([[1.2, -1, -1.8], [2.2 * k, -6, -1.4], [1, -13, -1.6]], .24)).add(l, 'Y', hose([[-1.2, -1, -1.8], [-2.2 * k, -7, -1.2], [-1, -13, -1.4]], .2)).add(l, 'C', cbox(7.35 * k, .8, 7.75 * k, .2), [0, -7.6, 0]).add(l, 'M', cbox(3, 9, 1.4, .3), [0, -6, 4 * k]);
    // fist
    B.add(l, 'M', cy(2, 2.3, 2.4, 12), [0, -14, 0]).add(l, 'M', cbox(5.6 * k, 4.6, 5 * k, .8), [0, -17, 0]); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.42 * k; B.add(l, 'B', cbox(1.28 * k, 2.6, 2.4 * k, .3), [x, -19.4, .9 * k]).add(l, 'M', cbox(1.2 * k, 2.2, 2.2 * k, .3), [x, -18.7, -2 * k]); } B.add(l, 'B', cbox(1.6, 3, 1.8, .4), [-m * 3.4 * k, -17, -1.2 * k], [0, 0, m * .3]);
    B.greeble(l, 'M', 20 + m, 10, [0, -6, -3.6 * k], [4, 8, .6], 2);
    if (s === 'R') { // main gun rides on top of the right forearm
      const gz = 5.2 * k; if (sp.gun === 'cannon') { B.add(l, 'M', cbox(4.4, 9, 3.6, .6), [0, -6, gz]).add(l, 'S', cy(1.15, 1.3, 16, 14), [0, -16, gz]).add(l, 'M', cy(1.7, 1.7, 2.6, 14), [0, -23, gz]).add(l, 'C', cbox(4.7, 1, 3.9, .2), [0, -9, gz]); }
      else if (sp.gun === 'rail') { B.add(l, 'M', cbox(5, 9, 4.4, .7), [0, -5, gz]); for (const a of [-1.2, 1.2]) B.add(l, 'S', cbox(1, 21, 2.4, .25), [a, -15, gz]); for (let i = 0; i < 6; i++) B.add(l, 'G', cbox(1.3, .5, 2.1, .1), [0, -8 - i * 2.8, gz]).add(l, 'M', cbox(4, .8, 3.2, .2), [0, -9.4 - i * 2.8, gz]); }
      else { B.add(l, 'M', cy(2, 2, 7, 14), [0, -6, gz]); for (const a of [-1.4, 1.4]) for (let i = 0; i < 5; i++) B.add(l, 'S', cy(.32, .32, 12, 7), [a + Math.cos(i * 1.257) * .8, -14, gz + Math.sin(i * 1.257) * .8]); for (const y of [-10, -18.5]) B.add(l, 'M', cbox(5, .9, 2.6, .3), [0, y, gz]); }
      B.add('blade', 'S', cbox(2.6, 27, .55, .2, 1, 1, .35, .6), [0, -13, 0]).add('blade', 'M', cbox(1.2, 25, 1, .2, 1, 1, .5, .6), [-.6, -12, 0]); for (let i = 0; i < 15; i++) B.add('blade', 'R', cbox(.9, 1, .7, .1), [1.35 - i * .055, -2 - i * 1.6, 0], [0, 0, .5]); n.blade.position.set(-m * -4.4 * k, -8, 0);
    } else { B.add(l, 'M', cbox(3.6, 11, 3.4, .7), [0, -7, 5.1 * k]).add(l, 'S', cy(1.5, 1, 4, 12), [0, -14.5, 5.1 * k]).add(l, 'G', cy(.9, .9, .4, 12), [0, -16.6, 5.1 * k]); for (let i = 0; i < 4; i++) B.add(l, 'G', cbox(3.8, .4, 1.4, .1), [0, -4 - i * 2.2, 6 * k]); }
  }
  // legs: thigh 17 m, shin 17 m
  for (const s of ['L', 'R']) {
    const m = s === 'L' ? -1 : 1, t = 'th' + s, h = 'sh' + s, f = 'ft' + s;
    B.add(t, 'M', cy(2.6 * k, 2.3 * k, 16, 14), [0, -8, 0]).shell(t, 'A', [7.2 * k, 11.5, 7.8 * k], { bx: .8, bz: .8, cell: 5, t: .85 }, [0, -6.6, -.4]).add(t, 'S', cy(.6, .6, 13, 8), [2.2 * k, -8, -1.8 * k]).add(t, 'S', cy(.6, .6, 13, 8), [-2.2 * k, -8, -1.8 * k]).add(t, 'H', hose([[2.6 * k, -2, 1], [3 * k, -7, 1.8], [2, -14, 1]], .32)).add(t, 'B', cbox(5 * k, 8, 1.4, .5, 1, 1, .7, 1), [0, -6.4, -4.2 * k]).add(t, 'C', cbox(1, 6, 5, .3), [m * 3.6 * k, -6, 0]); for (const a of [-1.6, 1.6]) B.add(t, 'S', cy(.55, .55, 10, 8), [a * k, -11, 3.1 * k], [.1, 0, 0]);
    B.add(h, 'M', cy(3 * k, 3 * k, 7 * k, 18), [0, 0, 0], [0, 0, 1.57]).add(h, 'S', cy(1.4, 1.4, 7.6 * k, 12), [0, 0, 0], [0, 0, 1.57]).add(h, 'A', cbox(6.4 * k, 6.4, 3.4, 1, .7, .8), [0, .6, -3.7 * k], [-.1, 0, 0]).add(h, 'M', cy(2.2 * k, 2 * k, 16, 12), [0, -8, 0]).shell(h, 'A', [7.6 * k, 12.4, 8.4 * k], { tx: .82, tz: .8, bx: 1.08, cell: 5, t: .85, top: false }, [0, -9.6, .2]).add(h, 'S', cy(.55, .55, 13, 8), [2.1 * k, -9, -1.6 * k]).add(h, 'S', cy(.55, .55, 13, 8), [-2.1 * k, -9, -1.6 * k]).add(h, 'Y', hose([[-2.4 * k, -3, 1], [-2.9 * k, -8, 1.6], [-1.6, -15, 1]], .28)).add(h, 'B', cbox(5 * k, 9.4, 1.6, .5, .8, 1, 1, 1), [0, -9.8, -4.6 * k], [.06, 0, 0]).add(h, 'C', cbox(5.1 * k, .9, 1.8, .2), [0, -13, -4.8 * k]).add(h, 'M', cbox(4.6 * k, 8, 2, .5), [0, -8, 4.8 * k]); for (const a of [-1.2, 1.2]) B.add(h, 'M', cy(1, 1.3, 3, 10), [a * k, -12.4, 5.2 * k]).add(h, 'T', cy(.95, .95, .2, 10), [a * k, -14, 5.2 * k]); B.greeble(h, 'M', 30 + m, 10, [m * 4 * k, -8, 0], [.6, 9, 5], 0);
    B.add(f, 'M', sph(2.5 * k, 14, 10)).add(f, 'A', cbox(8.4 * k, 3.6, 12, 1, .7, .6, 1, 1, 2), [0, -2.4, -1.6]).add(f, 'M', cbox(9 * k, 1.5, 13.6, .4), [0, -3.8, -1.4]).add(f, 'B', cbox(7 * k, 2.2, 3.4, .6, .8, .6), [0, -2.8, -8.3]).add(f, 'S', cy(.5, .5, 4, 8), [0, .4, 2.6], [.7, 0, 0]); for (const a of [-2.7, 0, 2.7]) B.add(f, 'M', cbox(2.2 * k, 1.8, 2.6, .4), [a * k, -3.6, -9.8]);
  }
  B.depth = plateDepth(uPl); for (const b in n) B.weld(b, mats, n[b]);
  n.head.position.set(0, 22, -1.5); n.blade.visible = false; root.scale.setScalar(sp.scale);
  const sh = 15.4 * k;
  return { kind: 'mech', plates: B.plates, uPl, root, n, mats, sp, L1: 17, L2: 17, hipX: 7 * k, hipY: 36, ankle: 4.6, shoulder: V(sh, 17, 0), A1: 12, A2: 18, eye: V(0, 26.4, -7.4), rest: { L: V(-(sh - .5), 16.5, -24), R: V(sh - .5, 16.5, -24) }, height: 72, gunY: -23, gunZ: 5.2 * k, stance: 7.4 * k };
}

// ---- KAIJU. Skin is one displaced hull per bone; the glow lives under it.
const KAIJU = {
  mawler: { name: 'MAWLER', role: 'Category III · brawler', skin: [.16, .2, .21], belly: [.42, .38, .3], glow: 0x20d8ff, bulk: 1, scale: 1.02, hp: 2300, speed: 19, turn: 1.05, crest: 'blade', dmg: 1, atk: ['swipe', 'swipe', 'smash', 'charge', 'grab'] },
  bilehorn: { name: 'BILEHORN', role: 'Category III · acid spitter', skin: [.26, .2, .12], belly: [.5, .42, .22], glow: 0xb4ff28, bulk: .9, scale: .96, hp: 1900, speed: 17, turn: 1.15, crest: 'horns', dmg: .85, atk: ['swipe', 'spit', 'spit', 'smash', 'grab'] },
  tyrannus: { name: 'TYRANNUS', role: 'Category V · apex', skin: [.09, .085, .1], belly: [.25, .16, .15], glow: 0xff3a18, bulk: 1.18, scale: 1.4, hp: 5600, speed: 17, turn: .8, crest: 'crown', dmg: 1.5, atk: ['swipe', 'smash', 'breath', 'charge', 'breath', 'grab'] }
};
function hull(rings, seg = 26, amp = .5, seed = 1) {   // rings: [x,y,z, rx, ry(back/forth), tilt]
  const pts = [], sub = 5, R = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sub; j++) { const t = j / sub, a = rings[Math.max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[Math.min(rings.length - 1, i + 2)]; R.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } R.push(rings[rings.length - 1]);
  const pos = [], idx = [], c = V(), t = V(), sx = V(), sy = V(); for (let i = 0; i < R.length; i++) { const p = R[i], q = R[Math.min(R.length - 1, i + 1)], o = R[Math.max(0, i - 1)]; t.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); sx.set(1, 0, 0).addScaledVector(t, -t.x); if (sx.lengthSq() < .05) sx.set(0, 0, 1).addScaledVector(t, -t.z); sx.normalize(); sy.crossVectors(sx, t);
    for (let j = 0; j <= seg; j++) { const a = j / seg * 6.2832; c.set(p[0], p[1], p[2]); const w = 1 + amp * .06 * (Math.sin(a * 5 + i * .7 + seed) + Math.sin(a * 9 - i * 1.3) * .6 + Math.sin(i * 1.9 + seed) * .8); c.addScaledVector(sx, Math.cos(a) * Math.max(.02, p[3]) * w).addScaledVector(sy, Math.sin(a) * Math.max(.02, p[4]) * w); pos.push(c.x, c.y, c.z); } }
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N_ = g.attributes.normal; for (let i = 0; i < R.length; i++) { const a = i * (seg + 1), b = a + seg; const x = N_.getX(a) + N_.getX(b), y = N_.getY(a) + N_.getY(b), z = N_.getZ(a) + N_.getZ(b), l = Math.hypot(x, y, z) || 1; N_.setXYZ(a, x / l, y / l, z / l); N_.setXYZ(b, x / l, y / l, z / l); } return g.toNonIndexed();
}
function spike(len, r, bend = .3, seg = 7) { const rr = []; for (let i = 0; i <= 5; i++) { const t = i / 5; rr.push([0, len * t, bend * len * t * t, r * (1 - t * .97), r * (1 - t * .97)]); } return hull(rr, seg, 0); }
function skinMat(sp) {
  const u = { uGl: { value: new THREE.Color(sp.glow) }, uPw: { value: 1 }, uHurtM: { value: 0 }, uHitM: { value: 0 }, uBel: { value: new THREE.Color(...sp.belly) }, uW: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uWb: { value: new Float32Array(10).fill(-1) } };
  const m = patchMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(...sp.skin), roughness: .62, side: THREE.DoubleSide }), 'skin', {
    vHead: 'varying vec3 vO,vON;attribute float aB;flat varying float vB;uniform vec4 uW[10];uniform float uWb[10];', vMain: 'vO=position;vON=normal;vB=aB;for(int i=0;i<10;i++)if(abs(uWb[i]-aB)<.5){float q=length(position-uW[i].xyz);transformed-=normal*smoothstep(uW[i].w,0.,q)*uW[i].w*.34;}', fHead: 'flat varying float vB;uniform vec4 uW[10];uniform float uWb[10];varying vec3 vO,vON;uniform vec3 uGl,uBel,uRimC;uniform float uPw,uHurtM,uHitM;vec3 kEm;float kRo,kH;float skinH(vec3 p){vec3 q=p*1.05;vec3 i=floor(q),f=fract(q);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 o=vec3(h31(i+g),h31(i+g+7.7),h31(i+g+3.3));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return smoothstep(0.,.35,b-a);}',
    color: `{float ce=skinH(vO),fi=fbm3(vO*2.6),bi=fbm3(vO*.13+3.);kH=ce*.45+fi*.7+fbm3(vO*.6)*.9;vec3 c=diffuseColor.rgb;c=mix(c,uBel,smoothstep(.4,1.05,-vON.z*.6-vON.y*.35+bi*.45-.1));c*=.66+.42*ce;c*=.6+.8*fi;c=mix(c,c*.4,smoothstep(.45,.7,bi));
    float v=abs(fbm3(vO*.16+11.)-.47);float ve=smoothstep(.02,.0,v)*(.2+.8*(1.-ce));float pu=.55+.45*sin(uTime*2.2-vO.y*.18);kEm=uGl*(ve*pu*1.5*uPw);float w=smoothstep(.1,0.,abs(fbm3(vO*.24+31.)-(.98-uHurtM*.5)))*step(.08,uHurtM);kEm+=uGl*w*2.4;c=mix(c,vec3(.05,.01,.01),smoothstep(.98-uHurtM*.5,1.08-uHurtM*.5,fbm3(vO*.24+31.)));kEm+=uGl*uHitM*.12+uHitM*.03;float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.5);kEm+=(c+.012)*uRimC*(.12+1.7*rim);
    kRo=mix(.75,.42,ce);kRo=mix(kRo,.18,uWet*.75);float wn=0.,wr=0.;for(int i=0;i<10;i++)if(abs(uWb[i]-vB)<.5){float q=length(vO-uW[i].xyz)+(fbm3(vO*.75)-.47)*uW[i].w*1.1,W=uW[i].w;wn=max(wn,smoothstep(W*.92,W*.74,q));wr=max(wr,smoothstep(W*1.3,W*.95,q));}c=mix(c,c*.25,wr);float fib=vn3(vec3(vO.x*2.4,vO.y*.5,vO.z*2.4));c=mix(c,mix(vec3(.2,.008,.012),vec3(.42,.05,.04),fib),wn);kEm=mix(kEm,uGl*(.03+1.1*smoothstep(.6,.78,fbm3(vO*.6+uTime*.12)))*uPw+vec3(.12,.01,.01)*fib,wn);kRo=mix(kRo,.42,wn);diffuseColor.rgb=c;}`, rough: 'roughnessFactor=kRo;',
    normal: `{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float hx=dFdx(kH),hy=dFdy(kH);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);float lod=1.-smoothstep(.2,1.4,length(fwidth(vO)));vec3 gr=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-gr*1.1*lod);}`, emissive: 'totalEmissiveRadiance+=kEm;'
  }, u); m.u = u; return m;
}
function buildKaiju(sp) {
  const k = sp.bulk, B = new Builder(['D', 'O', 'P']), uPl = plateTex(), root = new THREE.Group(), n = {}; const bone = paint(0xb8a98a, { metal: 0, rough: .6, panel: 60, wear: 0, plates: uPl });
  const mats = { K: skinMat(sp), O: bone, D: paint(0x1b191a, { metal: .1, rough: .5, panel: 40, wear: .1, plates: uPl }), P: paint(new THREE.Color(...sp.skin).multiplyScalar(.36).getHex(), { metal: .05, rough: .55, panel: 90, wear: .15, plates: uPl }), G: glowMat(sp.glow, 5), F: new THREE.MeshStandardMaterial({ color: 0x7a1622, roughness: .85, envMapIntensity: .3, emissive: 0x5a0a10, emissiveIntensity: .35, side: THREE.DoubleSide }) };
  for (const b of ['hip', 'waist', 'torso', 'neck', 'head', 'jaw', 'uaL', 'uaR', 'laL', 'laR', 'thL', 'thR', 'shL', 'shR', 'ftL', 'ftR']) n[b] = new THREE.Group();
  root.add(n.hip, n.thL, n.thR, n.shL, n.shR, n.ftL, n.ftR); n.hip.add(n.waist); n.waist.add(n.torso); n.torso.add(n.neck, n.uaL, n.uaR, n.laL, n.laR); n.neck.add(n.head); n.head.add(n.jaw); n.waist.position.y = 2;
  B.add('hip', 'K', hull([[0, 7, 1, 7, 7], [0, 3, 1, 10.5 * k, 9], [0, -3, 2, 10 * k, 9.5], [0, -8, 3, 4, 5], [0, -9, 3, .1, .1]], 26, .5, 2));
  B.add('torso', 'K', hull([[0, -6, 2, 8.5 * k, 8], [0, 1, 1, 10 * k, 9], [0, 8, -.5, 11 * k, 9.5], [0, 15, -3, 14 * k, 11.5], [0, 21, -6, 14.5 * k, 11], [0, 26, -9, 10 * k, 8.5], [0, 29, -12, 6.5, 6.5]], 34, .6, 4));
  for (const s of [-1, 1]) { B.add('torso', 'K', hull([[s * 5, 10, -10, .3, .3], [s * 6, 14, -12.5, 4.6 * k, 3], [s * 6.5, 19, -14.5, 5.6 * k, 3.4], [s * 6, 23, -14, 3.4, 2.4], [s * 6, 25, -13, .2, .2]], 14, .3)); for (let i = 0; i < 4; i++) B.add('torso', 'G', sph(.5, 8, 6), [s * (3 + i * 2.2), 9.5 + i * 1.2, -9.3 - i * .7], [0, 0, 0], [1, 2.2, .5]); }
  // overlapping hide: thick scutes that tear away
  const scute = (w, h) => { const g = sph(1, 10, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setXYZ(i, x * w * .5 * (1 - .32 * Math.max(0, -y)), y * h * .5, (p.getZ(i) - .35 * (1 - x * x)) * .95); } g.computeVertexNormals(); return g; };
  const hide = (b, rows, angs, W, H, flip = 1) => rows.forEach(([y, z, rx, rz], i) => angs.forEach((a, j) => { const q = a * flip + (i % 2) * .16 * flip; B.add(b, 'P', scute(W * (rx / 12 + .35) * 1.36, H * 1.24), [Math.sin(q) * rx * 1.01, y, z - Math.cos(q) * rz * 1.01], [-.16, -q, 0]); }));
  hide('torso', [[1, 1, 10 * k, 9], [8, -.5, 11 * k, 9.6], [15, -3, 14 * k, 11.5], [21, -6, 14.4 * k, 11]], [.85, 1.35, 1.85, 2.35, -.85, -1.35, -1.85, -2.35], 6, 8.4); hide('hip', [[3, 1, 10.5 * k, 9], [-3, 2, 10 * k, 9.5]], [.6, 1.4, 2.2, -.6, -1.4, -2.2], 6.6, 7.4);
  for (const s of ['L', 'R']) { const f = s === 'L' ? -1 : 1; hide('ua' + s, [[-2, 0, 5.4 * k, 5], [-9, 0, 4 * k, 4]], [.3, 1.2, 2.1, 3], 5.6, 7.6, f); hide('la' + s, [[-6, 0, 4.6 * k, 4.4], [-12.5, 0, 3.5 * k, 3.1]], [.4, 1.4, 2.4], 5.4, 7, f); hide('th' + s, [[-4, 0, 6.6 * k, 8], [-11.5, 0, 4.8 * k, 5.6]], [-.5, .3, 1.1, 1.9, 2.8], 5.6, 8.4, f); hide('sh' + s, [[-4, .8, 4.2 * k, 5.4], [-11, .4, 2.9 * k, 3.2]], [-.7, .1, .9, 1.8], 5, 7.4, f); }
  hide('neck', [[1, 0, 6.6, 6.4]], [1.1, 1.8, 2.6, -1.1, -1.8, -2.6], 5, 6.6);
  // dorsal plates
  const R = rng(7 + sp.hp); for (let i = 0; i < 7; i++) { const t = i / 6, y = -4 + t * 29, z = lerp(10, 2, t * t), h = (6 + Math.sin(t * 3.1) * 7) * (sp.crest === 'crown' ? 1.5 : 1); for (const s of sp.crest === 'horns' ? [-1, 1] : [-1, 0, 1]) B.add('torso', s ? 'D' : 'D', spike(h * (s ? .65 : 1), 1.7, .25), [s * 5.4 * k, y, z - Math.abs(s) * 1.6], [1.15 - t * .5, 0, -s * .5], [s ? 1 : .6, 1, 1.3]); B.add('torso', 'G', sph(.7, 6, 5), [0, y + 1.6, z + 1.1]); }
  // neck and head
  B.add('neck', 'K', hull([[0, -4, 3, 7.5, 7], [0, 1, 0, 6.6, 6.4], [0, 5, -4, 5.6, 5.8], [0, 7.5, -8, 5, 5]], 22, .5, 6));
  const skull = [[0, 0, 4, 3.4, 3.4], [0, 1.4, 0, 5.4, 4.6], [0, 1.8, -5, 5.7, 4.2], [0, 1, -10, 4.3, 3], [0, .4, -14.5, 3, 2.1], [0, -.2, -17.5, 1.7, 1.2], [0, -.4, -18.4, .1, .1]]; B.add('head', 'K', hull(skull, 24, .5, 9)); B.add('head', 'F', hull([[0, -1.5, -1, 3.4, 1.4], [0, -1.6, -8, 3.4, 1.2], [0, -1.4, -14, 2.2, .8], [0, -1.2, -16.5, .3, .2]], 12, 0));
  B.add('jaw', 'K', hull([[0, .6, 3, 3, 1.8], [0, -.6, -1, 4.8, 2], [0, -.9, -7, 4, 1.7], [0, -.6, -13, 2.5, 1.3], [0, -.2, -15.6, .2, .2]], 20, .5, 3)).add('jaw', 'F', hull([[0, .6, 0, 2.8, .6], [0, .7, -7, 2.6, .7], [0, .8, -12, 1.2, .3]], 10, 0));
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const t = i / 8, w = lerp(4.6, 1.7, t * t); B.add('head', 'O', spike(1.7 + (i % 3 === 1 ? 1.5 : 0), .42, .1, 6), [s * w, -.9 + t * .3, -4 - t * 12.6], [3.14, 0, s * -.12]).add('jaw', 'O', spike(1.4 + (i % 3 === 0 ? 1.6 : 0), .4, .1, 6), [s * w * .86, .5, -3 - t * 11], [0, 0, s * -.1]); }
    for (const [a, b, c, r] of [[4.4, 3.4, -8, .85], [4.9, 2.5, -5.6, .6], [3.6, 3.2, -10.6, .5]]) B.add('head', 'G', sph(r, 10, 8), [s * a, b, c]); B.add('head', 'D', hull([[s * 5.4, 4, -3.4, .3, .3], [s * 4.8, 4.6, -7, 1, .8], [s * 3.4, 4, -11.6, .3, .3]], 8, .2)); }
  if (sp.crest === 'blade') { B.add('head', 'D', hull([[0, 1, -17, .3, .5], [0, 4, -13, 1.1, 2], [0, 7.5, -5, 1.6, 3.4], [0, 11, 4, 1.4, 3], [0, 13, 12, .3, .6]], 10, .3)); for (const s of [-1, 1]) B.add('head', 'D', spike(9, 1.4, .4), [s * 4.4, 3, 2], [1.2, 0, -s * .7]); }
  if (sp.crest === 'horns') for (const s of [-1, 1]) { B.add('head', 'O', spike(15, 1.9, -.65), [s * 4.2, 4, -1], [-.4, 0, -s * .75]).add('head', 'O', spike(8, 1.2, -.5), [s * 3.4, 4.4, -6], [-.7, 0, -s * .35]); B.add('neck', 'K', hull([[s * 2, -2, -4, .3, .3], [s * 3.6, -2, -6, 4.2, 4], [s * 3, 1, -9, 3.6, 3.4], [s * 2, 3, -11, .3, .3]], 14, .4)).add('neck', 'G', sph(1.4, 8, 6), [s * 6.6, -1.2, -7.4]); }
  if (sp.crest === 'crown') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.add('head', 'D', spike(13 - i * 2.2, 1.6 - i * .2, .2), [s * (2.6 + i * 1.1), 4.4 - i * 1.1, 1 - i * .5], [.95 + i * .1, 0, -s * (.18 + i * .4)]);
  // arms, claws
  for (const s of ['L', 'R']) {
    const m = s === 'L' ? -1 : 1, u = 'ua' + s, l = 'la' + s; B.add(u, 'K', hull([[0, 5, 0, .2, .2], [0, 3.4, 0, 4.6 * k, 4.4], [0, -2, 0, 5.4 * k, 5], [0, -9, 0, 4 * k, 4], [0, -16, 0, 3.4 * k, 3.6]], 20, .6, 2)).add(u, 'D', spike(9, 1.8, .2), [m * 3.6, 2, 0], [0, 0, -m * 1]).add(u, 'D', spike(6, 1.4, .2), [m * 4, -3, 0], [0, 0, -m * 1.3]);
    B.add(l, 'K', hull([[0, 3, 0, 1, 1], [0, 1, 0, 3.6 * k, 3.8], [0, -6, 0, 4.6 * k, 4.4], [0, -13, 0, 3.4 * k, 3], [0, -17, 0, 4 * k, 2.8], [0, -20, 0, 3 * k, 2], [0, -21, 0, .2, .2]], 20, .6, 5)).add(l, 'D', spike(10, 1.6, -.4), [0, -4, -3], [-2.2, 0, 0]); for (let i = 0; i < 4; i++) B.add(l, 'K', hull([[(i - 1.5) * 2 * k, -18, 0, 1.2, 1.2], [(i - 1.5) * 2.5 * k, -22, -.8, 1.1, 1.1], [(i - 1.5) * 2.7 * k, -25, -2.2, .8, .8]], 8, .2)).add(l, 'O', spike(6.4, .85, -.45, 7), [(i - 1.5) * 2.7 * k, -24, -1.8], [3.14 + .1, 0, 0]);
    const t = 'th' + s, h = 'sh' + s, f = 'ft' + s; B.add(t, 'K', hull([[0, 5, 1, .3, .3], [0, 3, .6, 5.6 * k, 6.4], [0, -4, 0, 6.6 * k, 8], [0, -12, 0, 4.6 * k, 5.4], [0, -18, 0, 3.8 * k, 4.4], [0, -19.6, 0, .5, .5]], 22, .6, 7)).add(h, 'K', hull([[0, 3, 0, .4, .4], [0, 1.4, 0, 4 * k, 4.4], [0, -4, .8, 4.2 * k, 5.4], [0, -11, .4, 2.9 * k, 3.2], [0, -17, 0, 3 * k, 3.2], [0, -18.4, 0, .4, .4]], 20, .6, 1)).add(h, 'D', spike(6, 1.8, .1), [0, .6, -3.4], [-1.3, 0, 0]);
    B.add(f, 'K', hull([[0, 1, 5, .4, .4], [0, 0, 3.6, 3.4 * k, 3.4], [0, -1.6, -2, 4.6 * k, 3], [0, -2.8, -7, 5 * k, 1.9], [0, -3.4, -9.4, 3, 1]], 20, .5, 8)); for (const a of [-3.4, 0, 3.4]) B.add(f, 'K', hull([[a * k, -2.6, -6, 1.7, 1.7], [a * 1.2 * k, -3, -10, 1.6, 1.5], [a * 1.25 * k, -3.4, -12, .9, .9]], 9, .2)).add(f, 'O', spike(4.6, 1, -.25, 7), [a * 1.25 * k, -3, -11.4], [-1.75, 0, 0]);
  }
  // tail: links chase each other
  n.tail = []; const TN = 9; for (let i = 0; i < TN; i++) { const g = new THREE.Group(), r = 6.6 * (1 - i / TN) + .7, r2 = 6.6 * (1 - (i + 1) / TN) + .6; const b = 'tl' + i; B.add(b, 'K', hull([[0, 0, -2, r * .5, r * .5], [0, 0, 0, r, r * .95], [0, 0, 6, (r + r2) / 2, (r + r2) / 2], [0, 0, 10.5, r2, r2], [0, 0, 12, r2 * .4, r2 * .4]], 16, .5, i)); if (i < TN - 1) B.add(b, 'D', spike(5.5 - i * .4, 1.2, .2), [0, r * .8, 4], [.8, 0, 0]).add(b, 'G', sph(.5, 6, 5), [0, r * .93, 8]); else for (const s of [-1, 1]) B.add(b, 'O', spike(9, 1.1, .2), [s, 0, 8], [1.4, 0, -s * .35]); root.add(g); n.tail.push(g); n[b] = g; g.p = V(); }
  B.depth = plateDepth(uPl); for (const b in n) if (b !== 'tail') B.weld(b, mats, n[b]);
  n.neck.position.set(0, 26, -9); n.head.position.set(0, 9, -9.5); n.jaw.position.set(0, -2.2, 1); root.scale.setScalar(sp.scale); const sh = 14.5 * k;
  return { kind: 'kaiju', plates: B.plates, uPl, bi: B.bi, root, n, mats, sp, L1: 18, L2: 17.5, hipX: 9 * k, hipY: 36, ankle: 4.6, shoulder: V(sh, 21, -6), A1: 16, A2: 21, eye: V(0, 34, -24), rest: { L: V(-(sh + 4), 0, -20), R: V(sh + 4, 0, -20) }, height: 76, stance: 9.5 * k };
}

// ============================================================ WALK: one continuous cycle drives feet, hips, spine, arms and head together.
// phase 0 = right heel strikes, .5 = left heel strikes. Planted feet are locked to the ground and the body vaults over them.
const TAU = Math.PI * 2, cyc = (p, at, n = 1) => Math.cos(TAU * n * (p - at));
class Gait {
  constructor(u) { this.u = u; this.f = [-1, 1].map(s => ({ s, p: V(), from: V(), to: V(), t: 1, yaw: 0, y0: 0, pitch: 0, p0: 0, rel: 0, ay: 0, az: 0, j: 0, rate: 1 })); this.sway = 0; this.py = 0; this.stance = 1; this.ph = 0; this.w = 0; this.on = false; this.chest = 0; this.nod = 0; this.roll = 0; this.amp = 1; this.ampT = 1; this.surge = 0; this.reset(); }
  home(s, o = V()) { const u = this.u, st = u.rig.stance * u.sc * this.stance; return o.set(u.pos.x + Math.cos(u.yaw) * s * st, 0, u.pos.z - Math.sin(u.yaw) * s * st); }
  reset() { for (const f of this.f) { this.home(f.s, f.p); f.p.y = footH(f.p.x, f.p.z); f.t = 1; f.yaw = this.u.yaw - f.s * .1; f.pitch = 0; } this.on = false; }
  phase(f) { return ((this.ph + (f.s < 0 ? .5 : 0)) % 1 + 1) % 1; }
  lift(f, rate) { f.t = 0; f.rate = rate; f.from.copy(f.p); f.y0 = f.yaw; f.p0 = f.pitch; f.j = rnd(-1, 1); if (this.u.rig.kind === 'mech') S.servo(f.p); }
  update(dt) {
    const u = this.u, r = u.rig, sc = u.sc, mech = r.kind === 'mech', sp = Math.hypot(u.vel.x, u.vel.z), h = V(), air = !u.grounded || u.lift > 1, fw = yawDir(u.yaw), vf = u.vel.x * fw.x + u.vel.z * fw.z, back = vf < -1 ? -1 : 1, gone = this.f.filter(f => f.gone).length;
    // longer strides, not faster legs, as speed builds
    const S_ = clamp(13 + sp / sc * 1.32, 15, mech ? 41 : 43) * sc, Tc = clamp(S_ / Math.max(sp, .1), .95, 3), D = clamp(.66 - sp / sc * .0045, .53, .64), moving = sp > (this.on ? 1.6 : 2.6) && !air && !gone && !u.dead; this.D = D;
    this.w = damp(this.w, moving ? clamp(sp / sc / 13, .3, 1) : 0, moving ? 3.2 : 2.6, dt); const w = this.w; this.stance = damp(this.stance, lerp(1, mech ? .56 : .8, w), 4, dt); this.amp = damp(this.amp, this.ampT, 3, dt);
    if (gone) { for (const f of this.f) { this.home(f.s, f.p); f.p.x += fw.x * 12 * sc; f.p.z += fw.z * 12 * sc; f.p.y = footH(f.p.x, f.p.z); f.yaw = u.yaw; f.pitch = 0; f.t = 1; } this.on = false; }
    else if (air) { for (const f of this.f) { this.home(f.s, h); const tk = f.s > 0 ? 1 : 0; h.x -= fw.x * (3 + tk * 5) * sc; h.z -= fw.z * (3 + tk * 5) * sc; f.p.lerp(h, 1 - Math.exp(-7 * dt)); f.p.y = u.pos.y - 2 + tk * 3.5; f.t = 1; f.pitch = damp(f.pitch, -.45, 5, dt); f.yaw = u.yaw; } this.on = false; }
    else {
      if (moving && !this.on) { this.on = true; const a = this.f.find(f => f.t < 1); let b = a; if (!b) { b = this.f.reduce((p, q) => this.ahead(q, fw) * back < this.ahead(p, fw) * back ? q : p); } this.ph = (a ? D + (1 - D) * a.t : D - .012) - (b.s < 0 ? .5 : 0); } else if (!moving) this.on = false;
      if (this.on) { const pr = this.f.map(f => this.phase(f)); this.ph += dt / Tc; this.f.forEach((f, i) => { if (f.t >= 1 && pr[i] < D + .25 && this.phase(f) >= D && this.f[1 - i].t >= 1) this.lift(f, 1 / ((1 - D) * Tc)); else if (f.t < 1) f.rate = 1 / ((1 - D) * Tc); }); }
      else if (this.f[0].t >= 1 && this.f[1].t >= 1 && !u.dead) { let b = null, bd = 2.6 * sc; for (const f of this.f) { this.home(f.s, h); const d = Math.hypot(h.x - f.p.x, h.z - f.p.z) + Math.abs(wrap(f.yaw + f.s * .1 - u.yaw)) * 7; if (d > bd) { bd = d; b = f; } } if (b) this.lift(b, 1 / (.95 * sc)); }
      for (const f of this.f) if (f.t < 1) {
        f.t += dt * f.rate; const k = Math.min(1, f.t), rem = Math.max(0, 1 - f.t) / f.rate + (this.on ? D * Tc * .5 : 0); this.home(f.s, h); h.x += u.vel.x * rem + Math.cos(u.yaw) * f.j * .5 * sc; h.z += u.vel.z * rem - Math.sin(u.yaw) * f.j * .5 * sc; h.y = footH(h.x, h.z); f.to.copy(h);
        const e = clamp(k - Math.sin(TAU * k) * .125, 0, 1), rise = Math.max(0, f.to.y - f.from.y); f.p.x = lerp(f.from.x, f.to.x, e); f.p.z = lerp(f.from.z, f.to.z, e); f.p.y = lerp(f.from.y, f.to.y, e) + Math.sin(Math.PI * k) * ((this.on ? 1.5 + sp * .055 : 2.6) * sc + rise * .6); f.yaw = f.y0 + wrap(u.yaw - f.s * .1 - f.y0) * e;
        const pk = back > 0 ? w : w * .25; f.pitch = k < .22 ? lerp(f.p0, f.p0 - .22 * pk, smooth(k / .22)) : k < .8 ? lerp(f.p0 - .22 * pk, .3 * pk, smooth((k - .22) / .58)) : .3 * pk;
        if (f.t >= 1) { f.t = 1; f.p.y = f.to.y; f.land = f.pitch; this.ampT = rnd(.88, 1.1); stomp(u, f.p, clamp(.45 + sp / 26, .45, 1.15)); }
      }
    }
    const L0 = mech ? 7.5 : 8; for (const f of this.f) {
      if (f.t >= 1 && !air && !gone) { const p = this.phase(f); let want = 0; if (this.on) { if (p < .13) want = lerp(f.land || 0, 0, smooth(p / .13)); else if (back > 0) want = -.74 * w * smooth((p - .36) / (D - .36)); f.pitch = damp(f.pitch, want, 30, dt); } else f.pitch = damp(f.pitch, 0, 7, dt); f.p.y = footH(f.p.x, f.p.z); }
      f.rel = this.ahead(f, fw) / sc; const a = f.pitch; if (a < 0) { f.ay = L0 * Math.sin(-a) + r.ankle * (Math.cos(a) - 1); f.az = -L0 * (1 - Math.cos(a)) - r.ankle * Math.sin(-a); } else { f.ay = 4 * Math.sin(a); f.az = r.ankle * Math.sin(a) * .6; }
    }
    // the body: every channel is a smooth wave on the same clock, each a little later than the one below it
    const ph = this.ph, A = w * this.amp, k9 = 1 - Math.exp(-13 * dt), to = (n, v) => { this[n] += (v - this[n]) * k9; }, id = (1 - w) * (gone ? 0 : 1), t = u.t, th = TAU * 2 * (ph - .3), bob = Math.cos(th + .42 * Math.sin(th));
    to('sway', (cyc(ph, .29) * (mech ? .95 : 1.1)) * A + id * (Math.sin(t * .47) * .42 + Math.sin(t * .21 + 1) * .25));
    to('py', back * cyc(ph, -.01) * .155 * A); to('roll', cyc(ph, .2) * (mech ? .058 : .085) * A + id * Math.sin(t * .47) * .02);
    to('chest', back * -cyc(ph, .045) * .15 * A + id * Math.sin(t * .33) * .02); to('nod', cyc(ph, .1, 2) * .02 * A); to('surge', cyc(ph, .42, 2) * .55 * A);
    const L = (r.L1 + r.L2) * .994 * sc; let hy = (gone ? (gone > 1 ? 9 : 15) : r.hipY + (mech ? 1.75 : .2) * w + (mech ? .9 : 0) * (1 - w) - Math.abs(id * Math.sin(t * .47)) * .35 + bob * (mech ? .95 : 1.3) * A) * sc + u.pos.y - (u.crouch || 0) * sc; const kick = this.surge * sc;
    if (!gone) { let lim = 1e9; for (const f of this.f) { if (f.t < 1 && !air) continue; const cx = Math.cos(u.yaw), sx = -Math.sin(u.yaw), hx = u.pos.x + cx * f.s * r.hipX * sc + fw.x * kick, hz = u.pos.z + sx * f.s * r.hipX * sc + fw.z * kick, d = Math.hypot(hx - f.p.x + fw.x * f.az * sc, hz - f.p.z + fw.z * f.az * sc); lim = Math.min(lim, f.p.y + (r.ankle + f.ay) * sc + Math.sqrt(Math.max(60, L * L - d * d))); } hy = Math.min(hy, lim); }
    this.hy = this.hy === undefined ? hy : damp(this.hy, hy, gone ? 5 : air ? 30 : 17, dt);
    // pose
    const inv = 1 / sc, n = r.n, c = Math.cos(-u.yaw), s = Math.sin(-u.yaw), lat = this.sway * (mech ? 2 : 2.2), cp = Math.cos(this.py), sp_ = Math.sin(this.py), roll = this.roll, hz = -this.surge; r.root.position.copy(u.pos); r.root.rotation.y = u.yaw; r.root.scale.setScalar(sc);
    n.hip.position.set(lat, (this.hy - u.pos.y) * inv, hz); n.hip.rotation.set(-w * .04, this.py, roll, 'YXZ'); r.root.updateMatrixWorld(true);
    const H = V(), A_ = V(), P = V(); this.f.forEach((f, i) => { const q = 'LR'[i]; H.set(f.s * r.hipX * cp + lat, n.hip.position.y + f.s * r.hipX * roll, hz - f.s * r.hipX * sp_); if (f.gone) { A_.set(H.x + f.s * 2, H.y - r.L1 * .8, H.z + 9); orient(n['th' + q], H, A_, P.set(0, 0, -1)); return; }
      const dx = f.p.x - u.pos.x, dz = f.p.z - u.pos.z, fy = wrap(f.yaw - u.yaw); A_.set((dx * c + dz * s) * inv, (f.p.y - u.pos.y) * inv + r.ankle + f.ay, (-dx * s + dz * c) * inv + f.az); P.set(-Math.sin(fy) * .6 - this.py * .3, 0, -1); const E = solveLimb(n['th' + q], n['sh' + q], H, A_, r.L1, r.L2, P); n['ft' + q].position.copy(E); n['ft' + q].rotation.set(f.pitch, fy, 0, 'YXZ'); });
  }
  ahead(f, fw) { const h = this.home(f.s); return (f.p.x - h.x) * fw.x + (f.p.z - h.z) * fw.z; }
}
function stomp(u, p, w) {
  const s = u.sc; if (p.y < -2) { splash(_p.set(p.x, -4, p.z).clone(), 1.6 * w); S.step(p, .7 * w); shakeAt(p, .1, 130); return; }
  S.step(p, w * (u === G.player ? .85 : 1.15)); decal(p.x, p.z, 19 * s); dustRing(p, .55 * w * s); crushStreet(p, 8 * s); if (u === G.player) { addTrauma(.085 * w); cockpitKick(0, -.42 * w, .1 * w * (u.gait.sway > 0 ? 1 : -1)); } else shakeAt(p, .3 * w * s, 190);
  for (let i = 0; i < 5; i++) addDebris({ x: p.x + rnd(-7, 7), y: .6, z: p.z + rnd(-7, 7) }, V(rnd(-9, 9), rnd(6, 16), rnd(-9, 9)), rnd(.5, 1.4), .16);
}
