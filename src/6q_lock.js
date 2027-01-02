// ============================================================ TARGET LOCK (T) AND LOOKING ROUND (LEFT ALT)
// missiles and twin beams will not leave the rack without a lock. Mortars are laid by eye and the turret thinks for itself
const NEEDLOCK = { mis: { t: .85, r: 720, cone: .5 }, lbat: { t: 1.05, r: TWIN_R, cone: .5 } };
const LK = { u: null, p: 0, ok: false, lost: 0, deny: 0, msg: '', gone: 0, bt: 0 };
const lockNeed = p => NEEDLOCK[p.sp.sho || 'mis'] || null, lockRange = p => (p.sp.sho === 'lbat' ? twinR(p) * 1.15 : 720);
const offAim = (p, u) => { const dx = u.pos.x - p.pos.x, dz = u.pos.z - p.pos.z, c = u.chest(), o = G.cam.position; return Math.hypot(wrap(dirYaw(dx, dz) - p.ay), (Math.atan2(c.y - o.y, Math.hypot(dx, dz)) - p.ap) * .6); };
function lockDrop(msg) { if (LK.u && msg) { LK.msg = msg; LK.gone = 1.6; S.lockOff(); } LK.u = null; LK.p = 0; LK.ok = false; LK.lost = 0; }
function lockSeek(p, next) {      // the enemy nearest the sight, or the next one along
  const R = lockRange(p), all = G.units.filter(u => u !== p && !u.dead && !u.gone && !u.under && inSight(u)), E = all.map(u => [u, offAim(p, u)]).filter(q => q[1] < 1).sort((a, b) => a[1] - b[1]); if (!E.length) { LK.msg = 'No target in view'; LK.gone = 1.4; S.deny(); return null; }
  let u = G.aimU && !G.aimU.u.dead ? G.aimU.u : E[0][0]; if (next && LK.u && E.length > 1) { const L = E.map(q => q[0]); u = L[(L.indexOf(LK.u) + 1) % L.length]; } if (lockNeed(p) && u.pos.distanceTo(p.pos) > R + u.radius) { LK.msg = `Out of range. ${Math.round(R)} m to lock`; LK.gone = 1.8; G.target = u; S.deny(); return null; } return u;
}
function lockTick(p, dt) {
  LK.deny = Math.max(0, LK.deny - dt); LK.gone = Math.max(0, LK.gone - dt); const N_ = lockNeed(p), press = hit('KeyT'), cyc_ = padHit(3) || hit('Tab');
  if (press || cyc_) { const u = lockSeek(p, cyc_ || LK.ok && LK.u === (G.aimU?.u || LK.u)); if (u) { if (u !== LK.u || !LK.u) { LK.u = u; LK.p = 0; LK.ok = false; LK.lost = 0; LK.bt = 0; } G.target = u; G.lkUsed = 1; S.beep(1200, .05); } }
  const u = LK.u; if (!u) return; if (u.dead || u.gone) { lockDrop(''); return; } G.target = u; const off = offAim(p, u), far = u.pos.distanceTo(p.pos) > lockRange(p) + u.radius + 30, see = inSight(u) && !u.under && !(p.emp > 0);
  if (!N_) { LK.ok = true; LK.p = 1; if (!see) { LK.lost += dt; if (LK.lost > 3) lockDrop(''); } else LK.lost = 0; return; }
  if (!LK.ok) { const on = see && !far && off < N_.cone; LK.p = clamp(LK.p + (on ? dt / N_.t * upg('missiles') ** .5 : -dt * 1.3), 0, 1); LK.lost = on ? 0 : LK.lost + dt; if ((LK.bt -= dt) < 0) { LK.bt = lerp(.2, .07, LK.p); if (on) S.lockTick(LK.p); } if (LK.p >= 1) { LK.ok = true; LK.lost = 0; S.lockOn(); } else if (LK.lost > 1.6) lockDrop('Lock lost'); }
  else { const hold = see && !far && off < 1.35; LK.lost = hold ? 0 : LK.lost + dt; if (LK.lost > 2.4) lockDrop('Lock lost'); }
}
function lockFire(p) {      // may the shoulder weapon go?
  const N_ = lockNeed(p); if (!N_) return true; if (LK.ok && LK.u && !LK.u.dead && !LK.u.gone && Math.abs(wrap(dirYaw(LK.u.pos.x - p.pos.x, LK.u.pos.z - p.pos.z) - p.tyaw)) < 1.4) return true;
  LK.deny = 1.5; S.deny(); return false;
}
S.lockTick = k => { tone(null, { type: 'square', f: 1150 + 500 * k, dur: .03, vol: .035, lp: 5200 }); };
S.lockOn = () => { tone(null, { type: 'square', f: 1760, dur: .07, vol: .05, lp: 6000 }); tone(null, { type: 'square', f: 2350, dur: .22, vol: .055, delay: .08, lp: 6500 }); tone(null, { type: 'sine', f: 2350, dur: .3, vol: .04, delay: .08 }); };
S.lockOff = () => { tone(null, { type: 'square', f: 900, f2: 420, dur: .2, vol: .045, lp: 3000 }); };
S.deny = () => { for (const d of [0, .11]) tone(null, { type: 'square', f: 196, dur: .07, vol: .06, delay: d, lp: 1400 }); };
// four brackets close on the target as the lock builds, then shut into a diamond
function drawLock(x, T, w, h, p) {
  const u = LK.u, N_ = lockNeed(p), cx = w / 2; if (u && N_ && !u.dead && inSight(u)) { const B = unitBox(u, w, h); if (B) { const X = clamp((B[0] + B[2]) / 2, w * .1, w * .9), Y = clamp((B[1] + B[3]) / 2, 210, h * .62), k = smooth(LK.p), ok = LK.ok, R = ok ? 46 + Math.sin(G.time * 5) * 2 : lerp(150, 50, k), c = ok ? HC.r : HC.w, a0 = ok ? .7854 : .7854 + (1 - k) * 2.4; if (ok && LK.lost > .2 && G.time % .24 < .1) return;
      for (const pass of [0, 1]) { x.strokeStyle = pass ? c : 'rgba(3,9,14,.55)'; x.lineWidth = pass ? 3 : 6; x.beginPath(); for (let i = 0; i < 4; i++) { const a = a0 + i * 1.5708, px = X + Math.cos(a) * R, py = Y + Math.sin(a) * R, tx = -Math.sin(a), ty = Math.cos(a), l = ok ? 17 : 13; x.moveTo(px + (tx - Math.cos(a) * 1) * l, py + (ty - Math.sin(a) * 1) * l); x.lineTo(px, py); x.lineTo(px + (-tx - Math.cos(a) * 1) * l, py + (-ty - Math.sin(a) * 1) * l); } x.stroke(); }
      T(ok ? 'Locked' : 'Locking', 18, X, Y + R + 30, c, 'center', 700); } }
  const m = LK.deny > 0 ? (LK.u && !LK.ok ? 'Still locking' : `No lock. Press ${K('KeyT')}`) : LK.gone > 0 ? LK.msg : ''; if (m) { x.globalAlpha = clamp((LK.deny > 0 ? LK.deny : LK.gone) * 3, 0, 1); x.font = '700 22px "Saira Condensed","Arial Narrow",sans-serif'; const w_ = x.measureText(m).width + 26; x.fillStyle = 'rgba(3,9,14,.62)'; x.fillRect(cx - w_ / 2, h * .5 + 54, w_, 32); T(m, 22, cx, h * .5 + 77, LK.deny > 0 ? HC.r : INK, 'center', 700); x.globalAlpha = 1; }
}
// ---- looking round: the head turns in the cab, the machine and its guns hold their line
const GAZE = { y: 0, p: 0, on: false };
function lookTick(dt, sn) {
  GAZE.on = !!keys.AltLeft && G.state === 'play' && !G.cine && !G.player?.dead; if (GAZE.on) { GAZE.y = clamp(GAZE.y - mouse.dx * sn * 1.35 - pad.rx * Math.abs(pad.rx) * 2.6 * dt, G.third ? -3.1 : -1.9, G.third ? 3.1 : 1.9); GAZE.p = clamp(GAZE.p - mouse.dy * sn * 1.2 * (settings.invert ? -1 : 1) - pad.ry * Math.abs(pad.ry) * 1.8 * dt, -.7, .6); mouse.dx = mouse.dy = 0; G.looked = 1; lookOut(); return true; }
  const k = Math.exp(-9 * dt); GAZE.y = Math.abs(GAZE.y) < .002 ? 0 : GAZE.y * k; GAZE.p = Math.abs(GAZE.p) < .002 ? 0 : GAZE.p * k; lookOut(); return false;
}
// turn far enough and you can see your own shoulder through the side glass
function lookOut() { const n = G.player?.rig.n, v = outside() || Math.abs(GAZE.y) > .55; if (!n || n.pdL.visible === v) return; for (const b of ['pdL', 'pdR', 'knL', 'knR']) n[b].visible = v; }
