// ============================================================ THE RUN: field refits you choose between waves, jets that come when it counts, wounded kaiju, and an ending
const REFITS = {
  breech: ['Overcharged breech', 'Main gun hits 35% harder and runs 15% hotter', { gun: 1.35 }, { gunHeat: 1.15 }],
  fists: ['Pile-driver fists', 'Punches, slams and the blade hit 40% harder', { melee: 1.4 }],
  lance: ['Twin-core lance', 'Plasma lance burns 55% hotter', { lance: 1.55 }],
  racks: ['Extra racks', 'Six more missiles in every volley', {}, { mis: 3 }],
  cryo: ['Cryo loop', 'Heat drains 45% faster, and you get two more coolant flushes', { cooling: 1.45 }, { flush: 2 }],
  reactor: ['Hungry reactor', 'The core cannon charges 70% faster', { reactor: 1.7 }],
  legs: ['Long-stroke legs', 'Walk and turn 18% faster', { engine: 1.18 }],
  dash: ['Twin thrusters', 'Dash comes back in half the time', {}, { dash: .5 }],
  stomp: ['Shock pads', 'Landing from a jump knocks down everything near you', {}, { stomp: 1 }],
  parry: ['Quick hands', 'A wider parry, and each one hits back', {}, { parry: 1 }],
  mend: ['Strip for parts', 'Every kill repairs a quarter of your armour', {}, { mend: 1 }],
  weld: ['Welding drones', 'Damaged sections slowly mend, even mid-fight', {}, { weld: 1 }],
  brace: ['Siege stance', 'Take 25% less damage while standing still', {}, { brace: 1 }],
  shock: ['Shock knuckles', 'Every third hit in a row stuns what you are punching', {}, { shock: 1 }],
  react: ['Reactive plates', 'Armour blows back at anything that claws you', {}, { react: 1 }],
  jets: ['Air wing on call', 'Jets hit your target every 30 seconds', {}, { jets: 1 }]
};
const RUN = { L: [], m: {}, f: {}, offer: [], jt: 0, weldT: 0, reactT: 0, combo: 0, comboT: 0, endless: false };
function resetRun() { RUN.L = []; RUN.m = {}; RUN.f = {}; RUN.offer = []; RUN.jt = 0; RUN.combo = 0; RUN.endless = false; for (const j of jets) scene.remove(j.g); jets.length = 0; strikes.length = 0; }
function takeRefit(k) { const R = REFITS[k]; if (!R || RUN.L.includes(k)) return; RUN.L.push(k); for (const q in R[2]) RUN.m[q] = (RUN.m[q] || 1) * R[2][q]; Object.assign(RUN.f, R[3] || {}); if (k === 'cryo') G.player.cool = Math.min(5, G.player.cool + 2); RUN.offer = []; G.player.refit(); S.buy(); }
const WAVE_NAMES = ['LANDFALL', 'WOLF PACK', 'WALL CRAWLER', 'RIOT DUTY', 'FROM BELOW', 'HUNTERS', 'ACID SKY', 'THE BULL', 'SWARM', 'APEX'];
const nmOf = t => (KAIJU[t] || CHASSIS[t]).name, tidy = s => s.charAt(0) + s.slice(1).toLowerCase();
function waveLine(i) { const L = WAVES[i]; if (!L) return 'Whatever comes out of the sea'; const c = {}; for (const t of L) c[t] = (c[t] || 0) + 1; return Object.entries(c).map(([t, n]) => (n > 1 ? n + ' ' : '') + tidy(nmOf(t).replace(/^[A-Z]+-?\d+ /, '')) + (n > 1 ? 's' : '')).join(' and '); }
function openRefit() {
  if (!RUN.offer.length) { const P = Object.keys(REFITS).filter(k => !RUN.L.includes(k) && (k !== 'lance' || G.player.sp.left === 'lance')); while (RUN.offer.length < 3 && P.length) RUN.offer.push(P.splice(Math.random() * P.length | 0, 1)[0]); }
  G.state = 'shop'; muteLoops(); document.exitPointerLock?.(); $('refit').hidden = false; $('refitT').textContent = `Wave ${G.wave} cleared`; $('refitN').innerHTML = `Next: <b>${tidy(WAVE_NAMES[G.wave] || 'Overtime')}</b>. ${waveLine(G.wave)}.`;
  $('refitC').innerHTML = RUN.offer.map((k, i) => `<button data-r="${k}"><i>${pad.used ? 'AXY'[i] : i + 1}</i><b>${REFITS[k][0]}</b><span>${REFITS[k][1]}</span></button>`).join('') || '<p>Every refit is fitted. There is nothing left to bolt on.</p>';
  $('refitH').innerHTML = RUN.L.length ? 'Fitted: ' + RUN.L.map(k => `<b>${REFITS[k][0]}</b>`).join(', ') : ''; $('refitS').textContent = `Workshop: ${save.salvage} salvage`; $('refitGo').hidden = !!RUN.offer.length;
}
function closeRefit() { $('refit').hidden = true; G.state = 'play'; lastT = performance.now(); lockMouse(); G.player.refit(); rearm(); fpv(); }
function pickRefit(i) { const k = RUN.offer[i]; if (!k || $('refit').hidden || !$('shop').hidden) return; takeRefit(k); closeRefit(); feed(REFITS[k][0] + ' fitted', true); }
function initRefit() {
  $('refitC').onclick = e => { const b = e.target.closest('button'); if (b) pickRefit(RUN.offer.indexOf(b.dataset.r)); }; $('refitGo').onclick = closeRefit; $('refitS').onclick = () => { $('refit').hidden = true; openShop(true); };
  addEventListener('keydown', e => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0) pickRefit(i); });
  $('onward').onclick = () => { $('end').hidden = true; RUN.endless = true; openRefit(); };
}
// ---- how the refits act
{ const base = defend; defend = function (u, part_, dmg, p, dir, src, kind) {
    const me = u === G.player && !Net.on, melee = MELEE.has(kind); const bt = u.blockT; if (me && RUN.f.parry && u.block > 0 && bt < .52) u.blockT = Math.min(bt, .3); let d = base(u, part_, dmg, p, dir, src, kind); if (me && RUN.f.parry && u.blockT !== 9) u.blockT = bt;
    if (me && RUN.f.parry && melee && d === 0 && u.blockT === 9 && bt < 1 && src && !src.dead) { const h = src.hits[2]; hurtUnit(src, 'ct', 260, h.w.clone(), dir ? V().copy(dir).negate() : null, u, 'punch'); }
    if (me && d > 0) { if (RUN.f.brace && u.grounded && Math.hypot(u.vel.x, u.vel.z) < 4) d *= .75; if (RUN.f.react && melee && src && !src.dead && RUN.reactT <= 0 && src !== u) { RUN.reactT = 3.5; const at = p ? V().copy(p) : u.chest(); explosion(at, .7); hurtUnit(src, 'ct', 200, V().copy(src.hits[2].w), dir ? V().copy(dir).negate() : null, u, 'shell'); src.stag = Math.max(src.stag, .8); } }
    return d; }; }
{ const base = Unit.prototype.strike; Unit.prototype.strike = function (p, r, dmg, reach, side, kind, c) { const me = this === G.player && !Net.on; this.struck = null; const ok = base.call(this, p, r, dmg, reach, side, kind, c); if (me && ok && this.struck) { RUN.combo = RUN.comboT > 0 ? RUN.combo + 1 : 1; RUN.comboT = 3.2; const u = this.struck; if (RUN.f.shock && RUN.combo % 3 === 0 && !u.dead) { u.stag = Math.max(u.stag, 1.7); u.act = null; u.charging = false; for (let i = 0; i < 5; i++) zap(p, u.bone(pick(['torso', 'hip', 'head']), rnd(-6, 6), rnd(-4, 8), -4), { w: .16, dur: .3, col: [3, 4.4, 8], n: 5 }); lightAt(p, 0x9fc4ff, 9000, .3, 180); S.parry(p); feed('STUNNED', true); } } return ok; }; }
{ const base = Player.prototype.land; Player.prototype.land = function (v) { base.call(this, v); if (!RUN.f.stomp || Net.on || v < 15 || G.time < 6) return; shock(V(this.pos.x, 5, this.pos.z), 95, .6); dustRing(this.pos, 2.2); for (const u of [...G.units]) { if (u === this || u.dead || u.under || u.fly || u.pos.distanceTo(this.pos) > 100 + u.radius) continue; const d = V().subVectors(u.pos, this.pos).setY(.1).normalize(); hurtUnit(u, pick(['ll', 'rl']), 170, V().copy(u.hits[2].w), d, this, 'slam'); if (!u.dead) { u.stag = Math.max(u.stag, 1.4); u.vel.addScaledVector(d, 26); } feed('GROUND SHOCK', true); } }; }
{ const base = killUnit; killUnit = function (u, src) { const was = u.dead; base(u, src); if (was || u === G.player || !RUN.f.mend || Net.on || G.player.dead) return; const p = G.player; for (const k in p.parts) { const q = p.parts[k]; if (!q.gone) q.hp = Math.min(q.max, q.hp + q.max * .25); } feed('ARMOUR PATCHED FROM THE WRECK'); }; }
// ---- the air wing: two jets, four missiles, one very loud pass
const jets = [], strikes = []; let jetGeo = null;
function jetMesh() {
  if (!jetGeo) { const L = [], w = [.17, .18, .2], d = [.06, .06, .07], tri = (P, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...P, ...[2, 1, 0].flatMap(i => P.slice(i * 3, i * 3 + 3))], 3)); g.computeVertexNormals(); return colGeo(g, ...c); }; L.push(colGeo(new THREE.CylinderGeometry(.75, .95, 9, 10).rotateX(Math.PI / 2), ...w), colGeo(new THREE.ConeGeometry(.75, 4.6, 10).rotateX(-Math.PI / 2).translate(0, 0, -6.8), ...d), colGeo(new THREE.SphereGeometry(.62, 10, 8).scale(1, .8, 2.4).translate(0, .62, -3.2), .02, .03, .05)); for (const s of [-1, 1]) L.push(tri([s * .7, 0, -2.4, s * 6, -.1, 3.4, s * .7, 0, 3.6], w), tri([s * .6, 0, 3.2, s * 2.9, 0, 5.8, s * .6, 0, 5.2], w), tri([s * .6, .5, 2.4, s * 1.5, 3.1, 5.4, s * .6, .5, 5], d), colGeo(new THREE.CylinderGeometry(.42, .5, 1.6, 10).rotateX(Math.PI / 2).translate(s * .48, 0, 5), 7, 3.4, 1.2)); jetGeo = mergeGeometries(L.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; })); }
  const m = new THREE.Mesh(jetGeo, vcMat); m.scale.setScalar(1.7); m.castShadow = true; m.frustumCulled = false; return m;
}
function callJets(u, power = 1) {
  if (!u || u.dead || u.under || jets.length) return false; const a = Math.random() * TAU, d = V(Math.cos(a), 0, Math.sin(a)); for (let i = 0; i < 2; i++) { const g = jetMesh(), side = (i ? 1 : -1) * 15; scene.add(g); jets.push({ g, u, d, power, side, t: -i * .16, n: 0, h: 176 + i * 9 }); }
  if (every('jetcall', 14)) say(pick(['Air wing is on the target. Keep it busy.', 'Jets inbound. Heads down.', 'Friendly air, coming in fast.']), true); return true;
}
function updateJets_(dt) {
  for (const j of jets) { j.t += dt; const s = -1100 + j.t * 330, c = j.u.pos, bank = Math.sin(clamp((s - 40) / 500, 0, 1) * Math.PI) * .9; if (!j.o || s < -260) j.o = V(c.x, 0, c.z); const g = j.g.position.set(j.o.x + j.d.x * s - j.d.z * j.side, j.h + Math.max(0, s - 60) * .22, j.o.z + j.d.z * s + j.d.x * j.side); j.g.rotation.set(.0, Math.atan2(-j.d.x, -j.d.z), 0, 'YXZ'); j.g.rotation.z = bank * (j.side > 0 ? -1 : 1); j.g.rotation.x = s > 60 ? .22 : 0; if (every('jt' + j.side, .02)) part(smokeP, V(g.x, g.y, g.z).addScaledVector(j.d, -9), V(), { life: 1.1, s: .8, grow: 2.6, a: .22, r: .8, g: .82, b: .86, drag: 1 }); part(glowP, V(g.x, g.y, g.z).addScaledVector(j.d, -10), V(), { life: .05, s: 2.6, a: .9, r: 3, g: 1.5, b: .5 });
    if (!j.snd && s > -520) { j.snd = 1; if (j.side < 0) { noise(g, { type: 'bandpass', f: 500, f2: 2600, q: .7, dur: 1.5, vol: 1.1, att: 1.1, rev: .4 }); setTimeout(() => G.state === 'play' && noise(g, { f: 2200, f2: 90, dur: 2.6, vol: 1.6, att: .05, brown: true, rev: .6 }), 1500); } }
    while (j.n < 2 && s > -330 + j.n * 60) { j.n++; if (!j.u.dead) { S.missile(g); strikes.push({ p: V(g.x, g.y - 2, g.z), a: V(g.x, g.y - 2, g.z), u: j.u, t: 0, k: rnd(.95, 1.15), part: pick(['ct', 'ct', 'la', 'ra', 'll', 'rl']), o: jit(5).clone(), power: j.power }); } } if (s > 1500) { scene.remove(j.g); j.done = 1; } }
  for (let i = jets.length - 1; i >= 0; i--) if (jets[i].done) jets.splice(i, 1);
  for (const m of strikes) { m.t += dt / m.k; const e = m.u.gone ? m.last || m.a : (m.last = m.u.chest().add(m.o)), k = Math.min(1, m.t), q = k * k * .6 + k * .4; m.p.lerpVectors(m.a, e, q); m.p.y -= Math.sin(k * Math.PI) * 9; part(glowP, m.p, V(), { life: .07, s: 2.2, a: 1.2, r: 3, g: 1.7, b: .7 }); part(smokeP, m.p, jit(1.5), { life: 1.5, s: .9, grow: 2.8, a: .5, r: .62, g: .62, b: .63, drag: 1, fin: .04 }); if (k >= 1) { m.done = 1; explosion(m.p, 1); if (!m.u.dead && !m.u.gone) { const d = V().subVectors(e, m.a).normalize(); hurtUnit(m.u, m.u.parts[m.part].gone ? 'ct' : m.part, 105 * m.power, V().copy(m.p), d, null, 'missile'); if (m.u.isK && m.u.stag <= 0 && !m.u.dead) m.u.leanV += .8; } } }
  for (let i = strikes.length - 1; i >= 0; i--) if (strikes[i].done) strikes.splice(i, 1);
}
// ---- hurt it badly enough and it stops being careful
function rageTick(u) { if (u.raged || !u.isK || u.type === 'tyrannus' || u.dead || u.hp > .34 || u.under || u.fly || u.kd || u.pin > 0 || (u.act && u.act.type !== 'bite')) return; u.raged = true; u.sp.speed *= 1.18; u.sp.turn *= 1.15; u.haste = .74; if (u.grounded) u.start('roar'); shock(u.chest(), 60, .5); feed(u.name + ' IS WOUNDED AND FURIOUS', true); }
function runTick(dt) {
  updateJets_(dt); const p = G.player; if (Net.on || !p || p.dead || G.state !== 'play') return; RUN.reactT -= dt; RUN.comboT -= dt; for (const u of G.units) { if (u === p || u.dead) continue; rageTick(u); if (u.raged && u.rig.mats.K?.u?.uPw) u.rig.mats.K.u.uPw.value = Math.max(u.rig.mats.K.u.uPw.value, 1.35 + .35 * Math.sin(u.t * 6)); }
  if (RUN.f.weld) for (const k in p.parts) { const q = p.parts[k]; if (!q.gone && q.hp < q.max * .7) { q.hp += q.max * .006 * dt; if (Math.random() < dt * 1.4) sparks(p.chest(), 3, [2, 2.6, 3.4], 12); } }
  if (settings.mode === 'free') return; const live = foes.filter(f => !f.dead && !f.under); if (RUN.air > 0 && live.length && !G.cine) { RUN.air -= dt; if (RUN.air <= 0) { const k = live.find(f => f.isK); if (k) callJets(k, .8); } }
  if (RUN.f.jets && live.length) { RUN.jt -= dt; if (RUN.jt <= 0) { const t = G.target && live.includes(G.target) ? G.target : live[0]; if (callJets(t, 1.5)) RUN.jt = 30; } }
}
// ---- how did that go
function rank(win) { const w = G.wave - (win ? 0 : 1), up = DEF.on ? DEF.L.filter(o => !o.lost).length : 0; return win && up === 3 ? ['S', 'Every site standing. Outstanding.'] : win ? ['A', 'The city held.'] : w >= 7 ? ['B', 'You nearly had it.'] : w >= 4 ? ['C', 'You bought them time.'] : ['D', 'Back to the hangar.']; }
