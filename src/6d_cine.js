// ============================================================ DIRECTION: entrances, finishers, prompts, captions, options
const outside = () => G.third || !!G.cine;
function startCine(dur, cam, o = {}) { if (Net.on) return; G.cine = Object.assign({ t: 0, dur, cam }, o); G.camCut = true; for (const k in pressed) pressed[k] = false; fpv(); if (o.lock) { const p = G.player; p.block = 0; if (p.act && p.act.type !== 'finish') p.act = null; } }
function endCine() { if (!G.cine) return; G.cine = null; G.camCut = true; fpv(); camera.fov = settings.fov; camera.updateProjectionMatrix(); }
function runCine(dt) {
  const c = G.cine, p = G.player; c.t += dt; if (c.lock && !p.dead) p.inv = Math.max(p.inv || 0, .4); if (c.t > .5 && c.lock && (Object.values(pressed).some(Boolean) || mouse.l || pad.b.some((b, i) => b && !pad.prev[i]))) { for (const k in pressed) pressed[k] = false; endCine(); return; } if (c.t > c.dur || p.dead) { endCine(); return; }
  const v = c.cam(c.t, dt); if (!v) return; const s = G.trauma ** 2 * settings.shake / 100, n = (a, b) => (Math.sin(G.real * a) + Math.sin(G.real * a * 1.73 + b)) * .5; camera.position.copy(v.p); camera.position.y = Math.max(camera.position.y, footH(v.p.x, v.p.z) + 2.5); camera.lookAt(v.l); camera.rotateZ((v.r || 0) + n(37, 2) * s * .03); camera.rotateX(n(41, 1) * s * .025); if (camera.fov !== v.f) { camera.fov = v.f; camera.updateProjectionMatrix(); }
}
// find somewhere to stand with a clear view
function camSpot(at, R, hs, prefer = 0) { let best = null, bs = -1e9; for (let i = 0; i < 16; i++) { const a = prefer + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .39; for (const h of hs) { const p = V(at.x - Math.sin(a) * R, h, at.z - Math.cos(a) * R); if (Math.abs(p.x) > HALF - 8 || p.z > HALF - 8) continue; if (chunkAt(p.x, p.y, p.z) >= 0) continue; const s = (lineClear(p, V(at.x, at.y, at.z)) ? 6 : 0) + (lineClear(p, V(at.x, 14, at.z)) ? 2 : 0) - i * .22; if (s > bs) { bs = s; best = p; } } } return best || V(at.x + R, 60, at.z + R); }
function entrance(u) {
  if (Net.on || !u || G.intro?.has(u.type)) return; (G.intro ||= new Set()).add(u.type); const P = G.player; if (P.dead) return; const nm = { nm: u.name.toUpperCase(), sub: u.sp.role.replace(' · ', ', ') };
  if (u.isK) { const x0 = u.pos.x, crane = q => Math.min(...[-300, -60, 230].map(c => Math.abs(x0 + q * 46 - c - 11))), s = crane(1) > crane(-1) ? 1 : -1, big = u.sc; startCine(4.6, t => { const h = u.bone('head', 0, 0, -8), k = smooth(t / 4.6); return { p: V(x0 + s * lerp(34, 60, k) * big, lerp(5, 17, k), SHORE + lerp(16, 44, k) * big), l: V(lerp(u.pos.x, h.x, .7), h.y * lerp(.62, .93, k), h.z), f: lerp(58, 40, k), r: s * .03 }; }, { lock: true, ...nm }); }
  else { const spot = V(u.pos.x, 40, u.pos.z), p = camSpot(spot, 74, [7, 24], dirYaw(-(P.pos.x - u.pos.x), -(P.pos.z - u.pos.z))); startCine(5.6, t => { const c = u.bone('torso', 0, 16, 0), k = smooth((t - 3.4) / 2.2); return { p: V().copy(p).addScaledVector(V().subVectors(spot, p).setY(0).normalize(), k * 16), l: V(c.x, lerp(c.y, 46, k * .5), c.z), f: lerp(60, 44, k), r: -.025 }; }, { lock: true, ...nm }); }
}
function finishCam(u, f) { const mid = V().addVectors(u.pos, f.pos).multiplyScalar(.5).setY(48), base = u.tyaw, big = f.isK ? f.sc : 1; let p = null, bs = -1; for (const s of [1, -1]) for (const [a0, w] of [[1.4, 9], [1.05, 8.5], [.75, 8], [.5, 7], [2.1, 6], [.32, 5.5], [2.6, 4], [2.85, 3]]) for (const [h, k] of [[34, 0], [58, -.3], [92, -1.5]]) { const a = base + s * a0, R = 112 * big, q = V(mid.x + Math.sin(a) * R, h, mid.z + Math.cos(a) * R); if (w + k <= bs || chunkAt(q.x, q.y, q.z) >= 0 || Math.abs(q.x) > HALF || q.z > HALF || !lineClear(q, f.bone('torso', 0, 22, 0)) || !lineClear(q, u.bone('torso', 0, 22, 0))) continue; bs = w + k; p = { s, a0, h }; } if (!p) return; const s = p.s; startCine(f.isK ? 3.3 : 3, t => { const a = base + s * (p.a0 - t * .05), R = (112 - t * 9) * big; return { p: V(mid.x + Math.sin(a) * R, p.h + t * 2, mid.z + Math.cos(a) * R), l: V(mid.x, 51 * Math.sqrt(big), mid.z), f: 52 - t * 3, r: s * -.03 }; }, { bars: true }); }

