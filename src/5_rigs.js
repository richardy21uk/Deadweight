// ============================================================ RIGS: procedural mechs and kaiju
const flatN = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
// chamfered box, optionally tapered: tx/tz scale the top face, bx/bz the bottom
function cbox(w, h, d, c = .4, tx = 1, tz = 1, bx = 1, bz = 1, shz = 0) {
  const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(c, w * .45, h * .45, d * .45)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h + .5; p.setX(i, p.getX(i) * lerp(bx, tx, k)); p.setZ(i, p.getZ(i) * lerp(bz, tz, k) + shz * (k - .5)); } return flatN(g);
}
const cy = (a, b, h, s = 14) => flatN(new THREE.CylinderGeometry(a, b, h, s)), sph = (r, a = 14, b = 10) => { const g = new THREE.SphereGeometry(r, a, b).toNonIndexed(); g.deleteAttribute('uv'); return g; }, tor = (r, t, a = 8, b = 20) => { const g = new THREE.TorusGeometry(r, t, a, b).toNonIndexed(); g.deleteAttribute('uv'); return g; };
function hose(pts, r) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 14, r, 6).toNonIndexed(); g.deleteAttribute('uv'); return g; }

const PAINT_F = `varying vec3 vO,vON,vAg;uniform vec3 uA;uniform vec3 uRimC;uniform float uPanel,uWear,uHurtM,uHitM,uGore;vec3 pEm;float pRo,pMe;vec2 pB;`;
function paint(color, { metal = .35, rough = .5, panel = 2.4, wear = .5, dry = false, plates = null } = {}) {
  const u = { uPanel: { value: panel }, uWear: { value: wear }, uHurtM: { value: 0 }, uHitM: { value: 0 }, uGore: { value: 0 } }; if (dry) { u.uWet = { value: 0 }; u.uSnow = { value: 0 }; }
  if (plates) u.uPl = plates; const P_ = plates ? PLATE_V : { h: '', m: '' };
  const m = patchMat(new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough }), plates ? 'paintP' : dry ? 'paintD' : 'paint', {
    vHead: 'varying vec3 vO,vON,vAg;attribute vec2 aAg;' + P_.h, vMain: 'vO=position;vON=normal;vAg=vec3(aAg,1.);\n#ifdef USE_SKINNING\nvAg.z=(boneMatX*vec4(position,1.)).y;\n#else\nvAg.z=(modelMatrix*vec4(position,1.)).y;\n#endif\n' + P_.m, fHead: PAINT_F.replace('uniform vec3 uA;', '') + (plates ? 'flat varying vec4 vPl;' : ''),
    normal: plates ? 'if(vPl.x>.12){vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));vec3 cr=vec3(vn3(vO*1.6),vn3(vO*1.6+9.),vn3(vO*1.6+21.))-.5;normal=normalize(mix(normal,fn,min(1.,vPl.x*1.6))+cr*vPl.x*.9);}' + BUMP : BUMP,
    color: `{vec3 n=abs(vON);vec2 q=n.x>n.y&&n.x>n.z?vO.zy:n.y>n.z?vO.xz:vO.xy;float fw=max(fwidth(q.x),fwidth(q.y));float lod=1.-smoothstep(.06,.4,fw);pEm=vec3(0);
    vec2 g=q/uPanel;vec2 id=floor(g),f=fract(g);vec2 mg=vec2(floor(q.x/(uPanel*3.)),floor(q.y/(uPanel*2.)));
    vec2 e=vec2(min(h21(vec2(id.x,mg.y)+.5)>.52?f.x:9.,h21(vec2(id.x+1.,mg.y)+.5)>.52?1.-f.x:9.),min(h21(vec2(id.y,mg.x)+7.5)>.5?f.y:9.,h21(vec2(id.y+1.,mg.x)+7.5)>.5?1.-f.y:9.))*uPanel;float ed=min(e.x,e.y);float line=1.-smoothstep(.018,.018+max(.045,fw),ed);
    float h=h21(id);vec3 c=diffuseColor.rgb*(.88+.22*h);c=mix(c,c*.55,step(.95,h));
    vec2 rv=abs(e-.2);float riv=1.-smoothstep(.05,.08,length(min(rv,vec2(1.))));c*=1.-.25*riv*lod*step(.6,h);
    float gr=fbm3(vO*.35),fi=fbm3(vO*2.3);float chip=smoothstep(.83-uWear*.07,.87,fi+(1.-smoothstep(0.,.3,ed))*.2*uWear);float scr=smoothstep(.985,1.,vn2(vec2(q.x*.35+q.y*.12,q.y*7.+q.x*2.2)))*lod;
    pRo=roughnessFactor0;pMe=metalnessFactor0;
    c*=.8+.42*fbm3(vO*.9+13.);c=mix(c,vec3(dot(c,vec3(.33))),.16*gr);c=mix(c,vec3(.24,.235,.225),max(chip*.8,scr*.35));vec2 bg=vec2(mod(q.x+.3,1.15)-.57,e.y-.26);vec2 bh=vec2(e.x-.26,mod(q.y+.3,1.15)-.57);float bo=max(1.-smoothstep(.07,.1+fw*.4,length(bg)),1.-smoothstep(.07,.1+fw*.4,length(bh)))*lod;c=mix(c,c*.45+.03,bo*.75);pMe=mix(pMe,.9,chip);pRo=mix(pRo,.42,chip);
    { // age: bright metal rubbed through on corners, soot and oil packed into corners the rain cannot reach, street dust up the shins
    float eg=vAg.y*smoothstep(.44,.66,fi*.75+gr*.4+uWear*.06)*(.4+.6*uWear);c=mix(c,vec3(.3,.29,.275),eg*.85);pMe=mix(pMe,.95,eg);pRo=mix(pRo,.3,eg);
    float oc=vAg.x;float gm=smoothstep(.12,.75,oc+(gr-.45)*.5);c=mix(c,c*vec3(.3,.27,.25)+vec3(.006,.005,.004),gm*.55);pRo=mix(pRo,.82,gm*.7);pMe*=1.-.6*gm;
    float leak=smoothstep(.62,.7,vn2(vec2(q.x*1.3,floor(q.y*.12)*5.)))*smoothstep(.25,.6,oc)*smoothstep(.75,.3,fract(q.y*.12+.3));c=mix(c,vec3(.012,.01,.008),leak*.6);pRo=mix(pRo,.2,leak*.6);
    float du=smoothstep(30.,3.,vAg.z)*smoothstep(.3,.62,gr*.7+fi*.45)*(1.-uWet);c=mix(c,vec3(.2,.175,.145)*(.7+.5*fi),du*.55);pRo=mix(pRo,.95,du*.6);pMe*=1.-.5*du;
    float fl=smoothstep(.58,.72,fbm3(vO*.6+40.));pRo=clamp(pRo+(fl-.4)*.16,.05,1.);}
    float str=smoothstep(.5,.8,fbm2(vec2(q.x*1.6,q.y*.18)+7.));c*=1.-.62*str*smoothstep(.3,.65,gr);c=mix(c,vec3(.17,.075,.035),smoothstep(.6,.82,gr+.18*str)*.55);c=mix(c,c+vec3(.05,.05,.045),smoothstep(.62,.8,fbm2(vec2(q.x*2.4,q.y*.3)+31.))*.6);
    c*=1.-.6*line*lod;pRo=mix(pRo,.9,line*lod);
    float sc=smoothstep(1.05-uHurtM,.95-uHurtM*.6,fbm3(vO*.5+5.));c=mix(c,vec3(.02,.018,.016),sc*.9*step(.02,uHurtM));pRo=mix(pRo,.95,sc*step(.02,uHurtM));
    float hot=smoothstep(.025,0.,abs(fbm3(vO*.5+5.)-(1.-uHurtM*.75)))*step(.25,uHurtM);pEm+=vec3(2.6,.7,.12)*hot*(.6+.4*sin(uTime*5.+vO.y));
    pEm+=vec3(1.,.85,.6)*step(.975,h21(id*1.7+9.))*step(max(abs(f.x-.5)*uPanel,abs(f.y-.5)*uPanel*2.2),.16)*lod*mix(.25,2.2,uNight);pEm+=vec3(1.,.8,.6)*uHitM*.3;float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.5);pEm+=c*uRimC*(.22+1.1*rim)*(1.-.8*vAg.x);diffuseColor.a*=1.;
    float rnl=smoothstep(.55,.75,vn2(vec2(q.x*2.,q.y*.5+uTime*1.3)));pRo=mix(pRo,.16,uWet*(.45+.4*rnl));c*=1.-.25*uWet;
    PLATEX if(uGore>.01){float gb=fbm3(vec3(vO.x*.33,vO.y*.16,vO.z*.33)+21.)+.16*vn3(vO*vec3(1.6,.4,1.6));float gm=smoothstep(.98-uGore*.5,1.03-uGore*.5,gb+.12);c=mix(c,vec3(.06,.005,.006)*(.6+.8*fi),gm*.85);pRo=mix(pRo,.14,gm);pMe=mix(pMe,.05,gm);}float hh=(-line*.05-bo*.045+riv*step(.6,h)*.05)*lod+fbm3(vO*.5+3.)*DENT+vn3(vO*3.1)*.008*lod;pB=vec2(dFdx(hh),dFdy(hh));diffuseColor.rgb=c;}`.replace('PLATEX', plates ? 'float bu=smoothstep(1.02-vPl.x*.75,.98-vPl.x*.45,fbm3(vO*.75+3.)+.12*vPl.x)*step(.05,vPl.x);c=mix(c,vec3(.03,.026,.022),bu);pRo=mix(pRo,.95,bu);pMe=mix(pMe,.2,bu);float hn=fbm3(vO*.75+3.);pEm+=vec3(2.6,.62,.1)*vPl.w*smoothstep(.09,0.,abs(hn-(.98-vPl.x*.5)))*(.3+fi)+vec3(1.1,.22,.03)*vPl.w*smoothstep(.5,.75,hn)*.8;' : '').replace('DENT', dry ? '.02' : '.07').replace(/roughnessFactor0/g, 'roughness').replace(/metalnessFactor0/g, 'metalness'),
    rough: 'roughnessFactor=pRo;', metal: 'metalnessFactor=pMe;', emissive: 'totalEmissiveRadiance+=pEm;', occ: '1.-.88*vAg.x'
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
// how shut-in is every corner? Voxelise the standing machine once, look out from each vertex, and mark the thin chamfers that lose their paint first
const AGED = {};
function ageRig(rig, id) {
  const { n, root } = rig, C = 1.25, X0 = -46, Y0 = -4, Z0 = -40, NX = 74, NY_ = 84, NZ = 64, G_ = new Uint8Array(NX * NY_ * NZ), L = [], a = V(), b = V(), c = V(), nn = V(), m3 = new THREE.Matrix3(), inv = new THREE.Matrix4();
  for (const [s, m] of [['L', -1], ['R', 1]]) { const H = V(m * rig.hipX, rig.hipY, 0), E = solveLimb(n['th' + s], n['sh' + s], H, V(m * (rig.stance || 9), rig.ankle, 0), rig.L1, rig.L2, V(0, 0, rig.rev ? 1 : -1)); n['ft' + s].position.copy(E); solveLimb(n['ua' + s], n['la' + s], V(m * rig.shoulder.x, rig.shoulder.y, rig.shoulder.z), V(m * (rig.shoulder.x + 5), rig.shoulder.y - 27, -5), rig.A1, rig.A2, V(m * .5, 0, 1)); }
  n.hip.position.y = rig.hipY; root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert(); const cell = (x, y, z) => { const i = (x - X0) / C | 0, j = (y - Y0) / C | 0, k = (z - Z0) / C | 0; return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY_ || k >= NZ ? -1 : i + NX * (j + NY_ * k); };
  root.traverse(o => { if (!o.isMesh || !o.geometry.attributes.normal || o.material.transparent || o === n.blade) return; o.mx = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index, N_ = ix ? ix.count : p.count, at = (v, i) => v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.mx); for (let i = 0; i < N_; i += 3) { at(a, i); at(b, i + 1); at(c, i + 2); const s = Math.min(14, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / C)); for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) { const q = u / s, r = v / s, t = 1 - q - r, k = cell(a.x * t + b.x * q + c.x * r, a.y * t + b.y * q + c.y * r, a.z * t + b.z * q + c.z * r); if (k >= 0) G_[k] = 1; } } if (o.material.u?.uWear && !ix) L.push(o); });
  const D = []; for (let i = 0; i < 10; i++) { const y = 1 - i / 10 * .62, r = Math.sqrt(1 - y * y), t = i * 2.39996; D.push([Math.cos(t) * r, y, Math.sin(t) * r]); } const T = V(), S = V(), store = AGED[id] ||= []; let li = 0;
  for (const o of L) {
    const p = o.geometry.attributes.position, q = o.geometry.attributes.normal; let A = store[li++]; if (!A || A.length !== p.count * 2) { A = new Float32Array(p.count * 2); m3.getNormalMatrix(o.mx); let lx = 1e9, ly, lz, ln = 9, lo = 0;
      for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const e0 = a.distanceTo(b), e1 = b.distanceTo(c), e2 = c.distanceTo(a), mx = Math.max(e0, e1, e2), ar = T.subVectors(b, a).cross(S.subVectors(c, a)).length(), al = ar / (mx || 1); nn.fromBufferAttribute(q, i); const ax = Math.max(Math.abs(nn.x), Math.abs(nn.y), Math.abs(nn.z)), eg = al < .75 && ax < .93 ? 1 : 0;
        for (let j = 0; j < 3; j++) { const v = j ? j < 2 ? b : c : a; nn.fromBufferAttribute(q, i + j).applyMatrix3(m3).normalize(); v.applyMatrix4(o.mx); T.set(Math.abs(nn.y) > .8 ? 1 : 0, Math.abs(nn.y) > .8 ? 0 : 1, 0).cross(nn).normalize(); S.crossVectors(nn, T); let hit = 0; for (const d of D) { const dx = T.x * d[0] + nn.x * d[1] + S.x * d[2], dy = T.y * d[0] + nn.y * d[1] + S.y * d[2], dz = T.z * d[0] + nn.z * d[1] + S.z * d[2]; for (let k = 0; k < 4; k++) { const l = AO_L[k], g = cell(v.x + nn.x * 1.5 + dx * l, v.y + nn.y * 1.5 + dy * l, v.z + nn.z * 1.5 + dz * l); if (g >= 0 && G_[g]) { hit += AO_W[k]; break; } } } A[(i + j) * 2] = clamp((hit / D.length - .3) * 1.35, 0, 1); A[(i + j) * 2 + 1] = eg; } }
      store[li - 1] = A; }
    o.geometry.setAttribute('aAg', new THREE.BufferAttribute(A, 2));
  }
}
const AO_L = [.8, 2.4, 4.8, 8], AO_W = [1, .85, .6, .35];
// two-bone solve in the parent's space; limbs are modelled hanging down -Y with their front on the pole side
const _u = V(), _w = V(), _k = V(), _bx = V(), _by = V(), _bz = V(), _bm = new THREE.Matrix4();
function orient(node, from, to, pole) { _by.subVectors(from, to).normalize(); _bz.copy(pole).addScaledVector(_by, -pole.dot(_by)).normalize().negate(); _bx.crossVectors(_by, _bz); _bm.makeBasis(_bx, _by, _bz); node.quaternion.setFromRotationMatrix(_bm); node.position.copy(from); }
// both bones turn on one pin: X is the axis of the elbow or knee, and neither bone can roll away from it
function onPin(node, from, to, X) { _by.subVectors(from, to).normalize(); _bx.copy(X).addScaledVector(_by, -X.dot(_by)).normalize(); _bz.crossVectors(_bx, _by); _bm.makeBasis(_bx, _by, _bz); node.quaternion.setFromRotationMatrix(_bm); node.position.copy(from); }
const _pin = V();
// mn is how close the hand may come to the shoulder: a real joint stops before it folds flat
function solveLimb(up, lo, H, T, L1, L2, pole, mn = 0) {
  _u.subVectors(T, H); let d = Math.max(_u.length(), Math.abs(L1 - L2) + .1); if (mn && d < mn * 1.25) d = mn + mn * .25 * Math.exp((d - mn * 1.25) / (mn * .25)); const Lm = L1 + L2, da = Lm * .97, ds = Lm * .028; if (d > da) d = da + ds * (1 - Math.exp((da - d) / ds)); _u.normalize(); const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); _w.copy(pole).addScaledVector(_u, -pole.dot(_u)).normalize();
  _k.copy(H).addScaledVector(_u, a).addScaledVector(_w, h); const K = _k.clone(), E = V().copy(H).addScaledVector(_u, d); _pin.crossVectors(_u, _w); onPin(up, H, K, _pin); onPin(lo, K, E, _pin); return E;
}
// place an arm from a known elbow and hand: the pin is square to the plane the three points make
function pinLimb(up, lo, H, K, E, alt) { _u.subVectors(K, H).normalize(); _w.subVectors(E, K).normalize(); _pin.crossVectors(_w, _u); const l = _pin.length(); _pin.addScaledVector(alt, Math.max(0, .12 - l)).normalize(); onPin(up, H, K, _pin); onPin(lo, K, E, _pin); }

