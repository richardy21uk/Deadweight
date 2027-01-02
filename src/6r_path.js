// ============================================================ FINDING THE WAY: one map of the easiest road to you, shared by everything that hunts you
// sixteen-metre squares over city and bay. Streets are cheap, houses cost a little, towers cost a lot, so they come round corners and only go through a building when the way round is longer
const PG = 16, PW = Math.ceil(N * CS / PG), PZ0 = SHORE - BAYX - 10, PH = Math.ceil((HALF - PZ0) / PG), PF = { occ: null, t: 0, F: new Map(), n: 0 };
const pcx = x => clamp(Math.floor((x + HALF) / PG), 0, PW - 1), pcz = z => clamp(Math.floor((z - PZ0) / PG), 0, PH - 1), pwx = i => (i + .5) * PG - HALF, pwz = j => (j + .5) * PG + PZ0;
const PCLASS = { soft: [5, 13], crush: [2, 5.5], mech: [9, 18] };
function pathMap() {
  const o = PF.occ ||= { lo: new Float32Array(PW * PH), hi: new Float32Array(PW * PH) }, a = new Float32Array(PW * PH), b = new Float32Array(PW * PH); for (let j = 0; j < PH; j++) { const z = pwz(j); if (z < -HALF) continue; for (let i = 0; i < PW; i++) { let l = 0, h = 0; for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { const x = toCell(pwx(i) + dx), k = toCell(z + dz); if (x < 0 || k < 0 || x >= N || k >= N) continue; if (grid[gi(x, 1, k)] >= 0) l++; if (grid[gi(x, 5, k)] >= 0) h++; } a[i + j * PW] = l / 4; b[i + j * PW] = h / 4; } }
  // wide shoulders: a square next to a building counts for something too
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) { let l = a[i + j * PW] * 2, h = b[i + j * PW] * 2; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + dx, z = j + dz; if (x < 0 || z < 0 || x >= PW || z >= PH) continue; l += a[x + z * PW] * .35; h += b[x + z * PW] * .35; } o.lo[i + j * PW] = Math.min(1, l / 2.4); o.hi[i + j * PW] = Math.min(1, h / 2.4); } PF.t = G.time;
}
function pathField(key, gx, gz, cls) {
  let f = PF.F.get(key); const mv = f ? Math.hypot(f.x - gx, f.z - gz) : 1e9; if (f && (mv < 20 && G.time - f.at < 4 || G.time - f.at < .8)) return f; if (PF.ran === PF.frame && f) return f; PF.ran = PF.frame; if (!PF.occ || G.time - PF.t > 3 || G.time < PF.t) pathMap();
  f ||= { d: new Float32Array(PW * PH) }; f.x = gx; f.z = gz; f.at = G.time; const d = f.d.fill(1e9), [kl, kh] = PCLASS[cls], { lo, hi } = PF.occ, B = []; let top = 0; const put = (c, v) => { const k = v | 0; (B[k] ||= []).push(c); if (k > top) top = k; }, s = pcx(gx) + pcz(gz) * PW; d[s] = 0; put(s, 0);      // bucket queue: distances are small numbers, so no heap is needed
  for (let k = 0; k <= top; k++) { const L = B[k]; if (!L) continue; for (let q = 0; q < L.length; q++) { const c = L[q]; if ((d[c] | 0) !== k) continue; const i = c % PW, j = c / PW | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const x = i + dx, z = j + dz; if (x < 0 || z < 0 || x >= PW || z >= PH) continue; const e = x + z * PW, v = d[c] + (dx && dz ? 1.41 : 1) * (1 + lo[e] * kl + hi[e] * kh + (x < 1 || x > PW - 2 || z > PH - 2 ? 3 : 0)); if (v < d[e] - .001) { d[e] = v; put(e, v); } } } } PF.F.set(key, f); PF.n++; return f;
}
// walk down the map a few squares, then head for the furthest of them that can be reached in a straight line at no extra cost
function flowDir(u, key, gx, gz, cls) {
  const f = pathField(key, gx, gz, cls), d = f.d, { lo, hi } = PF.occ, [kl, kh] = PCLASS[cls]; let i = pcx(u.pos.x), j = pcz(u.pos.z), bx = gx, bz = gz, got = false, run = 0; for (let s = 0; s < 9; s++) { let b = d[i + j * PW], bi = -1, bj = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = i + dx, z = j + dz; if (x < 0 || z < 0 || x >= PW || z >= PH) continue; const v = d[x + z * PW]; if (v < b - .01) { b = v; bi = x; bj = z; } } if (bi < 0) break; i = bi; j = bj; run = d[pcx(u.pos.x) + pcz(u.pos.z) * PW] - b;
    const x = pwx(i), z = pwz(j), L = Math.hypot(x - u.pos.x, z - u.pos.z), n = Math.max(1, Math.ceil(L / 10)); let c = 0; for (let q = 1; q <= n; q++) { const e = pcx(lerp(u.pos.x, x, q / n)) + pcz(lerp(u.pos.z, z, q / n)) * PW; c += L / n / PG * (1 + lo[e] * kl + hi[e] * kh); } if (s < 2 || c <= run * 1.12 + .6) { bx = x; bz = z; got = true; } else break; }
  return got ? dirYaw(bx - u.pos.x, bz - u.pos.z) : dirYaw(gx - u.pos.x, gz - u.pos.z);
}
// every brain already asks for a heading through here; now the heading knows the streets
{ const base = Foe.prototype.pickPath; Foe.prototype.pickPath = function (want, w) {
  PF.frame = G.time; const P = G.player, h = this.hunt && !(this.agg > 0) ? this.hunt : null, gx = h ? h.c.x : P.pos.x, gz = h ? h.c.z : P.pos.z, d = Math.hypot(gx - this.pos.x, gz - this.pos.z); if (d < 78 || this.fly) return base.call(this, want, w); const off = wrap(want - dirYaw(gx - this.pos.x, gz - this.pos.z)); if (Math.abs(off) > .8) return base.call(this, want, w);
  const cls = this.type === 'tyrannus' || this.type === 'goliath' ? 'crush' : this.isK ? 'soft' : 'mech', y = flowDir(this, (h ? 'h' + h.n : 'P') + cls, gx, gz, cls); return base.call(this, y + off * .5 + apart(this), w * .45);
}; }
// two of them do not walk in each other's footsteps
function apart(u) { let s = 0; for (const o of G.units) { if (o === u || o.dead || o === G.player || o.fly) continue; const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d = Math.hypot(dx, dz); if (d > 105 || d < 1) continue; const a = wrap(dirYaw(dx, dz) - u.yaw); if (Math.abs(a) < 1.3) s -= (Math.sign(a) || 1) * (1 - d / 105) * .7; } return clamp(s, -.8, .8); }

