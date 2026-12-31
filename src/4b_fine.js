// ============================================================ FINE DAMAGE: a hit chunk splits into real floors, columns, walls and facade panels
const FB = 100, FPG = 20 * FB;           // pieces per chunk block, pieces per page
const fine = { map: new Map(), pages: [], free: [], budget: 0, dirty: new Set() };
function resetFine(root) {
  fine.map.clear(); fine.pages = []; fine.free = []; fine.dirty.clear(); const pages = Math.round(30 * clamp(Q().parts, .5, 1.2));
  for (let p = 0; p < pages; p++) { const m = facadeMesh(FPG, root); m.count = 0; m.frustumCulled = false; fine.pages.push(m); } for (let p = pages - 1; p >= 0; p--) for (let b = 19; b >= 0; b--) fine.free.push([p, b]);
  // rubble height, one value per 8 m cell, plus the big slabs that keep their windows
  city.heapH = new Float32Array(N * N); city.hunk = facadeMesh(260, root); city.hunk.frustumCulled = false; city.hunkL = []; city.hunkN = 0;
}
const rubCell = (i, k) => i < 0 || k < 0 || i >= N || k >= N ? 0 : city.heapH[i + N * k];
function rubH(x, z) { if (!city.heapH) return 0; const u = (x + HALF) / CS - .5, v = (z + HALF) / CS - .5, i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k; return lerp(lerp(rubCell(i, k), rubCell(i + 1, k), a), lerp(rubCell(i, k + 1), rubCell(i + 1, k + 1), a), b); }
const footH = (x, z) => G.hang ? 0 : groundH(x, z) + rubH(x, z);
function addHeap(x, z, h, cap = 9) { const i = toCell(x), k = toCell(z); if (i < 0 || k < 0 || i >= N || k >= N) return 0; const c = i + N * k; ruin.dirty = true; return city.heapH[c] = Math.max(city.heapH[c], Math.min(cap, city.heapH[c] + h)); }

