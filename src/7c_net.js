// ============================================================ ONLINE: up to four pilots. PeerJS finds each other, the DogDays relay helps on awkward networks.
// Each browser runs its own mech and tells the others. Whoever lands a hit reports it; whoever is hit decides whether it was blocked.
// room: connected to a lobby. on: in the fight itself.
const Net = { on: false, room: false, time: 'map', weather: 'auto', ready: {}, ping: {}, last: null, lastWin: 0, match: 0, held: [], tries: 0, host: false, id: 0, code: '', conns: new Map(), names: {}, info: {}, score: {}, mates: new Map(), out: [], t: 0, dead: [], apply: false, goal: 5, link: null };
const NET_RELAY = { app: 'dogdays', key: '8947567bcbadaa29a94166e6d4d319d89763' }, NET_VER = 7, onClaude = () => /claude\.ai$|claudeusercontent\.com$|claude\.site$/.test(location.hostname) || !!window.claude;
const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14) || 'Pilot', num = (v, a, b) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : 0; };
const netMsg = t => { $('netMsg').textContent = t; };
function netSend(e) { if (Net.on && !Net.apply && Net.out.length < 400) Net.out.push(e); }
async function loadPeer() { if (window.Peer) return; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); }
async function iceList() { const stun = [{ urls: 'stun:stun.l.google.com:19302' }]; try { const c = new AbortController(); setTimeout(() => c.abort(), 4000); const r = await fetch(`https://${NET_RELAY.app}.metered.live/api/v1/turn/credentials?apiKey=${NET_RELAY.key}`, { signal: c.signal }), l = await r.json(), t = l.filter(s => /^turns?:/.test(String([].concat(s.urls)[0]))); return stun.concat([t[0], t.find(s => /^turns:/.test(String([].concat(s.urls)[0])))].filter((x, i, a) => x && a.indexOf(x) === i)); } catch (e) { return stun; } }
async function openPeer(id) { await loadPeer(); const o = Object.assign({ config: { iceServers: await iceList() } }, window.__peerOpts || {}); return new Promise((ok, no) => { const p = new window.Peer(id, o); const t = setTimeout(() => { p.destroy(); no(new Error('timeout')); }, 14000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(e); }); p._k = setInterval(() => { if (p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) { } }, 3000); }); }
const post = (c, m) => { try { if (c.open) c.send(m); } catch (e) { } };
const myInfo = () => { const f = save.fit[settings.mech]; return { n: cleanName(settings.name), m: settings.mech, p: f.paint, g: f.gun, l: f.left, s: f.sho }; };
const goodInfo = i => ({ n: cleanName(i?.n), m: ['vanguard', 'bulwark', 'striker'].includes(i?.m) ? i.m : 'vanguard', p: PAINTS[i?.p] ? +i.p : 0, g: typeof i?.g === 'string' && Object.hasOwn(ARMS, i.g) ? i.g : 'cannon', l: typeof i?.l === 'string' && Object.hasOwn(LEFTS, i.l) ? i.l : 'lance', s: typeof i?.s === 'string' && Object.hasOwn(SHOS, i.s) ? i.s : 'mis' });

