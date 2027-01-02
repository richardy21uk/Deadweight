// ============================================================ HUD: the glass shows what matters this second, the dashboard keeps the rest.
// One strip, one alert, one prompt. Everything else turns up when it changes and leaves when it is dealt with
const hud = $('hud2d'), hx = hud.getContext('2d'), feedL = [], hitDirs = [], INK = '#e9f4fa', DIM = '#a9c3cf', GLASS = 'rgba(6,14,20,.62)';
const HUSH = /^(ROCKET PUNCH|SHOULDER BARGE|BLOCKED|GUARD BROKEN|PARRIED|.* IN HAND|.* BROKEN|.* CRIPPLED)$/, CALLS = { 'IT MISSED: HIT IT NOW': ['It missed. Hit it now', 'g'], 'IT WENT UNDER: KEEP MOVING': ['It went under. Keep moving', 'r'], 'GRABBED': null };
const say_ = t => { t = String(t).toLowerCase().replace(/(^|[.:] )([a-z])/g, (m, a, b) => a + b.toUpperCase()); return t; };
let shout = null; function feed(t, big = false) { t = t.toUpperCase(); if (CALLS[t] !== undefined) { if (CALLS[t]) shout = { t: CALLS[t][0], c: CALLS[t][1], a: 2.2 }; return; } if (!settings.hudall && HUSH.test(t)) return; const o = feedL.find(f => f.k === t); if (o) { o.a = big ? 4 : 3; return; } feedL.push({ k: t, t: say_(t), big, a: big ? 4 : 3, n: 0 }); if (feedL.length > 3) feedL.shift(); }
let banner = null; function announce(a, b = '', t = 3.6) { banner = { a, b, t, m: t }; }
const proj = (p, w, h) => { _p.copy(p).project(camera); return { x: (_p.x + 1) / 2 * w, y: (1 - _p.y) / 2 * h, z: _p.z, on: _p.z < 1 && Math.abs(_p.x) < 1 && Math.abs(_p.y) < 1 }; };
const bossOf = () => G.units.find(u => !u.dead && !u.remote && u !== G.player && (u.type === 'tyrannus' || u.type === 'goliath'));
const HB = { core: 0, heat: 0, hp: 1, sites: 0, tag: 0, tgt: null, cmp: 1 };      // how visible each readout is just now

