// ============================================================ THE ROCKET PUNCH, momentum at speed, and what happens to people who meet the canopy
const BOOST = r => [0, 5.4, -(r.F.FA[1][2] + r.F.kn * .55 + 1.3)];            // the bell on the right elbow, in forearm space
function boosterJet(u, k) {
  const [x, y, z] = BOOST(u.rig), p = u.bone('laR', x, y + 1.6, z), d = V().subVectors(u.bone('laR', x, y + 9, z), p).normalize(); muzzle(p, d, (6 + 26 * k) * rnd(.85, 1.15), 2.5 + 6.5 * k, .05, k > .8 ? 1 : 0); if (k > .4) muzzle(p, d, 40 * k * rnd(.8, 1.1), 5.5 * k, .06);
  lightAt(p, 0xffb070, 2400 * k, .08, 190); part(glowP, p, V().copy(d).multiplyScalar(60 * k + 14).add(jit(4)), { life: .16, s: 1 + 2.2 * k, grow: 6, r: 4, g: 2.2, b: 1, drag: 1 }); if (Math.random() < .35 + k * .5) part(smokeP, p, V().copy(d).multiplyScalar(rnd(20, 55) * k + 6).add(jit(6)), { life: rnd(.9, 2.2), s: 1.6, grow: 5.5, a: .5, r: .6, g: .58, b: .56, drag: 2.4, fin: .06, wind: 2 });
}
S.rocket = p => late(p, () => { thump(p, 44, .5, 1.3); noise(p, { f: 7000, f2: 900, dur: .95, vol: 1.25, att: .015, dist: true, rev: .7 }); noise(p, { type: 'bandpass', f: 300, f2: 2600, q: 1, dur: .8, vol: 1, att: .02 }); tone(p, { type: 'sawtooth', f: 70, f2: 240, dur: .7, vol: .35, lp: 1100, dist: true }); });
const ROCKET = { wind: .26, fire: .7, end: 1.15, cd: 4.2, dmg: 560 };
function startRocket(p) {
  let f = null, bd = 82; for (const u of G.units) { if (u === p || u.dead || u.gone || u.under) continue; const q = reachTo(p, u) - (u.isK ? 27 * u.sc : 20); if (q < bd && facing(p, u) > .72) { bd = q; f = u; } }
  p.start('rocket', { s: 'R', v: 'hay', foe: f, D: f ? Math.max(0, bd) : 46 }); p.cd.rocket = ROCKET.cd; p.heat += 11; p.fired_hook = (p.fired_hook || 0) + 1; p.cmb = -1; p.running = false; p.skid = 0;
}
ACTS.rocket = function (a, dt) {
  const t = a.t, me = this === G.player, R = this.arm.R, L = this.arm.L, k = this.sp.bulk, py = Math.sin(this.pitch) * 24, set = (A_, x, y, z, s) => { A_.t.set(x, y, z); A_.k = s; A_.set = true; }, own = !this.remote, f = yawDir(this.tyaw), sh = this.rig.shoulder;
  if (!a.i) { a.i = 1; S.servo(this.chest()); S.charge(this.chest()); if (me) cockpitKick(0, -.5, 0, .4); }
  if (t < ROCKET.wind) this.crouch = damp(this.crouch || 0, 9, 16, dt);                                   // load the legs
  else if (!a.j) { a.j = 1; this.jets = 1.8; S.boom(this.pos, .8); S.ignite(this.chest()); dustRing(this.pos, 1.5); crushStreet(this.pos, 14 * this.sc); if (me) { addTrauma(.3); cockpitKick(0, .9, 0, -.5); } if (own) { let d = f; if (a.foe && !a.foe.dead) d = V(a.foe.pos.x - this.pos.x, 0, a.foe.pos.z - this.pos.z).normalize(); const v = clamp((a.D + 4) / .6, 12, 118), keepV = Math.max(0, this.vel.x * d.x + this.vel.z * d.z); this.grounded = false; this.vy = 27; this.vel.set(d.x * Math.max(v, keepV * .8), 0, d.z * Math.max(v, keepV * .8)); a.d = d; } }
  if (t >= ROCKET.wind && t < ROCKET.fire) this.jets = Math.max(this.jets || 0, 1);
  if (t < ROCKET.fire) {      // the fist goes back past the hip, shoulders wound up behind it
    const w = smooth(t / (ROCKET.wind + .2)); set(R, lerp(sh.x, sh.x + 4.5, w), lerp(sh.y - 14, sh.y - 7, w), lerp(-14, 15, w), 190); set(L, -7 * k, 21 + py * .5, -27, 130); a.coil = -.78 * w; this.tyawKick = 0; this.leanV += 2.2 * dt * w; if (t > .3) boosterJet(this, .1 + .3 * (t - .3) / .4); if (me) addTrauma(dt * .35);
  } else if (t < ROCKET.end) {
    if (!a.b) { a.b = 1; S.rocket(this.chest()); S.whoosh(this.chest(), 1.9); const p = this.bone('laR', ...BOOST(this.rig)); fireball(p, 4, .4); shock(p, 34, .35); if (me) { addTrauma(.35); cockpitKick(-.9, 0, .4, -1.6); } if (own) { const d = a.d || f; this.vel.x += d.x * 20; this.vel.z += d.z * 20; if (!this.grounded) this.vy = Math.min(this.vy, 2); } }
    const q = (t - ROCKET.fire) / .11; set(R, lerp(17, 27, clamp(q, 0, 1)), sh.y + 3.5 + py, -31, 1500); set(L, -sh.x - 5, sh.y - 13, 6, 130); a.coil = .82; this.tyawKick = t < ROCKET.fire + .16 ? 1.9 : 0; this.leanV -= 9 * dt; if (t < 1) boosterJet(this, 1);
    const fist = this.bone('laR', 0, -19, 0), near_ = a.foe && !a.foe.dead ? reachTo(this, a.foe) - (a.foe.isK ? 27 * a.foe.sc : 20) < 7 : false; if (!a.hit && t > ROCKET.fire + .09 && !a.w && chunkAt(fist.x, fist.y, fist.z) >= 0) { a.w = 1; blast(fist, 17 * this.sc, 700, V(f.x, .05, f.z), 2.4); S.crash(fist, 1.3); if (me) { addTrauma(.35); G.stop = Math.max(G.stop, .05); } }
    if (!a.hit && t > ROCKET.fire + .08 && (near_ || t > ROCKET.fire + .3)) { a.hit = 1; this.struck = null; const ok = this.strike(fist, 20 * this.sc, ROCKET.dmg * (this.dmg || 1), 92, -.15, 'punch'), u = this.struck; if (ok && u) { shock(fist, 80, .5); fireball(fist, 5, .4); sparks(fist, 60, [3, 1.8, .7], 80, f); shakeAt(fist, .7, 340); if (me) { feed('ROCKET PUNCH', true); earn(4); if (!Net.on) { G.slow = .28; G.slowT = .34; } G.stop = Net.on ? 0 : .12; cockpitKick(0, .3, 0, 2.2); cockSparks(8); } if (!u.dead && !u.remote) { react(u, f, 900, -.5, this, 'smash'); if (!u.isK || u.sc * Math.sqrt(u.sp.bulk) < 1.2) u.knock(1, u.isK ? null : f, 34); else u.stag = Math.max(u.stag, 1.7); } if (own) { this.vel.multiplyScalar(.18); this.vy = Math.min(this.vy, 0); } } }
  } else { this.tyawKick = 0; a.coil = .2; if (this.grounded || t > 2.4) this.act = null; }
};

