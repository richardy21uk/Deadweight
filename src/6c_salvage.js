// ============================================================ SALVAGE: earn it in fights, spend it in the workshop
const SALV = { jackal: 60, warden: 110, goliath: 220, mawler: 120, bilehorn: 120, tyrannus: 420, scarp: 90, dredge: 150, harrow: 100 };
const UPG = {
  armour: ['Core armour', 'Every section takes 10% more damage before it fails', .1], plates: ['Heavy plating', 'Armour plates hold on 25% longer', .25], melee: ['Servo fists', 'Punches, slams and the blade hit 10% harder', .1], gun: ['Main gun feed', 'Main gun does 12% more damage', .12], lance: ['Lance focus', 'Plasma lance does 15% more damage', .15], missiles: ['Missile racks', 'Two more missiles a volley, 8% faster reload', .08], cooling: ['Heat sinks', 'Heat drains 14% faster', .14], reactor: ['Reactor tuning', 'Core cannon charges 20% faster', .2], engine: ['Drive train', 'Walk 5% faster, turn 5% faster', .05]
}, UCOST = [60, 120, 200, 310, 450];
const PAINTS = [['Factory', null, null, null, 0], ['Night watch', 0x15181c, 0x3a3f46, 0x2fb6c9, 0], ['Harbour red', 0x8c1d1a, 0xc9c5ba, 0x1c1c1e, 0], ['Desert', 0xa98a5a, 0x5e4c33, 0x2a2620, 120], ['Toxic', 0x2c3a1c, 0x14160f, 0xa8e020, 120], ['Arctic', 0xd5dbe0, 0x7d8b98, 0xe0641a, 120], ['Royal', 0x33205c, 0xb79a4a, 0xe8dcc0, 200], ['Corgi', 0xc87a35, 0xf2e8da, 0x2a1c14, 200]];
const save = { salvage: 0, up: {}, paints: [0, 1, 2], best: 0, fit: {} };
for (const k in UPG) save.up[k] = 0;
const keep = () => { try { localStorage.setItem(settings.test ? 'dw_test' : 'dw_save', JSON.stringify(save)); } catch (e) { } };
const lvl = k => Net.on ? 0 : save.up[k] || 0, upg = k => (1 + lvl(k) * UPG[k][2]) * (Net.on ? 1 : RUN.m[k] || 1);      // online fights are always stock, so nobody buys a win
let earned = 0; function earn(n) { n = Math.round(n * dif().pay); if (Net.on || settings.test || G.state === 'menu' || settings.mode === 'free') return; save.salvage += n; earned += n; G.payT = 1.6; G.payN = (G.payT > 0 ? G.payN || 0 : 0) + n; keep(); }
const paintOf = (sp, i) => { const p = PAINTS[i]; return p && p[1] !== null ? { ...sp, A: p[1], B: p[2], C: p[3] } : sp; };
// arms: every machine's own gun is free on that machine, the rest are bought once and fit all three
// name, what it does, price, group, [damage, range, rate, cool] out of five
const ARMS = {
  cannon: ['Autocannon', 'Steady, accurate, good at any range', 140, 'Ballistic', [3, 4, 3, 5]], gat: ['Rotary gun', 'Shreds armour plates, runs hot', 140, 'Ballistic', [3, 3, 5, 2]], shot: ['Scattergun', 'The most damage of all up close, fades with distance', 160, 'Ballistic', [5, 1, 2, 3]], howitzer: ['Howitzer', 'Lobs 155 mm shells over buildings. The blast hits everything near it', 240, 'Ballistic', [4, 5, 1, 3]],
  rail: ['Coilgun', 'Slow. Goes through buildings', 220, 'Magnetic', [4, 5, 2, 1]], gauss: ['Gauss cannon', 'Hold to charge. One slug, huge knockback, hardly any heat', 320, 'Magnetic', [5, 5, 1, 5]],
  pulse: ['Pulse laser', 'Rapid bolts of light. Hits the instant you fire', 220, 'Energy', [3, 5, 5, 1]], laser: ['Heavy laser', 'Hold the beam on one spot and it keeps getting hotter', 280, 'Energy', [5, 5, 5, 2]], ppc: ['Particle cannon', 'A ball of lightning that knocks out guns and stuns kaiju', 300, 'Energy', [4, 4, 1, 1]], flame: ['Incinerator', 'Short range. Sets kaiju and buildings alight', 200, 'Energy', [5, 1, 5, 2]]
};
const LEFTS = {
  lance: ['Plasma lance', 'Continuous cutting beam', 0, 'PLASMA LANCE', [5, 4, 5, 1]], ac: ['Light autocannon', 'Twin barrels to back up the main gun', 140, 'LIGHT AUTOCANNON', [2, 4, 4, 4]], las: ['Medium laser', 'One clean shot every second or so', 160, 'MEDIUM LASER', [3, 5, 2, 3]],
  shield: ['Hull shield', 'Hold to stop shots and claws while you fire. Punch to bash', 160, 'HULL SHIELD'], hook: ['Grapple hook', 'Reel in small foes, drag flyers down, or haul yourself to a tower', 180, 'GRAPPLE HOOK']
};
// name, what it does, price, HUD name, bars, seconds between volleys, heat
const SHOS = {
  mis: ['Missile racks', 'Fourteen missiles that chase whatever you have locked', 0, 'MISSILES', [4, 5, 2, 3], 7.5, 13], mortar: ['Siege mortars', 'Four heavy shells, high and over the rooftops', 180, 'SIEGE MORTARS', [5, 4, 1, 4], 9, 9],
  lbat: ['Twin beam turrets', 'Two heavy lasers track your target for two seconds. Both on one spot hit harder', 220, 'TWIN BEAMS', [5, 5, 2, 2], 8, 5], turret: ['Auto-turret', 'Finds its own target and hoses it while you do something else', 200, 'AUTO-TURRET', [3, 3, 2, 4], 9.5, 7]
};
const SLOTS = { gun: ARMS, left: LEFTS, sho: SHOS }, stockOf = (t, s) => s === 'gun' ? CHASSIS[t].gun : s === 'left' ? 'lance' : 'mis', MECHS = ['vanguard', 'bulwark', 'striker'];
const ownIt = (t, s, k) => settings.test || !SLOTS[s][k][2] || k === stockOf(t, s) || save.own.includes(k);
// each machine keeps its own loadout. Saves from before that carried one for everybody
// test mode keeps a save of its own where everything is free, so nothing tried there touches what you have earned
function loadSave() {
  const get = k => { try { const d = JSON.parse(localStorage.getItem(k) || 'null'); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } }, real = get('dw_save') || {}, test = settings.test, d = test && get('dw_test') || real, obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  save.salvage = Math.max(0, +real.salvage || 0); for (const k in UPG) save.up[k] = clamp(Math.floor(+d.up?.[k] || 0), 0, 5); save.paints = test ? PAINTS.map((p, i) => i) : [...new Set([0, 1, 2, ...(Array.isArray(d.paints) ? d.paints.filter(i => PAINTS[i]) : [])])]; save.own = Array.isArray(d.own) ? d.own.filter(k => ARMS[k] || LEFTS[k] || SHOS[k]) : [];
  const fit = (t, f) => { const o = {}; for (const s in SLOTS) o[s] = typeof f?.[s] === 'string' && Object.hasOwn(SLOTS[s], f[s]) && ownIt(t, s, f[s]) ? f[s] : stockOf(t, s); o.paint = PAINTS[f?.paint] && save.paints.includes(+f.paint) ? +f.paint : 0; return o; };
  save.sets = {}; for (const t of MECHS) { save.fit[t] = fit(t, d.fit?.[t] || { gun: d.gun, left: d.left, paint: d.paint }); const q = obj(d.sets)[t]; if (q && Array.isArray(q.s)) save.sets[t] = { at: clamp(Math.floor(+q.at || 0), 0, 2), s: q.s.slice(0, 3).map(f => fit(t, f)) }; }
  save.runs = {}; for (const k in obj(real.runs)) { const r = real.runs[k]; if (Object.hasOwn(DIFF, k) && /^[SABCD]$/.test(r?.r)) save.runs[k] = { r: r.r, w: Math.floor(+r.w || 0) }; }
}
function setTest(on) { keep(); settings.test = on; saveSettings(); loadSave(); S.beep(on ? 980 : 520, .07, .1); HG.look = { ...save.fit[settings.mech] }; hgUnit(); hgHtml(); }
const fitOf = t => (G.tryFit?.t === t ? G.tryFit : save.fit[t]) || { gun: CHASSIS[t].gun, left: 'lance', sho: 'mis', paint: 0 };      // tryFit: something you have not paid for, on the range only
const specOf = t => { const f = fitOf(t); return { ...paintOf(CHASSIS[t], f.paint), gun: f.gun, left: f.left, sho: f.sho }; };
function nearFoe(u) { let b = null, d = 420; for (const q of G.units) if (q !== u && !q.dead && !q.under && !q.gone) { const e = q.pos.distanceTo(u.pos); if (e < d && facing(u, q) > 0) { d = e; b = q; } } return b; }
// swapping an arm mid-siege means a new body with the same scars
function rearm() { const o = G.player, s = specOf(o.type); if (o.dead || (s.gun === o.sp.gun && s.left === o.sp.left && s.sho === o.sp.sho)) return; const fr = {}; for (const k in o.parts) fr[k] = o.parts[k].hp / o.parts[k].max; o.dropHeld(); const gc = G.core, n = new Player(o.type, o.pos.x, o.pos.z, o.yaw); G.core = gc; for (const k in fr) { n.parts[k].hp = n.parts[k].max * Math.max(fr[k], .25); } Object.assign(n, { boot: 1, tyaw: o.tyaw, ay: o.ay, ap: o.ap, pitch: o.pitch, heat: o.heat, cool: o.cool, fired_hook: o.fired_hook, seenMove: o.seenMove, shotAny: o.shotAny }); G.units.splice(G.units.indexOf(o), 1); o.gone = true; o.dispose(); G.player = n; fpv(); }
