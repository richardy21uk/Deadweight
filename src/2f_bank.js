// ============================================================ THE SOUND BANK: effects recorded ahead of time, hundreds of layers each, played back here
// names end in a number where there is more than one take. If a clip is not there yet, the live synth underneath still answers
const BK = { b: {}, g: {}, last: {}, st: 0, mus: {} }, MUSL = { mus_menu: [1.5, 1.5 + 91.428571], mus_calm: [1, 41], mus_fight: [1, 41] };
async function bankLoad() {
  if (BK.st || !A.ctx) return; const D = window.DW_BANK; if (!D) { setTimeout(bankLoad, 400); return; } BK.st = 1; const P = ['mus_menu', 'uiClick', 'uiOver', 'uiGo', 'uiBack', 'step', 'servo', 'cannon', 'boom', 'crash', 'clang', 'mus_calm', 'mus_fight'], rank = k => { const i = P.findIndex(p => k.startsWith(p)); return i < 0 ? 99 : i; };
  for (const k of Object.keys(D).sort((a, b) => rank(a) - rank(b))) { try { const r = atob(D[k]), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); const b = await A.ctx.decodeAudioData(u.buffer); BK.b[k] = b; if (!MUSL[k]) { const g = k.replace(/\d+$/, ''); (BK.g[g] ||= []).push(b); } D[k] = ''; } catch (e) { } if (G.state === 'play') await new Promise(r => setTimeout(r, 12)); } BK.st = 2;
}
// one take, never the same one twice running. rate shifts size: below one is bigger
function clip(g, p, { vol = 1, rate = 1, jit = .05, rev = 0, delay = 0, dist = false, from = 0, len = 0 } = {}) {
  const L = BK.g[g]; if (!L || !A.ctx) return false; if (voices > 90) return true; let i = Math.random() * L.length | 0; if (L.length > 1 && i === BK.last[g]) i = (i + 1) % L.length; BK.last[g] = i; const c = A.ctx, s = c.createBufferSource(); s.buffer = L[i]; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jit); const o = out(p, vol, rev, dist); s.connect(o); const t = c.currentTime + delay + (A.lag || 0); if (len) { s.start(t, from, len); } else s.start(t, from); voices++; s.onended = () => voices--; return true;
}
const withBank = (name, f) => { const old = S[name]; S[name] = (...a) => BK.st && f(...a) || old?.(...a); }, near01 = p => p ? spatial(p)[0] : 1;
const heavy = u => u ? clamp(Math.pow(u.sp.bulk * u.sc, -.32), .72, 1.25) : 1;
// throats: each species has its own takes. The live voice is still there for anything else
{ const live = vox; vox = function (p, T, mood, k = 1, len = 2, vol = 1) { const who = Object.keys(THROAT).find(q => THROAT[q] === T), m = { roar: 'roar', call: 'roar', hurt: 'hurt', growl: 'growl', death: 'death' }[mood], g = who && m && who + '_' + m; if (!g || !BK.g[g]) return live(p, T, mood, k, len, vol); A.lag = lagTo(p); clip(g, p, { vol: (mood === 'growl' ? .62 : mood === 'call' ? .72 : 1.2) * vol, rate: clamp((mood === 'call' ? 1.22 : 1) * Math.pow(k, .35), .78, 1.4), jit: .05, rev: .12 }); A.lag = 0; }; }

// ---- music: beds that loop without a seam. The menu has one of its own; a fight has two, always in step, and the mix between them follows the danger
function bed(k, to, tc = .8) {
  if (!A.ctx || A.ctx.startRendering) return; let m = BK.mus[k]; if (!m) { if (to < .001 || !BK.b[k]) return; const s = A.ctx.createBufferSource(), g = A.ctx.createGain(); s.buffer = BK.b[k]; s.loop = true; [s.loopStart, s.loopEnd] = MUSL[k]; g.gain.value = 0; s.connect(g); g.connect(k === 'mus_menu' ? A.menuBus : A.mus); const at = A.ctx.currentTime + .06; BK.t0 = k === 'mus_menu' ? 0 : BK.mus.mus_calm || BK.mus.mus_fight ? BK.t0 : at; const off = k === 'mus_menu' ? 0 : (at - BK.t0) % (s.loopEnd - s.loopStart); s.start(at, s.loopStart + off); m = BK.mus[k] = { s, g, v: 0 }; }
  if (Math.abs(m.v - to) > .004) { m.v = to; m.g.gain.setTargetAtTime(to, A.ctx.currentTime, tc); m.off = 0; } if (to < .001 && (m.off = (m.off || 0) + 1) > 400) { try { m.s.stop(); } catch (e) { } delete BK.mus[k]; }
}
{ const old = music; music = function (dt) { if (!A.ctx || A.ctx.startRendering) return; if (!BK.b.mus_fight || !BK.b.mus_calm) return old(dt); const foe = G.units.some(u => u !== G.player && !u.dead), P = G.player, close = foe && P ? Math.min(...G.units.filter(u => u !== P && !u.dead).map(u => u.pos.distanceTo(P.pos))) : 999, want = !foe ? 0 : close < 330 || P.hp < .5 ? 1 : .35; mus.heat = damp(mus.heat, want, want > mus.heat ? .9 : .28, dt); bed('mus_calm', lerp(.62, .34, mus.heat), 1); bed('mus_fight', mus.heat < .02 ? 0 : .95 * mus.heat, .5); mus.sting = 0; }; }
function menuMusic() { if (!A.ctx) return; const on = ['menu', 'hangar', 'loading', 'shop'].includes(G.state) && settings.music > 0; bed('mus_menu', on ? (G.state === 'hangar' || G.state === 'shop' ? .6 : .95) : 0, on ? 1 : .5); if (G.state === 'menu' || G.state === 'hangar') { bed('mus_calm', 0, .4); bed('mus_fight', 0, .4); } }
// ---- buttons: a breath when you pass over one, a soft click, a chord when you go
const uiS = (k, v = 1) => clip(k, null, { vol: v, jit: .015 });
addEventListener('pointerdown', () => { initAudio(); }, true); addEventListener('keydown', () => { if (G.state === 'menu') initAudio(); }, true);
document.addEventListener('pointerover', e => { const b = e.target.closest?.('button,select,input[type=range],.sel'); if (!b || b === BK.ov || G.state === 'play' && !G.menuOpen) { if (!b) BK.ov = null; return; } BK.ov = b; uiS('uiOver', .8); }, true);
document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b) return; const t = (b.id + ' ' + (b.textContent || '')).toLowerCase(); uiS(/deploy|drop|start|again|go\b|onward|join|host/.test(t) ? 'uiGo' : /back|close|cancel|leave|menu/.test(t) ? 'uiBack' : 'uiClick', 1); }, true);
