// ============================================================ GUNS AND WEATHER, HEARD: each shot is a crack, a body, the machinery and the street answering back
const lagTo = p => p ? Math.min(1.1, Math.max(0, p.distanceTo(G.cam.position) - 70) / 620) : 0;   // sound takes time to arrive
const late = (p, f, k = 1) => { A.lag = lagTo(p); A.k = k; try { f(); } finally { A.lag = 0; A.k = 1; } };
const street = (p, v, f = 900, d = 1) => { noise(p, { f, f2: f * .3, dur: .3 * d, vol: v, delay: .17, rev: .7 }); noise(p, { f: f * .62, f2: f * .2, dur: .5 * d, vol: v * .6, delay: .36, rev: .9 }); noise(p, { f: 420, f2: 50, dur: 1.7 * d, vol: v * .9, brown: true, delay: .08, att: .06, rev: 1 }); };
const spin = { t: -9, v: 0 };
function gunLoops(c, loop, osc, nz) {
  // rain drumming on the hull: a bed of tiny random ticks
  const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0), sr = c.sampleRate; for (let i = 0; i < 1500; i++) { const at = Math.random() * (d.length - 2600) | 0, f = 500 + Math.random() ** 2 * 5200, v = Math.random() ** 3 * .9 + .05, l = 300 + Math.random() * 1900; for (let j = 0; j < l; j++) d[at + j] += Math.sin(j / sr * 6.283 * f) * v * Math.exp(-j / l * 6); }
  const lfo = (param, f, v) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(param); o.start(); };
  loop('patter', g => ({ a: null, n: nz(n, 'lowpass', 5200, .4, g), m: nz(A.brown, 'lowpass', 240, .4, g) }));
  loop('gale', g => { const a = nz(A.noise, 'bandpass', 380, 2.2, g), b = nz(A.noise, 'bandpass', 760, 5, g), m = nz(A.brown, 'lowpass', 180, .5, g); lfo(a.frequency, .13, 170); lfo(b.frequency, .09, 260); lfo(b.frequency, .31, 120); return { x: a, y: b, m }; });
  loop('sizzle', g => { const t = c.createGain(); t.gain.value = .5; t.connect(g); lfo(t.gain, 37, .35); lfo(t.gain, 61, .3); nz(A.noise, 'bandpass', 5200, 1.1, t); nz(A.noise, 'bandpass', 2300, 3, t); return {}; });
  loop('siren', g => { const l = lowpass(g, 1500), a = osc('sawtooth', 780, l, .5), b = osc('square', 783, l, .2); lfo(a.frequency, .32, 260); lfo(b.frequency, .32, 260); return {}; });
  loop('crowd', g => { const t = c.createGain(); t.gain.value = .5; t.connect(g); lfo(t.gain, 2.3, .25); lfo(t.gain, 3.7, .2); for (const [f, q] of [[620, 5], [980, 6], [1450, 7], [2100, 6]]) { const n = nz(A.noise, 'bandpass', f, q, t); lfo(n.frequency, rnd(.4, 1.3), f * .18); } return {}; });
  loop('spin', g => ({ a: osc('sawtooth', 120, lowpass(g, 1500), .3), b: osc('triangle', 181, g, .35), n: nz(A.noise, 'bandpass', 1900, 4, g) }));
}
function gunSound() { if (!A.loops) return; const on = G.time - spin.t < .16 && G.state === 'play'; spin.v = clamp(spin.v + (on ? .12 : -.035), 0, 1); loopSet('spin', spin.v * .1, 70 + spin.v * 190); }
Object.assign(S, {
  cannon(p, me) { late(p, () => {
    const k = rnd(.94, 1.06); noise(p, { type: 'highpass', f: 3500, f2: 1400, dur: .035, vol: 1.1, dist: true, rev: .5 }); noise(p, { f: 8500 * k, f2: 240, dur: .2, vol: 1.15, dist: true, rev: .8 }); thump(p, 46 * k, .55, 1.5); tone(p, { type: 'sawtooth', f: 128 * k, f2: 30, dur: .3, vol: .45, lp: 900, dist: true }); street(p, .42, 1100);
    if (me) { noise(p, { type: 'bandpass', f: 480, f2: 1500, q: 2.6, dur: .13, vol: .3, delay: .1, rev: .1 }); modal(p, 176 * k, { n: 5, dur: .28, vol: .3, delay: .19, rev: .15 }); noise(p, { type: 'bandpass', f: 1700, f2: 700, q: 4, dur: .08, vol: .3, delay: .33, rev: .1 }); modal(p, 392 * k, { n: 4, dur: .2, vol: .2, delay: .36, rev: .15 }); modal(p, 1150 * k, { n: 3, dur: .6, vol: .05, delay: .62, rev: .6 }); }
  }); },
  gat(p, me) { if (me) spin.t = G.time; late(p, () => { const k = rnd(.93, 1.07); noise(p, { f: 7000 * k, f2: 420, dur: .07, vol: 1, dist: true, rev: .3 }); thump(p, 60 * k, .11, .95); tone(p, { type: 'sawtooth', f: 210 * k, f2: 60, dur: .06, vol: .3, lp: 1600, rev: .1 }); if (every('gatT', .24)) street(p, .22, 1300, .7); if (me && Math.random() < .3) modal(p, rnd(1500, 2600), { n: 2, dur: .25, vol: .035, delay: rnd(.2, .5), rev: .3 }); }, 1.3); },
  rail(p, me) { late(p, () => {
    noise(p, { type: 'highpass', f: 1800, f2: 8000, dur: .06, vol: 1.2, dist: true, rev: .9 }); tone(p, { type: 'sawtooth', f: 3400, f2: 70, dur: .16, vol: .5, dist: true, rev: .8 }); thump(p, 32, .85, 1.55); noise(p, { f: 6000, f2: 160, dur: .34, vol: .9, dist: true, rev: 1 }); tone(p, { f: 660, f2: 58, dur: .9, vol: .24, rev: 1 }); street(p, .5, 1500, 1.3);
    for (let i = 0; i < 9; i++) noise(p, { type: 'bandpass', f: rnd(2600, 7500), f2: rnd(1800, 5000), q: 6, dur: rnd(.02, .07), vol: rnd(.15, .4), delay: .08 + Math.random() ** 1.5 * .75, rev: .3 });
    if (me) { tone(p, { type: 'sawtooth', f: 1900, f2: 170, dur: 1, vol: .07, delay: .15, lp: 2600, rev: .1 }); modal(p, 150, { n: 5, dur: .4, vol: .25, delay: .3, rev: .15 }); tone(null, { type: 'triangle', f: 180, f2: 1500, dur: 1.1, vol: .035, delay: .95, att: .8, rev: 0 }); }
  }); },
  missile(p) { late(p, () => { const k = rnd(.88, 1.14); thump(p, 66 * k, .2, .6); noise(p, { type: 'bandpass', f: 260 * k, f2: 3000 * k, q: 1, dur: .5, vol: 1.15, att: .02, rev: .4 }); noise(p, { f: 1500 * k, f2: 260, dur: 1.2, vol: .5, brown: true, delay: .06, att: .08, rev: .7 }); noise(p, { type: 'highpass', f: 4200, f2: 1700, dur: .7, vol: .13, delay: .04, att: .04 }); }, 1.45); },
  ignite(p) { noise(p, { type: 'bandpass', f: 700, f2: 5200, q: 1.6, dur: .2, vol: .7 }); tone(p, { type: 'sawtooth', f: 60, f2: 420, dur: .22, vol: .25, lp: 2200 }); thump(p, 52, .25, .6); },
  core(p) { late(p, () => { noise(p, { f: 9000, f2: 120, dur: .9, vol: 1.2, dist: true, rev: 1 }); thump(p, 26, 1.5, 1.7); tone(p, { type: 'sawtooth', f: 55, f2: 118, dur: 1.7, vol: .5, att: .05, lp: 700, dist: true, rev: .6 }); tone(p, { type: 'sawtooth', f: 1400, f2: 210, dur: .5, vol: .22, rev: .8 }); street(p, .7, 1200, 2); modal(p, 74, { n: 7, dur: 1.8, vol: .35, rev: 1 }); }, .68); },
  powerDown(p) { tone(p, { type: 'sawtooth', f: 320, f2: 34, dur: 1.1, vol: .16, lp: 1100 }); noise(p, { type: 'highpass', f: 3600, f2: 1500, dur: 1.3, vol: .1, att: .1 }); },
  boom(p, s = 1) { if (!every('boom', .04)) return; late(p, () => { const k = rnd(.9, 1.1); noise(p, { type: 'highpass', f: 2600, f2: 900, dur: .04, vol: .7, dist: true }); thump(p, 34 * k / Math.sqrt(s), .95 * s, 1.4); noise(p, { f: 6500 * k, f2: 110, dur: .5 * s, vol: 1, rev: .9, dist: true }); noise(p, { f: 620, f2: 42, dur: 2.2 * s, vol: .75, brown: true, delay: .05, rev: 1 }); grit(p, 7, 1.4, .18); if (s > .7) noise(p, { type: 'bandpass', f: 900, f2: 380, q: .8, dur: 1.6 * s, vol: .16, delay: .2, att: .2, rev: .6 }); }); },
  ric(p) { late(p, () => { noise(p, { type: 'bandpass', f: rnd(1200, 2800), f2: 500, q: 1.4, dur: .07, vol: .35, rev: .3 }); if (Math.random() < .22) tone(p, { f: rnd(1900, 3400), f2: rnd(700, 1200), dur: rnd(.25, .5), vol: .07, rev: .9 }); }); },
  whizz(p) { noise(p, { type: 'bandpass', f: 2600, f2: 480, q: 3.5, dur: .3, vol: .65, att: .07, rev: .2 }); tone(p, { type: 'sawtooth', f: 520, f2: 130, dur: .28, vol: .09, att: .06, lp: 1600 }); },
  wade(p, w = 1) { late(p, () => { noise(p, { f: 700, f2: 240, dur: .8, vol: .5 * w, att: .14, brown: true }); noise(p, { type: 'bandpass', f: 1400, f2: 620, q: .8, dur: .9, vol: .2 * w, att: .2, delay: .08 }); }); },
  splash(p, s = 1) { late(p, () => { noise(p, { f: 2600, f2: 380, dur: .7 * s + .15, vol: .7 * s, att: .02 }); thump(p, 50, .3, .6 * s); noise(p, { type: 'highpass', f: 2400, f2: 4200, dur: 1.1 * s, vol: .15 * s, delay: .25, att: .2 }); }); },
  thunder(D = 1200) { A.k = .5;
    const n = clamp(1 - D / 1700, 0, 1), p = V(rnd(-1, 1), .2, -1).multiplyScalar(30).applyQuaternion(G.cam.quaternion).add(G.cam.position);   // direction only: loudness is set here
    if (n > .25) { for (let i = 0; i < 7; i++) noise(p, { type: 'highpass', f: rnd(1500, 4200), f2: 900, dur: rnd(.02, .09), vol: n * rnd(.5, 1.3), delay: i * rnd(.012, .04), dist: true, rev: 1 }); noise(p, { f: 7000, f2: 160, dur: .8, vol: 1.1 * n, delay: .1, dist: true, rev: 1 }); thump(p, 30, 1.2, 1.4 * n, .12); }
    let t = .12; for (let i = 0; i < 6; i++) { noise(p, { f: rnd(260, 520) * (1 + n), f2: rnd(40, 80), dur: rnd(1.2, 2.6), vol: rnd(.5, 1.15) * (.55 + n * .6), brown: true, delay: t, att: rnd(.06, .5), rev: 1 }); t += rnd(.25, .75); } A.k = 1;
  }
});
