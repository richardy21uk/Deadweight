// ============================================================ THE ROCKET PUNCH, momentum at speed, and what happens to people who meet the canopy
const BOOST = r => [0, 5.4, -(r.F.FA[1][2] + r.F.kn * .55 + 1.3)];            // the bell on the right elbow, in forearm space
function boosterJet(u, k) {
  const [x, y, z] = BOOST(u.rig), p = u.bone('laR', x, y + 1.6, z), d = V().subVectors(u.bone('laR', x, y + 9, z), p).normalize(); muzzle(p, d, (6 + 26 * k) * rnd(.85, 1.15), 2.5 + 6.5 * k, .05, k > .8 ? 1 : 0); if (k > .4) muzzle(p, d, 40 * k * rnd(.8, 1.1), 5.5 * k, .06);
  lightAt(p, 0xffb070, 2400 * k, .08, 190); part(glowP, p, V().copy(d).multiplyScalar(60 * k + 14).add(jit(4)), { life: .16, s: 1 + 2.2 * k, grow: 6, r: 4, g: 2.2, b: 1, drag: 1 }); if (Math.random() < .35 + k * .5) part(smokeP, p, V().copy(d).multiplyScalar(rnd(20, 55) * k + 6).add(jit(6)), { life: rnd(.9, 2.2), s: 1.6, grow: 5.5, a: .5, r: .6, g: .58, b: .56, drag: 2.4, fin: .06, wind: 2 });
}
S.rocket = p => late(p, () => { thump(p, 44, .5, 1.3); noise(p, { f: 7000, f2: 900, dur: .95, vol: 1.25, att: .015, dist: true, rev: .7 }); noise(p, { type: 'bandpass', f: 300, f2: 2600, q: 1, dur: .8, vol: 1, att: .02 }); tone(p, { type: 'sawtooth', f: 70, f2: 240, dur: .7, vol: .35, lp: 1100, dist: true }); });
// up on the jump jets with the fist hauled back overhead, a beat at the top, then the elbow lights and it all comes down. After that it has to get up again
const ROCKET = { wind: .28, top: 1.22, hitT: 1.62, rise: 1.3, cd: 4.8, dmg: 620, up: 64, pull: 42 };
function startRocket(p) {
  let f = null, bd = 88; for (const u of G.units) { if (u === p || u.dead || u.gone || u.under) continue; const q = reachTo(p, u) - (u.isK ? 27 * u.sc : 20); if (q < bd && facing(p, u) > .72) { bd = q; f = u; } }
  p.start('rocket', { s: 'R', v: 'hay', foe: f, D: f ? Math.max(0, bd) : 52, ap0: p.ap }); p.cd.rocket = ROCKET.cd; p.heat += 11; p.fired_hook = (p.fired_hook || 0) + 1; p.cmb = -1; p.running = false; p.skid = 0;
}
ACTS.rocket = function (a, dt) {
  const t = a.t, me = this === G.player, R = this.arm.R, L = this.arm.L, own = !this.remote, f = yawDir(this.tyaw), sh = this.rig.shoulder, set = (A_, x, y, z, s) => { A_.t.set(x, y, z); A_.k = s; A_.set = true; }, look = (v, k) => { if (me && own) { this.ap = damp(this.ap, v, k, dt); this.pitch = damp(this.pitch, v, k, dt); } };
  if (!a.ph) { a.ph = 1; S.servo(this.chest()); S.charge(this.chest()); if (me) cockpitKick(0, -.6, 0, .5); }
  if (a.ph === 1) {                      // sink into the knees
    this.crouch = damp(this.crouch || 0, 14, 13, dt); const w = smooth(t / ROCKET.wind); set(R, lerp(sh.x, sh.x + 5, w), lerp(sh.y - 14, sh.y - 16, w), lerp(-14, 13, w), 170); set(L, -sh.x - 3, sh.y - 20, -10, 120); a.coil = -.4 * w; look(-.12, 7);
    if (t >= ROCKET.wind) { a.ph = 2; this.crouch = 0; this.jets = 2; S.boom(this.pos, 1); S.ignite(this.chest()); dustRing(this.pos, 1.9); dustRing(this.pos, 1.1); shock(V(this.pos.x, 4, this.pos.z), 60, .45); crushStreet(this.pos, 16 * this.sc); if (me) { addTrauma(.45); cockpitKick(0, 1.3, 0, -.7); } if (own) { let d = f; if (a.foe && !a.foe.dead) d = V(a.foe.pos.x - this.pos.x, 0, a.foe.pos.z - this.pos.z).normalize(); a.d = d; a.v = clamp((a.D + 6) / 1.24, 10, 78); this.grounded = false; this.vy = ROCKET.up; this.vel.set(d.x * a.v, 0, d.z * a.v); } }
  } else if (a.ph === 2) {               // climbing: the arm comes back and over
    const w = smooth((t - ROCKET.wind) / .55), hang = this.vy < 16; this.jets = Math.max(this.jets || 0, hang ? .7 : 1.4); if (own) { this.vy -= ROCKET.pull * dt * (hang ? .1 : 1); if (hang) this.vy = Math.max(this.vy, 0); }
    set(R, sh.x + lerp(5, 6, w), sh.y + lerp(-14, 17, w), lerp(13, 15, w), 200); set(L, -9, sh.y + 3, -27, 130); a.coil = -.72 * w; this.leanV += 1.5 * dt; look(lerp(-.12, a.foe ? -.36 : -.28, w), 5); if (t > .7) boosterJet(this, clamp((t - .7) / .5, .1, .5)); if (me) addTrauma(dt * .35);
    if (t >= ROCKET.top || own && t > .5 && this.vy <= 1 && (a.hang = (a.hang || 0) + dt) > .1) { a.ph = 3; a.t0 = t; S.rocket(this.chest()); S.whoosh(this.chest(), 2.1); const p = this.bone('laR', ...BOOST(this.rig)); fireball(p, 5, .4); shock(p, 40, .35); if (me) { addTrauma(.4); cockpitKick(-.8, .4, .4, -1.8); } }
  } else if (a.ph === 3) {               // down
    const q = clamp((t - a.t0) / .16, 0, 1); if (own) this.vy = Math.max(-108, this.vy - 330 * dt); set(R, lerp(17, 23, q), lerp(sh.y + 12, sh.y - 9, q), lerp(-10, -31, q), 1300); set(L, -sh.x - 15, sh.y + 3, 13, 160); a.coil = .74; this.leanV -= 7 * dt; boosterJet(this, .85); look(-.46, 9); if (me) addTrauma(dt * .6);
    const F = this.bone('laR', 0, -19, 0); if (a.foe && !a.foe.dead && !a.hit && reachTo(this, a.foe) - (a.foe.isK ? 27 * a.foe.sc : 20) < 14 && F.y < a.foe.pos.y + a.foe.height * .98) rocketHit(this, a, F, f); if (!a.w && chunkAt(F.x, F.y, F.z) >= 0) { a.w = 1; blast(F, 17 * this.sc, 750, V(f.x, -.8, f.z), 2.4); S.crash(F, 1.3); if (me) addTrauma(.3); }
    if (this.grounded || t > a.t0 + 1.6) { if (own) this.vy = 0; a.ph = 4; a.t0 = t; const at = V(F.x, footH(F.x, F.z) + 2, F.z); if (!a.hit) rocketHit(this, a, F, f); rocketGround(this, at, f, me, own); }
  } else {                               // one knee down, fist in the road, then haul all of it upright
    const q = (t - a.t0) / ROCKET.rise, hold = 1 - smooth((q - .3) / .55), k = smooth(q / .1); this.crouch = Math.max(this.crouch || 0, 21 * hold * k); if (own) this.vel.multiplyScalar(Math.exp(-9 * dt)); set(R, lerp(sh.x + 1, 13, hold), lerp(sh.y - 17, sh.y - 28, hold), lerp(-13, -19, hold), q < .3 ? 500 : 80); set(L, lerp(-sh.x - 2, -sh.x - 10, hold), lerp(sh.y - 17, sh.y - 12, hold), lerp(-13, 7, hold), 90); a.coil = .42 * hold; look(hold > .5 ? -.3 : clamp(a.ap0 || 0, -.2, .2), hold > .5 ? 6 : 3.5);
    if (q > .34 && !a.up) { a.up = 1; S.servo(this.chest()); S.creak(this.bone('hip')); S.hiss(this.bone('hip')); this.rollV += .5; if (me) cockpitKick(.1, -.3, .08, .3); for (const s of ['L', 'R']) for (let i = 0; i < 5; i++) part(smokeP, this.bone('sh' + s, 0, -1, -3), V(rnd(-9, 9), rnd(1, 6), rnd(-9, 9)), { life: rnd(.8, 1.7), s: 1.3, grow: 5, a: .3, r: .8, g: .82, b: .85, drag: 1.6 }); } if (q > .72 && !a.st) { a.st = 1; const g = this.gait.f[0].p; stomp(this, g, .8); this.rollV -= .7; }
    if (q >= 1) this.act = null;
  }
};
function rocketHit(p, a, fist, f) {
  a.hit = 1; const me = p === G.player, dn = V(f.x * .55, -1, f.z * .55).normalize(); if (p.remote) return; p.struck = null; const ok = p.strike(fist, 20 * p.sc, ROCKET.dmg * (p.dmg || 1), 92, -.1, 'punch', false), u = p.struck; if (!ok || !u) return; shock(fist, 86, .5); fireball(fist, 5, .4); sparks(fist, 70, [3, 1.8, .7], 85, V(f.x, -.3, f.z)); shakeAt(fist, .7, 340);
  if (me) { feed('ROCKET PUNCH', true); earn(4); if (!Net.on) { G.slow = .28; G.slowT = .32; } G.stop = Net.on ? 0 : .13; cockpitKick(0, .3, 0, 2.2); cockSparks(8); } if (!u.dead && !u.remote) { react(u, dn, 950, -.4, p, 'smash'); u.crouch = Math.max(u.crouch || 0, 13); if (!u.isK || u.sc * Math.sqrt(u.sp.bulk) < 1.2) u.knock(1, u.isK ? null : f, 26); else u.stag = Math.max(u.stag, 1.8); } p.vel.multiplyScalar(.25);
}
function rocketGround(p, at, f, me, own) {      // the road takes what is left of it
  shock(at, 110, .6); dustRing(at, 2.1); dustRing(p.pos, 1.7); decal(at.x, at.z, 46 * p.sc, true); crushStreet(at, 24 * p.sc); S.crash(at, 1.4); S.boom(at, 1.2); shakeAt(at, .9, 380); for (let i = 0; i < 22 * Q().parts; i++) { const w = rnd(6.28), v = rnd(10, 34); addDebris(V(at.x + Math.cos(w) * 4, at.y, at.z + Math.sin(w) * 4), V(Math.cos(w) * v, rnd(12, 38), Math.sin(w) * v), rnd(.7, 2.4), rnd(.2, .42)); } if (me) { addTrauma(.75); cockpitKick(0, -2, .1, 1.6); rumble(1, 320); } if (own) { blast(at, 13 * p.sc, 420, V(f.x * .4, -.2, f.z * .4), 1.8); areaHurt(at, 34 * p.sc, 120, p, 'slam', p.struck); p.vel.multiplyScalar(.2); }
}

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
