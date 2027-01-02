// ============================================================ SALVAGE: earn it in fights, spend it in the workshop
const SALV = { jackal: 60, warden: 110, goliath: 220, mawler: 120, bilehorn: 120, tyrannus: 420, scarp: 90, dredge: 150, harrow: 100 };
// the machine itself: twelve systems, eight levels each, shared by all three mechs
const UPG = {
  armour: ['Core armour', 'Every section takes 8% more damage before it fails', .08], plates: ['Heavy plating', 'Armour plates hold on 20% longer', .2], gyros: ['Gyro stabilisers', 'Hits shove and stagger you 12% less', .12], repair: ['Repair drones', 'Damage is mended 20% faster between waves', .2],
  engine: ['Drive train', 'Walk 3.5% faster, turn 3.5% faster', .035], thrust: ['Dash thrusters', 'Dash recharges 10% faster', .1], jets: ['Jump jets', 'Jets burn 12% longer and refill 12% faster', .12], melee: ['Servo fists', 'Punches, slams and the blade hit 8% harder', .08],
  cooling: ['Heat sinks', 'Heat drains 11% faster', .11], coolant: ['Coolant tanks', 'A flush clears 7 more heat. An extra flush at levels 4 and 8', .07], reactor: ['Reactor tuning', 'Core cannon charges 15% faster', .15], salvage: ['Salvage crew', 'Earn 6% more salvage', .06]
}, UCOST = [60, 110, 170, 240, 320, 410, 510, 620], UMAX = UCOST.length;
const PAINTS = [['Factory', null, null, null, 0], ['Night watch', 0x15181c, 0x3a3f46, 0x2fb6c9, 0], ['Harbour red', 0x8c1d1a, 0xc9c5ba, 0x1c1c1e, 0], ['Desert', 0xa98a5a, 0x5e4c33, 0x2a2620, 120], ['Toxic', 0x2c3a1c, 0x14160f, 0xa8e020, 120], ['Arctic', 0xd5dbe0, 0x7d8b98, 0xe0641a, 120], ['Royal', 0x33205c, 0xb79a4a, 0xe8dcc0, 200], ['Corgi', 0xc87a35, 0xf2e8da, 0x2a1c14, 200]];
const save = { salvage: 0, up: {}, paints: [0, 1, 2], best: 0, fit: {} };
for (const k in UPG) save.up[k] = 0;
const keep = () => { try { localStorage.setItem(settings.test ? 'dw_test' : 'dw_save', JSON.stringify(save)); } catch (e) { } };
const lvl = k => Net.on ? 0 : save.up[k] || 0, upg = k => (1 + lvl(k) * (UPG[k]?.[2] || 0)) * (Net.on ? 1 : RUN.m[k] || 1);      // online fights are always stock, so nobody buys a win
let earned = 0; function earn(n) { n = Math.round(n * dif().pay * upg('salvage')); if (Net.on || settings.test || G.state === 'menu' || settings.mode === 'free') return; save.salvage += n; earned += n; G.payT = 1.6; G.payN = (G.payT > 0 ? G.payN || 0 : 0) + n; keep(); }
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
  shield: ['Shield generator', 'Throws up an energy barrier. Soaks 900 damage, then it breaks for 8 seconds. Recharges while lowered. Punch to bash', 160, 'SHIELD GENERATOR'], hook: ['Grapple hook', 'Reel in small foes, drag flyers down, or haul yourself to a tower', 180, 'GRAPPLE HOOK']
};
// name, what it does, price, HUD name, bars, seconds between volleys, heat
const SHOS = {
  mis: ['Missile racks', 'Fourteen missiles that chase whatever you have locked', 0, 'MISSILES', [4, 5, 2, 3], 7.5, 13], mortar: ['Siege mortars', 'Four heavy shells, high and over the rooftops', 180, 'SIEGE MORTARS', [5, 4, 1, 4], 9, 9],
  lbat: ['Twin beam turrets', 'Two heavy lasers track your target for two seconds. Short range and a long recharge', 220, 'TWIN BEAMS', [5, 2, 1, 2], 14, 5], turret: ['Auto-turret', 'Finds its own target and hoses it while you do something else', 200, 'AUTO-TURRET', [3, 3, 2, 4], 9.5, 7]
};
// every weapon has its own path: three tracks of five, then a mastery that changes how it behaves.
// a track is [name, what it changes, how much a level]; the last entry is [name, which mastery, what it does]
const TR = { dmg: '% more damage', cd: '% faster reload', heat: '% less heat', blast: '% bigger blast', spread: '% tighter', charge: '% faster charge', range: '% more range', focus: '% faster to full power', cap: '% more capacity', regen: '% faster recharge' };
const ECHO = 'Every shot is followed by a second at 40% power', VENT = 'Costs half the heat while you are running cool', ARC = 'Hits jump to another enemy nearby';
const WUP = {
  cannon: [['Heavy shells', 'dmg', 6], ['Fast loader', 'cd', 5], ['High explosive', 'blast', 9], ['Double tap', 'echo', ECHO]], gat: [['Tungsten rounds', 'dmg', 10], ['Barrel jacket', 'heat', 10], ['Rifled barrels', 'spread', 12], ['Cold bore', 'vent', VENT]],
  shot: [['Heavy buck', 'dmg', 6], ['Auto loader', 'cd', 5], ['Choke', 'spread', 12], ['Second barrel', 'echo', ECHO]], howitzer: [['Packed charge', 'dmg', 6], ['Power rammer', 'cd', 5], ['Wide burst', 'blast', 9], ['Fire for effect', 'echo', ECHO]],
  rail: [['Dense slug', 'dmg', 6], ['Capacitor bank', 'cd', 5], ['Coil cooling', 'heat', 10], ['Arc discharge', 'arc', ARC]], gauss: [['Dense slug', 'dmg', 6], ['Fast coils', 'charge', 10], ['Breech motor', 'cd', 5], ['Arc discharge', 'arc', ARC]],
  pulse: [['Brighter bolts', 'dmg', 6], ['Lens cooling', 'heat', 10], ['Quick cycle', 'cd', 6], ['Cold light', 'vent', VENT]], laser: [['Hotter beam', 'dmg', 6], ['Lens cooling', 'heat', 10], ['Tight focus', 'focus', 20], ['Cold light', 'vent', VENT]],
  ppc: [['Dense plasma', 'dmg', 6], ['Capacitor bank', 'cd', 5], ['Coil cooling', 'heat', 10], ['Chain lightning', 'arc', ARC]], flame: [['Hotter fuel', 'dmg', 6], ['High pressure', 'range', 9], ['Nozzle cooling', 'heat', 10], ['Pilot light', 'vent', VENT]],
  lance: [['Hotter plasma', 'dmg', 6], ['Coolant sleeve', 'heat', 10], ['Wide cut', 'blast', 12], ['Cold plasma', 'vent', VENT]], ac: [['Tungsten rounds', 'dmg', 6], ['Fast feed', 'cd', 5], ['Barrel jacket', 'heat', 10], ['Cold bore', 'vent', VENT]], las: [['Brighter pulse', 'dmg', 6], ['Quick cycle', 'cd', 8], ['Lens cooling', 'heat', 10], ['Afterimage', 'echo', ECHO]],
  shield: [['Capacitors', 'cap', 12], ['Field coils', 'regen', 14], ['Shock front', 'dmg', 15, '% harder bash'], ['Mirror field', 'mirror', 'Everything the shield stops charges your core cannon']], hook: [['Barbs', 'dmg', 30, '% more damage'], ['Fast winch', 'cd', 12], ['Long cable', 'range', 9], ['Stun line', 'winch', 'Anything you reel in arrives stunned']],
  mis: [['Shaped charges', 'dmg', 6], ['Fast reload', 'cd', 5], ['Bigger racks', 'n', 1, ' more missile a volley'], ['Swarm', 'more', 'Six more missiles in every volley']], mortar: [['Heavy bombs', 'dmg', 6], ['Fast reload', 'cd', 5], ['Wide burst', 'blast', 9], ['Full battery', 'more', 'Two more shells in every salvo']],
  lbat: [['Hotter beams', 'dmg', 6], ['Capacitor bank', 'cd', 5], ['Long lens', 'range', 7], ['Long burn', 'more', 'The beams burn for almost a second longer']], turret: [['Tungsten rounds', 'dmg', 6], ['Fast reload', 'cd', 5], ['Bigger drums', 'n', 4, ' more rounds a burst'], ['Belt fed', 'more', 'Twenty more rounds in every burst']]
}, WCOST = [50, 90, 140, 200, 280], WTOP = 450, WNEED = 8;      // mastery opens once a weapon has eight levels in it
const wDesc = t => `${t[2]}${t[3] || TR[t[1]]} a level`, wLv = (k, i) => Net.on ? 0 : save.wu?.[k]?.[i] || 0, wSum = k => { const q = save.wu?.[k] || []; return (q[0] || 0) + (q[1] || 0) + (q[2] || 0); };
const wAdd = (k, stat) => { let n = 0; const L = WUP[k]; for (let i = 0; i < 3; i++) if (L[i][1] === stat) n += wLv(k, i) * L[i][2]; return n; }, wMul = (k, stat) => 1 + wAdd(k, stat) / 100, wCap = k => !Net.on && save.wu?.[k]?.[3] ? WUP[k][3][1] : '';
// the numbers a gun really works to, for the pilot's own machine
let wuV = 0; const tunedC = {}; function tuned(k, left = false) {
  const key = (left ? 'l' : 'g') + k + Net.on + wuV, c = tunedC[k]; if (c?.key === key) return c; const w = { ...(left ? LGUN : WEAPONS)[k], key }, b = wMul(k, 'blast'); w.cd /= wMul(k, 'cd'); w.heat /= wMul(k, 'heat'); if (w.blast) w.blast *= b; if (w.bd) w.bd *= b; if (w.spread) w.spread /= wMul(k, 'spread'); if (w.charge) w.charge /= wMul(k, 'charge'); return tunedC[k] = w;
}
const wHeat = (p, k) => wCap(k) === 'vent' && p.heat < 45 ? .5 : 1, coolMax = () => 3 + (lvl('coolant') >= 4) + (lvl('coolant') >= 8);
function wuBuy(k, i) {
  const q = (save.wu ||= {})[k] ||= [0, 0, 0, 0], top = i === 3, l = q[i] || 0, c = top ? WTOP : WCOST[l]; if (settings.test) q[i] = top ? 1 - l : (l + 1) % 6; else { if (top ? l || wSum(k) < WNEED : l >= 5) return false; if (c > save.salvage) return false; save.salvage -= c; q[i] = l + 1; } wuV++; keep(); return true;
}
// a mastered gun speaks twice, and its lightning goes looking for company
function echoTick(p, dt) { const L = p.ech; if (!L) return; for (const e of L) if ((e.t -= dt) <= 0) { e.done = 1; if (!p.dead && p.aim) e.f(); } p.ech = L.filter(e => !e.done); if (!p.ech.length) p.ech = null; }
function arcOn(u, p, dmg, src) { if (arcOn.on || !p) return; let b = null, bd = 130; for (const q of G.units) if (q !== u && q !== src && !q.dead && !q.gone && !q.under && !q.remote) { const d = q.chest().distanceTo(p); if (d < bd) bd = d, b = q; } if (!b) return; const c = b.chest(); for (let i = 0; i < 3; i++) zap(p, c, { w: .22 - i * .05, dur: .3, col: [2.6, 3.4, 7.5], n: 7, forks: 2 }); S.parry(c); arcOn.on = true; try { hurtUnit(b, 'ct', dmg * .4, c, V().subVectors(c, p).normalize(), src, 'lance'); } finally { arcOn.on = false; } }
const SLOTS = { gun: ARMS, left: LEFTS, sho: SHOS }, stockOf = (t, s) => s === 'gun' ? CHASSIS[t].gun : s === 'left' ? 'lance' : 'mis', MECHS = ['vanguard', 'bulwark', 'striker'];
const ownIt = (t, s, k) => settings.test || !SLOTS[s][k][2] || k === stockOf(t, s) || save.own.includes(k);
// each machine keeps its own loadout. Saves from before that carried one for everybody
// test mode keeps a save of its own where everything is free, so nothing tried there touches what you have earned
function loadSave() {
  const get = k => { try { const d = JSON.parse(localStorage.getItem(k) || 'null'); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } }, real = get('dw_save') || {}, test = settings.test, d = test && get('dw_test') || real, obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  save.salvage = Math.max(0, +real.salvage || 0); for (const k in UPG) save.up[k] = clamp(Math.floor(+d.up?.[k] || 0), 0, UMAX); save.wu = {}; for (const k in WUP) { const q = d.wu?.[k]; if (Array.isArray(q)) save.wu[k] = [0, 1, 2, 3].map(i => clamp(Math.floor(+q[i] || 0), 0, i < 3 ? 5 : 1)); } wuV++; save.paints = test ? PAINTS.map((p, i) => i) : [...new Set([0, 1, 2, ...(Array.isArray(d.paints) ? d.paints.filter(i => PAINTS[i]) : [])])]; save.own = Array.isArray(d.own) ? d.own.filter(k => ARMS[k] || LEFTS[k] || SHOS[k]) : [];
  const fit = (t, f) => { const o = {}; for (const s in SLOTS) o[s] = typeof f?.[s] === 'string' && Object.hasOwn(SLOTS[s], f[s]) && ownIt(t, s, f[s]) ? f[s] : stockOf(t, s); o.paint = PAINTS[f?.paint] && save.paints.includes(+f.paint) ? +f.paint : 0; return o; };
  save.sets = {}; for (const t of MECHS) { save.fit[t] = fit(t, d.fit?.[t] || { gun: d.gun, left: d.left, paint: d.paint }); const q = obj(d.sets)[t]; if (q && Array.isArray(q.s)) save.sets[t] = { at: clamp(Math.floor(+q.at || 0), 0, 2), s: q.s.slice(0, 3).map(f => fit(t, f)) }; }
  if (!real.wu) { let n = 0; for (const k of ['gun', 'lance', 'missiles']) for (let i = 0; i < clamp(Math.floor(+real.up?.[k] || 0), 0, 5); i++) n += [60, 120, 200, 310, 450][i]; save.salvage += n; }      // the old shared weapon upgrades are paid back in full
  save.runs = {}; for (const k in obj(real.runs)) { const r = real.runs[k]; if (Object.hasOwn(DIFF, k) && /^[SABCD]$/.test(r?.r)) save.runs[k] = { r: r.r, w: Math.floor(+r.w || 0) }; }
}
function setTest(on) { keep(); settings.test = on; saveSettings(); loadSave(); S.beep(on ? 980 : 520, .07, .1); HG.look = { ...save.fit[settings.mech] }; hgUnit(); hgHtml(); }
const fitOf = t => (G.tryFit?.t === t ? G.tryFit : save.fit[t]) || { gun: CHASSIS[t].gun, left: 'lance', sho: 'mis', paint: 0 };      // tryFit: something you have not paid for, on the range only
const specOf = t => { const f = fitOf(t); return { ...paintOf(CHASSIS[t], f.paint), gun: f.gun, left: f.left, sho: f.sho }; };
function nearFoe(u) { let b = null, d = 420; for (const q of G.units) if (q !== u && !q.dead && !q.under && !q.gone) { const e = q.pos.distanceTo(u.pos); if (e < d && facing(u, q) > 0) { d = e; b = q; } } return b; }
// swapping an arm mid-siege means a new body with the same scars
function rearm() { const o = G.player, s = specOf(o.type); if (o.dead || (s.gun === o.sp.gun && s.left === o.sp.left && s.sho === o.sp.sho)) return; const fr = {}; for (const k in o.parts) fr[k] = o.parts[k].hp / o.parts[k].max; o.dropHeld(); const gc = G.core, n = new Player(o.type, o.pos.x, o.pos.z, o.yaw); G.core = gc; for (const k in fr) { n.parts[k].hp = n.parts[k].max * Math.max(fr[k], .25); } Object.assign(n, { boot: 1, tyaw: o.tyaw, ay: o.ay, ap: o.ap, pitch: o.pitch, heat: o.heat, cool: o.cool, fired_hook: o.fired_hook, seenMove: o.seenMove, shotAny: o.shotAny }); G.units.splice(G.units.indexOf(o), 1); o.gone = true; o.dispose(); G.player = n; fpv(); }