// ---- momentum: at a run the feet turn the machine first and all that weight comes round after them
function glide(u, ask, dt) {
  const y = u.yaw + (u.flow || 0), v0 = Math.hypot(u.vel.x, u.vel.z); if (v0 < 8) return false; let a = wrap(dirYaw(u.vel.x, u.vel.z) - y); if (Math.abs(a) > 2) return false;
  const ice = 1 - U.uSnow.value * .5 - Math.min(1, Wx.rain) * .12, top = ask * (1 - U.uSnow.value * .15) * (1 - (u.gait.limp || 0) * .16) * (1 - (u.sq || 0) * .2) * (u.pos.y < -4 ? .7 : 1 / (1 + rubH(u.pos.x, u.pos.z) * .085)), w = Math.min(Math.abs(a) * 3.3, 2.3) * ice * dt; a -= Math.sign(a) * Math.min(Math.abs(a), w);
  let v = v0 * (1 - Math.min(.5, Math.abs(a) * .3) * dt); const up = v < u.walkV ? 11 : 7.2; v = v < top ? Math.min(top, v + up * dt) : Math.max(top, v - 8.5 * dt); const d = yawDir(y + a); u.vel.x = d.x * v; u.vel.z = d.z * v; u.drift = a;
  if (Math.abs(a) > .13 && v > 20) { const f = u.gait.f.reduce((p, q) => q.t >= 1 && (p.t < 1 || q.s * a < p.s * a) ? q : p); if (f.t >= 1) { if (Math.random() < dt * 40) { jetDust({ x: f.p.x, y: 1.4, z: f.p.z }, d.x * .5 + rnd(-.3, .3), d.z * .5 + rnd(-.3, .3), .5); if (Math.random() < .4) sparks(f.p, 4, [3, 1.7, .6], 24); } if (every('drf', .24)) { noise(u.pos, { f: 1100, f2: 320, dur: .3, vol: .2, brown: true }); S.creak(u.bone('hip')); } } } return true;
}
// the legs have inertia too: the turn builds, holds and dies away
function steerTo(u, want, rate, dt) { const d = wrap(want - u.yaw), t = clamp(d * 3.6, -rate, rate); u.yv = damp(u.yv || 0, t, 6.5, dt); u.yaw = wrap(u.yaw + u.yv * dt); }

