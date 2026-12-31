// ============================================================ MECH MACHINERY: the parts that move, and the parts that show you how big it is
// pistons really span two bones; fingers curl one by one; louvres, flaps and fans answer to heat
const _la = V(), _lb = V(), _ld = V(), _lq = new THREE.Quaternion(), _ls = V(), _lm = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _zero = new THREE.Matrix4().makeScale(0, 0, 0), _lp = V(), _qi = new THREE.Quaternion();
function machinery(rig, k, id, F) {
  const { n, mats, root } = rig, L = rig.links = [], r0 = F.kn, lg = F.leg, rv = F.rev ? -1 : 1, wr = lerp(4, 6.4, clamp((k - .8) / .45, 0, 1)), y0 = F.CH[0][0], [sx, sy] = F.sh, ln = (a, p, b, q, r, part) => L.push({ a, b, p: V(...p), q: V(...q), r, part });
  for (const s of ['L', 'R']) { const e = s === 'L' ? -1 : 1, lp = s.toLowerCase() + 'l', ap = s.toLowerCase() + 'a', hx = F.hipX;
    for (const q of [-1, 1]) {
      ln('th' + s, [q * r0 * .5, -5 * lg, r0 * 1.16], 'sh' + s, [q * r0 * .5, -6.6 * lg, F.SH[1][2] * .86], r0 * .22, lp);                                  // knee
      ln('sh' + s, [q * r0 * .62, -10 * lg, F.SH[1][2] + .5], 'ft' + s, [q * r0 * .62, -2.3, 4.4 * rv], r0 * .17, lp); ln('sh' + s, [q * r0 * .5, -12 * lg, -F.SH[1][2] * .6], 'ft' + s, [q * r0 * .5, -2, -3.6 * rv], r0 * .14, lp);   // ankle, back and front
      ln('ua' + s, [q * r0 * .5, -4, r0 * 1.02], 'la' + s, [q * r0 * .5, -4.4, F.FA[1][2] * .8], r0 * .2, ap);                                             // elbow
    }
    ln('hip', [e * hx * .6, -3.4, (F.PEL[1][2] - 1.6) * rv], 'th' + s, [0, -9.4 * lg, F.TH[1][2] * .8], r0 * .24, lp);                                       // hip
    ln('hip', [e * wr * .92, 3.2, -wr * .8], 'torso', [e * F.CH[1][1] * .66, y0 + 1.6, -F.CH[1][2] * .6], wr * .15); ln('hip', [e * wr * .92, 3.2, wr * .8], 'torso', [e * F.CH[1][1] * .66, y0 + 1.6, F.CH[1][2] * .6], wr * .15);   // waist
    ln('torso', [e * (sx - r0 * 2.1), sy - 5.4, r0], 'ua' + s, [0, -5.6, -r0 * .7], r0 * .2, ap); ln('torso', [e * (sx - r0 * 1.6), sy + r0 * 1.2, 2.4], 'pd' + s, [e * .8, r0 * 1.5, 2.4], r0 * .14, ap);
  }
  const inst = (g, m, c, at) => { const i = new THREE.InstancedMesh(g, m, c); i.frustumCulled = false; i.castShadow = i.receiveShadow = true; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); at.add(i); return i; };
  const slv = mergeGeometries([rcy(1, 1, .9, 16).translate(0, .45, 0), rcy(1.22, 1.22, .07, 16).translate(0, .88, 0), rcy(1.16, 1.16, .05, 16).translate(0, .3, 0), rcy(1.3, 1.3, .1, 12).translate(0, .02, 0)]), rod = mergeGeometries([rcy(.56, .56, 1, 14).translate(0, .5, 0), rcy(1.15, 1.15, .09, 12).translate(0, .02, 0)]);
  rig.slv = inst(slv, mats.M, L.length, root); rig.rod = inst(rod, mats.S, L.length, root); for (const l of L) l.L0 = 0;
  // hands: fingers of three joints and a thumb of two
  const sg = mergeGeometries([cbox(1.26, 1, 1.4, .18).translate(0, -.5, 0), rcy(.7, .7, 1.42, 12).rotateZ(1.57)]), gd = cbox(1.36, .78, .5, .12).translate(0, -.5, .72); rig.hand = {}; const cnt = F.nf * 3 + 2; for (const s of ['L', 'R']) rig.hand[s] = { m: inst(sg.clone(), mats.M, cnt, n['la' + s]), g: inst(gd.clone(), mats.B, cnt, n['la' + s]), c: [0, 0, 0, 0, 0] };
  // slewing pinions, driven by the turn of the torso
  const pg = [rcy(.95, .95, 1, 16), rcy(.4, .4, 1.5, 10)]; for (let i = 0; i < 9; i++) pg.push(cbox(.4, .9, .4, .06).translate(1.05, 0, 0).rotateY(i * .698)); rig.pin = inst(mergeGeometries(pg), mats.S, 3, n.torso); rig.wr = wr;
  // cooling flaps on the shoulder deck, or low on the back where there is no deck
  const M = rig.m; rig.flapAt = id === 'jackal' ? [2.6, 15.2, 2] : id === 'striker' ? [4.4, 20.6, 2.4] : [F.CH[1][1] * .3, F.CH[F.CH.length - 1][0] + 1, id === 'goliath' ? 6 : 2.4]; rig.flap = inst(cbox(3.6 * Math.sqrt(k), .3, 1.5, .1).translate(0, 0, -.75), mats.B, 8, n.torso); rig.flapV = 0;
  const [fx, fy, fz, fr] = F.fan, bl = []; for (let i = 0; i < 11; i++) bl.push(cbox(fr * .3, fr * .8, .18, .04).rotateY(.6).translate(0, fr * .52, 0).rotateZ(i * .5712)); bl.push(rcy(fr * .24, fr * .3, .9, 14).rotateX(1.57)); rig.fan = new THREE.Mesh(mergeGeometries(bl), mats.S); rig.fan.position.set(fx, fy, fz); n.torso.add(rig.fan); rig.fanS = 1;
  if (id === 'warden' || id === 'vanguard') { const w = id === 'warden' ? 1 : .62; rig.dish = new THREE.Mesh(mergeGeometries([cbox(6 * w, 2 * w, .4, .15).translate(0, 1.6 * w, -.6), cbox(5.4 * w, .24, .8, .08).translate(0, 1.6 * w, -.9), rcy(.3, .42, 2.2 * w, 10)]), mats.B); rig.dish.position.set(...(id === 'warden' ? [-8, 25.4, 5] : [-5.4, 25.6, 5.6])); rig.dish.castShadow = true; n.torso.add(rig.dish); }
  rig.stk = { bulwark: [[-4.4, 28, 15], [4.4, 28, 15], [-9.4, 25, 14], [9.4, 25, 14]], goliath: [[-9.8, 33, 16.4], [9.8, 33, 16.4]], jackal: [[7.9, 28, 10]] }[id];
}
const _le = new THREE.Euler();
function setBone(m, i, x, y, z, rx, sx, sy, sz, rz = 0, ry = 0) { _lm.compose(_lp.set(x, y, z), _lq.setFromEuler(_le.set(rx, ry, rz)), _ls.set(sx, sy, sz)); m.setMatrixAt(i, _lm); }
function mechLive(u, dt) {
  const R = u.rig, n = R.n, F = R.F, me = u === G.player, far = !me && u.pos.distanceTo(camera.position) > 520; u.mlT = (u.mlT || 0) + 1; if (far && u.mlT % 4) return; const D = far ? dt * 4 : dt, P = u.parts, A = u.act, dead = u.dead ? 0 : 1, night = U.uNight.value;
  // pauldrons ride up with the arm at about half its angle
  for (const s of ['L', 'R']) { const e = s === 'L' ? -1 : 1; _ld.set(0, -1, 0).applyQuaternion(n['ua' + s].quaternion); _lq.setFromUnitVectors(_la.set(e * .16, -1, 0).normalize(), _ld); _qi.identity().slerp(_lq, .42); n['pd' + s].quaternion.slerp(_qi, 1 - Math.exp(-14 * D)); const f = u.gait.f[s === 'L' ? 0 : 1]; n['to' + s].rotation.x = damp(n['to' + s].rotation.x, clamp(-f.pitch * .92, -.12, .7), 22, D); n['pd' + s].updateMatrixWorld(true); n['to' + s].updateMatrixWorld(true); }
  _inv.copy(R.root.matrixWorld).invert();
  for (let i = 0; i < R.links.length; i++) {
    const l = R.links[i]; if (l.part && P[l.part]?.gone) { R.slv.setMatrixAt(i, _zero); R.rod.setMatrixAt(i, _zero); continue; }
    _la.copy(l.p).applyMatrix4(n[l.a].matrixWorld).applyMatrix4(_inv); _lb.copy(l.q).applyMatrix4(n[l.b].matrixWorld).applyMatrix4(_inv); _ld.subVectors(_lb, _la); const L = _ld.length() || 1; l.L0 = l.L0 || L; _ld.divideScalar(L); const sl = Math.min(l.L0 * .62, L * .92);
    _lq.setFromUnitVectors(_yy, _ld); R.slv.setMatrixAt(i, _lm.compose(_la, _lq, _ls.set(l.r, sl, l.r))); _lq.setFromUnitVectors(_yy, _ld.negate()); R.rod.setMatrixAt(i, _lm.compose(_lb, _lq, _ls.set(l.r, L * .97, l.r)));
  }
  R.slv.instanceMatrix.needsUpdate = R.rod.instanceMatrix.needsUpdate = true;
  { const ty = n.torso.rotation.y; for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, r = R.wr * 1.2 + 1.1; setBone(R.pin, i, Math.cos(a) * r, .05, Math.sin(a) * r, 0, 1, 1, 1, 0, -ty * R.wr * 1.2 / 1.05 + i * .2); } R.pin.instanceMatrix.needsUpdate = true; }
  // fingers: loose when idle, a fist when it matters
  const k = F.hand; for (const s of ['L', 'R']) {
    if (P[s === 'L' ? 'la' : 'ra'].gone) continue; const h = R.hand[s], m = s === 'L' ? 1 : -1, fist = (A && (A.s === s || A.type !== 'punch')) || u.block > 0 || u.guard || (u.held && u.held.side === s) || (s === 'L' ? u.shUp : u.aimW > .5) ? 1 : 0, wall = u.kd && !fist, want = u.held?.side === s ? .78 : fist ? 1 : wall ? .04 : u.stag > 0 ? .12 : clamp(.36 + .12 * Math.sin(u.t * .5 + m) + u.gait.w * .16, 0, 1);
    for (let f = 0; f < 5; f++) h.c[f] = damp(h.c[f], clamp(want + (fist || wall ? 0 : .05 * Math.sin(u.t * .8 + f * 1.3 + m)), 0, 1), (fist ? 17 : 6) - f * 1.1, D);
    let j = 0; const nf = F.nf, wd = 4 / nf, seg = (x, y, z, a, L, w, i, rz) => { setBone(h.m, i, x, y, z, a, w * (i < nf * 3 ? wd : 1), L, w, rz); setBone(h.g, i, x, y, z, a, w * (i < nf * 3 ? wd : 1), L, w, rz); return [y - Math.cos(a) * L, z - Math.sin(a) * L]; };
    for (let f = 0; f < nf; f++) { const c = h.c[f], q = f - (nf - 1) / 2, x = q * 1.62 * k * wd, ln = nf === 3 ? 1 : [1, 1.06, 1, .86][f], sp = (1 - c) * q * .07; let y = -18.9, z = 1.5 * k, a = -.12 + c * 1.25; [y, z] = seg(x, y, z, a, 2.8 * ln * lerp(1, k, .5), k, j++, sp); a += .12 + c * 1.45; [y, z] = seg(x + sp * 2, y, z, a, 2.4 * ln * lerp(1, k, .5), k * .95, j++, sp); a += .1 + c * 1.1; seg(x + sp * 4, y, z, a, 1.8 * ln * lerp(1, k, .5), k * .88, j++, sp); }
    { const c = h.c[4]; let y = -16, z = -.5 * k, a = .25 + c * .7; const x = -m * 3.5 * k; [y, z] = seg(x, y, z, a, 2.6 * k, k * 1.15, j++, -m * (.75 - c * .55)); seg(x - m * (1.7 - c * 1.2) * k, y, z, a + c * .8 + .1, 2.2 * k, k * 1.05, j++, -m * (.35 - c * .7)); } h.m.instanceMatrix.needsUpdate = h.g.instanceMatrix.needsUpdate = true;
  }
  // the gun: long recoil, spun barrels or a pump, depending what is fitted
  u.recV = Math.max(0, (u.recV || 0) - D * (R.gun === 'shot' || R.gun === 'howitzer' ? 1.5 : R.gun === 'cannon' ? 2.6 : R.gun === 'pulse' ? 9 : 2)); if (u.recoil) { u.recV = 1; u.recoil = 0; if (R.gun === 'gat') u.spin = 26; } const rv = u.recV; if (R.gun === 'cannon') n.gun.position.y = 3.4 * (rv > .86 ? (1 - rv) / .14 : smooth(rv / .86)); else if (R.gun === 'shot') n.gun.position.y = 3 * Math.sin(Math.PI * clamp((.75 - rv) / .6, 0, 1)); else if (R.gun === 'rail') n.gun.position.y = 1.1 * smooth(rv); else if (R.gun === 'howitzer' || R.gun === 'gauss') n.gun.position.y = (R.gun === 'gauss' ? 2.6 : 4.4) * (rv > .9 ? (1 - rv) / .1 : smooth(rv / .9)); else if (R.gun === 'pulse') n.gun.position.y = .5 * rv; else if (R.gun === 'ppc') n.gun.position.y = 1.4 * smooth(rv); else if (R.gun === 'gat') { u.spin = damp(u.spin || 0, 0, .9, D); n.gun.rotation.y += u.spin * D; }
  // missile lids, core doors
  u.lidT = Math.max(0, (u.lidT || 0) - D); R.lid = damp(R.lid || 0, u.lidT > 0 ? 1 : 0, u.lidT > 0 ? 16 : 5, D); if (R.sho) shoLive(u, D); else n.ldL.rotation.x = n.ldR.rotation.x = R.lid * 2.3; const core = A?.type === 'core' ? 1 : 0; R.dr = damp(R.dr || 0, core, core ? 7 : 3.5, D); n.drL.position.x = -R.dr * R.doorW * .86; n.drR.position.x = R.dr * R.doorW * .86; n.drL.scale.x = n.drR.scale.x = 1 - R.dr * .55;
  const hot = me ? clamp(u.heat / 85, 0, 1) : clamp((u.aimW || 0) * .55 + core * .6, 0, 1); u.hotV = damp(u.hotV || 0, hot, hot > (u.hotV || 0) ? 1.4 : .5, D);
  R.flapV = damp(R.flapV, u.hotV > .42 && dead ? 1 : 0, 3.5, D); { const [x, y, z] = R.flapAt; for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, j = i % 4; setBone(R.flap, i, s * x, y, z + j * 1.45, -(.08 + R.flapV * 1.05), 1, 1, 1); } R.flap.instanceMatrix.needsUpdate = true; }
  R.fanS = damp(R.fanS, dead * (3 + u.hotV * 16 + Math.hypot(u.vel.x, u.vel.z) * .16), .9, D); R.fan.rotation.z += R.fanS * D; if (R.dish) R.dish.rotation.y += 1.3 * D * dead;
  // light only where there would be light: lamps after dark, a blinking beacon, heat when something is really hot
  if (dead) { const M = R.mats; M.V.emissiveIntensity = Math.sin(u.t * 3.1) > .55 ? 4 : .05; M.W.emissiveIntensity = lerp(.25, 2, night); M.L.emissiveIntensity = lerp(.25, 7, Math.max(night, Wx.rain * .35)); M.E.emissiveIntensity = lerp(.5, 1.3, night); M.G.emissiveIntensity = lerp(.7, 1.3, night) + (u.lance || u.gunBeam ? 3 : 0) + (u.chg || 0) * 7 + ((u.lT || 0) > .8 ? 1.5 : 0); M.R.emissiveIntensity = .1 + R.dr * 9; }
  { const w = u.dead ? 0 : u.stag > 0 || u.emp > 0 ? (Math.random() < .5 ? .3 : 1.6) : lerp(1.5, 2.6, night) + (u.act ? .6 : 0); R.mats.X.emissiveIntensity = damp(R.mats.X.emissiveIntensity, w, u.dead ? 1.6 : 16, D); }
  if (far || u.dead || G.state === 'menu') return;
  if (R.flapV > .5 && Math.random() < dt * 8 * u.hotV) { const [x, y, z] = R.flapAt, p = u.bone('torso', (Math.random() < .5 ? -1 : 1) * (x + rnd(-1.5, 1.5)), y + 1, z + rnd(0, 5)); part(smokeP, p, { x: u.vel.x + rnd(-3, 3), y: rnd(9, 16), z: u.vel.z + rnd(-3, 3) }, { life: rnd(1, 1.9), s: 1.1, grow: 4.4, a: .24, r: .8, g: .8, b: .8, drag: 1.1, wind: 1, fin: .1 }); }
  if (R.stk && Math.random() < dt * (3 + 7 * u.hotV)) { const p = u.bone('torso', ...R.stk[Math.random() * R.stk.length | 0]); part(smokeP, p, { x: u.vel.x * .7, y: rnd(9, 15), z: u.vel.z * .7 }, { life: rnd(1.4, 2.8), s: 1.6, grow: 3.6, a: .26, r: .07, g: .07, b: .075, drag: .7, wind: 2, fin: .1 }); }
}
// ---- dressing: rails, ladders, hatches and lamps at human size, then each machine's own kit
function rail(B, bone, pts, h = 1.5) { for (let i = 0; i < pts.length; i++) { B.add(bone, 'M', cy(.07, .07, h, 5), [pts[i][0], pts[i][1] + h / 2, pts[i][2]]); if (i) { const a = V(...pts[i - 1]), b = V(...pts[i]), d = V().subVectors(b, a), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_yy, d.clone().normalize())); for (const f of [.55, 1]) B.add(bone, 'M', cy(.065, .065, d.length(), 5), [(a.x + b.x) / 2, (a.y + b.y) / 2 + h * f, (a.z + b.z) / 2], [e.x, e.y, e.z]); } } }
function ladder(B, bone, x, z, y0, y1, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry); for (const a of [-.45, .45]) B.add(bone, 'M', cy(.07, .07, y1 - y0, 5), [x + a * c, (y0 + y1) / 2, z - a * s]); for (let y = y0 + .4; y < y1; y += .75) B.add(bone, 'M', cy(.055, .055, .9, 4), [x, y, z], [0, ry, 1.57]); }
function hatch(B, bone, R, a, y, sq, off, w = 1.5, h = 2.4) { const p = onRing(R, a, y, off, sq), q = onRing(R, a, y, off + 1, sq), ry = Math.atan2(-(q[0] - p[0]), -(q[2] - p[2])); B.add(bone, 'M', cbox(w, h, .3, .1), p, [0, ry, 0]).add(bone, 'S', tor(.3, .06, 4, 10), onRing(R, a, y, off + .22, sq), [0, ry, 0]).add(bone, 'W', cbox(.5, .22, .3, .05), onRing(R, a, y + h * .72, off + .1, sq), [0, ry, 0]); }
function dressMech(B, k, id, F, { CH, sq, y_ }) {
  const tp = CH[CH.length - 1], R2 = F.CO || CH, jk = id === 'jackal', y = F.CO ? 21.4 : tp[0]; const wk = []; for (let i = 0; i <= 8; i++) { const a = 1.7 + i / 8 * 2.88; wk.push(onRing(R2, a, y, F.CO ? 2.6 : .4, F.CO ? 3 : sq)); } if (!jk && id !== 'goliath') rail(B, 'torso', wk);
  for (const s of [-1, 1]) { hatch(B, 'torso', CH, s * 1.75, CH[1][0] + 2.6, sq, 1.1); if (!jk) hatch(B, 'torso', CH, s * .92, CH[1][0] + 1.6, sq, 1.1); B.add('torso', 'V', sph(.3, 8, 6), [s * tp[1] * .9, tp[0] + 1.4, tp[3] + 3]); }
  const [fx, fy, fz, fr] = F.fan; B.add('torso', 'M', rcy(fr * 1.06, fr * 1.06, .5, 26), [fx, fy, fz - .6], [1.57, 0, 0]).add('torso', 'B', tor(fr * 1.08, .32, 6, 28), [fx, fy, fz + .3]); for (const a of [0, 1.05, 2.1]) B.add('torso', 'M', cbox(fr * 2, .13, .13, .03), [fx, fy, fz + .75], [0, 0, a]);
  const fl = id === 'jackal' ? [2.6, 15.2, 2] : id === 'striker' ? [4.4, 20.6, 2.4] : [CH[1][1] * .3, tp[0] + 1, id === 'goliath' ? 6 : 2.4], w = 3.6 * Math.sqrt(k); for (const s of [-1, 1]) B.add('torso', 'T', cbox(w * .84, .2, 5, .05), [s * fl[0], fl[1] - .5, fl[2] + 1.6]).add('torso', 'M', cbox(w + .6, 1.4, 6.8, .25), [s * fl[0], fl[1] - 1.1, fl[2] + 1.6]);
  for (const s of ['L', 'R']) { const e = s === 'L' ? -1 : 1, m = F.rev ? -e : e, h = 'sh' + s, f = 'ft' + s; const lx = onRing(F.SH.map(q => [y_(q[0]), q[1], q[2], q[3]]), m * 1.57, y_(-12), 1.6, F.ls)[0]; if (!jk) ladder(B, h, lx, 1, y_(-16.4), y_(-5), 1.57); B.add(h, 'Y', hose([[-m * r0_(F) * .8, -3, F.SH[0][2]], [-m * F.SH[1][1] * .8, y_(-8), F.SH[1][2] + 1], [-m * F.SH[1][1] * .5, y_(-14), F.SH[1][2] + .6]], .24)); B.add(f, 'W', cbox(.5, .25, .16, .04), [e * 1.6, -1.6, -4.9]); }
}
const r0_ = F => F.kn;

