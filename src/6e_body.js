// ============================================================ BODY SENSE: the frame reads the street and adjusts, the way a person does.
// eases round corners, turns a shoulder through gaps, puts a hand to a wall, stumbles, and catches itself on buildings
const probe = (x, z, dx, dz, max, ys) => { for (let t = 2; t < max; t += 4) for (const y of ys) if (chunkAt(x + dx * t, y, z + dz * t) >= 0) return t; return max; };
const side = (x, z, dx, dz, max, ys) => { for (let t = 1; t < max; t += 2) for (const y of ys) if (chunkAt(x + dx * t, y, z + dz * t) >= 0) return t; return max; };
const fold = a => { a = wrap(a); return a > Math.PI / 2 ? a - Math.PI : a < -Math.PI / 2 ? a + Math.PI : a; };
// how far must the shoulders turn to pass a gap with this much room either side of the middle? null = it will not go
function twistFor(half, R, sc) { const c = (half / sc - R.rp - .8) / R.shx; return c >= .985 ? 0 : c < .36 ? half / sc > R.hd + .5 ? 1.2 : null : Math.acos(c); }
function bodySense(u, dt) {
  const sp = Math.hypot(u.vel.x, u.vel.z), R = u.rig, sc = u.sc, me = u === G.player, ok = u.grounded && !u.dead && !u.charging && !u.kd && !(u.dashT > 0) && !(u.stum > 0) && !(u.pin > 0) && (!me || settings.flow !== false); u.senT = (u.senT || 0) - dt;
  if (u.senT < 0) { u.senT = .06; u.want_ = 0; u.wantT = 0; if (ok) {
    const ys = [u.pos.y + 40 * sc, u.pos.y + 50 * sc, u.pos.y + 58 * sc], lo = [u.pos.y + 12, u.pos.y + 28 * sc], hw = R.hw * sc, mv = sp > 3, hx = mv ? u.vel.x / sp : -Math.sin(u.tyaw), hz = mv ? u.vel.z / sp : -Math.cos(u.tyaw), rx = -hz, rz = hx, X = u.pos.x, Z = u.pos.z, far = hw + 13 * sc; let tw = 0, shift = 0, sw = 0;
    // walk the path ahead a slice at a time: how much room is there, where is its middle, will I fit
    for (const s of mv ? [-7, 3, 13, 24, 36, 50] : [0]) { const px = X + hx * s, pz = Z + hz * s; if (s > 3 && (chunkAt(px, ys[1], pz) >= 0 || chunkAt(px, lo[0], pz) >= 0)) { if (s < 26) { shift *= .3; } break; } const L = side(px, pz, -rx, -rz, far, ys), Q = side(px, pz, rx, rz, far, ys), g = (L + Q) / 2, near = Math.min(L, Q), w = s < 14 ? 1 : clamp(1 - (s - 14) / 52, 0, 1); const both = L < far && Q < far; if (near >= hw + (both ? 2 : .5)) continue; const tight = both ? g < hw + 1 : near < hw - 1.5, need = twistFor(both ? g : Math.max(near, hw - 6), R, sc), now = s < 14 ? twistFor(near, R, sc) : 0; if (need === null && both) { if (s > 10) break; continue; }
      const off = both ? (Q - L) / 2 : (L < Q ? 1 : -1) * (hw + 3 - near); if (mv) { const a = Math.atan2(off, s + 17) * w; if (Math.abs(a) > Math.abs(shift)) shift = a; } if (tight) tw = Math.max(tw, (need || 0) * w, both || !mv ? Math.min(now ?? 1.1, 1.1) * (mv ? .9 : 1) : Math.min(now ?? 1.1, 1.1) * .75); }
    u.want_ = clamp(-shift, -.5, .5);
    if (mv) { const T = u.radius + clamp(sp * 1.25, 16, 36) * sc, w = u.radius * 1.02 + 3 * sc, a = [...lo, ys[1]], c = probe(X, Z, hx, hz, T, a), l = probe(X - rx * w, Z - rz * w, hx, hz, T, a), r = probe(X + rx * w, Z + rz * w, hx, hz, T, a); if (l < T !== r < T) { const k = 1 - Math.min(l, r) / T, e = (l < r ? -1 : 1) * clamp(.16 + k * .5, 0, .5) * (c < T ? .75 : 1); if (Math.abs(e) > Math.abs(u.want_)) u.want_ = e; } else if (c < u.radius + 14 && l < T && r < T) u.want_ = tw = 0; }      // square on to a wall means you want to go through it
    if (!u.act && !u.shUp) { const e = fold(u.tyaw - (mv ? dirYaw(hx, hz) : u.tyaw)); if (tw > .06) { if (!u.tws) u.tws = Math.abs(e) > .12 ? Math.sign(e) : u.aiming > .1 ? -1 : (u.gait.ph % 1 > .5 ? 1 : -1); u.wantT = clamp(u.tws * tw - e, -1.1, 1.1); if (Math.abs(e) >= tw && Math.sign(e) === u.tws) u.wantT = 0; } else if (Math.abs(u.sqY || 0) < .05) u.tws = 0; }
    { const c = Math.cos(u.tyaw), s = -Math.sin(u.tyaw), M = 32 * sc; u.wl = side(X, Z, -c, -s, M, ys); u.wr = side(X, Z, c, s, M, ys); }
  } }
  u.flow = damp(u.flow || 0, u.want_ || 0, u.want_ ? 5 : 3.5, dt); const was = u.sqY || 0; u.sqY = damp(was, u.wantT || 0, u.wantT ? 4.6 : 3, dt); u.sq = clamp(Math.abs(u.sqY) / .95, 0, 1); const fp = me && !outside(); u.sqV = u.sqY * (fp ? .3 : 1);
  if (me && Math.abs(u.sqY - was) / Math.max(dt, .001) > .5 && every('twist', .5)) { S.servo(u.chest()); S.creak(u.chest()); }
  const f = yawDir(u.yaw), g = u.grounded ? (footH(u.pos.x + f.x * 9, u.pos.z + f.z * 9) - footH(u.pos.x - f.x * 9, u.pos.z - f.z * 9)) / 18 : 0; u.slope = damp(u.slope || 0, clamp(g, -.5, .5), 3, dt);
}
// a hand only goes to a wall when there is a reason: swinging round a corner, edging through a gap, or keeping a hurt or shoved machine upright
function wantsWall(u, m, sp) {
  const near = m < 0 ? u.wl : u.wr; if (near > 27 * u.sc) return 0; if (u.gait.limp > .3 || u.stag > 0 || u.stum > 0 || (u.whV && u.whV.lengthSq() > 9)) return 2; if ((u.sq || 0) > .1 && sp > 2) return 1;
  const turn = (u.yr || 0) + (u.flow || 0) * .5, into = -turn * m; return sp > 6 && into > .24 && near < 22 * u.sc ? 1 : 0;      // yaw to the left is positive, and the left hand has m = -1
}
function wallHands(u, dt) {
  if (!u.arm || u.dead || u.under || u.fly) return; const free = !u.act && !u.kd && !(u.aiming > .15) && !(u.block > 0) && !u.guard && !u.grabBy && !(u.pin > 0) && !(u.sq > .4) && u.grounded && G.state === 'play', br = u.brace;
  if (u.flT > 0) { u.flT -= dt; if (!br && !u.act && !u.shUp) { for (const [s, m] of [['L', -1], ['R', 1]]) if (!u.parts[s === 'L' ? 'la' : 'ra'].gone) { u.arm[s].t.set(m * 8.5, 23, -19); u.arm[s].k = 260; u.arm[s].set = true; } return; } }
  if (br) { br.t -= dt; for (const [s, m] of [['L', -1], ['R', 1]]) { if (u.parts[s === 'L' ? 'la' : 'ra'].gone) continue; const p = V(br.p.x + br.tx * m * br.f * 11 * u.sc, u.pos.y + (u.isK ? 44 : 47) * u.sc, br.p.z + br.tz * m * br.f * 11 * u.sc); handTo(u, s, p, 190); } if (br.t <= 0) { u.brace = null; if (!u.dead && !u.kd) { u.vel.x -= br.n.x * 11; u.vel.z -= br.n.z * 11; S.servo(u.chest()); } } return; }
  for (const [s, m] of [['L', -1], ['R', 1]]) {
    const a = u.arm[s], gone = u.parts[s === 'L' ? 'la' : 'ra'].gone || u.held?.side === s; a.hc = Math.max(0, (a.hc || 0) - dt); if (!free || gone) { a.hold = null; continue; }
    const S_ = u.rig.n.torso.localToWorld(V(m * u.rig.shoulder.x, u.rig.shoulder.y, u.rig.shoulder.z)), reach = (u.rig.A1 + u.rig.A2) * u.sc * .95, c = Math.cos(u.tyaw), q = -Math.sin(u.tyaw), f = yawDir(u.tyaw);
    if (a.hold) { const d = a.hold.p.distanceTo(S_), back = (a.hold.p.x - S_.x) * f.x + (a.hold.p.z - S_.z) * f.z; a.hold.t += dt; a.hold.idle = wantsWall(u, m, Math.hypot(u.vel.x, u.vel.z)) ? 0 : (a.hold.idle || 0) + dt; if (a.hold.idle > .35 || d > reach * 1.06 || back < -13 * u.sc || chunkAt(a.hold.c.x, a.hold.c.y, a.hold.c.z) < 0) { a.hold = null; a.hc = rnd(.9, 1.6); continue; } handTo(u, s, a.hold.p, a.hold.t < .28 ? 120 : 330); if (!a.hold.hit && a.hold.t > .26) { a.hold.hit = 1; const p = a.hold.c; dust(p, .6, 2, 1); S.crash(p, .28); if (!u.isK) sparks(p, 4, [3, 1.8, .7], 14); for (let i = 0; i < 3; i++) addDebris(p, V(rnd(-5, 5), rnd(0, 4), rnd(-5, 5)), rnd(.3, .8), .45); if (u === G.player) { addTrauma(.05); cockpitKick(m * .08, 0, 0); } } continue; }
    const sp = Math.hypot(u.vel.x, u.vel.z); if (a.hc > 0 || !wantsWall(u, m, sp)) continue; const fo = u === G.player && !outside() ? 2.1 : .35 + sp * .022, dx = m * c + f.x * fo, dz = m * q + f.z * fo, n = Math.hypot(dx, dz), hy = u === G.player && !outside() ? 6 : -2; let hit_ = 0; for (let t = 3; t < reach * .93; t += 1.5) if (chunkAt(S_.x + dx / n * t, S_.y + hy, S_.z + dz / n * t) >= 0) { hit_ = t; break; } if (!hit_ || hit_ < 9 * u.sc) continue;
    const at = V(S_.x + dx / n * hit_, S_.y + hy + rnd(-2, 2), S_.z + dz / n * hit_); a.hold = { c: at.clone(), p: at.addScaledVector(V(dx / n, 0, dz / n), (u.isK ? -4 : -2.6) * u.sc), t: 0 };
  }
}
// weight: every heavy blow carries through the frame, into the feet, and into whatever is behind them
function react(u, dir, force, side = 0, src = null, kind = '') {
  if (u.dead || u.kd || u.pin > 0 || u.remote || u.fly || u.under || u.grabBy) return; const me = u === G.player, tough = !me && u.arT > 0, k = clamp(force / (250 * u.sc * Math.sqrt(u.sp.bulk)), .12, 2.4) * (tough ? .32 : 1), f = yawDir(u.yaw), l = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / l, dz = dir.z / l, fw = dx * f.x + dz * f.z, rt = dx * -f.z + dz * f.x, imp = (6 + 17 * k) / Math.sqrt(u.sc) * (me ? .85 / (u.sp.wt || 1) / upg('gyros') : 1);
  u.vel.x += dx * imp; u.vel.z += dz * imp; const lk = me ? .55 : .85; u.leanV += (kind === 'smash' ? -1 : 1) * -fw * (1 + 2.3 * k) * lk / (me ? upg('gyros') : 1); u.rollV += (-rt * (1 + 2 * k) + side * 2) * lk; u.whV = u.whV || V(); u.whV.x += -fw * (3 + 5 * k); u.whV.y += (side || rnd(-.5, .5)) * (4 + 5 * k); u.whV.z += -rt * 4 * k;
  if (me) { cb.vp += -fw * 1.5 * k; cb.vr += rt * 1.7 * k; cb.vy += (side || rnd(-.4, .4)) * .7 * k; if (k > .45) u.flT = .34 + .2 * k; }
  if (k > .35) { u.stum = Math.max(u.stum || 0, .28 + .34 * k); u.stk = k; u.stSrc = src; } if (k > .8 && !me && u.act && !['charge', 'grab', 'pounce', 'quake'].includes(u.act.type)) { u.act = null; u.jaw = .5; } if (!me && !tough && k > .5) u.arT = 3.1;
}
function stumbleTick(u, dt) {
  u.stum = Math.max(0, u.stum - dt); const sp = Math.hypot(u.vel.x, u.vel.z); if (!u.grounded || u.fixed || sp < 8) return; const dx = u.vel.x / sp, dz = u.vel.z / sp, r = u.radius + 8 * u.sc, y = u.pos.y + 34 * u.sc; let c = -1, t = 0; for (t = r * .4; t < r + sp * .06; t += 4) if ((c = chunkAt(u.pos.x + dx * t, y, u.pos.z + dz * t)) >= 0) break; if (c < 0) return;
  const p = V(u.pos.x + dx * t, y, u.pos.z + dz * t), k = u.stk || 1, me = u === G.player, src = u.stSrc; u.stum = 0; u.vel.multiplyScalar(.1); const f = yawDir(u.tyaw), front = dx * f.x + dz * f.z > .3 ? 1 : -1; u.leanV += (front > 0 ? -1 : 1) * 2.4; blast(p, 12 * u.sc, 260 * k, V(dx, .1, dz), 1.2); for (let i = 0; i < 4; i++) dust(V(p.x + rnd(-8, 8), rnd(4, 50), p.z + rnd(-8, 8)), 1.6, 2, 3); for (let i = 0; i < 10; i++) addDebris(V(p.x, rnd(20, 60), p.z), V(rnd(-14, 14) - dx * 8, rnd(-2, 12), rnd(-14, 14) - dz * 8), rnd(1, 2.8), .45);
  S.crash(p, 1.3); S.boom(p, .7); (u.isK ? S.flesh : S.metal)(u.chest(), .9); shakeAt(p, .5, 260); if (me) { addTrauma(.55); cockpitKick(0, -.8, .3, front * 1.6); cb.vp += front * -2.6; cockSparks(14); u.flT = 0; S.creak(null); } u.brace = { t: me ? .55 : rnd(.8, 1.15), p, n: { x: dx, z: dz }, tx: -dz, tz: dx, f: front > 0 ? ((-dz) * Math.cos(u.tyaw) + dx * -Math.sin(u.tyaw) > 0 ? 1 : -1) : ((-dz) * Math.cos(u.tyaw) + dx * -Math.sin(u.tyaw) > 0 ? 1 : -1) }; if (!me) u.stag = Math.max(u.stag, .85);
  if (src && !src.dead) { hurtUnit(u, 'ct', (me ? 26 : 70) * k, u.chest(), V(-dx, 0, -dz), src, 'rubble'); if (src === G.player) { feed('INTO THE BUILDING', true); earn(4); } }
}
// the pilot's own inertia: slow, heavy sway on top of the sharp knocks
const cb = { p: 0, r: 0, y: 0, vp: 0, vr: 0, vy: 0 };
function updateCb(dt) { const h = Math.min(dt, .033); for (const a of 'pry') { cb['v' + a] += (-cb[a] * 46 - cb['v' + a] * 7.5) * h; cb[a] = clamp(cb[a] + cb['v' + a] * h, -.24, .24); } }
// head whips after the body
function bodyAfter(u, dt) {
  if (u.rig.shield) shieldPose(u, dt);
  if (u.whV) { const w = u.wh ||= V(), h = Math.min(dt, .033); for (const a of 'xyz') { u.whV[a] += (-w[a] * 130 - u.whV[a] * 13) * h; w[a] = clamp(w[a] + u.whV[a] * h, -.7, .7); } const n = u.rig.n; if (w.lengthSq() > 1e-5) { n.head.rotation.x += w.x; n.head.rotation.y += w.y; n.head.rotation.z += w.z; if (n.neck) { n.neck.rotation.x += w.x * .5; n.neck.rotation.y += w.y * .6; } } }
  const g = u.gait; if (g.limp > .3 && !u.dead && !u.isK && Math.random() < dt * 5 * g.limp) { const s = g.bad < 0 ? 'L' : 'R', p = u.bone('sh' + s, rnd(-2, 2), 0, -2); sparks(p, 4, [3, 1.8, .7], 16); if (Math.random() < .3) smoke(p, .7, .1, 1.6); }
}