const PIECE_HP = { wall: 15, floor: 30, col: 46, part: 9, desk: 5 };
function splitChunk(i) {
  let S = fine.map.get(i); if (S) return S; if (!fine.free.length || fine.budget > 16) return null; fine.budget++; const C = city.C, b = city.b[C.b[i]], e = C.ext[i], [pg, bl] = fine.free.pop(), P = []; const k = [.7, 1.15, .9, .7, 1, .45, 1, 1.1, 1.2][b.style] * (b.x.tough || 1), hall = b.x.hall;
  const add = (kind, x, y, z, sx, sy, sz, mask = 0) => { if (P.length < FB) P.push({ kind, x, y, z, sx: sx / 2, sy: sy / 2, sz: sz / 2, hp: PIECE_HP[kind] * k, mask: mask + 64, s: P.length }); }; const T = CS / 3;
  for (const f of hall ? (C.y[i] ? [] : [0]) : [0, 1]) for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) add('floor', (a - 1) * T, -4 + f * 4 + .28, (c - 1) * T, T, .56, T, f === 0 && C.y[i] === 0 ? 0 : 0);
  if (e & 4) for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) add('floor', (a - 1) * T, 3.72, (c - 1) * T, T, .56, T, 4);
  for (const f of [0, 1]) for (const a of [-2.7, 2.7]) for (const c of [-2.7, 2.7]) add('col', a, -4 + f * 4 + 2.2, c, .7, 3.4, .7);
  for (const [bit, ax, sg] of [[1, 0, 1], [2, 0, -1], [16, 2, 1], [32, 2, -1]]) if (e & bit) for (let y = 0; y < 4; y++) for (let a = 0; a < 4; a++) { const u = -3 + a * 2, v = -3 + y * 2, w = sg * 3.77; ax ? add('wall', u, v, w, 2, 2, .46, bit) : add('wall', w, v, u, .46, 2, 2, bit); }
  if (!hall && b.use !== 'deck' && b.use !== 'stand') for (const f of [0, 1]) if (Math.random() < .8) { Math.random() < .5 ? add('part', rnd(-2, 2), -4 + f * 4 + 2.1, rnd(-1, 1), .22, 3.1, rnd(3, 5)) : add('part', rnd(-1, 1), -4 + f * 4 + 2.1, rnd(-2, 2), rnd(3, 5), 3.1, .22); }
  S = { i, m: fine.pages[pg], base: bl * FB, bl: [pg, bl], P, n: P.length, st: P.filter(p => p.kind === 'floor' || p.kind === 'col').length }; S.st0 = S.st; S.n0 = S.n; fine.map.set(i, S);
  hideChunk(i); const m = S.m, at = m.geometry.attributes, c = cpos(i, V()), bx = c.x + HALF - b.x0 * CS, bz = c.z + HALF - b.z0 * CS, dm = clamp(1 - C.hp[i] / C.max[i], 0, .5); _q.identity();
  for (const p of P) { const s = S.base + p.s; m.setMatrixAt(s, _m4.compose(_p.set(c.x + p.x, c.y + p.y, c.z + p.z), _q, _s.set(p.sx / 4, p.sy / 4, p.sz / 4))); at.aCell.setXYZ(s, bx + p.x, c.y + p.y, bz + p.z); at.aInfo.setXYZW(s, b.seed, b.sv, p.mask, b.lit); at.aDmg.setX(s, dm + .08); }
  for (let s = P.length; s < FB; s++) m.setMatrixAt(S.base + s, _m4.makeScale(0, 0, 0)); m.count = Math.max(m.count, S.base + FB); fine.dirty.add(m); S.c = c; if (b.style === 5) dropDoor(i); if (!Net.apply) furnish(S, b, i);
  NB.forEach(d => { const x = C.x[i] + d[0], y = C.y[i] + d[1], z = C.z[i] + d[2]; if (x < 0 || z < 0 || y < 0 || x >= N || z >= N || y >= NY) return; const o = grid[gi(x, y, z)]; if (o >= 0 && !fine.map.has(o)) showChunk(o); }); return S;
}
function dropSplit(i, spill) {           // the chunk is gone: free its block, throw out what was left
  const S = fine.map.get(i); if (!S) return; fine.map.delete(i); clearRoom(S, spill); for (let s = 0; s < FB; s++) S.m.setMatrixAt(S.base + s, _m4.makeScale(0, 0, 0)); fine.dirty.add(S.m); fine.free.push(S.bl); if (spill) { let n = 0; for (const p of S.P) if (p.hp > 0 && n++ < 7 && city.budget < 30) flyPiece(S, p, null, .5); }
}
function flyPiece(S, p, dir, pw) { const q = { x: S.c.x + p.x, y: S.c.y + p.y, z: S.c.z + p.z }, v = V(rnd(-6, 6), rnd(-1, 8), rnd(-6, 6)).multiplyScalar(.6 + pw * .4); if (dir) v.addScaledVector(dir, rnd(6, 24) * pw); addDebris(q, v, p.kind === 'floor' ? rnd(1.3, 2.2) : rnd(.7, 1.6), rnd(.26, .5), p.kind === 'floor' ? 3 : p.kind === 'col' ? 2 : Math.random() < .5 ? 0 : 3); }
function killPiece(S, p, dir, pw) {
  p.hp = 0; S.n--; if (p.kind === 'floor' && S.kits) floorGone(S, p, dir, pw); if (p.kind === 'floor' || p.kind === 'col') S.st--; S.m.setMatrixAt(S.base + p.s, _m4.makeScale(0, 0, 0)); fine.dirty.add(S.m); G.collateral += .03; const B = city.budget;
  if (B < 60) { city.budget += .35; if (Math.random() < (B < 20 ? .8 : .3)) flyPiece(S, p, dir, pw); const q = { x: S.c.x + p.x, y: S.c.y + p.y, z: S.c.z + p.z }; if (Math.random() < .3) dust(q, .7, 1, 2); if (p.kind === 'wall' && Math.random() < .5) for (let a = 0; a < 3; a++) part(glowP, q, jit(12, 2), { life: rnd(.5, 1.2), s: .18, r: .6, g: .8, b: 1, a: .7, grav: 30, drag: .4, streak: .03 }); if (Math.random() < .1) sparks(q, 5, [1.5, 2, 3], 18); }
  S.gone = (S.gone || 0) + 1;
}
// dist(p) decides which pieces are caught. Returns how many were in reach.
function carve(i, d, dir, pw, near) { if (city.b[city.C.b[i]].site) d *= .5;
  const S = splitChunk(i); if (!S) return -1; let hit_ = 0, cut = 0; for (const p of S.P) { if (p.hp <= 0) continue; const q = near(S.c.x + p.x, S.c.y + p.y, S.c.z + p.z, p); if (q < 0) continue; hit_++; p.hp -= d * q; if (p.hp <= 0) { killPiece(S, p, dir, pw); cut++; } else S.m.geometry.attributes.aDmg.setX(S.base + p.s, .55), S.m.geometry.attributes.aDmg.needsUpdate = true; }
  if (S.kits) for (const q of S.kits) if (q.on) { const w = near(S.c.x + q.x, S.c.y + q.y + .8, S.c.z + q.z, KITBOX); if (w >= 0 && d * w > 5) tossKit(S, q, dir, pw); }
  if (cut && every('crk', .09)) S_crack(S.c, cut); if (S.st < S.st0 * .42 || S.n < S.n0 * .3) destroyChunk(i, dir, pw * .7); return hit_;
}
const S_crack = (p, n) => S.crash(p, clamp(.25 + n * .06, .25, .8));
const boxDist = (x, y, z, p, o) => Math.hypot(Math.max(0, Math.abs(x - o.x) - p.sx), Math.max(0, Math.abs(y - o.y) - p.sy), Math.max(0, Math.abs(z - o.z) - p.sz));
function carveBall(i, o, r, d, dir, pw) { return carve(i, d, dir, pw, (x, y, z, p) => { const q = boxDist(x, y, z, p, o) / r; return q > 1 ? -1 : 1 - q * .55; }); }
function carveBody(i, x0, z0, r, d, dir, pw) { return carve(i, d, dir, pw, (x, y, z, p) => Math.hypot(Math.max(0, Math.abs(x - x0) - p.sx), Math.max(0, Math.abs(z - z0) - p.sz)) < r ? 1 : -1); }
function solidAt(x, y, z) {              // like chunkAt, but lets shots through the holes
  const i = chunkAt(x, y, z); if (i < 0) return -1; const S = fine.map.get(i); if (!S) return i; const a = x - S.c.x, b = y - S.c.y, c = z - S.c.z; for (const p of S.P) if (p.hp > 0 && Math.abs(a - p.x) < Math.max(p.sx, 1.2) && Math.abs(b - p.y) < Math.max(p.sy, 1.2) && Math.abs(c - p.z) < Math.max(p.sz, 1.2)) return i; return -1;
}
// slabs of facade that come down whole
function addHunk(src, s, p, q, v) {
  const H = city.hunk, k = city.hunkN++ % 260, a = src.geometry.attributes, b = H.geometry.attributes, mk = a.aInfo.getZ(s) & 63, thin = mk & 48 ? 2 : mk & 3 ? 0 : 1, sc = V(rnd(.55, 1), rnd(.5, 1), rnd(.55, 1)); sc.setComponent(thin, .16); H.count = Math.max(H.count, k + 1);
  b.aCell.setXYZ(k, a.aCell.getX(s), a.aCell.getY(s), a.aCell.getZ(s)); b.aInfo.setXYZW(k, a.aInfo.getX(s), a.aInfo.getY(s), mk + 64, .25); b.aDmg.setX(k, .42); b.aCell.needsUpdate = b.aInfo.needsUpdate = b.aDmg.needsUpdate = true;
  city.hunkL[k] = { p: p.clone(), q: q.clone(), v, ax: V(rnd(-1, 1), rnd(-.3, .3), rnd(-1, 1)).normalize(), w: rnd(.4, 1.6), sc, thin, t: 0, rest: false };
}
const _up = V(0, 1, 0);
function updateFine(dt) {
  fine.budget = 0; let ch = false; const H = city.hunk;
  city.hunkL.forEach((h, k) => {
    if (h.rest) return; h.t += dt; h.v.y -= 30 * dt; h.p.addScaledVector(h.v, dt); _q.setFromAxisAngle(h.ax, h.w * dt); h.q.premultiply(_q); const g = footH(h.p.x, h.p.z) + .9;
    if (h.p.y < g) { h.p.y = g; if (g < -2) { h.rest = true; h.sc.setScalar(0); splash(h.p, .8); } else { if (h.v.y < -14) { dust(h.p, 1.8, 1, 2); S.crash(h.p, .5); shakeAt(h.p, .12, 120); crushStreet(h.p, 5); } h.v.y *= -.16; h.v.x *= .6; h.v.z *= .6; h.w *= .4; _ax.set(h.thin === 0 ? 1 : 0, h.thin === 1 ? 1 : 0, h.thin === 2 ? 1 : 0).applyQuaternion(h.q); const tg = V(rnd(-.12, .12), Math.sign(_ax.y) || 1, rnd(-.12, .12)).normalize(); _q2.setFromUnitVectors(_ax, tg); h.q.premultiply(_q.identity().slerp(_q2, .4)); if (++h.n > 7 || (h.n = h.n || 1) > 7) h.rest = true; } }
    H.setMatrixAt(k, _m4.compose(h.p, h.q, _s.copy(h.sc).multiplyScalar(nearFade(h.p.x, h.p.y, h.p.z, 8, 26)))); ch = true;
  }); if (ch) H.instanceMatrix.needsUpdate = true;
  for (const m of fine.dirty) { m.instanceMatrix.needsUpdate = true; const a = m.geometry.attributes; a.aCell.needsUpdate = a.aInfo.needsUpdate = a.aDmg.needsUpdate = true; } fine.dirty.clear();
}