const netErr = e => { const m = String(e?.type || e?.message || e); return { full: 'That match is full. Four pilots is the limit.', old: 'You and the host have different versions of the game. Refresh the page on both, then try again.', 'peer-unavailable': 'No match with that code. Check it with your friend, and that their lobby is still open.', closed: 'The host closed that match.', 'no answer': 'Found the match, but could not connect to it. One of your networks may be blocking it. Try again, or swap who hosts.', 'browser-incompatible': 'This browser cannot play online. Try Chrome, Edge or Firefox.' }[m] || 'Could not reach the matchmaking server. Check your internet connection and try again.'; };
const roomOf = () => ({ map: Net.map, time: Net.time, weather: Net.weather, goal: Net.goal, info: Net.info, ready: Net.ready, ping: Net.ping, score: Net.score, last: Net.last, lastWin: Net.lastWin, match: Net.match });
function readRoom(d) {
  Net.map = Object.hasOwn(MAPS, d.map) ? d.map : 'harbour'; Net.time = Object.hasOwn(TIMES_UI, d.time) ? d.time : 'map'; Net.weather = Object.hasOwn(WEATHER_UI, d.weather) ? d.weather : 'auto'; Net.goal = num(d.goal, 1, 99) || 5; Net.match = num(d.match, 0, 1e6); Net.lastWin = num(d.lastWin, 0, 9999); Net.info = {}; Net.ready = {}; Net.ping = {}; Net.score = {}; Net.last = d.last && typeof d.last === 'object' ? {} : null;
  for (const [i, v] of Object.entries(d.info || {}).slice(0, 8)) { const k = num(i, 1, 9999); Net.info[k] = goodInfo(v); Net.ready[k] = !!d.ready?.[i]; Net.ping[k] = Math.round(num(d.ping?.[i], 0, 9999)); Net.score[k] = num(d.score?.[i], 0, 99); if (Net.last && d.last[i] !== undefined) Net.last[k] = num(d.last[i], 0, 99); }
}
const inviteLink = code => /^http/.test(location.protocol) ? location.href.split('#')[0] + '#' + code : '';
const netShow = () => { if (Net.on) { if (!$('pause').hidden) drawPause(); } else if (UI.view === 'lobby') drawLobby(); }, tellRoom = () => { relay({ t: 'lob', ...roomOf() }); netShow(); };
function stopNet() { Net.tries++; leaveNet(); netBusy(''); netMsg(''); $('hostGo').focus(); }
const ours = (n, p) => { if (n === Net.tries) return true; try { clearInterval(p?._k); p?.destroy(); } catch (e) { } return false; };
function enterLobby() { Net.room = true; Net.on = false; clearInterval(Net.beat); Net.beat = setInterval(netBeat, 2000); netMsg(''); netBusy(''); view('lobby'); if (cityKey !== Net.map) menuRebuild(`Building ${MAPS[Net.map].name}…`, 60); else startWeather(G.map); }

