// ============================================================ FUSED FRAMES: a machine is a hundred and twenty parts to break but only a dozen things to draw.
// Every rigid part stays in the tree, unseen, for posing and tearing off. What is drawn is one merged skin per material, each part riding its own matrix.
THREE.ShaderChunk.skinbase_vertex = `#ifdef USE_SKINNING
 mat4 boneMatX=getBoneMatrix(skinIndex.x),boneMatY=boneMatX,boneMatZ=boneMatX,boneMatW=boneMatX;
 if(skinWeight.x<.999){boneMatY=getBoneMatrix(skinIndex.y);boneMatZ=getBoneMatrix(skinIndex.z);boneMatW=getBoneMatrix(skinIndex.w);}
#endif`;
class PartSkel extends THREE.Skeleton {
  constructor(parts, root) { super(parts, parts.map(() => _ident)); this.root = root; }
  update() {
    const B = this.bones, A = this.boneMatrices, rt = this.root; for (let i = 0, j = 0; i < B.length; i++, j += 16) { let o = B[i], on = !!o; for (let q = o; on && q && q !== rt; q = q.parent) on = q.visible; if (on) o.matrixWorld.toArray(A, j); else A.fill(0, j, j + 15); }
    if (this.boneTexture !== null) this.boneTexture.needsUpdate = true;
  }
}
const _ident = new THREE.Matrix4();
function fuseRig(rig, ok = null) {
  const K = new Map(), ids = new Map(); let mk = 0; const root = rig.root; root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh || ok && !ok(o) || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.matrixWorld.determinant() < 0 || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return; if (!ids.has(o.material)) ids.set(o.material, mk++); const k = [ids.get(o.material), o.renderOrder, +o.castShadow, +o.receiveShadow, +!!o.customDepthMaterial, +!!o.geometry.index, Object.keys(o.geometry.attributes).sort()].join('|'); if (!K.has(k)) K.set(k, []); K.get(k).push(o); });
  const parts = [], out = []; for (const L of K.values()) { if (L.length < 2) continue; const geos = L.map(o => { const s = o.geometry, g = new THREE.BufferGeometry(), n = s.attributes.position.count, I = new Uint8Array(n * 4), W = new Uint8Array(n * 4), id = parts.length; for (let i = 0; i < n; i++) { I[i * 4] = id; W[i * 4] = 255; } for (const a in s.attributes) g.setAttribute(a, s.attributes[a]); if (s.index) g.setIndex(s.index); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); parts.push(o); return g; }); const g = mergeGeometries(geos); if (!g) { parts.length -= L.length; continue; } out.push([g, L]); if (parts.length > 230) break; }
  if (!out.length) return rig; const skel = rig.fskel = new PartSkel(parts, root); rig.fused = [];
  for (const [g, L] of out) { const q = L[0], m = new THREE.SkinnedMesh(g, q.material); m.bindMode = THREE.DetachedBindMode; m.bind(skel, _ident); m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 40, 0), 260); m.castShadow = q.castShadow; m.receiveShadow = q.receiveShadow; m.renderOrder = q.renderOrder; m.customDepthMaterial = q.customDepthMaterial; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.updateMatrixWorld = () => { }; m.isFused = true; root.add(m); rig.fused.push(m); for (const o of L) { o.layers.disableAll(); o.fz = 1; } }
  return rig;
}
// a limb that comes off draws itself from then on
function unfuse(rig, node) { const S_ = rig.fskel; if (S_) node.traverse(o => { if (!o.fz) return; const i = S_.bones.indexOf(o); if (i >= 0) S_.bones[i] = null; o.layers.set(0); o.fz = 0; }); }
{ const base = Unit.prototype.sever; Unit.prototype.sever = function (names, v, o) { for (const b of names) unfuse(this.rig, this.rig.n[b]); return base.call(this, names, v, o); }; }
{ const base = Unit.prototype.dispose; Unit.prototype.dispose = function () { base.call(this); this.rig.fskel?.dispose(); }; }