// the guns are bolted along the forearm, so aiming means the forearm itself has to lie on the line from barrel to target: elbow tucked at the side, then point
const _ad = V(), _ak = V(), _ah = V(), _a0 = V(), _az = V(), _ap = V(), _aq = V(), _pinX = V(-1, 0, 0);
// (from the cockpit, fp, they are carried higher, where the pilot can see them)
function aimLimb(up, lo, H, L1, L2, m, A, gz, w, pitch, rec, fp) {
  _a0.set(0, -1, 0).applyQuaternion(lo.quaternion); if (fp) _ad.set(m * (.2 - Math.max(0, Math.abs(H.x) - 13.8) * .1), -.2 + .85 * pitch, -.97).normalize(); else _ad.set(m * .26, -.79 + .3 * pitch, -.6 - .2 * pitch).normalize();
  _ak.subVectors(lo.position, H).normalize().lerp(_ad, w).normalize().multiplyScalar(L1).addScaledVector(rec, .35 * w).setLength(L1); _aq.copy(_ak).divideScalar(L1); _ak.add(H);
  _ad.subVectors(A, _ak).normalize(); for (let i = 0; i < 4; i++) { _ap.crossVectors(_ad, _aq); const l = _ap.length(); _ap.addScaledVector(_pinX, Math.max(0, .12 - l)).normalize(); _az.crossVectors(_ap, _ad).negate(); _ad.subVectors(A, _ah.copy(_ak).addScaledVector(_az, gz)).normalize(); }
  const off = Math.acos(clamp(-_ad.z, -1, 1)); if (off > .85) _ad.lerp(_ah.set(0, 0, -1), 1 - .85 / off).normalize(); _ad.y += rec.y * .02;
  _a0.lerp(_ad, w).normalize(); pinLimb(up, lo, H, _ak.clone(), _ah.copy(_ak).addScaledVector(_a0, L2).clone(), _pinX);
}