function drawHud(dt) {
  const W = hud.width, H = hud.height, x = hx, p = G.player; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); if (!p || G.state === 'menu' || G.state === 'loading') return; if (p.emp > 0 && !G.cine && (p.emp > .8 ? Math.random() < .8 : Math.random() < .4)) return;
  const k = H / 900, w = W / k, h = 900, cx = w / 2, all = settings.hudall, live = !p.dead && p.boot > .7 && p.shut <= 0 && !G.cine, boss = bossOf(), AL = [], PR = []; x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = 'butt'; x.lineJoin = 'round'; x.globalAlpha = 1;
  const T = (s, px, X, Y, c = INK, al = 'center', wt = 600) => { x.font = `${wt} ${px}px ${FNT}`; x.textAlign = al; x.lineWidth = 3; x.strokeStyle = 'rgba(3,9,14,.5)'; x.strokeText(s, X, Y); x.fillStyle = c; x.fillText(s, X, Y); };
  if (live) {
    drawStrip(x, T, cx, p, boss); drawTargets(x, T, w, h, p, boss, dt); drawReticle(x, T, w, h, p, dt, all);
    if (G.payT > 0) { G.payT -= dt; x.globalAlpha = clamp(G.payT, 0, 1); T('+' + G.payN + ' salvage', 20, w * .88, 158, HC.w, 'right', 700); x.globalAlpha = 1; if (G.payT <= 0) G.payN = 0; }
    if (!p.act && !p.grabBy) { const gb = p.held ? null : p.grabbable(); if (p.held) PR.push([3, `${K('KeyF')}  SWING     ${K('KeyG')}  THROW`]); else if (gb && !(G.target && !G.target.dead && G.target.pos.distanceTo(p.pos) < 130)) { const s = proj(gb.m.position, w, h); if (s.on) { x.fillStyle = HC.w; x.beginPath(); const Y = Math.min(s.y, h * .62); x.moveTo(s.x, Y); x.lineTo(s.x - 8, Y - 12); x.lineTo(s.x + 8, Y - 12); x.fill(); } PR.push([1, `${K('KeyG')}  PICK UP ${gb.name}`]); } }
    drawMelee(x, T, w, h, p, PR); HB.cc = G.core >= 1 ? (HB.cc || 0) + dt : 0; if (HB.cc > 0 && (HB.cc < 5 || all) && !p.act && G.target && !G.target.dead) PR.push([2, `${K('KeyR')}  CORE CANNON`]);
    if (p.heat > 86) AL.push([5, 'Overheating', 'r', K('KeyC'), p.cool > 0 ? 'Coolant' : '']); if (Math.max(Math.abs(p.pos.x), p.pos.z) > HALF - 30) AL.push([1, 'Edge of the combat zone', 'w']); if (G.shots.some(s => s.kind === 'missile' && s.src !== p && s.p.distanceTo(p.pos) < 260)) AL.push([6, 'Missiles inbound', 'r']);
    drawThreats(p, AL); drawDefend(x, T, w, h, p, all, dt); if (shout) { shout.a -= dt; AL.push([7, shout.t, shout.c]); if (shout.a <= 0) shout = null; }
    AL.sort((a, b) => b[0] - a[0]); if (AL.length) drawAlert(x, cx, boss ? 196 : 172, AL[0]);
  } else if (!p.dead && p.shut > 0) { T('Reactor shut down', 44, cx, h * .42, HC.r, 'center', 700); T('Restarting in ' + Math.ceil(p.shut), 22, cx, h * .42 + 34, INK); }
  if (Net.on) drawNet(x, T, w); drawHits(x, cx, h, p, dt);
  for (let i = 0; i < feedL.length; i++) { const f = feedL[i]; f.a -= dt; f.n = Math.min(1, f.n + dt * 6); x.globalAlpha = clamp(f.a * 1.5, 0, 1) * f.n; T(f.t, f.big ? 22 : 18, w * .88 + (1 - f.n) * 24, 186 + i * 27, f.big ? INK : DIM, 'right', f.big ? 700 : 600); } x.globalAlpha = 1; while (feedL.length && feedL[0].a <= 0) feedL.shift();
  if (banner && !G.cine) { banner.t -= dt; const q = banner.m - banner.t, e = clamp(Math.min(q * 4, banner.t * 2), 0, 1), L = smooth(Math.min(1, q * 2.5)); x.globalAlpha = e; T(banner.a, 52, cx, h * .315, '#fff', 'center', 800); if (banner.b) { x.fillStyle = HC.w; x.fillRect(cx - 70 * L, h * .315 + 13, 140 * L, 3); T(banner.b, 21, cx, h * .315 + 42, INK); } x.globalAlpha = 1; if (banner.t <= 0) banner = null; }
  drawDirector(x, T, w, h, dt, PR); if (G.third && !p.dead && !G.cine) { const B = (X, n, f, c) => { x.fillStyle = GLASS; x.fillRect(X, h - 44, 190, 8); x.fillStyle = c; x.fillRect(X, h - 44, 190 * clamp(f, 0, 1), 8); T(n, 16, X, h - 52, DIM, 'left'); T(Math.round(f * 100), 18, X + 190, h - 52, INK, 'right', 700); }; B(cx - 206, 'Core', p.hp, hcol(p.hp)); B(cx + 16, 'Heat', p.heat / 100, heatCol(p.heat / 100)); }
  G.hitMark = Math.max(0, (G.hitMark || 0) - dt * 4);
}
const heatCol = f => f > .78 ? HC.r : f > .5 ? HC.w : HC.a;
function pill(x, X, Y, W, H, r = 4) { x.beginPath(); x.roundRect ? x.roundRect(X, Y, W, H, r) : x.rect(X, Y, W, H); x.fill(); }
// where everyone is, in one quiet line
function drawStrip(x, T, cx, p, boss) {
  const hd = -p.tyaw * 180 / Math.PI, y = 126, S = 3.6, R = 190, bear = (X, Z) => -wrap(dirYaw(X - p.pos.x, Z - p.pos.z) - p.tyaw) * 180 / Math.PI; x.globalAlpha = .38; x.fillStyle = INK; x.fillRect(cx - R, y, R * 2, 1.5);
  for (let a = -60; a <= 60; a += 5) { const v = Math.round((hd + a) / 15) * 15, X = cx + (v - hd) * S, m = ((v % 360) + 360) % 360; if (Math.abs(X - cx) > R || a % 15) continue; x.globalAlpha = .75 * (1 - Math.abs(X - cx) / R) + .1; if (m % 90 === 0) T('NESW'[m / 90], 17, X, y - 7, INK, 'center', 700); else { x.fillStyle = INK; x.fillRect(X - .75, y - 5, 1.5, 5); } }
  x.globalAlpha = 1; for (const o of DEF.L) if (!o.lost) { const X = cx + clamp(bear(o.c.x, o.c.z) * S, -R, R), on = o.warn > 6; x.globalAlpha = on ? 1 : .6; x.fillStyle = on ? HC.r : o.col; x.beginPath(); x.moveTo(X, y + 5); x.lineTo(X + 5, y + 10); x.lineTo(X, y + 15); x.lineTo(X - 5, y + 10); x.fill(); } x.globalAlpha = 1;
  for (const u of G.units) if (u !== p && !u.dead && !u.under) { const X = cx + clamp(bear(u.pos.x, u.pos.z) * S, -R, R), t = u === G.target, s = t ? 8 : 6; x.fillStyle = HC.r; x.globalAlpha = t ? 1 : .75; x.beginPath(); x.moveTo(X, y + 3); x.lineTo(X + s, y + 3 + s * 1.4); x.lineTo(X - s, y + 3 + s * 1.4); x.fill(); } x.globalAlpha = 1;
}
function unitBox(u, w, h) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9, n = 0; const f = h / (2 * Math.tan(camera.fov * Math.PI / 360)); for (const q of u.hits) { const s = proj(q.w, w, h); if (s.z > 1) continue; const r = q.r / Math.max(8, q.w.distanceTo(camera.position)) * f; a = Math.min(a, s.x - r); c = Math.max(c, s.x + r); b = Math.min(b, s.y - r); d = Math.max(d, s.y + r); n++; } return n && c > 0 && a < w ? [a, b, c, d] : null; }
function drawTargets(x, T, w, h, p, boss, dt) {
  if (HB.tgt !== G.target) { HB.tgt = G.target; HB.tag = 1.6; HB.lag = null; } HB.tag = Math.max(0, HB.tag - dt); for (const u of G.units) {
    if (u === p || u.dead || u.gone || !inSight(u)) continue; const sel = u === G.target, B = unitBox(u, w, h), D = Math.round(u.pos.distanceTo(p.pos)); if (!B) { if (sel) { const L = wrap(dirYaw(u.pos.x - p.pos.x, u.pos.z - p.pos.z) - p.tyaw) > 0, X = L ? w * .17 : w * .83, s = L ? -1 : 1; x.fillStyle = HC.r; x.beginPath(); x.moveTo(X + s * 14, h * .45); x.lineTo(X, h * .45 - 11); x.lineTo(X, h * .45 + 11); x.fill(); T(D + ' m', 17, X - s * 6, h * .45 + 32, INK, 'center'); } continue; }
    let [a, b, c, d] = B; const mx = clamp((a + c) / 2, w * .2, w * .8), big = d - b > h * .42; if (!sel) { const Y = clamp(b - 12, 150, h * .6); x.globalAlpha = .8; x.fillStyle = HC.r; x.beginPath(); x.moveTo(mx, Y + 8); x.lineTo(mx - 7, Y - 2); x.lineTo(mx + 7, Y - 2); x.fill(); x.globalAlpha = 1; continue; }
    const A_ = Math.max(big ? 0 : .55, Math.min(1, HB.tag * 2)); if (A_ > 0) { a = Math.max(a, w * .12); c = Math.min(c, w * .88); b = Math.max(b, 205); d = Math.min(d, h * .63); const l = Math.min(18, (c - a) * .2); x.globalAlpha = A_; x.strokeStyle = HC.r; x.lineWidth = 2; x.beginPath(); for (const [X, Y, sx, sy] of [[a, b, 1, 1], [c, b, -1, 1], [a, d, 1, -1], [c, d, -1, -1]]) { x.moveTo(X + sx * l, Y); x.lineTo(X, Y); x.lineTo(X, Y + sy * l); } x.stroke(); x.globalAlpha = 1; }
    HB.lag = damp(HB.lag ?? u.hp, u.hp, 2.4, dt); if (u !== boss && !(banner && banner.t > .2)) { let Y = clamp(B[1] - 20, 222, h * .36), bw = 150, X = mx - bw / 2; T(say_(u.name), 18, X, Y - 7, INK, 'left', 700); T(D + ' m', 16, X + bw, Y - 7, DIM, 'right'); x.fillStyle = GLASS; x.fillRect(X - 1, Y - 1, bw + 2, 7); x.fillStyle = '#ffe3c2'; x.fillRect(X, Y, bw * clamp(HB.lag, 0, 1), 5); x.fillStyle = HC.r; x.fillRect(X, Y, bw * clamp(u.hp, 0, 1), 5); }
    if (WEAPONS[p.sp.gun].speed && Math.hypot(u.vel.x, u.vel.z) > 4 && D > 70) { const q = proj(leadPoint(u, camera.position, WEAPONS[p.sp.gun].speed), w, h); if (q.on && q.y < h * .63) { x.strokeStyle = HC.w; x.lineWidth = 2; x.beginPath(); x.arc(q.x, q.y, 7, 0, 7); x.stroke(); } }
  }
}
// two thin arcs that only light up when they have something to say, and the gun's reload under the sight
function drawReticle(x, T, w, h, p, dt, all) {
  const far = (a, b) => proj(_ww2.copy(camera.position).add(aimVec(a, b).multiplyScalar(300)), w, h), c = far(p.tyaw, p.pitch), r = far(p.ay, p.ap), gap = Math.hypot(c.x - r.x, c.y - r.y), col = G.aimU ? HC.r : INK, hf = clamp(p.heat / 100, 0, 1), kick = G.hudK = damp(G.hudK || 0, 0, 9, dt); if (p.cd.gun > (G.hudCd || 0) + .05) G.hudK = Math.min(1, (G.hudK || 0) + .7); G.hudCd = p.cd.gun;
  if (gap > 16) { x.globalAlpha = clamp((gap - 16) / 60, 0, .55); x.fillStyle = INK; x.beginPath(); x.arc(c.x, c.y, 3, 0, 7); x.fill(); x.globalAlpha = 1; }
  const R = 13 + kick * 9; for (const pass of [0, 1]) { x.strokeStyle = pass ? col : 'rgba(3,9,14,.5)'; x.lineWidth = pass ? 2.2 : 4.4; x.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.moveTo(r.x + a * R, r.y + b * R); x.lineTo(r.x + a * (R + 9), r.y + b * (R + 9)); } x.stroke(); } x.fillStyle = col; x.beginPath(); x.arc(r.x, r.y, 2, 0, 7); x.fill();
  const gun = tuned(p.sp.gun), rl = p.shUp ? p.sh / p.shMax : gun.cd > .45 && p.cd.gun > .05 ? 1 - p.cd.gun / gun.cd : p.chg > 0 ? Math.min(1, p.chg) : 0; if (rl > 0) { x.lineWidth = 3; x.strokeStyle = 'rgba(6,14,20,.55)'; x.beginPath(); x.arc(r.x, r.y, 31, .9, 2.24); x.stroke(); x.strokeStyle = p.shUp ? (rl < .3 ? HC.r : HC.a) : rl >= 1 ? HC.w : INK; x.beginPath(); x.arc(r.x, r.y, 31, 2.24 - 1.34 * clamp(rl, 0, 1), 2.24); x.stroke(); }
  if (Math.abs(p.hp - HB.hp) > .004) HB.core = 3.2; HB.hp = p.hp; HB.core = Math.max(0, HB.core - dt); HB.ca = damp(HB.ca || 0, all || p.hp < .4 ? 1 : clamp(HB.core, 0, 1), 7, dt); HB.ha = damp(HB.ha || 0, all || hf > .7 ? 1 : clamp((hf - .3) * 4, 0, .8), 6, dt);
  const arc = (s, f, c, al, n) => { if (al < .03) return; x.globalAlpha = al; x.lineWidth = 4; const a0 = s < 0 ? 2.62 : .52, dir = s < 0 ? 1 : -1, sp = 1.04; x.strokeStyle = 'rgba(6,14,20,.6)'; x.beginPath(); x.arc(r.x, r.y, 56, a0, a0 + dir * sp, dir < 0); x.stroke(); if (f > .005) { x.strokeStyle = c; x.beginPath(); x.arc(r.x, r.y, 56, a0, a0 + dir * sp * f, dir < 0); x.stroke(); } T(Math.round(f * 100), 16, r.x + s * 74, r.y + 6, c, s < 0 ? 'right' : 'left', 700); x.globalAlpha = 1; };
  arc(-1, clamp(p.hp, 0, 1), hcol(p.hp), HB.ca); arc(1, hf, heatCol(hf), HB.ha);
  if (G.hitMark > 0) { const q = 10 + (1 - G.hitMark) * 5; x.globalAlpha = Math.min(1, G.hitMark * 1.6); x.strokeStyle = G.hitCrit ? HC.r : G.hitBare ? HC.w : '#fff'; x.lineWidth = G.hitCrit ? 4 : 3; x.beginPath(); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { x.moveTo(r.x + a * q, r.y + b * q); x.lineTo(r.x + a * (q + 9), r.y + b * (q + 9)); } x.stroke(); x.globalAlpha = 1; }
  if (G.killT > 0) { G.killT -= dt; const q = 15 + (1 - G.killT / .6) * 12; x.globalAlpha = clamp(G.killT * 3, 0, 1); x.strokeStyle = HC.r; x.lineWidth = 4; x.beginPath(); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { x.moveTo(r.x + a * q, r.y + b * q); x.lineTo(r.x + a * (q + 12), r.y + b * (q + 12)); } x.stroke(); x.globalAlpha = 1; }
  drawPace(x, T, r, p, all);
}
// the throttle shows itself only while you are changing it
function drawPace(x, T, r, p, all) {
  if (!(PACE.t > 0) && !all) return; const a = all ? 1 : clamp(PACE.t * 2, 0, 1), W = 7 * 20 - 4, X = r.x - W / 2, Y = r.y + 92; x.globalAlpha = a; for (let i = 0; i < 7; i++) { x.fillStyle = i <= (p.running ? 6 : PACE.i) ? (i === 6 ? HC.w : INK) : 'rgba(6,14,20,.6)'; x.fillRect(X + i * 20, Y, 16, 5); } T(say_(PACE.names[p.running ? 6 : PACE.i]) + (all ? `, ${Math.round(Math.hypot(p.vel.x, p.vel.z) * 3.6)} km/h` : ''), 17, r.x, Y + 24, INK, 'center', 600); x.globalAlpha = 1;
}
// which way that came from
function drawHits(x, cx, h, p, dt) {
  for (const d of hitDirs) { d.t -= dt; const a = wrap(p.tyaw - d.a) - 1.5708, s = .13 + .2 * (d.s || .4), al = clamp(d.t * 1.4, 0, 1) * .85; for (const [q, l, m] of [[s, 5, .45], [s * .6, 7, 1]]) { x.globalAlpha = al * m; x.strokeStyle = HC.r; x.lineWidth = l; x.beginPath(); x.arc(cx, h / 2, 150, a - q, a + q); x.stroke(); } } x.globalAlpha = 1; for (let i = hitDirs.length - 1; i >= 0; i--) if (hitDirs[i].t <= 0) hitDirs.splice(i, 1);
}
function hitFrom(a, s) { const o = hitDirs.find(d => Math.abs(wrap(d.a - a)) < .4); if (o) { o.a = a; o.t = 1.1; o.s = Math.max(o.s * .7, s); return; } hitDirs.push({ a, t: 1.1, s }); if (hitDirs.length > 4) hitDirs.shift(); }
// one alert at a time: [priority, words, colour, key, what the key does]
function drawAlert(x, cx, y, [, t, c, key, does]) {
  const red = c === 'r', H = 36, beat = red ? .82 + .18 * Math.sin(G.real * 11) : 1; x.font = `700 21px ${FNT}`; const a = x.measureText(t).width; let W = a + 34, kw = 0, dw = 0; if (key) { x.font = `800 18px ${FNT}`; kw = x.measureText(key).width + 16; x.font = `700 20px ${FNT}`; dw = does ? x.measureText(does).width + 10 : 0; W += kw + dw + 14; }
  let X = cx - W / 2; x.globalAlpha = beat; x.fillStyle = red ? 'rgba(190,30,16,.9)' : GLASS; pill(x, X, y, W, H); if (!red) { x.fillStyle = HC[c] || HC.w; x.fillRect(X, y, 4, H); } x.globalAlpha = 1; x.textAlign = 'left'; x.fillStyle = red ? '#fff' : c === 'g' ? HC.g : INK; x.font = `700 21px ${FNT}`; X += 17; x.fillText(t, X, y + 25); X += a + 14; if (key) { keycap(x, key, X, y + 6, kw); X += kw + 8; if (does) { x.font = `700 20px ${FNT}`; x.fillStyle = '#fff'; x.fillText(does, X, y + 25); } }
}
function keycap(x, k, X, Y, W) { x.fillStyle = INK; pill(x, X, Y, W, 24, 4); x.fillStyle = '#0a1218'; x.font = `800 18px ${FNT}`; x.textAlign = 'center'; x.fillText(k, X + W / 2, Y + 18); x.textAlign = 'left'; }
// "F  SWING     G  THROW" becomes keycaps and words
function drawPrompt(x, cx, y, t, ok = 0) {
  const L = t.split(/ {4,}/).map(q => { const i = q.indexOf('  '); return i < 0 ? ['', q] : [q.slice(0, i), q.slice(i + 2)]; }); let W = 28; for (const q of L) { const ks = q[0] ? q[0].split(' ') : []; const long = /CLICK|HOLD|WHEEL|AGAIN/.test(q[0]); q.k = long ? [say_(q[0])] : ks; x.font = `800 18px ${FNT}`; q.kw = q.k.map(s => x.measureText(s).width + 16); q.s = say_(q[1]); x.font = `600 20px ${FNT}`; q.w = x.measureText(q.s).width; W += q.kw.reduce((a, b) => a + b + 4, 0) + 6 + q.w + 24; } W -= 24;
  let X = cx - W / 2; x.fillStyle = ok ? 'rgba(20,96,58,.88)' : GLASS; pill(x, X, y - 20, W, 40); X += 14; for (const q of L) { q.k.forEach((s, i) => { keycap(x, s, X, y - 12, q.kw[i]); X += q.kw[i] + 4; }); X += 6; x.font = `600 20px ${FNT}`; x.textAlign = 'left'; x.fillStyle = INK; x.fillText(q.s, X, y + 7); X += q.w + 24; }
}