// ---- difficulty
const DIFF = { rookie: { n: 'Rookie', d: 'Enemies hit softer and react slowly', dmg: .6, hp: .8, cd: 1.35, pay: .8 }, veteran: { n: 'Veteran', d: 'The intended fight', dmg: 1, hp: 1.14, cd: 1, pay: 1 }, ace: { n: 'Ace', d: 'Tougher, faster, better paid', dmg: 1.4, hp: 1.42, cd: .72, pay: 1.5 } };
const dif = () => DIFF[settings.diff] || DIFF.veteran;

// ---- keys: every action has a home key; players can move it
const ACTIONS = [['KeyW', 'Forward'], ['KeyS', 'Back'], ['KeyA', 'Left'], ['KeyD', 'Right'], ['KeyF', 'Rocket punch'], ['KeyX', 'Block'], ['KeyG', 'Grapple, pick up'], ['KeyE', 'Chainblade'], ['KeyQ', 'Shoulder weapon'], ['KeyR', 'Core cannon'], ['ShiftLeft', 'Dash, hold to run'], ['Space', 'Jump jets'], ['KeyC', 'Coolant'], ['Tab', 'Next target'], ['KeyZ', 'Zoom'], ['KeyV', 'Outside view']];
let keyInv = {};
const keyOf = c => settings.binds?.[c] || c, keyName = c => c.replace(/^Key|^Digit/, '').replace('ShiftLeft', 'Shift').replace('ShiftRight', 'Right Shift').replace('ControlLeft', 'Ctrl').replace(/^Arrow/, '').replace('AltLeft', 'Alt');
const PADN = { KeyF: 'RB', KeyX: 'LB', KeyG: 'D-PAD', KeyE: 'X', KeyQ: 'D-DOWN', KeyR: 'R3', KeyC: 'D-UP', ShiftLeft: 'B', Space: 'A' }, K = c => (pad.on && pad.used && PADN[c]) || keyName(keyOf(c)).toUpperCase();
function rebuildKeys() { keyInv = {}; const b = settings.binds = typeof settings.binds === 'object' && settings.binds ? settings.binds : {}; for (const [c] of ACTIONS) { const k = keyOf(c); if (typeof k === 'string') keyInv[k] = c; } }
const toAction = code => keyInv[code] || (ACTIONS.some(a => a[0] === code) ? '' : code);
let binding = null;
function keysUI() { const el = $('binds'); el.innerHTML = ACTIONS.map(([c, n]) => `<button data-k="${c}"><span>${n}</span><b>${binding === c ? 'Press a key' : keyName(keyOf(c))}</b></button>`).join(''); }
addEventListener('keydown', e => { if (!binding) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.code !== 'Escape') { const was = keyOf(binding), other = ACTIONS.find(([c]) => c !== binding && keyOf(c) === e.code); settings.binds[binding] = e.code; if (other) settings.binds[other[0]] = was; saveSettings(); } binding = null; rebuildKeys(); keysUI(); }, true);