const WRIST_Y = 14.4;   // how far down the forearm the wrist turns
// ---- MECHS. Metres. A stock frame stands about 72 m to the crown.
const CHASSIS = {
  vanguard: { name: 'VG-7 Vanguard', role: 'All-rounder', desc: 'Good at everything, bad at nothing. 203 mm autocannon, plasma lance, chainblade.', A: 0x344763, B: 0x73787b, C: 0xa3421c, glow: 0x59c8ff, core: 0xffa640, bulk: 1, speed: 21, turn: 1.5, hp: 1, gun: 'cannon', scale: 1, wt: 1, tons: 1980, run: 1.72, boost: { p: 40, cd: 2.6, burn: .62, fill: .3, lift: 1 } },
  bulwark: { name: 'BW-2 Bulwark', role: 'Assault', desc: 'A walking fortress. Slow, hard to shove and very hard to kill. Its coilgun shoots through buildings.', A: 0x5d5f45, B: 0x66645b, C: 0xb0861a, glow: 0xffc04a, core: 0xff7a30, bulk: 1.22, speed: 14, turn: 1.08, hp: 1.55, gun: 'rail', scale: 1.06, wt: 1.5, tons: 2940, run: 1.52, boost: { p: 32, cd: 3.5, burn: .82, fill: .24, lift: .86 } },
  striker: { name: 'ST-9 Striker', role: 'Skirmisher', desc: 'Thin armour, huge boosters. Dashes twice as often, even in mid-air. Do not stand still.', A: 0x93301f, B: 0x65676a, C: 0xb5ab98, glow: 0x7dffb0, core: 0x7dffb0, bulk: .84, speed: 28.5, turn: 2.1, hp: .76, gun: 'gat', scale: .95, wt: .74, tons: 1310, run: 1.76, boost: { p: 52, cd: 1.5, burn: .42, fill: .5, lift: 1.14, air: true } },
  jackal: { name: 'Jackal', role: 'Raider mech', A: 0x786850, B: 0x55524c, C: 0x7a2618, glow: 0xff4030, core: 0xff4030, bulk: .82, speed: 22, turn: 1.3, hp: 0.85, gun: 'gat', scale: .9, foe: 'mech' },
  warden: { name: 'Warden', role: 'Line mech', A: 0x50545a, B: 0x74757a, C: 0x9c5e10, glow: 0xff5a28, core: 0xff5a28, bulk: 1, speed: 15, turn: .95, hp: 1.7, gun: 'cannon', scale: 1, foe: 'mech' },
  goliath: { name: 'Goliath', role: 'Assault mech', A: 0x4c3d40, B: 0x636063, C: 0x8a1622, glow: 0xff2050, core: 0xff2050, bulk: 1.28, speed: 11.5, turn: .75, hp: 2.1, gun: 'rail', scale: 1.14, foe: 'mech' }
};
function plateTex() { const t = new THREE.DataTexture(new Float32Array(512 * 4), 512, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return { value: t }; }
const partBones = (b) => ({ hd: ['head', 'neck', 'nk1', 'nk2', 'jaw'], ct: ['torso', 'hip', 'mid', 'md2', 'nk0', 'scL', 'scR', 'knL', 'knR', 'drL', 'drR', 'ldL', 'ldR'], la: ['uaL', 'laL', 'pdL', 'haL', ...[0, 1, 2, 3, 4].flatMap(i => ['fa' + i + 'L', 'fb' + i + 'L'])], ra: ['uaR', 'laR', 'pdR', 'gun', 'haR', ...[0, 1, 2, 3, 4].flatMap(i => ['fa' + i + 'R', 'fb' + i + 'R'])], ll: ['thL', 'shL', 'ftL', 'toL', 'ta0L', 'ta1L', 'ta2L'], rl: ['thR', 'shR', 'ftR', 'toR', 'ta0R', 'ta1R', 'ta2R'], tl: ['tl0', 'tl1', 'tl2', 'tl3', 'tl4', 'tl5', 'tl6', 'tl7', 'tl8'] });
// ---- KAIJU. Skin is one displaced hull per bone; the glow lives under it.
const KAIJU = {
  mawler: { name: 'MAWLER', role: 'Category III · brawler', skin: [0.098, 0.112, 0.078], belly: [0.215, 0.155, 0.115], glow: 0x20d8ff, bulk: 1, scale: 1.16, hp: 3700, speed: 19, turn: 1.05, crest: 'blade', dmg: 1.15, atk: ['bite', 'bite', 'swipe', 'swipe', 'smash', 'charge', 'grab'] },
  bilehorn: { name: 'BILEHORN', role: 'Category III · acid spitter', skin: [0.122, 0.116, 0.052], belly: [0.31, 0.24, 0.13], glow: 0xb4ff28, bulk: .9, scale: 1.1, hp: 2900, speed: 17, turn: 1.15, crest: 'horns', dmg: 0.8, atk: ['bite', 'swipe', 'spit', 'spit', 'smash', 'grab'] },
  tyrannus: { name: 'TYRANNUS', role: 'Category V · apex', skin: [0.082, 0.06, 0.043], belly: [0.155, 0.062, 0.046], glow: 0xff3a18, bulk: 1.18, scale: 1.5, hp: 8900, speed: 17, turn: .8, crest: 'crown', dmg: 1.36, atk: ['bite', 'bite', 'swipe', 'smash', 'breath', 'charge', 'breath', 'grab', 'tail', 'quake'] },
  scarp: { name: 'SCARP', role: 'Category II · climber', skin: [0.135, 0.085, 0.073], belly: [0.27, 0.145, 0.13], glow: 0xb06aff, bulk: .78, scale: .9, hp: 2100, speed: 27, turn: 1.8, crest: 'fins', claws: 1, dmg: 1.0, brain: 'climb', atk: ['bite', 'bite', 'swipe', 'swipe', 'grab'] },
  dredge: { name: 'DREDGE', role: 'Category III · burrower', skin: [0.135, 0.098, 0.06], belly: [0.255, 0.175, 0.108], glow: 0xffa020, bulk: 1.16, scale: 1.1, hp: 3000, speed: 14, turn: .95, crest: 'shovel', claws: 2, dmg: 1.1, brain: 'burrow', atk: ['bite', 'swipe', 'smash', 'grab'] },
  harrow: { name: 'HARROW', role: 'Category II · flyer', skin: [0.052, 0.044, 0.042], belly: [0.19, 0.088, 0.084], glow: 0xff4aa8, bulk: .7, scale: .8, hp: 1900, speed: 20, turn: 1.6, crest: 'fins', wings: 1, dmg: 0.7, brain: 'fly', atk: ['bite', 'swipe', 'spit'] }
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
// ============================================================ WALK: one continuous cycle drives feet, hips, spine, arms and head together.
// phase 0 = right heel strikes, .5 = left heel strikes. Planted feet are locked to the ground and the body vaults over them.
// a follower with mass: it keeps up with anything moving steadily, and rounds off every start, stop and jump
function follow(F, t, w, dt, sc) {
  if (dt <= 0) return; if (Math.abs(t - F.x) > 26 * sc) { F.x = F.t = t; F.v = F.d = 0; return; } const d = (t - F.t) / dt, ff = d * F.d > 0 ? Math.sign(d) * Math.min(Math.abs(d), Math.abs(F.d)) : 0; F.t = t; F.d = d; const n = Math.ceil(dt * w / .3), h = dt / n; let T = t - ff * dt; for (let i = 0; i < n; i++) { T += ff * h; F.v += (w * w * (T - F.x) + 2 * w * (ff - F.v)) * h; F.x += F.v * h; }
}
const TAU = Math.PI * 2, cyc = (p, at, n = 1) => Math.cos(TAU * n * (p - at));
class Gait {
  constructor(u) { this.u = u; this.f = [-1, 1].map(s => ({ s, p: V(), from: V(), to: V(), t: 1, yaw: 0, y0: 0, pitch: 0, p0: 0, rel: 0, ay: 0, az: 0, j: 0, rate: 1 })); this.sway = 0; this.py = 0; this.stance = 1; this.ph = 0; this.w = 0; this.on = false; this.chest = 0; this.nod = 0; this.roll = 0; this.amp = 1; this.ampT = 1; this.surge = 0; this.reset(); }
  home(s, o = V()) { const u = this.u, st = u.rig.stance * u.sc * this.stance; return o.set(u.pos.x + Math.cos(u.yaw) * s * st, 0, u.pos.z - Math.sin(u.yaw) * s * st); }
  reset() { for (const f of this.f) { this.home(f.s, f.p); f.p.y = footH(f.p.x, f.p.z); f.t = 1; f.yaw = this.u.yaw - f.s * .1; f.pitch = 0; } this.on = false; }
  phase(f) { return ((this.ph + (f.s < 0 ? .5 : 0)) % 1 + 1) % 1; }
  lift(f, rate) { f.av = 0; if (this.u.grounded) { const u = this.u, h = this.home(f.s), q = .75, x = h.x + u.vel.x * q, z = h.z + u.vel.z * q, c = Math.cos(u.yaw), s = Math.sin(u.yaw); let b = 1e9; for (const o of [0, f.s * 3.2, -f.s * 1.8]) { const a = o * u.sc, e = Math.abs(footH(x + c * a, z - s * a) - u.pos.y) + Math.abs(o) * .16; if (e < b) { b = e; f.av = a; } } } f.t = 0; f.dy = wrap(this.u.yaw - f.s * .1 - f.yaw); f.rate = rate; f.from.copy(f.p); f.y0 = f.yaw; f.p0 = f.pitch; f.j = rnd(-1, 1); if (this.u.rig.kind === 'mech') S.servo(f.p); }
  update(dt) {
    const u = this.u, r = u.rig, sc = u.sc, mech = r.kind === 'mech', sp = Math.hypot(u.vel.x, u.vel.z), h = V(), air = !u.grounded || u.lift > 1, fw = yawDir(u.yaw), vf = u.vel.x * fw.x + u.vel.z * fw.z, back = vf < -1 ? -1 : 1, gone = this.f.filter(f => f.gone).length;
    // longer strides, not faster legs, as speed builds
    const moving = sp > (this.on ? 1.6 : 2.6) && !air && !gone && !u.dead && !(u.skid > 0), wv = u.walkV || u.sp.speed * 1.1, rt = mech && moving && back > 0 && !(u.dashT > 0) && !u.kd ? smooth((sp / wv - 1.1) / .34) : 0; const R = this.run = damp(this.run || 0, rt, rt > (this.run || 0) ? 2.6 : 4, dt);
    // a run is a different gait, not a quick walk: longer bounds, less of the cycle on the ground, a moment with neither foot down
    const S_ = lerp(clamp(13 + sp / sc * 1.32, 15, mech ? 41 : 43), clamp(15 + sp / sc * 1.36, 30, 66), R) * sc, Tc = clamp(S_ / Math.max(sp, .1), .95, 3), D = lerp(clamp(.66 - sp / sc * .0045, .53, .64), .42, R); this.D = D;
    this.w = damp(this.w, moving ? clamp(sp / sc / 13, .3, 1) : 0, moving ? 3.2 : 2.6, dt); const hl = p => p.gone ? 1 : clamp((.6 - p.hp / p.max) / .6, 0, 1), lL = hl(u.parts.ll), lR = hl(u.parts.rl); this.limp = damp(this.limp || 0, Math.max(lL, lR), 2, dt); this.bad = lL > lR ? -1 : 1; const w = this.w; this.stance = damp(this.stance, lerp(1, mech ? Math.max(r.stMin || 0, .56 - .2 * R) : .8, w) * (1 - (u.sq || 0) * .3) * (mech ? 1 + Math.min(.7, Math.abs(u.yr || 0) * sp / sc * .036) : 1), 4, dt); this.amp = damp(this.amp, this.ampT, 3, dt);
    if (gone) { for (const f of this.f) { this.home(f.s, f.p); f.p.x += fw.x * 12 * sc; f.p.z += fw.z * 12 * sc; f.p.y = footH(f.p.x, f.p.z); f.yaw = u.yaw; f.pitch = 0; f.t = 1; } this.on = false; }
    else if (air) { for (const f of this.f) { this.home(f.s, h); const tk = f.s > 0 ? 1 : 0, T = u.tuck || 0, bk = lerp(3 + tk * 5, tk ? 15 : -8, T); h.x -= fw.x * bk * sc; h.z -= fw.z * bk * sc; f.p.lerp(h, 1 - Math.exp(-7 * dt)); f.up = damp(f.up || 0, (tk ? 11 : 19) * T, 8, dt); f.p.y = u.pos.y - 2 + tk * 3.5 + f.up * sc; f.t = 1; f.pitch = damp(f.pitch, tk ? -.45 - .5 * T : -.45 + .5 * T, 5, dt); f.yaw = u.yaw; } this.on = false; }
    else if (u.skid > 0) { for (const f of this.f) { const l = f.s === u.skS ? 15 : -5; this.home(f.s, h); h.x += fw.x * l * sc; h.z += fw.z * l * sc; h.y = footH(h.x, h.z); f.p.lerp(h, 1 - Math.exp(-9 * dt)); f.p.y = Math.max(f.p.y, h.y); f.yaw = u.yaw - f.s * .16; f.pitch = damp(f.pitch, l > 0 ? .24 : -.4, 9, dt); f.t = 1; } this.on = false; }
    else {
      if (moving && !this.on) { this.on = true; const a = this.f.find(f => f.t < 1); let b = a; if (!b) { b = this.f.reduce((p, q) => this.ahead(q, fw) * back < this.ahead(p, fw) * back ? q : p); } this.ph = (a ? D + (1 - D) * a.t : D - .012) - (b.s < 0 ? .5 : 0); } else if (!moving) this.on = false;
      if (this.on) { const pr = this.f.map(f => this.phase(f)); { const bp = this.phase(this.f[this.bad < 0 ? 0 : 1]); this.ph += dt / Tc * (1 + this.limp * (bp < D ? .42 : -.3)); } this.f.forEach((f, i) => { if (f.t >= 1 && pr[i] < D + .25 && this.phase(f) >= D && (this.f[1 - i].t >= 1 || D < .5)) this.lift(f, 1 / ((1 - D) * Tc)); else if (f.t < 1) f.rate = 1 / ((1 - D) * Tc); }); }
      else if (this.f[0].t >= 1 && this.f[1].t >= 1 && !u.dead) { let b = null, bd = 2.6 * sc; for (const f of this.f) { this.home(f.s, h); const d = Math.hypot(h.x - f.p.x, h.z - f.p.z) + Math.abs(wrap(f.yaw + f.s * .1 - u.yaw)) * 7; if (d > bd) { bd = d; b = f; } } if (b) this.lift(b, 1 / (.95 * sc)); }
      for (const f of this.f) if (f.t < 1) {
        f.t += dt * f.rate; const k = Math.min(1, f.t), rem = Math.max(0, 1 - f.t) / f.rate + (this.on ? D * Tc * .5 : 0); this.home(f.s, h); h.x += u.vel.x * rem + Math.cos(u.yaw) * (f.j * .5 * sc + (f.av || 0)); h.z += u.vel.z * rem - Math.sin(u.yaw) * (f.j * .5 * sc + (f.av || 0)); h.y = footH(h.x, h.z); f.to.copy(h);
        const e = clamp(k - Math.sin(TAU * k) * lerp(.15, .14, R), 0, 1), up_ = smooth(k / .26), rise = Math.max(0, f.to.y - f.from.y, footH((f.from.x + f.to.x) / 2, (f.from.z + f.to.z) / 2) - (f.from.y + f.to.y) / 2); f.p.x = lerp(f.from.x, f.to.x, e); f.p.z = lerp(f.from.z, f.to.z, e); if (mech) { const o = f.s * Math.sin(Math.PI * k) * (.9 + .6 * R) * sc; f.p.x += Math.cos(u.yaw) * o; f.p.z -= Math.sin(u.yaw) * o; } f.p.y = lerp(f.from.y, f.to.y, e) + up_ * Math.sin(Math.PI * k) * ((this.on ? 1.5 + sp * .055 : 2.6) * sc * (1 - R) + rise * .6) + up_ * R * Math.sin(Math.PI * Math.pow(k, .74)) * (8.5 + sp / sc * .09) * sc; f.dy = (f.dy || 0) + wrap(u.yaw - f.s * .1 - f.y0 - (f.dy || 0)); f.yaw = f.y0 + f.dy * e;
        const pk = back > 0 ? w : w * .25; const p1 = f.p0 - .22 * pk - .42 * R, p2 = lerp(.3, .07, R) * pk; f.pitch = k < .22 ? lerp(f.p0, p1, smooth(k / .22)) : k < .8 ? lerp(p1, p2, smooth((k - .22) / .58)) : p2;
        if (f.t >= 1) { f.t = 1; f.p.y = f.to.y; f.land = f.pitch; this.ampT = rnd(.88, 1.1); stomp(u, f.p, clamp(.45 + sp / 26, .45, 1.15 + .5 * R)); }
      }
    }
    const L0 = mech ? 7.5 : 8; for (const f of this.f) {
      if (f.t >= 1 && !air && !gone) { const p_ = this.phase(f), p = p_ > (1 + D) / 2 ? 0 : p_; let want = 0; if (this.on) { if (p < .13) want = lerp(f.land || 0, 0, smooth(p / .13)); else if (back > 0) want = -.74 * w * smooth((p - lerp(.36, .2, R)) / (D - lerp(.36, .2, R))); f.pitch = damp(f.pitch, want, 30, dt); } else f.pitch = damp(f.pitch, 0, 7, dt); const g_ = footH(f.p.x, f.p.z); f.p.y = g_ > f.p.y ? damp(f.p.y, g_, 6, dt) : damp(f.p.y, g_, 11, dt); }
      f.rel = this.ahead(f, fw) / sc; const a = f.pitch; if (a < 0) { f.ay = L0 * Math.sin(-a) + r.ankle * (Math.cos(a) - 1); f.az = -L0 * (1 - Math.cos(a)) - r.ankle * Math.sin(-a); } else { f.ay = 4 * Math.sin(a); f.az = r.ankle * Math.sin(a) * .6; }
    }
    // the body: every channel is a smooth wave on the same clock, each a little later than the one below it
    const ph = this.ph, A = w * this.amp, k9 = 1 - Math.exp(-13 * dt), to = (n, v) => { this[n] += (v - this[n]) * k9; }, id = (1 - w) * (gone ? 0 : 1), t = u.t, th = TAU * 2 * (ph - .3), bob = lerp(Math.cos(th + .42 * Math.sin(th)), Math.cos(TAU * 2 * (ph - .465)), R);      // walking vaults over the planted leg; running sinks into it and springs off
    to('sway', (cyc(ph, .29) * (mech ? .95 - .45 * R : 1.1)) * A + id * (Math.sin(t * .47) * .42 + Math.sin(t * .21 + 1) * .25));
    to('py', back * cyc(ph, -.01) * (.155 + .06 * R) * A); to('roll', -clamp((u.yr || 0) * sp * .0032, -.13, .13) * R + cyc(ph, .2) * (mech ? .058 - .022 * R : .085) * A + id * Math.sin(t * .47) * .02);
    to('chest', back * -cyc(ph, .045) * (.15 + .12 * R) * A + id * Math.sin(t * .33) * .02); to('nod', cyc(ph, .1, 2) * (.02 + .022 * R) * A); to('surge', cyc(ph, .42, 2) * .55 * A);
    const L = (r.L1 + r.L2) * .984 * sc; let hy = (gone ? (gone > 1 ? 9 : 15) : r.hipY + (mech ? 1.75 : .2) * w + (mech ? .9 : 0) * (1 - w) - Math.abs(id * Math.sin(t * .47)) * .35 - 1.1 * R + bob * (mech ? .95 + 1.15 * R : 1.3) * A) * sc + u.pos.y - (u.crouch || 0) * sc; const kick = this.surge * sc;
    if (!gone) { let lim = 1e9; for (const f of this.f) { const late = f.t < 1 && !air ? 1 - smooth((f.t - .72) / .28) : 0; if (late > .99) continue; const cx = Math.cos(u.yaw), sx = -Math.sin(u.yaw), hx = u.pos.x + cx * f.s * r.hipX * sc + fw.x * kick, hz = u.pos.z + sx * f.s * r.hipX * sc + fw.z * kick, d = Math.hypot(hx - f.p.x + fw.x * f.az * sc, hz - f.p.z + fw.z * f.az * sc); const q = f.p.y + (r.ankle + f.ay) * sc + Math.sqrt(Math.max(60, L * L - d * d)) + late * 9 * sc; lim = lim > 1e8 ? q : smin(lim, q, 1.2 * sc); } if (lim < 1e8) hy = smin(hy, lim, .9 * sc); }
    if (this.limp > .02 && !gone && !air) { const bp = this.phase(this.f[this.bad < 0 ? 0 : 1]), on = this.on ? Math.sin(Math.PI * clamp(bp / D, 0, 1)) * (bp < D ? 1 : 0) : .4; this.dip = damp(this.dip || 0, on * this.limp, 11, dt); hy -= this.dip * 4.6 * sc; this.roll += this.bad * -this.dip * .1; this.nod += this.dip * .012; }
    { const base = u.pos.y, q = hy - base, F = this.hf ||= { x: q, v: 0, t: q, d: 0 }; follow(F, q, gone ? 6 : air ? 26 : 19 + 7 * R, dt, sc); this.hy = F.x + base; }
    // pose
    const inv = 1 / sc, n = r.n, c = Math.cos(-u.yaw), s = Math.sin(-u.yaw), PY = this.py + (u.sqV || 0) * .42, lat = this.sway * (mech ? 2 : 2.2), cp = Math.cos(PY), sp_ = Math.sin(PY), roll = this.roll, hz = -this.surge; r.root.position.copy(u.pos); r.root.rotation.y = u.yaw; r.root.scale.setScalar(sc);
    n.hip.position.set(lat, (this.hy - u.pos.y) * inv, hz); n.hip.rotation.set(-w * .04 - R * .1, PY, roll, 'YXZ'); r.root.updateMatrixWorld(true);
    const H = V(), A_ = V(), P = V(); this.f.forEach((f, i) => { const q = 'LR'[i]; H.set(f.s * r.hipX * cp + lat, n.hip.position.y + f.s * r.hipX * roll, hz - f.s * r.hipX * sp_); if (f.gone) { A_.set(H.x + f.s * 2, H.y - r.L1 * .8, H.z + 9); orient(n['th' + q], H, A_, P.set(0, 0, -1)); return; }
      const dx = f.p.x - u.pos.x, dz = f.p.z - u.pos.z, fy = wrap(f.yaw - u.yaw); A_.set((dx * c + dz * s) * inv, (f.p.y - u.pos.y) * inv + r.ankle + f.ay, (-dx * s + dz * c) * inv + f.az); { const F = f.fl ||= { x: { x: A_.x, v: 0, t: A_.x, d: 0 }, y: { x: A_.y, v: 0, t: A_.y, d: 0 }, z: { x: A_.z, v: 0, t: A_.z, d: 0 } }, w_ = 27 + 7 * R, gy = f.t >= 1 && !air ? A_.y : -1e9; for (const a of 'xyz') { follow(F[a], A_[a], w_, dt, 1); A_[a] = F[a].x; } if (A_.y < gy) { A_.y = F.y.x = gy; F.y.v = Math.max(F.y.v, 0); } } P.set(-Math.sin(fy) * .6 - this.py * .3, 0, r.rev ? 1 : -1); const E = solveLimb(n['th' + q], n['sh' + q], H, A_, r.L1, r.L2, P); n['ft' + q].position.copy(E); n['ft' + q].rotation.set(f.pitch, fy, 0, 'YXZ'); });
  }
  ahead(f, fw) { const h = this.home(f.s); return (f.p.x - h.x) * fw.x + (f.p.z - h.z) * fw.z; }
}
function stomp(u, p, w) {
  const s = u.sc; if (p.y < -2) { { const dp = clamp((-4 - p.y) / 30, 0, 1); splash(_p.set(p.x, -4, p.z).clone(), lerp(1.9, 1, dp) * w * s); ripple(p.x, p.z, .55 * w); S.step(p, lerp(.7, .35, dp) * w, u); S.wade(p, .7 * w); shakeAt(p, .1, 130); if (u === G.player) { addTrauma(.05 * w); cockpitKick(0, -.26 * w, .1 * w * (u.gait.sway > 0 ? 1 : -1)); } } return; }
  if (u === G.player && u.gait.limp > .15) { const f = u.gait.f[u.gait.bad < 0 ? 0 : 1], L_ = u.gait.limp; if (Math.abs(f.p.x - p.x) + Math.abs(f.p.z - p.z) < 1) { cb.vr += u.gait.bad * -1.5 * L_; cb.vp += -.7 * L_; cockpitKick(0, -.75 * L_, .2 * u.gait.bad * L_); S.creak(u.bone('hip')); if (Math.random() < L_) cockSparks(3); } }
  S.step(p, w * (u === G.player ? .85 : 1.15), u); decal(p.x, p.z, 19 * s); dustRing(p, .55 * w * s); crushStreet(p, 8 * s); if (u === G.player) { addTrauma(.085 * w); cockpitKick(0, -.42 * w, .1 * w * (u.gait.sway > 0 ? 1 : -1)); } else shakeAt(p, .3 * w * s, 190);
  for (let i = 0; i < 5; i++) addDebris({ x: p.x + rnd(-7, 7), y: .6, z: p.z + rnd(-7, 7) }, V(rnd(-9, 9), rnd(6, 16), rnd(-9, 9)), rnd(.5, 1.4), .16);
}
