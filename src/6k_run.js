// ============================================================ PACE AND RUNNING: seventy-five metres of machine takes a while to get going and longer to stop
const PACE = { steps: [.25, .4, .55, .7, .85, 1, 1], names: ['CREEP', '40%', '55%', '70%', '85%', 'FULL WALK', 'RUN'], i: 5, t: 0, w: 0 }, RUN_K = { vanguard: 1.72, bulwark: 1.6, striker: 1.78 };
addEventListener('wheel', e => { if (G.state !== 'play' || G.menuOpen) return; if (e.cancelable) e.preventDefault(); PACE.w += clamp(e.deltaY * (e.deltaMode ? 40 : 1), -120, 120); if (Math.abs(PACE.w) < 60) return; setPace(PACE.i - Math.sign(PACE.w)); PACE.w = 0; }, { passive: false });
function setPace(i) { i = clamp(i, 0, 6); PACE.t = 1.6; if (i === PACE.i) return; PACE.i = i; S.beep(420 + i * 90, .04); if (G.player && !G.player.dead) S.servo(G.player.chest()); }
const legsFit = p => (p.gait.limp || 0) < .5 && p.parts.ll.hp > 0 && p.parts.rl.hp > 0;
// Shift: tap to dash. Keep it down while going forward and the machine breaks into a run
function shiftKey(p, fx, fy, dt) {
  const down = hit('ShiftLeft') || padHit(1), held = keys.ShiftLeft || pad.b[1], fwd = fy > .5 && Math.abs(fx) < .5; let dash = false;
  if (down) { p.shH = 0; if (fwd && !(p.block > 0)) p.shP = 1; else dash = true; } if (held) { p.shH = (p.shH || 0) + dt; if (p.shH >= .22) p.shP = 0; } else { if (p.shP && (p.shH || 0) < .22) dash = true; p.shP = 0; p.shH = 0; } return dash;
}
// returns how fast the pilot is asking to go, in metres a second
function askSpeed(p, base, fx, fy, dt) {
  p.walkV = p.sp.speed * upg('engine'); PACE.t = Math.max(0, PACE.t - dt); const want = fy > .5 && ((p.shH || 0) >= .22 || PACE.i === 6), can = want && p.grounded && !p.act && !(p.block > 0) && !p.shUp && legsFit(p);
  if (want && !legsFit(p) && every('noRun', 9)) { feed('LEG DAMAGE: CANNOT RUN'); S.creak(p.chest()); }
  if (can && !p.running) { S.servo(p.chest()); noise(null, { f: 260, f2: 900, dur: 1.5, vol: .22, brown: true, att: .5 }); cockpitKick(0, -.35, 0, .25); if (Math.random() < .6) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) smoke(p.bone('torso', s * 4.8 * p.sp.bulk, 6, 13), .9, .16, 2); }
  p.running = can; if (can) { p.heat += 4.2 * dt; settings.seen && p.gait.run > .8 && (p.ranOnce = 1); return base * RUN_K[p.type]; } return base * PACE.steps[PACE.i];
}
// let go of the stick at a run and the feet go in: it ploughs to a halt
function braking(u, asked, dt) {
  const f = yawDir(u.yaw), v = u.vel.x * f.x + u.vel.z * f.z; if (!(u.skid > 0)) { if (!asked && u.gait.run > .55 && u.grounded && !(u.dashT > 0) && !u.act) { u.skid = 1; u.skS = u.gait.ahead(u.gait.f[1], f) > u.gait.ahead(u.gait.f[0], f) ? 1 : -1; S.crash(u.pos, .5); S.creak(u.chest()); if (u === G.player) { cockpitKick(0, -.5, 0, .9); addTrauma(.14); } } else return 0; }
  u.skid += dt; if (asked || v < 6 || !u.grounded || u.act) { u.skid = 0; return 0; } u.crouch = damp(u.crouch || 0, 6.5, 7, dt); const k = v / 30;
  for (const q of u.gait.f) { if (Math.random() < dt * 26) { dust(q.p, .8 * k + .3, 1, 2); jetDust({ x: q.p.x, y: 1.5, z: q.p.z }, f.x * .8 + rnd(-.4, .4), f.z * .8 + rnd(-.4, .4), .45 * k); } if (Math.random() < dt * 20) addDebris({ x: q.p.x + rnd(-4, 4), y: 1, z: q.p.z + rnd(-4, 4) }, V(f.x * v * .9 + rnd(-8, 8), rnd(5, 15), f.z * v * .9 + rnd(-8, 8)), rnd(.5, 1.6), .16); if (Math.random() < dt * 9) { sparks(q.p, 5, [3, 1.7, .6], 26); decal(q.p.x, q.p.z, 13 * u.sc); } }
  if (every('skd' + (u === G.player), .16)) { noise(u.pos, { f: 900 + v * 20, f2: 300, dur: .3, vol: .3 * k, brown: true }); crushStreet(u.pos, 12 * u.sc); if (u === G.player) { addTrauma(.05 * k); cockpitKick(rnd(-.1, .1), -.12 * k, 0); } } return 17;
}
// all of that weight, shoulder first
function barge(p) {
  if (!(p.gait.run > .7) || p.bgT > G.time) return; const f = yawDir(p.yaw), v = p.vel.x * f.x + p.vel.z * f.z; for (const u of G.units) {
    if (u === p || u.dead || u.under || u.fly || u.kd || Math.abs(u.pos.y - p.pos.y) > 40) continue; const dx = u.pos.x - p.pos.x, dz = u.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if (d > p.radius + u.radius + (u.isK ? 13 + 27 * u.sc : 29) || (dx * f.x + dz * f.z) / d < .72) continue;
    p.bgT = G.time + 1.8; const k = v / 34 * p.sp.bulk, at = V(p.pos.x + dx * .5, p.pos.y + 48 * p.sc, p.pos.z + dz * .5); hurtUnit(u, pick(['ct', 'ct', 'la', 'ra']), 230 * k, at, f, p, 'charge'); react(u, f, 620 * k, rnd(-.6, .6), p, 'charge'); u.poise = (u.poise || 0) + 30 * k; p.vel.multiplyScalar(.22); p.leanV += 2.6; p.whV = p.whV || V(); p.whV.x += 5;
    S.metal(at, 1.4); S.boom(at, .9); (u.isK ? S.flesh : S.metal)(at, 1.2); sparks(at, 40, [3, 1.8, .7], 60); shock(at, 40, .35); dustRing(p.pos, 1.3); shakeAt(at, .6, 300); addTrauma(.5); cockpitKick(0, -1, .2, 1.8); cockSparks(12); G.stop = .06; feed('SHOULDER BARGE', true); return;
  }
}
// the throttle, beside the reticle: seven notches, and how fast you are really going
function drawPace(x, T, r, p) {
  const X = r.x - 216, Y = r.y, v = Math.hypot(p.vel.x, p.vel.z), top = p.walkV * (RUN_K[p.type] || 1.7), run = p.running || PACE.i === 6, a = x.globalAlpha; x.globalAlpha = a * (PACE.t > 0 || run ? 1 : .62);
  for (let i = 0; i < 7; i++) { const y = Y + 40 - i * 13.5, on = i <= (p.running ? 6 : PACE.i); x.fillStyle = 'rgba(8,24,34,.6)'; x.fillRect(X, y, i === 6 ? 34 : 26, 8); if (on) { x.fillStyle = i === 6 ? HC.w : HC.a; x.fillRect(X, y, i === 6 ? 34 : 26, 8); } }
  const y = Y + 48 - 94 * clamp(v / top, 0, 1.04); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(X - 4, y); x.lineTo(X - 13, y - 6); x.lineTo(X - 13, y + 6); x.closePath(); x.fill();
  T(Math.round(v * 3.6), 24, X + 16, Y + 76, p.gait.run > .5 ? HC.w : '#dff4ff', 'center', 700); T('KM/H', 13, X + 16, Y + 92, '#a8d4e6', 'center'); if (PACE.t > 0) T(PACE.names[PACE.i], 17, X + 16, Y - 54, PACE.i === 6 ? HC.w : '#dff4ff', 'center', 700); x.globalAlpha = a;
}