// ---- prompts that teach one thing at a time, when it first matters
const near = d => G.units.some(u => u !== G.player && !u.dead && reachTo(G.player, u) - (u.isK ? 27 * u.sc : 20) < d);
const HINTS = [
  ['move', () => `${K('KeyW')} ${K('KeyA')} ${K('KeyS')} ${K('KeyD')}  WALK`, p => p.grounded && G.time > 4.5, p => Math.hypot(p.vel.x, p.vel.z) > 12],
  ['shoot', () => pad.used ? 'RT  MAIN GUN     LT  PLASMA LANCE' : `LEFT CLICK  MAIN GUN     RIGHT CLICK  ${LEFTS[G.player.sp.left][3]}`, p => p.seenMove && G.time > 8, p => p.shotAny],
  ['punch', () => `${K('KeyF')}  ROCKET PUNCH     AGAIN  JAB, CROSS, UPPERCUT`, () => near(95), p => p.fired_hook > 2],
  ['block', () => `${K('KeyX')}  BLOCK     RAISE IT LATE TO PARRY`, () => G.units.some(u => u !== G.player && !u.dead && strikeIn(u) !== null && reachTo(u, G.player) < 100), p => p.blockT > .4 && p.block],
  ['grab', () => `${K('KeyG')}  GRAPPLE WHEN YOU ARE IN CLOSE`, p => p.fired_hook > 4 && canClinch(p), p => p.act?.type === 'clinch'],
  ['cool', () => `${K('KeyC')}  FLUSH COOLANT BEFORE YOU OVERHEAT`, p => p.heat > 66, p => p.cool < 3],
  ['core', () => `${K('KeyR')}  CORE CANNON IS CHARGED`, p => G.core >= 1 && near(200), p => p.act?.type === 'core'],
  ['run', () => `HOLD ${K('ShiftLeft')}  RUN     ${pad.used ? '' : 'MOUSE WHEEL  SET YOUR PACE'}`, p => p.seenMove && G.time > 16 && !near(170) && Math.hypot(p.vel.x, p.vel.z) > 9, p => p.gait.run > .6],
  ['dash', () => `${K('ShiftLeft')}  DASH CLEAR`, () => G.units.some(u => u.act?.type === 'charge' || u.act?.type === 'breath'), p => p.dashT > 0],
  ['cut', () => `${K('KeyE')}  CHAINBLADE. CUT A TOWER THROUGH AND IT FALLS`, p => p.fired_hook > 6 || settings.mode === 'free' && G.time > 14, p => p.act?.type === 'blade']
];
let hint = null; function updateHints(dt) {
  const p = G.player; if (!settings.seen || typeof settings.seen !== 'object') settings.seen = {}; if (G.state !== 'play' || G.cine || !p || p.dead || p.boot < 1) { hint = null; return; } if (settings.seen.move) p.seenMove = true; if (hint) { hint.t += dt; if (hint.ok) { hint.ok -= dt; if (hint.ok <= 0) hint = null; } else if (hint.h[3](p)) { settings.seen[hint.h[0]] = 1; saveSettings(); hint.ok = .7; S.beep(1320, .07, .1); } else if (hint.t > 14) { hint.h.skip = (hint.h.skip || 0) + 1; if (hint.h.skip > 1) settings.seen[hint.h[0]] = 1; hint = null; } return; }
  for (const h of HINTS) if (!settings.seen[h[0]] && (h.wait || 0) < G.real && h[2](p)) { hint = { h, t: 0 }; h.wait = G.real + 25; return; }
}
let cap = null; const caption = (t, s = 2.6) => { if (settings.caps) cap = { t, s }; };
function drawDirector(x, T, w, h, dt) {
  const c = G.cine; if (c) { const k = smooth(Math.min(c.t * 2.5, (c.dur - c.t) * 3)), b = h * .115 * k; x.fillStyle = '#000'; x.fillRect(0, 0, w, b); x.fillRect(0, h - b, w, b); if (c.nm) { const a = smooth((c.t - 1.1) * 2) * smooth((c.dur - c.t) * 2.5); x.globalAlpha = a; x.fillStyle = HC.r; x.fillRect(w * .07, h * .7, 7, 92); T(c.nm, 86, w * .07 + 26, h * .7 + 62, '#fff', 'left', 800); T(c.sub, 27, w * .07 + 28, h * .7 + 92, HC.w, 'left', 600); x.globalAlpha = 1; T('PRESS ANY KEY TO SKIP', 15, w * .95, h * .95, 'rgba(255,255,255,.6)', 'right', 600); } }
  else {
    const B = bossOf(); if (B) { const W = Math.min(620, w * .42), X = (w - W) / 2, Y = 186; T(B.name.toUpperCase(), 25, X, Y - 9, '#fff', 'left', 800); x.fillStyle = 'rgba(8,4,4,.72)'; x.fillRect(X - 3, Y - 3, W + 6, 16); B.lag = damp(B.lag ?? 1, B.hp, 2.2, dt); x.fillStyle = '#ffd9b0'; x.fillRect(X, Y, W * B.lag, 10); x.fillStyle = HC.r; x.fillRect(X, Y, W * clamp(B.hp, 0, 1), 10); }
    if (hint) { const t = hint.h[1](), a = Math.min(1, hint.t * 4); x.globalAlpha = a; x.font = `700 24px ${FNT}`; const W = x.measureText(t).width + 48, Y = h * .672; x.fillStyle = hint.ok ? 'rgba(20,90,52,.86)' : 'rgba(8,16,22,.8)'; x.fillRect(w / 2 - W / 2, Y - 29, W, 44); x.fillStyle = hint.ok ? HC.g : HC.w; x.fillRect(w / 2 - W / 2, Y - 29, 5, 44); T(t, 24, w / 2, Y + 1, '#fff', 'center', 700); x.globalAlpha = 1; }
    { let Y = h * (hint ? .672 : .7) - (hint ? 46 : 0); if (G.state === 'play') for (const [t, s, c, a] of (G.prompts || []).slice(0, 2)) { x.globalAlpha = a ?? 1; T(t, s, w / 2, Y, c, 'center', 700); Y -= s + 9; } x.globalAlpha = 1; G.prompts = null; }
  }
  if (cap) { cap.s -= dt; x.globalAlpha = clamp(cap.s * 3, 0, 1); T(cap.t, 21, w / 2, c ? h * .86 : h * .735, '#f2efe6', 'center', 600); x.globalAlpha = 1; if (cap.s <= 0) cap = null; }
  if (settings.fps) T(`${Math.round(1000 / Math.max(1, G.ms || 16))} FPS   ${Math.round(dynPR * 100)}% RES`, 17, w - 24, 30, '#fff', 'right', 600);
}
// build the next wave's bodies while nothing is happening, so arrivals never hitch
const aged = sp => { const r = buildMech(sp); ageRig(r, sp.name + (sp.gun || '')); return fuseRig(r); }; const rigPool = {}; function prepare(types) { for (const t of types) if (!(rigPool[t] ||= []).length) rigPool[t].push(KAIJU[t] ? fuseRig(buildKaiju(KAIJU[t])) : aged(CHASSIS[t])); }
const rigFor = (t, sp, own) => !own && rigPool[t]?.length ? rigPool[t].pop() : KAIJU[t] ? fuseRig(buildKaiju(sp)) : aged(sp);
