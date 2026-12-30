// ============================================================ AUDIO (all synthesised)
const A = { ctx: null };
function initAudio() {
  if (A.ctx) { A.ctx.resume(); return; }
  try {
    const c = A.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .09; lim.connect(c.destination); const air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 6500; air.gain.value = 2.5; const mud = c.createBiquadFilter(); mud.type = 'peaking'; mud.frequency.value = 280; mud.Q.value = .8; mud.gain.value = -3; const cut = c.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 24; cut.connect(mud); mud.connect(air); air.connect(lim); const comp = c.createDynamicsCompressor(); comp.threshold.value = -17; comp.knee.value = 14; comp.ratio.value = 4.5; comp.attack.value = .006; comp.release.value = .16; comp.connect(cut);
    A.sfx = c.createGain(); A.sfx.connect(comp); A.mus = c.createGain(); A.mus.connect(comp);
    const n = A.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const br = A.brown = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), e = br.getChannelData(0);
    for (let i = 0; i < e.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; e[i] = b * 3.5; }
    // city echo
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < x.length; i++) { const t = i / x.length, a = lerp(.75, .07, Math.pow(t, .5)); lp += ((Math.random() * 2 - 1) - lp) * a; x[i] = lp * Math.pow(1 - t, 3.2) * (i < 2000 ? .12 : 1) * 1.7; } for (let k = 0; k < 9; k++) { const at = c.sampleRate * (.035 + k * .031 + Math.random() * .02) | 0, v = .75 * Math.pow(.78, k) * (Math.random() < .5 ? -1 : 1); for (let j = 0; j < 90; j++) x[at + j] += v * (1 - j / 90) * (Math.random() * .7 + .3); } }
    A.rev = c.createConvolver(); A.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .32; A.rev.connect(rg); rg.connect(A.sfx);
    const sh = A.shaper = c.createWaveShaper(), cv = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * 3); } sh.curve = cv; sh.connect(A.sfx); sh.connect(A.rev);
    // loops: reactor hum, torso servo, beam, rain
    A.loops = {};
    const loop = (name, make) => { const g = c.createGain(); g.gain.value = 0; g.connect(A.sfx); A.loops[name] = Object.assign({ g }, make(g)); };
    const osc = (type, f, out, v = 1) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(out); o.start(); return o; };
    const nz = (buf, type, f, q, out) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(); s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; s.connect(fl); fl.connect(out); s.start(); return fl; };
    loop('hum', g => ({ a: osc('sawtooth', 38, lowpass(g, 160), .5), b: osc('sine', 57, g, .5), n: nz(A.brown, 'lowpass', 220, .5, g) }));
    loop('servo', g => ({ a: osc('sawtooth', 140, lowpass(g, 900), .25), b: osc('square', 283, lowpass(g, 1300), .08), n: nz(A.noise, 'bandpass', 1500, 5, g) }));
    loop('beam', g => ({ a: osc('sawtooth', 92, lowpass(g, 2600), .35), b: osc('sawtooth', 187, lowpass(g, 3400), .25), n: nz(A.noise, 'bandpass', 3200, 2, g) }));
    loop('rain', g => ({ n: nz(A.noise, 'highpass', 2800, .3, g), m: nz(A.brown, 'lowpass', 500, .3, g) }));
    loop('wind', g => ({ n: nz(A.noise, 'bandpass', 420, .9, g), m: nz(A.brown, 'lowpass', 300, .6, g) }));
    loop('jet', g => ({ n: nz(A.brown, 'lowpass', 900, 1, g), m: nz(A.noise, 'bandpass', 700, .7, g) }));
    loop('quake', g => ({ n: nz(A.brown, 'lowpass', 130, 1.5, g) }));
    gunLoops(c, loop, osc, nz); voiceLoops(c, loop, osc, nz); setVolumes(); loadVoice();
  } catch (e) { A.ctx = null; }
}
function lowpass(out, f) { const l = A.ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; l.connect(out); return l; }
function setVolumes() { if (!A.ctx) return; A.sfx.gain.value = (settings.sfx / 100) * 1.75; A.mus.gain.value = (settings.music / 100) * .5; }
function loopSet(n, vol, f) { const l = A.loops?.[n]; if (!l) return; const t = A.ctx.currentTime; l.g.gain.setTargetAtTime(vol, t, .06); if (f) { l.a?.frequency.setTargetAtTime(f, t, .08); l.b?.frequency.setTargetAtTime(f * 1.51, t, .08); } }
function muteLoops() { if (A.loops) for (const k in A.loops) loopSet(k, 0); }
// positional helper: returns [gain, pan, muffling]
function spatial(p) {
  if (!p) return [1, 0, 1]; const d = p.distanceTo(G.cam.position), dir = V().subVectors(p, G.cam.position).normalize();
  const right = V(1, 0, 0).applyQuaternion(G.cam.quaternion); return [1 / (1 + Math.pow(d / 90, 1.5)), clamp(dir.dot(right) * .8, -.8, .8), 1 / (1 + d / 260)];
}
function out(p, vol, rev = .4, dist = false) {
  const c = A.ctx, [g, pan] = spatial(p), n = c.createGain(); n.gain.value = vol * g * (A.k || 1); const pn = c.createStereoPanner(); pn.pan.value = pan;
  if (p && g < .72) { const air = c.createBiquadFilter(); air.type = 'lowpass'; air.Q.value = .3; air.frequency.value = 600 + 15000 * Math.pow(g, 1.35); n.connect(air); air.connect(pn); } else n.connect(pn); pn.connect(dist ? A.shaper : A.sfx); if (rev) { const r = c.createGain(); r.gain.value = rev; pn.connect(r); r.connect(A.rev); } return n;
}
let voices = 0;
function tone(p, { type = 'sine', f = 100, f2 = f, dur = .3, vol = .5, att = .003, rev = .3, delay = 0, lp = 0, dist = false }) {
  if (!A.ctx || voices > 96) return; const c = A.ctx, t = c.currentTime + delay + (A.lag || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(8, f2), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + att); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  let d = out(p, vol, rev, dist); if (lp) d = lowpass(d, lp); o.connect(g); g.connect(d); o.start(t); o.stop(t + dur + .02); voices++; o.onended = () => voices--;
}
function noise(p, { type = 'lowpass', f = 800, f2 = f, q = .8, dur = .4, vol = .5, att = .003, rev = .4, delay = 0, brown = false, dist = false }) {
  if (!A.ctx || voices > 96) return; const c = A.ctx, t = c.currentTime + delay + (A.lag || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = brown ? A.brown : A.noise; s.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + att); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(out(p, vol, rev, dist)); s.start(t, Math.random() * 2); s.stop(t + dur + .02); voices++; s.onended = () => voices--;
}
const last = {}; const every = (k, s) => { const t = performance.now() / 1000; if (t - (last[k] || 0) < s) return false; last[k] = t; return true; };
const S = {
  step(p, w = 1) { tone(p, { f: 78, f2: 24, dur: .55, vol: .95 * w, rev: .5 }); noise(p, { f: 420, f2: 60, dur: .4, vol: .7 * w, brown: true }); noise(p, { type: 'bandpass', f: 1500, f2: 500, q: 3, dur: .16, vol: .12 * w, delay: .02 }); tone(p, { type: 'triangle', f: 210, f2: 160, dur: .5, vol: .06 * w, delay: .05 }); },
  servo(p) { tone(p, { type: 'sawtooth', f: 90, f2: 180, dur: .35, vol: .09, lp: 700 }); },
  hiss(p) { noise(p, { type: 'highpass', f: 2600, f2: 5000, dur: .5, vol: .09 }); },
  cannon(p) { tone(p, { f: 150, f2: 28, dur: .5, vol: 1, dist: true }); noise(p, { f: 3800, f2: 160, dur: .42, vol: .9, dist: true }); noise(p, { type: 'bandpass', f: 900, f2: 300, q: 2, dur: .25, vol: .3, delay: .18 }); },
  gat(p) { tone(p, { f: 170, f2: 42, dur: .14, vol: 1.1, dist: true }); noise(p, { f: 3200, f2: 300, dur: .12, vol: 1, dist: true, rev: .25 }); },
  rail(p) { tone(p, { type: 'sawtooth', f: 2200, f2: 40, dur: .6, vol: .4, dist: true }); tone(p, { f: 120, f2: 22, dur: .9, vol: 1 }); noise(p, { type: 'highpass', f: 1200, f2: 7000, dur: .4, vol: .35 }); },
  missile(p) { noise(p, { type: 'bandpass', f: 500, f2: 2600, q: 1.2, dur: .55, vol: 1.5 }); },
  boom(p, s = 1) { if (!every('boom', .04)) return; tone(p, { f: 95 / Math.sqrt(s), f2: 18, dur: .8 * s, vol: 1.1 }); noise(p, { f: 2400, f2: 70, dur: .9 * s, vol: 1, rev: .8 }); noise(p, { f: 700, f2: 50, dur: 1.6 * s, vol: .5, brown: true, delay: .06 }); },
  crash(p, s = 1) { if (!every('crash', .07)) return; noise(p, { f: 900, f2: 90, dur: .8 * s, vol: .8 * s, brown: true }); noise(p, { type: 'bandpass', f: 2600, f2: 700, q: 1.5, dur: .35, vol: .22 }); if (Math.random() < .5) S.glass(p); },
  glass(p) { for (let i = 0; i < 4; i++) tone(p, { type: 'triangle', f: rnd(2400, 6500), f2: rnd(1800, 4000), dur: rnd(.08, .25), vol: .05, delay: rnd(.2) }); noise(p, { type: 'highpass', f: 5000, dur: .25, vol: .1 }); },
  metal(p, s = 1) { for (const f of [97, 163, 241, 388]) tone(p, { type: 'triangle', f: f * rnd(.95, 1.05), f2: f * .9, dur: rnd(.5, 1.1), vol: .2 * s, rev: .7 }); noise(p, { f: 2500, f2: 200, dur: .25, vol: .7 * s, dist: true }); tone(p, { f: 70, f2: 22, dur: .5, vol: 1 * s }); },
  flesh(p, s = 1) { noise(p, { f: 900, f2: 120, dur: .3, vol: .8 * s, dist: true }); tone(p, { f: 85, f2: 25, dur: .45, vol: 1 * s }); noise(p, { type: 'bandpass', f: 500, f2: 1400, q: 5, dur: .22, vol: .3 * s }); },
  whoosh(p, s = 1) { noise(p, { type: 'bandpass', f: 180, f2: 900, q: 1.4, dur: .4, vol: 1.7 * s, att: .12 }); tone(p, { f: 60, f2: 130, dur: .35, vol: .4 * s, att: .15 }); },
  blade(p) { noise(p, { type: 'bandpass', f: 700, f2: 3600, q: 3, dur: .5, vol: .4, att: .1 }); tone(p, { type: 'sawtooth', f: 330, f2: 720, dur: .5, vol: .12 }); },
  roar(p, k = 1, len = 2.2) {
    if (!A.ctx) return; const c = A.ctx, t = c.currentTime, o = out(p, 1.5, .9, true);
    for (const [m, v] of [[1, .5], [1.013, .4], [1.52, .25], [.5, .5]]) {
      const s = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f1 = c.createBiquadFilter(); s.type = 'sawtooth'; const b = 74 * k * m;
      s.frequency.setValueAtTime(b * .8, t); s.frequency.linearRampToValueAtTime(b * 1.9, t + len * .25); s.frequency.exponentialRampToValueAtTime(b * .5, t + len);
      l.frequency.value = 23 + 9 * m; lg.gain.value = b * .4; l.connect(lg); lg.connect(s.frequency); f1.type = 'bandpass'; f1.Q.value = 1.6; f1.frequency.setValueAtTime(300, t); f1.frequency.linearRampToValueAtTime(1100, t + len * .3); f1.frequency.linearRampToValueAtTime(260, t + len);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .12); g.gain.setValueAtTime(v, t + len * .55); g.gain.exponentialRampToValueAtTime(.001, t + len);
      s.connect(f1); f1.connect(g); g.connect(o); s.start(t); l.start(t); s.stop(t + len); l.stop(t + len);
    }
    noise(p, { type: 'bandpass', f: 420, f2: 900, q: 1.3, dur: len, vol: .8, att: .15, rev: .9 });
  },
  spit(p) { noise(p, { type: 'bandpass', f: 260, f2: 1500, q: 3, dur: .4, vol: .6 }); tone(p, { f: 180, f2: 70, dur: .35, vol: .5 }); },
  beep(f = 880, d = .08, v = .12) { tone(null, { type: 'square', f, f2: f, dur: d, vol: v, rev: 0, lp: 2600 }); },
  alarm() { tone(null, { type: 'square', f: 620, f2: 470, dur: .3, vol: .13, rev: 0, lp: 1800 }); },
  boot() { [220, 330, 440, 660].forEach((f, i) => tone(null, { type: 'triangle', f, f2: f, dur: .5, vol: .12, delay: i * .22 })); tone(null, { type: 'sawtooth', f: 26, f2: 78, dur: 2.4, vol: .3, att: 1, lp: 400 }); },
  charge(p) { tone(p, { type: 'sawtooth', f: 60, f2: 900, dur: 1, vol: .35, att: .5, lp: 2400 }); },
  thunder() { noise(null, { f: 500, f2: 40, dur: 4, vol: .9, brown: true, att: .08, rev: 1 }); }
};
let voiceT = 0;
function say(txt, pri = false) {
  caption(txt);
  if (!settings.voice || !window.speechSynthesis || settings.sfx < 1) return; const n = performance.now(); if (!pri && n < voiceT) return; voiceT = n + 2600;
  try { if (pri) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); const vs = speechSynthesis.getVoices(); u.voice = vs.find(v => /en-GB/.test(v.lang) && /female|hazel|sonia|libby/i.test(v.name)) || vs.find(v => /^en/.test(v.lang)) || null; u.rate = 1.05; u.pitch = .75; u.volume = settings.sfx / 100 * .9; speechSynthesis.speak(u); } catch (e) { }
}
// ---- score: slow war drums and low brass, intensity follows the fight
const mus = { next: 0, beat: 0, heat: 0, sting: 0 };
function music(dt) {
  if (!A.ctx || A.ctx.startRendering || settings.music < 1 || G.state === 'menu') return; const c = A.ctx, boss = G.units.some(u => !u.dead && (u.type === 'tyrannus' || u.type === 'goliath')), want = G.units.some(u => u !== G.player && !u.dead) ? 1 : .25; mus.heat = damp(mus.heat, want, .5, dt);
  if (mus.next < c.currentTime - .5) mus.next = c.currentTime + .1;
  while (mus.next < c.currentTime + .15) {
    const b = mus.beat++, s = b % 16, t = mus.next, bar = Math.floor(b / 16) % 8, root = [36.7, 36.7, 43.65, 34.65, 36.7, 36.7, 49, 46.25][bar], h = mus.heat;
    const env = (node, v, a, d) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.001, t + d); node.connect(g); g.connect(A.mus); };
    if ([0, 6, 10].includes(s) || (h > .6 && s === 13)) { const o = c.createOscillator(), a = s ? .75 : 1; o.frequency.setValueAtTime(128 * a, t); o.frequency.exponentialRampToValueAtTime(38, t + .2); env(o, .85 * h * a, .002, .62); o.start(t); o.stop(t + .65); const n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = A.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(180, t + .1); n.connect(f); env(f, .3 * h * a, .001, .12); n.start(t, Math.random()); n.stop(t + .15); }
    if (bar % 4 === 3 && s > 11 && h > .6) { const o = c.createOscillator(); o.frequency.setValueAtTime(210 - s * 6, t); o.frequency.exponentialRampToValueAtTime(82, t + .12); env(o, .34 * h, .002, .24); o.start(t); o.stop(t + .26); }
    if (boss && s % 8 === 0) for (const m of [4, 4.02, 6]) { const o = c.createOscillator(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = root * m * (s && bar % 2 ? 1.0595 : 1); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(900, t + .4); o.connect(f); env(f, .1, .12, 1.1); o.start(t); o.stop(t + 1.15); }
    if (h > .5 && [4, 12, 15].includes(s)) { const n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = A.noise; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .8; n.connect(f); env(f, .28 * h, .002, .18); n.start(t, Math.random()); n.stop(t + .2); }
    if (h > .5 && s % 2 === 0) { const o = c.createOscillator(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = root * (s % 8 === 6 ? 3 : 2); f.type = 'lowpass'; f.frequency.value = 280 + 260 * (s % 4 === 0 ? 1 : 0); o.connect(f); env(f, .2 * h, .005, .16); o.start(t); o.stop(t + .2); }
    if (mus.sting && s % 4 === 0) { mus.sting = 0; for (const m of [2, 3, 4, 6]) { const o = c.createOscillator(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = root * m; f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1800, t + .12); f.frequency.exponentialRampToValueAtTime(200, t + 1.6); o.connect(f); env(f, .2, .03, 1.8); o.start(t); o.stop(t + 1.8); } }
    if (s === 0) for (const m of [1, 1.005, 1.5, 2]) { const o = c.createOscillator(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = root * m; f.type = 'lowpass'; f.frequency.setValueAtTime(110, t); f.frequency.linearRampToValueAtTime(240 + 260 * h, t + 1); f.frequency.linearRampToValueAtTime(110, t + 2.2); o.connect(f); env(f, .16, .5, 2.6); o.start(t); o.stop(t + 2.6); }
    mus.next += .145;
  }
}