async function hostOnline() {
  if (onClaude()) return view('online'); netMsg(''); netBusy('Opening your lobby…'); const n = ++Net.tries;
  try { const code = 'dw-' + Math.random().toString(36).slice(2, 8).padEnd(6, '7'), p = await openPeer('deadweight-' + code.slice(3)); if (!ours(n, p)) return; Object.assign(Net, { peer: p, host: true, id: 1, code, link: inviteLink(code), info: { 1: myInfo() }, score: { 1: 0 }, ready: {}, ping: {}, last: null, next: 2, out: [], map: settings.map, time: settings.time === 'cycle' ? 'map' : settings.time, weather: settings.weather }); p.on('connection', c => { c.on('data', d => fromClient(c, d)); c.on('close', () => dropMate(c)); c.on('error', () => { if (!c.open) dropMate(c); }); }); enterLobby(); } catch (e) { if (n !== Net.tries) return; leaveNet(); netBusy(''); netMsg(netErr(e)); }
}
async function joinOnline(raw) {
  if (onClaude()) return view('online'); const code = (/dw-[a-z0-9]{4,8}/.exec(String(raw).toLowerCase()) || (/^\s*[a-z0-9]{6}\s*$/i.test(raw) ? ['dw-' + raw.trim().toLowerCase()] : []))[0]; if (!code) { $('netCode').focus(); return netMsg(raw.trim() ? 'That does not look like a match code. They look like dw-ab12cd.' : 'Paste the link or code your friend sent you first.'); } netMsg(''); netBusy(`Joining ${code}…`); const n = ++Net.tries;
  try {
    const p = await openPeer(undefined); if (!ours(n, p)) return; Net.peer = p; const c = p.connect('deadweight-' + code.slice(3), { reliable: true, serialization: 'json' }); Net.hostConn = c; let wel = null, parts = []; Net.held = [];
    await new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error('no answer')), 20000), end = f => { clearTimeout(t); f?.(); }; c.on('open', () => c.send({ t: 'hi', v: NET_VER, i: myInfo() }));
      c.on('data', d => { if (n !== Net.tries || !d || typeof d !== 'object') return; Net.miss = 0; if (Net.room) return fromHost(d); if (d.t === 'in') { end(); Net.id = num(d.id, 1, 9999); readRoom(d); joined(); enterLobby(); ok(); } else if (d.t === 'wel') { wel = d; parts = []; } else if (d.t === 'part' && wel) { parts[num(d.q, 0, 40)] = String(d.x); if (parts.filter(Boolean).length >= num(wel.np, 1, 40)) { end(); const [k, h] = parts.join('').split('|'); Net.id = num(wel.id, 1, 9999); readRoom(wel); Net.seen = Array.isArray(wel.ps) ? wel.ps.slice(0, 4).map(q => [num(q?.[0], -HALF, HALF), num(q?.[1], -HALF, HALF)]) : []; joined(); enterLobby(); enterMatch({ k: String(k || ''), h: String(h || '') }); ok(); } } else if (wel && (d.t === 's' || d.t === 'e')) { if (d.t === 'e') Net.held.push(d); } else if (d.t === 'no') end(() => no(new Error(String(d.w)))); });
      c.on('close', () => { end(); no(new Error('closed')); if (n === Net.tries && Net.room) lostHost(); }); p.on('error', e => no(e));
    });
  } catch (e) { if (n !== Net.tries) return; leaveNet(); netBusy(''); netMsg(netErr(e)); }
  function joined() { Object.assign(Net, { host: false, code, link: inviteLink(code), out: [] }); }
}
// the host's choices, and everybody's own mech
function setRoom(o) { if (!Net.host) return; const m = Net.map; Object.assign(Net, o); tellRoom(); if (Net.map !== m) menuRebuild(`Building ${MAPS[Net.map].name}…`); else { startWeather(G.map); updateSky(0); } }
function sendMe() { if (!Net.room || Net.on) return; Net.info[Net.id] = myInfo(); if (Net.host) tellRoom(); else { post(Net.hostConn, { t: 'me', i: myInfo(), r: !!Net.ready[Net.id] }); netShow(); } }
function kick(i) { const c = Net.conns.get(i); if (!c) return; post(c, { t: 'end', w: 1 }); dropMate(c); setTimeout(() => { try { c.close(); } catch (e) { } }, 300); }
function openMatch() { if (!Net.host || Net.on) return; Net.match++; relay({ t: 'go', m: Net.match }); enterMatch(null); }
function enterMatch(wreck) { if (!wreck) { Net.seen = []; for (const k in Net.info) Net.score[k] = 0; Net.held = []; } Object.assign(Net, { on: true, won: false, lastBy: 0, out: [], dead: [], wreck }); HG.range = null; HG.back = null; G.tryFit = null; settings.mode = 'online'; for (const i of ['settings', 'help', 'pause']) $(i).hidden = true; startGame(); }
function endMatch() { if (!Net.host || !Net.on) return; Net.last = { ...Net.score }; const t = Math.max(...Object.values(Net.last)); Net.lastWin = t >= Net.goal ? +Object.keys(Net.last).find(k => Net.last[k] === t) : 0; Net.ready = {}; relay({ t: 'back', ...roomOf() }); toLobby(); }
function toLobby() { Net.on = false; Net.won = false; Net.mates.clear(); Net.held = []; UI.view = 'lobby'; document.exitPointerLock?.(); toMenu(); }
// a pulse every two seconds: who is still there, and how far away
function netBeat() {
  if (!Net.room) return; if (!Net.host) { if ((Net.miss = (Net.miss || 0) + 1) > 12) return lostHost(); return post(Net.hostConn, { t: 'pi', a: performance.now(), p: Net.rtt || 0 }); }
  for (const c of [...Net.conns.values()]) if ((c.miss = (c.miss || 0) + 1) > 12) { try { c.close(); } catch (x) { } dropMate(c); } relay({ t: 'pg', p: Net.ping }); netShow();
}
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, unb64 = s => { try { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); } catch (e) { return new Uint8Array(0); } };
function fromClient(c, d) {
  if (!d || typeof d !== 'object' || !Net.room) return; c.miss = 0;
  if (d.t === 'hi') {
    if (c.pid) return; if (d.v !== NET_VER) return post(c, { t: 'no', w: 'old' }); if (Net.conns.size >= 3) return post(c, { t: 'no', w: 'full' }); if (Net.on && (G.state === 'loading' || Net.won)) return void setTimeout(() => c.open && fromClient(c, d), 400); const id = c.pid = Net.next++; Net.conns.set(id, c); Net.info[id] = goodInfo(d.i); Net.score[id] = 0; Net.ready[id] = false; S.beep(880, .08, .1);
    if (!Net.on) { post(c, { t: 'in', id, ...roomOf() }); tellRoom(); return toast(Net.info[id].n + ' joined'); }
    const k = new Uint8Array(Math.ceil(city.n / 8)); for (let i = 0; i < city.n; i++) if (!city.C.alive[i]) k[i >> 3] |= 1 << (i & 7); const blob = b64(k) + '|' + b64(Uint8Array.from(city.heapH, v => Math.round(v * 20))), np = Math.ceil(blob.length / 9000); post(c, { t: 'wel', id, ...roomOf(), np, ps: G.units.filter(u => !u.dead && !u.gone).map(u => [Math.round(u.pos.x), Math.round(u.pos.z)]) }); for (let q = 0; q < np; q++) post(c, { t: 'part', q, x: blob.slice(q * 9000, q * 9000 + 9000) }); relay({ t: 'join', i: id, f: Net.info[id] }, id); feed(Net.info[id].n.toUpperCase() + ' JOINED', true); return;
  }
  if (!c.pid) return; if (d.t === 'ex') dropMate(c); else if (d.t === 's' || d.t === 'e') { d.i = c.pid; if (!Net.on || d.m !== Net.match) return; handle(d); relay(d, c.pid); } else if (d.t === 'pi') { Net.ping[c.pid] = Math.round(num(d.p, 0, 9999)); post(c, { t: 'po', a: d.a }); } else if (d.t === 'me' && !Net.on) { Net.info[c.pid] = goodInfo(d.i); Net.ready[c.pid] = !!d.r; tellRoom(); }
}
const relay = (m, skip) => { for (const [i, c] of Net.conns) if (i !== skip) post(c, m); };
function dropMate(c) { if (!c.pid || !Net.conns.delete(c.pid)) return; gone(c.pid); relay({ t: 'bye', i: c.pid }); if (!Net.on) tellRoom(); }
function gone(i) { if (Net.info[i]) Net.on ? feed(Net.info[i].n.toUpperCase() + ' LEFT') : toast(Net.info[i].n + ' left'); const u = Net.mates.get(i); if (u && !u.gone) { u.gone = true; u.dispose(); } Net.mates.delete(i); for (const k of ['info', 'score', 'ready', 'ping']) delete Net[k][i]; netShow(); }
function fromHost(d) {
  switch (d.t) {
    case 'join': { const i = num(d.i, 1, 9999); Net.info[i] = goodInfo(d.f); Net.score[i] ??= 0; feed(Net.info[i].n.toUpperCase() + ' JOINED', true); break; }
    case 'bye': gone(+d.i); break; case 'end': leaveOnline(d.w ? 'The host removed you from the match.' : 'The host closed the match.'); break;
    case 'po': Net.rtt = Math.min(9999, performance.now() - num(d.a, 0, 1e12)); break; case 'pg': if (d.p && typeof d.p === 'object') for (const k in Net.info) Net.ping[k] = Math.round(num(d.p[k], 0, 9999)); netShow(); break;
    case 'lob': { if (Net.on) break; const m = Net.map, t = Net.time + Net.weather, mine = Net.ready[Net.id], n = Object.keys(Net.info).length; readRoom(d); if (Net.info[Net.id]) { Net.info[Net.id] = myInfo(); Net.ready[Net.id] = mine; } if (Object.keys(Net.info).length > n) S.beep(880, .08, .1); netShow(); if (Net.map !== m) menuRebuild(`Building ${MAPS[Net.map].name}…`, 500); else if (t !== Net.time + Net.weather && G.state === 'menu') { startWeather(G.map); updateSky(0); } break; }
    case 'go': if (!Net.on) { Net.match = num(d.m, 0, 1e6); enterMatch(null); } break; case 'back': readRoom(d); if (Net.on) toLobby(); break; default: handle(d);
  }
}
function lostHost() { leaveOnline('Lost the connection to the host.'); }
function leaveNet() { const p = Net.peer, h = Net.host; clearInterval(Net.beat); const end = () => { try { clearInterval(p?._k); p?.destroy(); } catch (e) { } }; if (h) setTimeout(end, 300); else end(); Object.assign(Net, { on: false, room: false, host: false, peer: null, hostConn: null, info: {}, ready: {}, ping: {}, last: null, held: [], wreck: null }); Net.conns.clear(); Net.mates.clear(); }
function leaveOnline(why) { if (!Net.room) return; if (Net.host) relay({ t: 'end' }); const was = Net.on; Net.tries++; leaveNet(); if (location.hash) history.replaceState?.(null, '', location.pathname + location.search); document.exitPointerLock?.(); if (HG.on) { hgLeave(); } UI.view = 'online'; if (was || G.state !== 'menu') toMenu(); else { if (cityKey !== settings.map) menuRebuild(`Building ${MAPS[settings.map].name}…`); else { startWeather(G.map); updateSky(0); } view('online'); } netMsg(why || ''); }
function netFlush() { const L = Net.held; Net.held = []; for (const d of L) handle(d); }

