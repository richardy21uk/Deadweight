// ============================================================ GORE: blood that flies, lands, pools and stains; meat that tumbles
const goreOn = () => settings.gore !== false;
const bloodP = new Particles(1900, false, true);
const gibs = { n: 0 }; {
  const lump = (s, a, b, c) => { const r = rng(s), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, q = [r() * 9, r() * 9, r() * 9]; g.deleteAttribute('uv'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .26 * Math.sin(x * 3.1 + q[0]) * Math.cos(y * 2.7 + q[1]) + .2 * Math.sin(z * 4.3 + q[2] + x * 2) + .1 * Math.sin(y * 9 + z * 7); p.setXYZ(i, x * k * a, y * k * b, z * k * c); } g.computeVertexNormals(); return g; };
  const m = mergeVertices(lump(4, 1.1, .75, .9)); m.computeVertexNormals(); const geos = [m, mergeGeometries([lump(9, .5, 1.5, .4), lump(12, .7, .5, .6).translate(0, 1.2, 0)]), hose([[-1.6, 0, 0], [-.8, .9, .3], [0, .1, -.5], [.8, -.6, .2], [1.5, .3, .5], [2.2, -.2, -.3]], .34), mergeGeometries([hose([[-1.5, -.4, 0], [-.6, .5, 0], [.5, .7, .1], [1.5, .1, 0]], .2), lump(7, .45, .35, .4).translate(-1.4, -.3, 0)])];
  for (const [i, g] of geos.entries()) { const bone = i === 3, M = new THREE.InstancedMesh(g, bone ? new THREE.MeshStandardMaterial({ roughness: .4 }) : meatMat(), 260); M.castShadow = M.receiveShadow = true; M.frustumCulled = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.setColorAt(0, new THREE.Color(1, 1, 1)); M.count = 0; fxRoot.add(M); debris.kinds.push({ m: M, list: [], next: 0, gore: true, cap: 260 }); }
}
// one spray: heavy drops, a fine mist, and whatever reaches the road stays there
function blood(p, dir, n = 12, sp = 26, up = 8) {
  if (!goreOn()) return; const q = Q().parts, D = dir ? _bd.copy(dir).normalize() : null; for (let i = 0; i < n * q; i++) { const v = jit(sp * .55, up), k = rnd(.35, 1.25); if (D) v.addScaledVector(D, sp * k); const c = rnd(.7, 1.15); part(bloodP, p, v, { life: rnd(1.1, 2.6), s: rnd(.16, .62) * (Math.random() < .12 ? 2 : 1), a: 1, r: .2 * c, g: .006, b: .008, grav: 36, drag: .22, streak: .022, blood: Math.random() < .3 ? 1 : 0 }); }
  for (let i = 0; i < Math.min(5, n * .16) * q; i++) { const v = jit(sp * .2, 3); if (D) v.addScaledVector(D, sp * .35); part(smokeP, p, v, { life: rnd(.5, 1.2), s: 1.2, grow: 5, a: .3, r: .2, g: .012, b: .014, drag: 2.4, grav: 6, fin: .08 }); }
  const P = G.player; if (P && !P.dead && n > 5) { const d = p.distanceTo(P.chest()); if (d < 62) { const k = (1 - d / 62) * Math.min(1, n / 40) * .5; P.gore = Math.min(.4, (P.gore || 0) + k * .5); if (d < 48 && D && !outside()) G.glassB = Math.min(.62, (G.glassB || 0) + k * .42); } }
}
const _bd = V();
function gib(p, v, s, kind = -1) { if (goreOn()) addDebris(p, v, s, ['#ffffff', '#ffffff', '#d8b8b0', '#c9bb9a'][kind < 0 ? kind = [0, 0, 1, 1, 2, 3][Math.random() * 6 | 0] : kind], 4 + kind); }
function gibBurst(p, dir, n, s = 1, sp = 26) { for (let i = 0; i < n * Math.min(1, Q().parts); i++) { const v = jit(sp * .8, sp * .7).clone(); if (dir) v.addScaledVector(dir, sp * rnd(.2, 1)); const o = jit(3 * s); gib(V(p.x + o.x, p.y + o.y, p.z + o.z), v, rnd(.6, 2) * s); } blood(p, dir, n * 5, sp * 1.1, 14); }
function bloodMark(x, z, s, grow = 0) { if (!goreOn()) return; const i = decal(x, z, grow ? s * .25 : s, 2); if (i !== undefined && grow) pools.push({ i, x, z, s, t: 0, T: grow, n: decN }); }
const pools = [];
// arteries: they pump, they weaken, they stop
function spurt(u, node, l, d, k = 1, T = 2.4) { if (!goreOn()) return; const L = u.spurts ||= []; if (L.length > 7) L.shift(); const n = u.rig.n[node] || node; if (!d) d = V(l.x, 0, l.z).normalize(); else { n.updateMatrixWorld?.(); d = d.clone().transformDirection(_iM.copy(n.matrixWorld).invert()); } L.push({ n, l: V().copy(l), d, k, t: 0, T, ph: Math.random() * 6 }); }
const _iM = new THREE.Matrix4();
function updateGore(dt) {
  bloodP.update(dt); bloodP.m.material.uniforms.lit.value = lerp(1, .3, U.uNight.value);
  for (let i = pools.length - 1; i >= 0; i--) { const q = pools[i]; q.t += dt; if (decN - q.n > decals.count - 8) { pools.splice(i, 1); continue; } const k = 1 - Math.pow(1 - Math.min(1, q.t / q.T), 2.4), s = q.s * lerp(.25, 1, k); decals.setMatrixAt(q.i, _m4.compose(_p.set(q.x, .09 + (q.i % 20) * .004, q.z), _q.identity(), _s.set(s, 1, s))); decals.instanceMatrix.needsUpdate = true; if (q.t > q.T) pools.splice(i, 1); }
  for (const u of [...G.units, ...G.corpses]) if (u.spurts?.length) for (let i = u.spurts.length - 1; i >= 0; i--) { const s = u.spurts[i]; s.t += dt; if (s.t > s.T || u.under) { u.spurts.splice(i, 1); continue; } const f = 1 - s.t / s.T, beat = Math.pow(.5 + .5 * Math.sin(s.t * (u.dead ? 5 : 8.4) + s.ph), 2.2); if (Math.random() < dt * 60 * (.2 + beat) * Q().parts) { const p = s.n.localToWorld(_lp.copy(s.l)), d = _la.copy(s.d).transformDirection(s.n.matrixWorld), sp = (10 + 34 * beat) * s.k * (.35 + .65 * f); for (let j = 0; j < 1 + 3 * s.k; j++) { const c = rnd(.7, 1.1); part(bloodP, p, { x: d.x * sp + rnd(-3, 3) + u.vel.x, y: d.y * sp + rnd(0, 7), z: d.z * sp + rnd(-3, 3) + u.vel.z }, { life: rnd(1, 2.3), s: rnd(.22, .7) * (.6 + .5 * s.k), a: 1, r: .22 * c, g: .007, b: .008, grav: 36, drag: .15, streak: .026, blood: Math.random() < .16 ? 1 : 0 }); } } }
  const P = G.player; G.glassB = Math.max(0, (G.glassB || 0) - dt * (.055 + Wx.rain * .12)); if (glass) glass.material.uniforms.uBlood.value = goreOn() ? G.glassB : 0;
  for (const u of G.units) if (u.gore > 0) { u.gore = Math.max(0, u.gore - dt * (.004 + Wx.rain * .03 + (u.pos.y < -4 ? .2 : 0))); if (!u.isK && u.rig.mats.A?.u.uGore) for (const k of ['A', 'B', 'C', 'M', 'S']) u.rig.mats[k].u.uGore.value = goreOn() ? u.gore : 0; }
}