// (the materials are kept: let the last user of a shader go and the browser has to build it again)
// every shader the fight will need, drawn once behind the loading screen: whole machines, loose limbs, torn plate, meat, and all of their shadows
// it happens in the menu, a little at a time, and the driver builds them in the background. Press Drop in early and whatever is left is done there
let warmS = null, warmed = false; const warmT = () => composer.renderTarget1 || composer.writeBuffer;
function warmOpen() {
  for (const q of cullers) tint(q); const g = new THREE.Group(), K = fuseRig(buildKaiju(KAIJU.mawler)), M = aged(CHASSIS.warden), add = m => { const o = new THREE.Mesh(sph(1, 6, 4), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); }; for (const r of [K, M]) r.root.position.set(0, -400, 0), g.add(r.root);
  add(paint(0x888888, { panel: 3, metal: .35 })); add(hornMat(0x6e5a3c, 0xcdbf9c)); add(meatMat()); g.add(barrier(CHASSIS.vanguard)); const st = stump(3); g.add(st); g.visible = false; scene.add(g); tidyMats(scene); return warmS = { g, K, M, q: null, step: 0 };
}
const nulls = o => { const u = o.material?.uniforms; return !!u && Object.values(u).some(q => q.value === null); };
function warmList(s) { const L = [], see = new Set(), take = (root, sc, cam) => root.traverse(o => { if (!o.material || !(o.isMesh || o.isPoints || o.isSprite) || Array.isArray(o.material)) return; const u = o.material.uniforms; if (u?.fc && !u.fc.value) u.fc.value = scene.fog?.color || new THREE.Color(); if (nulls(o)) return; const k = o.material.uuid + kindOf(o); if (!see.has(k)) see.add(k), L.push([o, sc, cam]); }); take(scene, scene, camera); take(cockScene, cockScene, cockCam); return L; }
function warmSome(s, n) { const was = renderer.getRenderTarget(), on = s.g.visible; renderer.setRenderTarget(warmT()); s.g.visible = true; for (; n > 0 && s.q.length; n--) { const [o, sc, cam] = s.q.shift(), v = o.visible; o.visible = true; try { renderer.compile(o, cam, sc); } catch (e) { } o.visible = v; } s.g.visible = on; renderer.setRenderTarget(was); }
const warmReady = () => renderer.info.programs.every(p => p.isReady());
function warmDraw(s) {   // once round for real, off screen: shadows, loose limbs and buffers included
  const all = [], hid = [], rs = composer.renderToScreen, cv = composer.cock.enabled, { K, M, g } = s, c = G.player?.pos || V(); g.visible = true; for (const r of [K, M]) r.root.position.set(c.x, -400, c.z); tidyMats(scene); scene.traverse(o => { if (o.isMesh && !o.visible && !cullers.some(q => q.m === o || q.d === o) && !nulls(o)) hid.push(o); if (o.isInstancedMesh && !o.count && !nulls(o)) all.push(o); });
  const go = () => { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; composer.render(.016); }; try { composer.renderToScreen = false; composer.cock.enabled = true; for (const o of hid) o.visible = true; for (const o of all) o.count = 1; go(); for (const r of [K, M]) unfuse(r, r.root); go(); } catch (e) { console.warn('warm-up', e); } finally { for (const o of all) o.count = 0; for (const o of hid) o.visible = false; composer.renderToScreen = rs; composer.cock.enabled = cv; }
  scene.remove(g); for (const r of [K, M]) { r.root.traverse(o => o.geometry?.dispose()); r.fskel?.dispose(); warmUp.keep.push(r.mats, r.fused.map(m => m.customDepthMaterial)); } G.camCut = true; warmS = null; warmed = true;
}
function warmUp() { const s = warmS || warmOpen(); s.q ||= warmList(s); warmSome(s, 1e4); warmDraw(s); }
// one small step; returns false when there is nothing left to do
function warmStep() {
  if (warmed) return false; if (!bodies.mawler) return true; const s = warmS || warmOpen(); if (!s.step) { s.step = 1; return true; } if (!s.q) { s.q = warmList(s); return true; } if (s.q.length) { warmSome(s, 4); return true; }
  if (s.n !== undefined && (warmReady() || ++s.n > 600)) { warmDraw(s); return false; } s.n ||= 0; return true;
}
warmUp.keep = [];