// ============================================================ BITS: heavy loose objects (armour, limbs, girders)
G.bits = []; G.corpses = [];
function addBit(m, p, v, o = {}) { const b = Object.assign({ m, v, ax: V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), w: rnd(1, 5), r: 1, t: 0, rest: false, long: false }, o); m.position.copy(p); scene.add(m); m.traverse(q => { if (q.isMesh) q.frustumCulled = false; }); G.bits.push(b); if (G.bits.length > 130) { const k = G.bits.findIndex(x => !x.grab); if (k >= 0) killBit(G.bits[k]); } return b; }
function killBit(b) { const k = G.bits.indexOf(b); if (k >= 0) G.bits.splice(k, 1); b.m.removeFromParent(); b.m.traverse(o => o.geometry?.dispose()); }
function updateBits(dt) {
  for (const b of [...G.bits]) {
    if (b.heldBy) continue; if (b.r < 8) b.m.visible = b.m.position.distanceTo(G.cam.position) > 9 + b.r * 1.6; if (b.rest) continue; b.t += dt; const m = b.m, L = b.v.length() * dt;
    if (b.thrown) { const d = b.v.clone().normalize(), u = rayUnits(m.position, d, L + 6, b.thrown), me = b.thrown; if (u) { const at = m.position.clone(); hurtUnit(u.u, u.part, 460, at, d, me, 'throw'); u.u.vel.addScaledVector(d, 18); u.u.rollV += rnd(-2, 2); u.u.leanV += 2; (u.u.isK ? S.flesh : S.metal)(at, 1.3); sparks(at, 40, [3, 1.8, .7], 60); explosion(at, .8); shakeAt(at, .5, 260); b.v.multiplyScalar(-.15); b.v.y = 14; b.thrown = null; } else if (solidAt(m.position.x, m.position.y, m.position.z) >= 0) { blast(m.position, 13, 420, d, 1.8); b.v.multiplyScalar(.72); if (b.v.length() < 60) b.thrown = null; } }
    b.v.y -= 30 * dt; m.position.addScaledVector(b.v, dt); _q.setFromAxisAngle(b.ax, b.w * dt); m.quaternion.premultiply(_q); const g = footH(m.position.x, m.position.z) + b.r * .55;
    if (m.position.y < g) { m.position.y = g; b.thrown = null; if (g < -3) { splash(m.position, b.r * .5); killBit(b); continue; } if (b.v.y < -12) { S.metal(m.position, clamp(b.r * .09, .08, .7)); if (b.r > 2.5) { dust(m.position, 1.4, 2, 2); shakeAt(m.position, .15, 130); crushStreet(m.position, 6); } else if (Math.random() < .4) sparks(m.position, 5); } b.v.y *= -.22; b.v.x *= .55; b.v.z *= .55; b.w *= .5; if (b.long) { _ax.copy(_up).applyQuaternion(m.quaternion); const t = V(_ax.x, 0, _ax.z); if (t.lengthSq() < .01) t.set(1, 0, 0); _q2.setFromUnitVectors(_ax, t.normalize()); m.quaternion.premultiply(_q.identity().slerp(_q2, .45)); } b.n = (b.n || 0) + 1; if (b.n > 9 && b.v.length() < 4) b.rest = true; }
  }
}
function girderMesh() { const g = mergeGeometries([colGeo(box(.5, 36, 3), .42, .16, .08), colGeo(box(3, 36, .5, 0, 0, 1.6), .48, .19, .1), colGeo(box(3, 36, .5, 0, 0, -1.6), .48, .19, .1), ...[-14, -7, 0, 7, 14].map(y => colGeo(box(2.6, .4, 3, 0, y, 0), .36, .14, .08)), colGeo(box(3.4, 1.4, 3.8, 0, 17.6, 0), .3, .28, .26), colGeo(box(3.4, 1.4, 3.8, 0, -17.6, 0), .3, .28, .26)]); const m = new THREE.Mesh(g, vcMat); m.castShadow = m.receiveShadow = true; const r = new THREE.Group(); r.add(m); return r; }
function addGirder(p, v = V()) { const b = addBit(girderMesh(), p, v, { r: 2.6, long: true, grab: true, name: 'GIRDER', len: 36, w: rnd(.3, 1.4) }); b.m.quaternion.setFromEuler(new THREE.Euler(rnd(6), rnd(6), rnd(6))); return b; }
