// ============================================================ DRAW LESS: far and off-screen street dressing is left out of the draw, a few sets a frame
const cullers = []; let cullN = 0;
function farCull(m, r, live = false) {   // m keeps every instance; d holds only the ones worth drawing
  const d = new THREE.InstancedMesh(m.geometry, m.material, m.instanceMatrix.count); d.castShadow = m.castShadow; d.receiveShadow = m.receiveShadow; d.frustumCulled = false; d.count = 0; d.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.visible = false; m.parent.add(d); cullers.push({ m, d, r, live });
}
function cullOne(q, cx, cz, fx, fz, cs) {
  const { m, d, r } = q, A_ = m.instanceMatrix.array, D = d.instanceMatrix.array, ca = m.instanceColor?.array, R2 = (r * (Q().fx ? 1 : .6)) ** 2; if (ca && !d.instanceColor) { d.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3); d.material.needsUpdate = true; } const C_ = d.instanceColor?.array; let n = 0;
  let hn = 0, near2 = q.r0 * q.r0 || 0, hc = q.h ? q.h.instanceMatrix.count : 0; const cyy = G.cam.position.y;
  for (let i = 0, j = 0; i < m.count; i++, j += 16) { const x = A_[j + 12] - cx, z = A_[j + 14] - cz, s = x * x + z * z; if (near2 && s < near2 && s + (A_[j + 13] - cyy) ** 2 < near2 && (A_[j] !== 0 || A_[j + 8] !== 0 || A_[j + 2] !== 0) && (x * fx + z * fz > -9)) { if (!q.h && q.mk && !cullOne.t) { cullOne.t = 1; q.h = q.mk(); hc = q.h.instanceMatrix.count; } if (hn < hc) { const H = q.h.instanceMatrix.array, o = hn++ * 16; for (let k = 0; k < 16; k++) H[o + k] = A_[j + k]; continue; } } if (s > R2 || (A_[j] === 0 && A_[j + 5] === 0 && A_[j + 10] === 0)) continue; if (s > 4900 && x * fx + z * fz < cs * Math.sqrt(s)) continue; const o = n * 16; for (let k = 0; k < 16; k++) D[o + k] = A_[j + k]; if (C_) { C_[n * 3] = ca[i * 3]; C_[n * 3 + 1] = ca[i * 3 + 1]; C_[n * 3 + 2] = ca[i * 3 + 2]; } n++; }
  if (q.h) { q.h.count = hn; q.h.instanceMatrix.needsUpdate = hn > 0; } d.count = n; d.castShadow = m.castShadow; d.instanceMatrix.clearUpdateRanges(); d.instanceMatrix.addUpdateRange(0, n * 16); d.instanceMatrix.needsUpdate = true; if (C_) { d.instanceColor.clearUpdateRanges(); d.instanceColor.addUpdateRange(0, n * 3); d.instanceColor.needsUpdate = true; }
}
function cullStreet() {
  const c = camera, f = V(0, 0, -1).applyQuaternion(c.quaternion), l = Math.hypot(f.x, f.z), a = Math.atan(Math.tan(c.fov * Math.PI / 360) * c.aspect) + .5, cs = l < .5 ? -2 : Math.cos(Math.min(a / l, 3.1)), all = cullStreet.cut || G.camCut || !cullStreet.p || cullStreet.p.distanceToSquared(c.position) > 900; cullStreet.cut = false; if (all || G.time % 1 < .02) (cullStreet.p ||= V()).copy(c.position);
  cullOne.t = 0; for (let i = 0; i < cullers.length; i++) { const q = cullers[i]; if (all || q.live || i % 6 === cullN % 6) cullOne(q, c.position.x, c.position.z, f.x / (l || 1), f.z / (l || 1), cs); } cullN++; (cullStreet.p).copy(c.position);
}