// what everybody gets twenty times a second
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
// a single message must stay under 16 KB
function takeEvents() { const L = []; let z = 0; while (Net.out.length && L.length < 60) { const s = JSON.stringify(Net.out[0]).length; if (L.length && z + s > 11000) break; z += s; L.push(Net.out.shift()); } return L; }
function netTick(dt) {
  if (!Net.on || !G.player) return; Net.t += dt; if (Net.t < .05) return; Net.t = 0; const p = G.player, P = p.parts, a = p.act; const s = { t: 's', m: Net.match, i: Net.id, d: [r1(p.pos.x), r1(p.pos.y), r1(p.pos.z), r1(p.vel.x), r1(p.vel.z), r2(p.yaw), r2(p.tyaw), r2(p.pitch), (p.grounded ? 1 : 0) | (p.block > 0 || p.shUp ? 2 : 0) | (p.lance ? 4 : 0) | (p.held ? 8 : 0) | (p.dead ? 16 : 0) | (p.jets > 0 ? 32 : 0) | (p.stag > 0 ? 64 : 0) | (p.shut > 0 ? 128 : 0) | (p.gunBeam ? 256 : 0), ...['hd', 'ct', 'la', 'ra', 'll', 'rl'].map(k => Math.round(clamp(P[k].hp / P[k].max, 0, 1) * 100)), r1(p.vy), ...(p.aim ? [r1(p.aim.x), r1(p.aim.y), r1(p.aim.z)] : [0, 0, 0]), Math.round(clamp((p.sh || 0) / (p.shMax || 1), 0, 1) * 100)] };
  if (Net.dead.length) while (Net.dead.length) Net.out.push(['k', Net.dead.splice(0, 400)]); const e = Net.out.length ? { t: 'e', m: Net.match, i: Net.id, e: takeEvents() } : null, to = Net.host ? [...Net.conns.values()] : [Net.hostConn]; for (const c of to) if (c) { if ((c.dataChannel?.bufferedAmount || 0) < 60000) post(c, s); if (e) post(c, e); }
}
function handle(d) {
  if (!Net.on || d.m !== Net.match) return; if (G.state === 'loading') { if (d.t === 'e' && Net.held.length < 3000) Net.held.push(d); return; } const i = +d.i; if (i === Net.id || !Net.info[i] || G.state === 'loading' || !city.C) return; if (d.t === 's' && Array.isArray(d.d)) { const v = d.d, u = mate(i, v); if (u) u.snap = { v, at: performance.now() }; } else if (d.t === 'e' && Array.isArray(d.e)) for (const e of d.e.slice(0, 60)) if (Array.isArray(e)) try { netEvent(i, e); } catch (x) { console.warn('net', x); }
}
function mate(i, v) { let u = Net.mates.get(i); const dead = num(v[8], 0, 511) & 16; if ((!u || u.dead || u.gone) && !dead) { const f = Net.info[i]; u = new Remote(f, num(v[0], -HALF, HALF), num(v[2], -HALF - 470, HALF), i); Net.mates.set(i, u); if (!G.target || G.target.dead) G.target = u; } return u; }
class Remote extends Unit {
  constructor(f, x, z, id) { super(f.m, x, z, 0, 1, { ...paintOf(CHASSIS[f.m], f.p), gun: f.g, left: f.l, sho: f.s }); this.remote = true; this.nid = id; this.name = f.n; this.dmg = this.sp.bulk ** .8; this.heat = 0; }
  think(dt) {
    const s = this.snap; if (!s) return; const v = s.v, age = Math.min(.3, (performance.now() - s.at) / 1000), fl = num(v[8], 0, 511), vx = num(v[3], -120, 120), vz = num(v[4], -120, 120), tx = num(v[0], -HALF, HALF) + vx * age, tz = num(v[2], -HALF - 470, HALF) + vz * age, d = Math.hypot(tx - this.pos.x, tz - this.pos.z), k = 1 - Math.exp(-(d > 30 ? 30 : 7) * dt); this.vel.set(vx, 0, vz); this.pos.x = lerp(this.pos.x, tx, k); this.pos.z = lerp(this.pos.z, tz, k); this.yaw = wrap(this.yaw + wrap(num(v[5], -7, 7) - this.yaw) * (1 - Math.exp(-12 * dt))); this.tyaw = wrap(this.tyaw + wrap(num(v[6], -7, 7) - this.tyaw) * (1 - Math.exp(-14 * dt))); this.pitch = damp(this.pitch, num(v[7], -.8, .8), 14, dt);
    const y = num(v[1], -30, 400), up = !(fl & 1); if (up) { this.grounded = false; this.pos.y = damp(this.pos.y, y, 14, dt); this.vy = num(v[15], -120, 60); } else if (!this.grounded && this.pos.y - y < 6) { this.pos.y = y; const w = -this.vy; this.grounded = true; this.vy = 0; this.land(clamp(w, 10, 60)); }
    this.block = fl & 2 ? 1 : 0; this.shF = num(v[19] ?? 100, 0, 100) / 100; this.jets = fl & 32 ? 1 : 0; if (fl & 64) this.stagV = 1; ['hd', 'ct', 'la', 'ra', 'll', 'rl'].forEach((q, j) => { const P = this.parts[q]; P.hp = num(v[9 + j], 0, 100) / 100 * P.max; if (q === 'ct') P.hp = Math.max(1, P.hp); if (P.hp <= 0 && !P.gone) breakPart(this, P, q, null, null); }); this.aim = V(num(v[16], -2500, 2500), num(v[17], -100, 1500), num(v[18], -2500, 2500));
    if (fl & 8 && !this.held) { const b = addGirder(this.chest()); takeHoldQuiet(this, b); } else if (!(fl & 8) && this.held && this.act?.type !== 'throw') { const b = this.held; this.held = null; killBit(b); } if (this.held) { const b = this.held; if (this.act?.type !== 'bat') b.tilt = damp(b.tilt, 1.05, 6, dt); b.m.rotation.set(-b.tilt - Math.PI, 0, 0); b.m.position.set(0, -17.5 - Math.cos(b.tilt) * b.len * .3, Math.sin(b.tilt) * b.len * .3); }
    if (fl & 4 && !this.parts.la.gone) { this.aiming = 1; const m = this.bone('laL', 0, -17, this.rig.gunZ), D = V().subVectors(this.aim, m).normalize(); this.ray(m, D, 650, 0, 520 * dt, 4.5, 'lance'); lanceFx(this, m, this.rayEnd, dt); }
    this.lT = Math.max(0, (this.lT || 0) - dt); this.gunBeam = !!(fl & 256) && !!WEAPONS[this.sp.gun].beam && !this.parts.ra.gone; if (this.gunBeam) { this.aiming = 1; laserBeam(this, WEAPONS[this.sp.gun], 0, dt); }
    if (this.jets) for (const s of [-1, 1]) part(glowP, this.bone('torso', s * 4.8 * this.sp.bulk, 5, 14), V(rnd(-3, 3), -45, rnd(-3, 3)), { life: .25, s: 2.4, grow: 3, r: 1.4, g: 2, b: 3.4 });
  }
}
function takeHoldQuiet(u, b) { const s = !u.parts.ra.gone ? 'R' : 'L'; u.held = b; b.heldBy = u; b.side = s; b.uses = 99; b.tilt = 1.05; u.rig.n['la' + s].add(b.m); b.m.scale.setScalar(1 / u.sc); }
// true when the hit belongs to somebody else's browser
function netHurt(u, part_, dmg, p, dir, src, kind) {
  if (u.remote && u.block > 0 && u.rig.shield && every('rpl', .06)) rippleAt(u, p, dmg);
  if (Net.apply) return false; if (u.remote) { if (src === G.player) { const v = src.act?.v; netSend(['hit', u.nid, part_, Math.round(dmg * 6) / 10, r1(p?.x || 0), r1(p?.y || 0), r1(p?.z || 0), r2(dir?.x || 0), r2(dir?.y || 0), r2(dir?.z || 0), kind || '', v || '']); u.hitF = 1; G.hitMark = 1; G.hitCrit = part_ === 'hd'; if (p) G.hitBare = u.hitPlates(part_, p, MELEE.has(kind) ? 9 : 5, dmg, dir); G.core = Math.min(1, (G.core || 0) + (kind === 'core' ? 0 : dmg / 2600)); } return true; } return !!src?.remote;
}
const HKIND = new Set(['shell', 'rail', 'missile', 'lance', 'core', 'punch', 'blade', 'bat', 'throw', 'slam', 'flame']);
function netEvent(i, e) {
  const u = Net.mates.get(i), P = G.player; switch (e[0]) {
    case 'act': { if (!u || u.dead) return; const t = ['hook', 'rocket', 'blade', 'bat', 'throw', 'core'].includes(e[1]) ? e[1] : null; if (!t) return; const v = Object.hasOwn(PUNCH, e[3]) ? e[3] : 'jab'; if (t === 'hook' && u.act?.type === 'hook' && !u.act.go && v === 'hay') { u.act.v = 'hay'; u.act.t = -.55; return; } u.start(t, { s: e[2] === 'L' ? 'L' : 'R', v }); u.act.v = t === 'hook' || t === 'rocket' ? v : undefined; break; }
    case 'gun': if (u && !u.dead && !u.parts.ra.gone) fireGun(u, u.sp.gun, V(num(e[1], -2500, 2500), num(e[2], -200, 2000), num(e[3], -2500, 2500))); break;
    case 'mis': if (u && !u.dead) fireMissiles(u, +e[1] === Net.id ? P : Net.mates.get(+e[1]) || null, 14, 0); break;
    case 'lg': if (u && !u.dead) fireLeft(u, V(num(e[1], -2500, 2500), num(e[2], -200, 2000), num(e[3], -2500, 2500)), 0); break;
    case 'sho': if (u && !u.dead && u.sp.sho !== 'mis') fireShoulder(u, +e[1] === Net.id ? P : Net.mates.get(+e[1]) || null, 0); break;
    case 'hit': { if (+e[1] !== Net.id || !P || P.dead || !Object.hasOwn(P.parts, e[2]) || !HKIND.has(e[10])) return; const dir = V(num(e[7], -1, 1), num(e[8], -1, 1), num(e[9], -1, 1)), at = V(num(e[4], -HALF, HALF), num(e[5], -50, 400), num(e[6], -HALF - 200, HALF)), src = u || null; if (src) src._v = e[11]; Net.lastBy = i; Net.apply = true; const mel = MELEE.has(e[10]); let hp0 = P.parts.ct.hp; try { Net.apply = false; const d = defend(P, e[2], num(e[3], 0, 900), at, dir, src, e[10]); Net.apply = true; if (d > 0) { const inv = P.inv; P.block = 0; hurtUnit(P, e[2], d, at, dir, src, e[10]); P.inv = inv; if (mel) { P.vel.addScaledVector(dir, 13); S.hit(at, 1); } } } finally { Net.apply = false; } break; }
    case 'par': if (+e[1] === Net.id && P && !P.dead) { P.act = null; P.stag = 1.5; P.tyawKick = 0; P.vel.addScaledVector(yawDir(P.yaw), -16); feed('PARRIED', true); addTrauma(.5); cockpitKick(0, .4, .2, 1); S.parry(P.chest()); } break;
    case 'k': case 'd': { const L = (Array.isArray(e[1]) ? e[1] : []).filter(n => Number.isInteger(n) && n >= 0 && n < city.n && city.C.alive[n]).slice(0, 700); if (!L.length) return; Net.apply = true; try { if (e[0] === 'd') { const b = city.b[city.C.b[L[0]]]; dropSection(b, L.filter(n => city.C.b[n] === b.id), 0, [num(e[2], -1, 1), num(e[3], -1, 1), !!e[4]]); } else for (const n of L) destroyChunk(n, null, 1); } finally { Net.apply = false; } break; }
    case 'dead': { const by = +e[1]; if (Net.score[by] !== undefined && by !== i) Net.score[by]++; if (u && !u.dead) killUnit(u, by === Net.id ? P : null); feed(`${Net.info[by]?.n || 'THE CITY'} DESTROYED ${Net.info[i].n}`.toUpperCase(), by === Net.id); if (by === Net.id) S.cash(); checkWin(); break; }
  }
}
function checkWin() { const w = Object.keys(Net.score).find(k => Net.score[k] >= Net.goal); if (!w || Net.won) return; Net.won = true; announce(+w === Net.id ? 'YOU WIN' : 'MATCH OVER', `${Net.info[w]?.n || ''} takes it with ${Net.goal}. Back to the lobby in a moment`, 7); if (+w === Net.id) voice('victory'); const m = Net.match; if (Net.host) setTimeout(() => { if (Net.on && Net.match === m) endMatch(); }, 7000); }
function netFlow(dt) { const p = G.player; if (p.dead) { if (resultT === 5.5 || !p.told) { p.told = true; if (Net.won) return; netSend(['dead', Net.lastBy || 0]); if (Net.score[Net.lastBy] !== undefined && Net.lastBy !== Net.id) Net.score[Net.lastBy]++; feed(`${Net.info[Net.lastBy]?.n || 'THE CITY'} DESTROYED YOU`.toUpperCase()); Net.lastBy = 0; checkWin(); } resultT -= dt; if (resultT <= 0) netRespawn(); } }
// the first drop puts everyone round the edge of a wide circle, turned a little each match. After that you come back wherever is furthest from the others
const crossing = (x, z) => { const c = L => L.reduce((a, b) => Math.abs(b.c - a[1]) < Math.abs(a[0] - a[1]) ? [b.c, a[1]] : a, [1e9, L === ST.x ? x : z])[0]; return [c(ST.x), c(ST.z)]; };
function netSpot(first) {
  if (first && !Net.wreck) { const L = Object.keys(Net.info).map(Number).sort((a, b) => a - b), n = Math.max(2, L.length), a = (Math.max(0, L.indexOf(Net.id)) / n + Net.match * .137) * TAU; return crossing(Math.cos(a) * 430, Math.sin(a) * 430); }
  const P = [...Net.mates.values()].filter(u => !u.dead && !u.gone).map(u => [u.pos.x, u.pos.z]); if (!P.length) P.push(...(Net.seen || [])); let b = null, bd = -1; for (const X of ST.x) for (const Z of ST.z) { if (Math.abs(X.c) > HALF - 110 || Math.abs(Z.c) > HALF - 110) continue; const d = Math.min(620, ...P.map(q => Math.hypot(q[0] - X.c, q[1] - Z.c))) + rnd(70); if (d > bd) { bd = d; b = [X.c, Z.c]; } } return b;
}
function netRespawn() { const o = G.player; o.gone = true; G.corpses.push(o); if (G.corpses.length > 5) G.corpses.shift().dispose(); o.rig.n.head.visible = true; for (const m of o.rig.n.torso.children) if (m.isMesh) m.visible = true; const [x, z] = netSpot(), p = G.player = new Player(settings.mech, x, z, dirYaw(-x, -z)); p.pos.y = 150; p.vy = -12; p.grounded = false; p.gait.reset(); p.boot = .5; fpv(); cockReset(); resultT = 5.5; G.hurt = G.chroma = 0; voice('drop'); }
function drawNet(x, T, w) {
  const L = Object.keys(Net.info).sort((a, b) => (Net.score[b] || 0) - (Net.score[a] || 0)), X = w * .12, Y = 172; L.forEach((k, i) => { const me = +k === Net.id, y = Y + i * 25; x.fillStyle = colHex(paintOf(CHASSIS[Net.info[k].m], Net.info[k].p).A); x.fillRect(X, y - 14, 4, 18); T(Net.info[k].n, 18, X + 12, y, me ? HC.w : INK, 'left', me ? 700 : 600); T(Net.score[k] || 0, 18, X + 168, y, me ? HC.w : INK, 'right', 700); }); T('First to ' + Net.goal, 15, X + 12, Y + L.length * 25, DIM, 'left', 600);
  if (L.length < 2) drawPrompt(x, w / 2, 246, `P  INVITE LINK     ${Net.code}`);
}