// ---- an animal this heavy leans into a turn, gets it moving, and has to stop it again
{ const base = Unit.prototype.turnTo; Foe.prototype.turnTo = function (yaw, rate, dt) { if (!this.isK || this.charging || this.act?.type === 'tail' || dt <= 0) return base.call(this, yaw, rate, dt); const d = wrap(yaw - this.yaw); this.yw = damp(this.yw || 0, clamp(d * 2.7, -rate * 1.12, rate * 1.12), this.act ? 9 : 5.2, dt); this.yaw = wrap(this.yaw + this.yw * dt); return Math.abs(d); }; }

// how each of them likes to fight: the distance it keeps, how far round it circles, how often it gives ground, how eagerly it runs in
const WAYS = { mawler: { hold: 46, turn: 1.15, back: .3, run: 1.6 }, bilehorn: { hold: 118, turn: 1.3, back: .55, run: 1.35, far: 1 }, tyrannus: { hold: 44, turn: .8, back: .06, run: 1.5 }, scarp: { hold: 62, turn: 1.45, back: .5, run: 1.75 }, dredge: { hold: 42, turn: .95, back: .15, run: 1.4 }, harrow: { hold: 60, turn: 1.3, back: .4, run: 1.5 } };
function stalk(u, P, to, gap, dt) {
  const w = WAYS[u.type] || WAYS.mawler, sp = u.sp, sc = u.sc, near_ = w.hold * sc, soon = (u.cd.atk || 0) < .55, m = u.mv ||= { k: 'go', t: 0, y: u.yaw }; m.t -= dt;
  if (gap > near_ + 70) m.k = 'go'; else if (m.k === 'go' && gap < near_ + 22) { m.k = 'ring'; m.t = rnd(1.4, 3); }
  if (u.stag > .2 && m.k !== 'back' && Math.random() < w.back * .5) { m.k = 'back'; m.t = rnd(.8, 1.5); } if (m.t < 0 && m.k !== 'go') { if (m.k === 'ring' && !soon && Math.random() < w.back) { m.k = 'back'; m.t = rnd(.7, 1.4); } else { m.k = 'ring'; m.t = rnd(1.4, 3.2); if (Math.random() < .35) u.orb *= -1; } }
  const reach = w.far ? 86 * sc : 33 * sc; let want, v, tr = sp.turn;
  if (soon && m.k !== 'back' && gap < near_ + 60 && !(w.far && gap > 60 * sc)) { want = to; v = gap > reach ? sp.speed * 1.35 : 0; tr *= 1.25; }        // about to strike: square up and close
  else if (m.k === 'back') { want = to; v = -sp.speed * .55; if (chunkAt(u.pos.x - Math.sin(-u.yaw) * -26, 10, u.pos.z + Math.cos(u.yaw) * 26) >= 0) m.t = -1; }
  else if (m.k === 'ring') { if ((u.think_ -= dt) < 0) { u.think_ = .28; const k = clamp((gap - near_) / 30, -1, 1), y = to + u.orb * (w.turn - k * .7), f = yawDir(y); if (chunkAt(u.pos.x + f.x * 30, 10, u.pos.z + f.z * 30) >= 0 || chunkAt(u.pos.x + f.x * 30, 40, u.pos.z + f.z * 30) >= 0) { u.orb *= -1; m.y = to + u.orb * (w.turn - k * .7); } else m.y = y; } want = m.y; v = sp.speed * .8; }
  else { if ((u.think_ -= dt) < 0) { u.think_ = .32; m.y = u.pickPath(to, .5); } want = m.y; v = sp.speed * lerp(1, w.run, smooth((gap - near_ - 15) / 80)); }
  const e = Math.abs(wrap(want - u.yaw)); u.turnTo(want, tr, dt); u.drive(v * (v > 0 ? 1 - .72 * smooth((e - .25) / 1.05) : 1), dt, v > 0 ? 9 : 7);
  // shoved up against something it cannot get round: break it
  if (v > 8 && Math.hypot(u.vel.x, u.vel.z) < 3.2 && !u.act) { if ((u.jam = (u.jam || 0) + dt) > 1.1) { u.jam = 0; const f = yawDir(u.yaw); if (chunkAt(u.pos.x + f.x * 26 * sc, 12, u.pos.z + f.z * 26 * sc) >= 0) u.start('swipe', { s: pick(['L', 'R'].filter(s => !u.parts[s === 'L' ? 'la' : 'ra'].gone)) || 'L' }); else u.orb *= -1; } } else u.jam = Math.max(0, (u.jam || 0) - dt);
}