// ---- somebody meets the glass
const splatG = { L: [], m: null, cd: 0, wip: null, w: -1 };
const MANS = 7.2;      // glass units to a metre
function canopyHit(q) {
  const c = G.cam, l = _kp.set(q.x, q.y, q.z).sub(c.position).applyQuaternion(c.quaternion.clone().invert()), x = clamp(l.x * .9, -5.5, 5.5), y = clamp(l.y * .5 + rnd(-.3, 1), -.6, 1.9); splatG.cd = rnd(9, 15); splatG.n = (splatG.n || 0) + 1; if (splatG.L.length > 2) splatG.L.shift(); city.lost = (city.lost || 0) + 1;
  canopyReady(); const m = splatG.m; dressMan(m); const sp = { x, y, t: 0, seed: rnd(1, 90) * m.mir, dy: 0, rz: rnd(-.3, .3), hx: 0, hy: 0 }; splatG.L.push(sp); m.sp = sp; m.visible = true; m.position.set(x, y, -9.94); m.rotation.set(0, 0, sp.rz); m.vy = 0; m.r = rnd(-.09, .09); m.grip = rnd(.7, 1.3); m.lag = 0;
  thump(null, 70, .22, .75); noise(null, { f: 900, f2: 160, dur: .14, vol: .5, brown: true }); S.glass(null); if (goreOn()) S.splat(null, .5); addTrauma(.2); cockpitKick(-x * .03, -.12, 0, .45);
}
function canopyReady(slow) { if (splatG.m) return true; splatG.gen ||= sculptGlassMan(); let r = splatG.gen.next(); while (!r.done && !slow) r = splatG.gen.next(); if (!r.done) return false; splatG.m = canopyMan(r.value); cock.add(splatG.m); const w = splatG.wip = new THREE.Group(), W_ = new Builder(); W_.add('d', 'K', cbox(.16, 11.4, .1, .04), [0, 6.6, 0]).add('d', 'M', cbox(.12, 7, .16, .04), [0, 3.4, .12]).add('d', 'M', cy(.35, .35, .3, 12), [0, 0, 0], [1.57, 0, 0]); W_.weld('d', cockMats, w); w.position.set(0, -5.9, -9.5); w.visible = false; cock.add(w); return true; }
function canopyTick(dt) {
  splatG.cd = Math.max(0, splatG.cd - dt); const m = splatG.m, U_ = glass?.material.uniforms; if (!U_) return; for (const s of splatG.L) s.t += dt; splatG.L = splatG.L.filter(s => s.t < 24);
  if (m?.visible) { const s = m.sp, t = s.t, k = MANS * (t < .05 ? .86 + 2.8 * t : 1), hit_ = Math.exp(-t * 11); m.scale.set(k * m.mir * (1 + .05 * hit_), k * (1 - .035 * hit_), k); manU.uJig.value = .022 * hit_ * Math.sin(t * 46);
    if (t > .85) { m.grip -= dt; const slip = m.grip < 0 || t > 3; if (m.grip < -.32) m.grip = rnd(.1, .42); const want = slip ? (t < 2.2 ? 2.1 : 3.6 + (t - 2.2) * 5) : .35; m.vy = damp(m.vy, want, slip ? 9 : 14, dt); m.position.y -= m.vy * dt; s.dy = s.y - m.position.y; m.rotation.z += m.r * dt * Math.min(1, m.vy * .5); m.lag = damp(m.lag, clamp(m.vy * .05, 0, .13), 6, dt); if (slip && every('squeak', .17)) { tone(null, { type: 'triangle', f: rnd(640, 980), f2: rnd(520, 1150), dur: .2, vol: .03, rev: .1 }); noise(null, { type: 'bandpass', f: rnd(1400, 2200), q: 5, dur: .16, vol: .05 }); } } manU.uLag.value = m.lag; if (m.position.y < -16) m.visible = false; }
  const last = splatG.L.at(-1), w = splatG.wip, W0 = 4.3; if (last && last.t > W0 && last.t < W0 + 4) { const q = (last.t - W0) / 2 % 2, a = -1.25 + 2.5 * smooth(q < 1 ? q : 2 - q); w.visible = true; w.rotation.z = -a; splatG.w = last.t < W0 + 2 ? a : 9; if (every('wipr', 1)) noise(null, { type: 'bandpass', f: 500, f2: 900, q: 3, dur: .8, vol: .07, att: .2 }); } else { if (w) w.visible = false; splatG.w = last && last.t >= W0 + 4 ? 9 : -9; }
  for (let i = 0; i < 3; i++) { const s = splatG.L[i], v = U_.uSp.value[i]; s ? v.set(s.x, s.y, s.t, s.rz) : v.set(0, 0, -1, 0); if (s) U_.uSq.value[i].set(s.dy, s.seed, s === last ? splatG.w : 9); } U_.uGk.value = goreOn() ? 1 : 0;
}
// is anyone about to meet the windscreen?
function canopyCheck(q) { if (splatG.cd > 0 || outside() || G.player?.dead || G.cine || composer.cock.enabled === false) return false; const c = G.cam.position, dx = q.x - c.x, dy = q.y + 1 - c.y, dz = q.z - c.z, d = Math.hypot(dx, dy, dz); if (d > 10 || d < 1) return false; const f = _bd.set(0, 0, -1).applyQuaternion(G.cam.quaternion); if ((dx * f.x + dy * f.y + dz * f.z) / d < .62) return false; canopyHit(q); return true; }
