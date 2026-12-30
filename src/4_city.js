// ============================================================ CITY: every building is a grid of destructible chunks
const CS = 8, N = 108, NY = 22, HALF = N * CS / 2, SHORE = -HALF - 14;
const MAPS = {
  harbour: { name: 'Port Halcyon', blurb: 'Neon harbour district. Night, heavy storm.', seed: 11, night: 1, wet: 1, rain: 1, lit: .3, tall: 1, signs: 1, styles: [0, 1, 1, 2, 4], tint: [.8, .88, 1], mist: .62, rays: .22, grade: [[.95, 1, 1.08], [1.05, 1, .94], .16, 1.1], fog: 0x18222e, fd: .00155, sunC: 0x9fb8e8, sunI: 1.5, sunD: [-.45, .62, .5], hemi: [0x5a7498, 0x20242c, 1.5], top: 0x0a1018, hor: 0x33475a, env: .55, exp: 1.25, dust: [.15, .17, .2], storm: true },
  meridian: { name: 'Meridian Financial', blurb: 'Glass towers at sundown. Clear skies.', seed: 77, night: .35, wet: 0, rain: 0, lit: .22, tall: 1.45, signs: .3, styles: [0, 0, 4, 4, 1], tint: [1, .97, .92], mist: .34, rays: .85, grade: [[.86, .97, 1.16], [1.08, 1, .9], .4, 1.12], fog: 0xb98f78, fd: .0007, sunC: 0xffb478, sunI: 6.4, sunD: [.55, .36, .52], hemi: [0x7f9fdc, 0x5a4a48, 1.5], top: 0x2a4f92, hor: 0xe8a070, env: .95, exp: .92, dust: [.62, .5, .4] },
  vostra: { name: 'Old Vostra', blurb: 'Brick and smokestacks under falling ash.', seed: 205, night: .12, wet: .35, rain: 0, ash: 1, lit: .12, tall: .62, signs: .15, styles: [2, 2, 3, 1, 2], tint: [1, .93, .88], mist: .7, rays: .75, grade: [[.92, .98, 1.1], [1.07, 1.01, .92], .46, 1.05], fog: 0x8f8a86, fd: .0016, sunC: 0xffd9a8, sunI: 4.2, sunD: [-.62, .4, .5], hemi: [0x9fb0c8, 0x5a5450, 1.15], top: 0x59636f, hor: 0xc2ab94, env: .7, exp: .98, dust: [.55, .53, .5] }
};
const groundH = (x, z) => z > SHORE ? 0 : Math.max(-20, (z - SHORE) * .3 - 5);
const streetC = k => (13 * k + 2 - N / 2) * CS;       // centre line of street k (0..8)

const cityU = { uBlocks: { value: null }, uLit: { value: .4 } };
const FACADE_V = `attribute vec3 aCell;attribute vec4 aInfo;attribute float aDmg;varying vec3 vP,vN,vView;flat varying vec4 vI;varying float vDm;varying vec3 vL;`;
const FACADE_F = `varying vec3 vP,vN,vView;flat varying vec4 vI;varying float vDm;varying vec3 vL;uniform float uLit;
vec3 fEm;float fRo,fMe;vec2 fBump;
vec3 roomCol(vec2 uv,vec2 sz,float dep,vec3 d,float h,out float lum){
 vec3 o=vec3(uv*sz,0.);vec3 t3=vec3(((d.x>0.?sz.x:0.)-o.x)/d.x,((d.y>0.?sz.y:0.)-o.y)/d.y,dep/max(d.z,.02));float t=min(min(t3.x,t3.y),t3.z);vec3 q=o+d*t;
 vec3 wall=mix(vec3(.75,.7,.62),vec3(.5,.6,.68),h);wall=mix(wall,vec3(.7,.45,.35),step(.86,fract(h*7.)));vec3 c;
 if(t==t3.y)c=d.y>0.?vec3(.95)+step(.62,fract(q.x*.5))*1.5:vec3(.32,.27,.23);else if(t==t3.z){c=wall*.85;c*=1.-.75*step(q.y,1.1+h)*step(.35,fract(q.x*.45+h));}else c=wall*.6;
 lum=1.-.55*q.z/dep;return c;}
`;
const FACADE_COLOR = `
{ vec3 n=vN;float mk=floor(vI.z+.5),fi;vec2 uv;vec3 tx;
 if(abs(n.x)>.5){fi=n.x>0.?0.:1.;uv=vec2(vP.z,vP.y);tx=vec3(0,0,1);}else if(abs(n.y)>.5){fi=n.y>0.?2.:3.;uv=vP.xz;tx=vec3(1,0,0);}else{fi=n.z>0.?4.:5.;uv=vec2(vP.x,vP.y);tx=vec3(1,0,0);}
 bool ext=mod(floor(mk/exp2(fi)),2.)>.5,sol=mk>63.5;float sd=vI.x,st=vI.y;fEm=vec3(0);fRo=.88;fMe=0.;fBump=vec2(0);vec3 col;
 vec2 fw2=fwidth(uv);float fw=max(fw2.x,fw2.y);
 float grime=fbm2(uv*.13+sd*31.),fine=vn2(uv*3.1);
 vec3 base;float hs=fract(sd*13.7);
 if(st<.5)base=mix(vec3(.10,.13,.16),vec3(.2,.22,.24),hs);
 else if(st<1.5)base=mix(vec3(.46,.44,.41),vec3(.3,.31,.33),hs);
 else if(st<2.5)base=mix(vec3(.36,.17,.12),vec3(.5,.38,.27),hs);
 else if(st<3.5)base=mix(vec3(.24,.3,.32),vec3(.42,.3,.22),hs);
 else base=mix(vec3(.62,.6,.56),vec3(.2,.21,.24),step(.5,hs));
 base*=uTint;
 if(abs(n.y)>.5){
  if(ext){col=mix(vec3(.2,.2,.21),vec3(.34,.32,.3),hs)*(.6+.6*grime)*(.85+.3*fine);vec2 g=abs(fract(uv/4.)-.5);col*=1.-.35*smoothstep(.04+fw*.3,0.,.5-max(g.x,g.y))*(1.-smoothstep(.3,1.,fw));fRo=mix(.9,.25,uWet*smoothstep(.45,.6,grime));}
  else{col=vec3(.3,.29,.27)*(.5+.7*fbm2(uv*.7+sd))*(.8+.4*fine);vec2 g=abs(fract(uv)-.5);col=mix(col,vec3(.18,.09,.06),.5*step(.46,max(g.x,g.y))*step(.45,vn2(uv*.6)));}
 if(sol&&!ext&&n.y<-.5){vec2 lg=abs(fract(uv/vec2(4.,2.667))-.5);float on=step(.45,h21(floor(uv/vec2(4.,2.667))+sd*50.))*step(.25,fract(sin(floor(uTime*7.)+sd*90.)*43.7));fEm+=vec3(1.,.93,.8)*step(lg.x,.3)*step(lg.y,.07)*on*mix(.5,2.2,uNight);}
 }else if(!ext&&sol){col=mix(vec3(.52,.49,.44),base*1.2,.35)*(.55+.6*fine)*(.7+.5*grime);float rb=step(.5,fract(uv.x*1.7))*step(.86,vn2(uv*1.3+sd*9.));col=mix(col,vec3(.17,.08,.05),rb);fRo=.95;
 }else if(!ext){ // torn-open interior: slabs, columns, wrecked rooms
  float fl=fract(uv.y/4.)*4.,id=floor(uv.y/4.);float slab=1.-step(.55,fl)*step(fl,3.75);float colm=step(abs(fract(uv.x/4.)-.5),.07);
  vec3 d=normalize(vec3(dot(vView,tx),vView.y,max(-dot(vView,n),.05)));vec2 ruv=vec2(fract(uv.x/8.),fract(uv.y/4.));float lum;float hh=h21(vec2(floor(uv.x/8.)+fi*7.,id+sd*91.));
  vec3 rc=roomCol(ruv,vec2(8.,4.),6.5,d,hh,lum);col=rc*lum*.22*(.5+.8*fbm2(uv*.9));
  float rag=vn2(vec2(uv.x*1.3,id*7.+sd))*.7;slab=1.-step(.3+rag*.5,fl)*step(fl,3.8-rag*.4);
  vec3 cc=vec3(.42,.4,.37)*(.55+.7*fine);col=mix(col,cc,max(slab,colm));fRo=.95;
  float em=smoothstep(.66,.8,fbm2(uv*.45+sd*7.))*(1.-slab);fEm+=vec3(1.8,.45,.08)*em*(.6+.4*sin(uTime*7.+uv.x*3.+uv.y))*.9;
  fEm+=vec3(1.,.9,.7)*step(.93,hh)*step(.4,fract(sin(floor(uTime*9.)+hh*99.)*43.))*.35*(1.-slab)*uNight;
 }else{
  vec2 ws;vec4 fr; // window module size, frame l/r/b/t (metres)
  if(st<.5){ws=vec2(2.,4.);fr=vec4(.07,.07,.9,.08);}else if(st<1.5){ws=vec2(4.,4.);fr=vec4(.35,.35,1.2,.55);}else if(st<2.5){ws=vec2(3.2,4.);fr=vec4(.85,.85,1.05,.7);}else if(st<3.5){ws=vec2(8.,8.);fr=vec4(1.2,1.2,4.8,1.);}else{ws=vec2(2.667,4.);fr=vec4(.5,.5,.5,.35);}
  bool shop=uv.y<5.&&st!=3.;if(shop){ws=vec2(4.,5.);fr=vec4(.18,.18,.5,1.5);}
  vec2 c=uv/ws,id=floor(c),f=fract(c)*ws;float hw=h21(id+vec2(sd*317.+fi*19.,sd*77.)),hr=h21(vec2(floor(id.x/3.),id.y)+vec2(sd*517.+fi*23.,3.));
  vec2 lo=smoothstep(fr.xz-fw*.6,fr.xz+fw*.6,f),hi=smoothstep(ws-fr.yw+fw*.6,ws-fr.yw-fw*.6,f);float win=lo.x*lo.y*hi.x*hi.y;
  float lod=smoothstep(.35,1.6,fw);float avg=(ws.x-fr.x-fr.y)*(ws.y-fr.z-fr.w)/(ws.x*ws.y);win=mix(win,avg,lod);
  // walls
  vec3 wc=base*(.72+.5*grime);
  if(st>1.5&&st<2.5){vec2 b=uv*vec2(1.6,4.);b.x+=.5*mod(floor(b.y),2.);vec2 bf=abs(fract(b)-.5);float m=smoothstep(.44,.5,max(bf.x,bf.y));wc*=mix(mix(.8+.4*h21(floor(b)),.62,m),.85,smoothstep(.1,.4,fw));wc=mix(wc,vec3(.5,.47,.42)*uTint,step(3.55,f.y)*step(.6,hs)*(1.-lod));}
  else if(st>2.5&&st<3.5){float r=sin(uv.x*9.);wc*=.85+.2*r*(1.-smoothstep(.1,.35,fw));wc=mix(wc,vec3(.28,.12,.06),smoothstep(.5,.75,fbm2(uv*vec2(.5,.12)+sd*9.)));fRo=.6;fMe=.35;}
  else if(st<.5){fRo=.35;fMe=.6;}
  else{vec2 pj=abs(fract(uv/vec2(4.,4.))-.5);wc*=1.-.3*smoothstep(.485-fw*.2,.5,max(pj.x,pj.y))*(1.-lod);}
  wc*=1.-.45*smoothstep(.45,.85,vn2(vec2(uv.x*.9,uv.y*.05+sd*5.)))*(1.-smoothstep(0.,30.,fw*20.)*.3); // rain streaks
  // recessed frame shading
  float edge=(1.-lod)*win;vec2 dl=f-fr.xz,dh=ws-fr.yw-f;fBump=(smoothstep(.22,0.,dl)-smoothstep(.22,0.,dh))*edge;
  // glass and the room behind it
  vec3 d=normalize(vec3(dot(vView,tx),vView.y,max(-dot(vView,n),.05)));float lum;vec3 rc=roomCol(fract(c),ws,shop?7.:5.,d,hr,lum);rc=mix(rc,vec3(.42),lod);
  float litv=step(1.-uLit*vI.w*(shop?1.7:1.),mix(hr,hw,.35));litv=mix(litv,uLit*.8,smoothstep(1.2,3.,fw));
  float flick=1.-step(.985,hw)*step(.5,fract(uTime*(1.+hw*3.)));vec3 lc=mix(vec3(1.,.72,.42),vec3(.72,.88,1.),step(.62,fract(hr*9.)));if(shop)lc=mix(lc,.5+.5*cos(6.28*(vec3(0.,.33,.67)+hr*3.)),.55);
  float blind=step(fract(c).y,1.-.55*step(.6,fract(hw*17.)))*.75+.25;
  vec3 gc=mix(vec3(.02,.028,.035),rc*.09,.7);if(st<.5)gc=mix(gc,mix(vec3(.02,.07,.09),vec3(.06,.05,.03),hs),.55);
  // breakage
  float br=smoothstep(.12,.75,vDm);float smashed=step(hw,br*1.3);vec2 sh=f-ws*.5;float jag=step(.35+.4*vn2(vec2(atan(sh.y,sh.x)*3.,hw*50.)),length(sh/ws)*1.4);
  float hole=smashed*(1.-jag*.8)*(1.-lod*.5);gc=mix(gc,vec3(.006),hole);
  col=mix(wc,gc,win);fRo=mix(fRo,mix(st<.5?.06:.12,.95,hole),win);fMe=mix(fMe,st<.5?.55*(1.-hole):.0,win);
  fEm+=win*(1.-hole)*litv*flick*blind*rc*lum*lc*mix(.12,1.15,uNight)*(shop?1.5:1.);
  if(st>3.5){float fin=smoothstep(.12+fw,.12,min(f.x,ws.x-f.x));col=mix(col,base*1.1,fin*(1.-lod));}
  float cr=abs(fbm2(uv*.55+sd*3.)-.5);col=mix(col,vec3(.03),smoothstep(.03*br,0.,cr)*step(.05,vDm)*(1.-win*.5));
  if(shop){float aw=step(3.5,uv.y)*step(uv.y,4.4);vec3 ac=.5+.5*cos(6.28*(vec3(0.,.3,.6)+hr*5.+sd));col=mix(col,ac*.35*(.6+.4*step(.5,fract(uv.x))),aw*step(.35,hr));fEm+=ac*aw*step(.72,hr)*uNight*1.6;}
 }
 col=mix(col,vec3(.025,.022,.02),smoothstep(.5,1.,fbm2(uv*.22+sd*11.)+vDm*.75-.1)*smoothstep(.08,.5,vDm));
 col*=mix(.55,1.,smoothstep(0.,22.,vP.y));
 fEm+=col*vec3(1.,.62,.3)*exp(-vP.y/9.)*uNight*1.1*step(abs(n.y),.5);
 col*=mix(1.,.62,uWet);if(uWet>.5&&abs(n.y)<.5)fRo*=.7;
 diffuseColor.rgb=col;}
`;
function facadeMat() {
  return patchMat(new THREE.MeshStandardMaterial({ roughness: 1 }), 'facade', {
    vHead: FACADE_V, vMain: `vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*sc;vP=aCell+vL;vN=normal;vI=aInfo;vDm=aDmg;vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);vec3 vw=wp.xyz-cameraPosition;mat3 rm=mat3(instanceMatrix[0].xyz/max(sc.x,1e-4),instanceMatrix[1].xyz/max(sc.y,1e-4),instanceMatrix[2].xyz/max(sc.z,1e-4));vView=vw*rm;`,
    fHead: FACADE_F, color: FACADE_COLOR, rough: 'roughnessFactor=fRo;', metal: 'metalnessFactor=fMe;',
    normal: `{vec3 tn=normalize(dFdx(vViewPosition)),ub=normalize((viewMatrix*vec4(0,1,0,0)).xyz);vec3 si=normalize(cross(ub,normal)+1e-4);if(abs(vN.y)<.5)normal=normalize(normal-si*fBump.x*.7-ub*fBump.y*.7);}`,
    emissive: 'totalEmissiveRadiance+=fEm;'
  }, cityU);
}
const FAC = facadeMat();
// vertex colours above 1 glow
const vcMat = patchMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .2 }), 'vc', { color: 'vec3 vcE=max(vColor.rgb-1.,0.);diffuseColor.rgb=min(diffuseColor.rgb,vec3(1.));', emissive: 'totalEmissiveRadiance+=vcE*mix(.35,1.,uNight);' });
function colGeo(g, r, gg, b) { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = gg; a[i * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (a, b, h, x = 0, y = 0, z = 0, s = 10) => new THREE.CylinderGeometry(a, b, h, s).translate(x, y, z);

const city = { root: null };
let grid = null;
const gi = (x, y, z) => x + N * (z + N * y);
const toCell = v => Math.floor((v + HALF) / CS);
const chunkAt = (x, y, z) => { const i = toCell(x), k = toCell(z), j = Math.floor(y / CS); return i < 0 || k < 0 || j < 0 || i >= N || k >= N || j >= NY ? -1 : grid[gi(i, j, k)]; };
const NB = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

function signAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), names = ['NOVA', 'RAMEN 24', 'HALCYON', 'ORBIT', 'PULSE', 'KESTREL', 'HOTEL', 'ZENITH', 'ARCADE', 'BATHS', 'VOLTA', 'NOODLE', 'DOG DAYS', 'KARAOKE', 'ONYX', 'PHARMA+'], r = rng(9);
  names.forEach((n, i) => {
    const ox = (i % 4) * 256, oy = (i >> 2) * 256, h = (i * 47) % 360; x.save(); x.beginPath(); x.rect(ox, oy, 256, 256); x.clip(); x.fillStyle = `hsl(${h},60%,5%)`; x.fillRect(ox, oy, 256, 256); x.strokeStyle = `hsl(${h},95%,58%)`; x.lineWidth = 9; x.strokeRect(ox + 12, oy + 12, 232, 232);
    x.translate(ox + 128, oy + 128); x.fillStyle = `hsl(${(h + 150 * (i % 3)) % 360},95%,68%)`; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 90; x.font = `900 ${s}px Impact, sans-serif`; s = Math.min(100, s * 200 / x.measureText(n).width); x.font = `900 ${s}px Impact, sans-serif`; x.fillText(n, 0, -10);
    x.fillStyle = `hsl(${h},95%,58%)`; for (let k = 0; k < 9; k++) x.fillRect(-90 + k * 20, 62, 12, 6 + r() * 26); x.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function buildCity(map) {
  if (city.root) { scene.remove(city.root); city.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); }); }
  const R = rng(map.seed), root = city.root = new THREE.Group(); scene.add(root); grid = new Int32Array(N * NY * N).fill(-1);
  city.map = map; city.b = []; city.dirty = new Set(); city.falling = []; city.loose = []; city.budget = 0; cityU.uLit.value = map.lit;
  const cx = [], cy = [], cz = [], cb = [], parks = new Uint8Array(64 * 4);
  const add = (x0, z0, w, d, h, style, inside) => {
    if (w < 2 || d < 2) return; h = clamp(Math.round(h), 1, NY - 1); const id = city.b.length, b = { id, x0, z0, w, d, h, style, seed: R(), lit: .5 + R(), orig: new Int32Array(NY), lv: new Int32Array(NY), sx: new Float64Array(NY), sz: new Float64Array(NY), ox: new Float64Array(NY), oz: new Float64Array(NY), alive: 0, total: 0, first: cx.length, down: false }; city.b.push(b);
    for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { if (inside && !inside(x, y, z)) continue; const X = x0 + x, Z = z0 + z; if (grid[gi(X, y, Z)] >= 0) continue; grid[gi(X, y, Z)] = cx.length; cx.push(X); cy.push(y); cz.push(Z); cb.push(id); b.orig[y]++; b.sx[y] += X; b.sz[y] += Z; b.total++; }
    for (let y = 0; y < NY; y++) { b.lv[y] = b.orig[y]; b.ox[y] = b.sx[y]; b.oz[y] = b.sz[y]; } b.alive = b.total; b.last = cx.length;
  };
  for (let bj = 0; bj < 8; bj++) for (let bi = 0; bi < 8; bi++) {
    const x0 = 4 + 13 * bi, z0 = 4 + 13 * bj, dc = Math.hypot(bi - 3.5, bj - 3) / 5, hb = lerp(15, 5, clamp(dc, 0, 1)) * map.tall, r = R(), st = () => map.styles[R() * map.styles.length | 0], hh = (k = 1) => hb * k * (.6 + R() * .75);
    if (r < .09 || (bi === 3 && bj === 7) || (bi === 4 && bj === 3)) { parks[(bj * 8 + bi) * 4] = 255; if (bi === 4 && bj === 3) add(x0 + 3, z0 + 3, 3, 3, 11 * map.tall, 1, (x, y, z) => y < 3 || (y < 8 ? (x === 1 || z === 1) : x === 1 && z === 1)); continue; }
    if (r < .34 && hb > 7) { const h = hh(1.35), s1 = h * .55, s2 = h * .82; add(x0, z0, 9, 9, h, st(), (x, y, z) => { const e = Math.min(x, z, 8 - x, 8 - z); return y < 2 ? true : y < s1 ? e >= 1 : y < s2 ? e >= 2 : e >= 3; }); }
    else if (r < .48) { const h = hh(1.2), a = st(); add(x0, z0, 9, 9, h, a, (x, y, z) => y < 2 || ((x < 4 && z < 4) || (x > 4 && z > 4 && y < h * .8)) || (y === (h * .5 | 0) && Math.abs(x - z) < 2)); }
    else if (r < .62) { const s = st(); add(x0, z0, 9, 3, hh(.7), s); add(x0, z0 + 3, 3, 6, hh(.6), s); add(x0 + 5, z0 + 5, 4, 4, hh(1), st()); }
    else if (r < .78) for (const [a, b] of [[0, 0], [5, 0], [0, 5], [5, 5]]) add(x0 + a, z0 + b, 4, 4, hh(.95), st(), R() < .4 ? (x, y, z) => y < hb * .5 || (x > 0 && z > 0) : null);
    else if (r < .9) { add(x0, z0, 4, 9, hh(1), st()); add(x0 + 5, z0, 4, 5, hh(.8), st()); add(x0 + 5, z0 + 6, 4, 3, hh(.5), st()); }
    else for (const a of [0, 3, 6]) for (const b of [0, 5]) add(x0 + a, z0 + b, 3, 4, hh(.55), st());
  }
  // chunk state
  const n = city.n = cx.length, C = city.C = { x: Int16Array.from(cx), y: Int16Array.from(cy), z: Int16Array.from(cz), b: Int16Array.from(cb), hp: new Float32Array(n), max: new Float32Array(n), ext: new Uint8Array(n), sec: new Int16Array(n), slot: new Int32Array(n).fill(-1), alive: new Uint8Array(n).fill(1) };
  city.props = new Map(); const SEC = 4, sc = N / SEC, cnt = new Int32Array(SEC * SEC);
  for (let i = 0; i < n; i++) { const b = city.b[C.b[i]]; C.hp[i] = C.max[i] = [70, 105, 85, 65, 95][b.style] * (1 + .25 * (C.y[i] < 2)); C.sec[i] = Math.min(SEC - 1, C.x[i] / sc | 0) + SEC * Math.min(SEC - 1, C.z[i] / sc | 0); cnt[C.sec[i]]++; NB.forEach((d, f) => { const x = C.x[i] + d[0], y = C.y[i] + d[1], z = C.z[i] + d[2]; const o = y < 0 ? -2 : x < 0 || z < 0 || x >= N || z >= N || y >= NY ? -1 : grid[gi(x, y, z)]; if (o === -1 || (o >= 0 && C.b[o] !== C.b[i])) C.ext[i] |= 1 << f; }); }
  city.sec = []; for (let s = 0; s < SEC * SEC; s++) city.sec.push(facadeMesh(Math.max(1, cnt[s]), root));
  for (let i = 0; i < n; i++) if (exposed(i)) showChunk(i);
  city.sec.forEach(m => m.computeBoundingSphere());
  city.fall = facadeMesh(3500, root); city.fall.count = 3500; city.fall.frustumCulled = false; city.fall.free = []; for (let i = 3499; i >= 0; i--) { city.fall.setMatrixAt(i, _m4.makeScale(0, 0, 0)); city.fall.free.push(i); }
  // block type lookup for the ground shader
  const bt = new THREE.DataTexture(parks, 8, 8); bt.needsUpdate = true; cityU.uBlocks.value = bt; city.parks = parks;
  resetFine(root); buildProps(map, R, root); buildGround(map, root); buildSkyline(map, R, root); buildTraffic(map, R, root); buildSky(map);
}
function facadeMesh(cap, root) {
  const g = new THREE.BoxGeometry(CS, CS, CS); for (const [k, s] of [['aCell', 3], ['aInfo', 4], ['aDmg', 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s));
  const m = new THREE.InstancedMesh(g, FAC, cap); m.count = 0; m.castShadow = m.receiveShadow = true; root.add(m); return m;
}
const cpos = (i, o = V()) => { const C = city.C; return o.set((C.x[i] + .5) * CS - HALF, (C.y[i] + .5) * CS, (C.z[i] + .5) * CS - HALF); };
function exposed(i) { const C = city.C; for (let f = 0; f < 6; f++) { const d = NB[f], x = C.x[i] + d[0], y = C.y[i] + d[1], z = C.z[i] + d[2]; if (y < 0) continue; if (x < 0 || z < 0 || x >= N || z >= N || y >= NY || grid[gi(x, y, z)] < 0 || fine.map.has(grid[gi(x, y, z)])) return true; } return false; }
function writeInfo(m, s, i) { const C = city.C, b = city.b[C.b[i]], a = m.geometry.attributes; a.aCell.setXYZ(s, (C.x[i] - b.x0 + .5) * CS, (C.y[i] + .5) * CS, (C.z[i] - b.z0 + .5) * CS); a.aInfo.setXYZW(s, b.seed, b.style, C.ext[i], b.lit); a.aDmg.setX(s, 1 - C.hp[i] / C.max[i]); a.aCell.needsUpdate = a.aInfo.needsUpdate = a.aDmg.needsUpdate = true; }
function showChunk(i) { const C = city.C, m = city.sec[C.sec[i]]; if (C.slot[i] >= 0 || fine.map.has(i)) return; const s = C.slot[i] = m.count++; m.setMatrixAt(s, _m4.makeTranslation(cpos(i, _p))); m.instanceMatrix.needsUpdate = true; writeInfo(m, s, i); }
function hideChunk(i) { const C = city.C, m = city.sec[C.sec[i]]; if (C.slot[i] < 0) return; m.setMatrixAt(C.slot[i], _m4.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; C.slot[i] = -1; }

// ---- rooftop kit, parapets, neon signs, torn slabs: all pinned to a chunk and lost with it
const propKinds = {};
function buildProps(map, R, root) {
  const mk = (name, geo, cap, mat = vcMat) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); propKinds[name] = m; };
  const G1 = (...a) => mergeGeometries(a);
  mk('ac', G1(colGeo(box(3, 1.6, 2, -1.6, .8, 0), .5, .5, .5), colGeo(cyl(.7, .7, .3, -2.2, 1.75, 0), .12, .12, .13), colGeo(cyl(.7, .7, .3, -.9, 1.75, 0), .12, .12, .13), colGeo(box(2, 2.4, 2.4, 2, 1.2, 1), .42, .42, .4), colGeo(box(.5, .5, 6, .4, .35, 0), .3, .3, .32), colGeo(box(1.4, 1, 1.4, 1.8, .5, -2.2), .36, .37, .4)), 2600);
  mk('tank', G1(colGeo(cyl(2.1, 2.1, 4, 0, 5, 0, 14), .34, .22, .15), colGeo(new THREE.ConeGeometry(2.4, 1.4, 14).translate(0, 7.6, 0), .2, .17, .15), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => colGeo(box(.25, 3, .25, a * 1.4, 1.5, b * 1.4), .15, .15, .16))), 260);
  mk('mast', G1(colGeo(cyl(.12, .4, 20, 0, 10, 0, 6), .5, .5, .52), colGeo(box(3, .15, .15, 0, 9, 0), .4, .4, .4), colGeo(box(2, .15, .15, 0, 13, 0), .4, .4, .4), colGeo(cyl(.9, .9, .3, .8, 6, 0, 12).rotateX(0), .7, .7, .7), colGeo(new THREE.SphereGeometry(.5, 8, 6).translate(0, 20, 0), 9, .6, .4), colGeo(new THREE.SphereGeometry(.35, 8, 6).translate(0, 11, .3), 7, .5, .3)), 220);
  mk('para', G1(colGeo(box(CS, 1.3, .45, 0, .65, -CS / 2 + .22), .36, .35, .34), colGeo(box(CS, .2, .8, 0, 1.3, -CS / 2 + .15), .45, .44, .42)), 9000);
  const jg = [], r = rng(3); for (const y of [-4, 0]) for (let i = 0; i < 6; i++) jg.push(colGeo(shardGeo(20 + i + y, 1.6, .5, rnd(1, 3)).translate(-3.4 + i * 1.35, y + .3, .5), .4, .38, .35)); for (let i = 0; i < 12; i++) jg.push(colGeo(new THREE.CylinderGeometry(.045, .045, 1.6 + r() * 2.4, 4).rotateX(1.57 + (r() - .5) * .9).rotateY((r() - .5) * .8).translate((r() - .5) * 7.4, (i % 2 ? -3.7 : .3), 1.6), .2, .1, .07));
  mk('jag', mergeGeometries(jg), 2600); propKinds.jag.ring = 0;
  const rb = [], rr = rng(44); for (let i = 0; i < 15; i++) { const a = rr() * 6.28, d = Math.sqrt(rr()) * 5.2, s = 1 + rr() * 1.6, h = (1 - d / 6) * 2.6, g = .24 + rr() * .2; rb.push(colGeo(shardGeo(60 + i, s * 1.5, s * (.35 + rr() * .7), s * 1.3).rotateX((rr() - .5) * 1.2).rotateZ((rr() - .5) * 1.2).translate(Math.cos(a) * d, h * rr() + .5, Math.sin(a) * d), g, g * .96, g * .9)); } for (let i = 0; i < 9; i++) rb.push(colGeo(new THREE.CylinderGeometry(.06, .06, 3 + rr() * 3, 4).rotateX((rr() - .5) * 2.4).rotateZ((rr() - .5) * 2.4).translate((rr() - .5) * 8, 2, (rr() - .5) * 8), .2, .1, .07));
  mk('rubble', mergeGeometries(rb), 2600); propKinds.rubble.ring = 0; propKinds.rubble.setColorAt(0, new THREE.Color(1, 1, 1)); 
  const sg = box(1, 1, .06); sg.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(900), 1));
  mk('sign', sg, 900, new THREE.ShaderMaterial({ uniforms: { m: { value: city.atlas ||= signAtlas() }, uNight: U.uNight, uTime: U.uTime, fd: { value: map.fd }, fc: { value: new THREE.Color(map.fog) } }, vertexShader: `attribute float aS;varying vec2 u;varying float s,d;void main(){u=uv;s=aS;vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-mv.z;gl_Position=projectionMatrix*mv;}`, fragmentShader: `uniform sampler2D m;uniform float uNight,uTime,fd;uniform vec3 fc;varying vec2 u;varying float s,d;void main(){vec2 c=vec2(mod(s,4.),3.-floor(s/4.));vec3 t=texture2D(m,(u*.98+.01+c)/4.).rgb;float fl=1.-.8*step(.97,fract(s*3.7+uTime*.31))*step(.5,fract(uTime*13.));t*=mix(.7,2.4,uNight)*fl;gl_FragColor=vec4(mix(fc,t,exp(-d*d*fd*fd)),1.);}` }));
  const rail = (w, d, y) => [colGeo(box(w, .08, .08, 0, y, -CS / 2 - d), .16, .16, .17), ...Array.from({ length: 7 }, (_, i) => colGeo(box(.05, 1, .05, (i / 6 - .5) * w, y - .5, -CS / 2 - d), .16, .16, .17))];
  mk('balc', G1(...[-4, 0].flatMap(y => [colGeo(box(5.4, .28, 1.7, 0, y + 1, -CS / 2 - .8), .42, .4, .37), ...rail(5.2, 1.6, y + 2.1), colGeo(box(.9, .8, .6, 1.8, y + 1.5, -CS / 2 - 1), .2, .28, .13)])), 2600);
  mk('fesc', G1(...[-4, 0].flatMap(y => [colGeo(box(6, .12, 1.8, 0, y + .8, -CS / 2 - .95), .13, .1, .09), ...rail(6, 1.8, y + 1.9), colGeo(new THREE.BoxGeometry(.9, .1, 5).rotateX(-.98).rotateY(1.57).translate(y ? 1 : -1, y + 2.8, -CS / 2 - 1.1), .13, .1, .09)])), 1300);
  mk('wac', G1(...[[-2.4, -2.4], [1.6, -2.4], [-1.2, 1.6], [2.8, 1.6]].flatMap(([a, y]) => [colGeo(box(1.1, .8, .7, a, y, -CS / 2 - .35), .46, .46, .44), colGeo(box(.8, .55, .06, a, y, -CS / 2 - .72), .1, .1, .1)]), colGeo(box(.16, CS, .16, 3.6, 0, -CS / 2 - .12), .24, .22, .2)), 2200);
  mk('band', G1(colGeo(box(CS + .9, .7, 1, 0, CS / 2 - .4, -CS / 2 - .1), .5, .48, .45), colGeo(box(CS + .5, .35, .6, 0, CS / 2 - .9, -CS / 2 - .1), .4, .38, .36)), 3600);
  const C = city.C, SIDE = [[32, 0], [16, Math.PI], [2, Math.PI / 2], [1, -Math.PI / 2]];
  for (const b of city.b) { const every_ = 3 + (b.id % 3), col = b.id % 2; for (let i = b.first; i < b.last; i++) { const y = C.y[i]; if (y < 1 || !(C.ext[i] & 51)) continue; for (const [bit, ry] of SIDE) if (C.ext[i] & bit) { cpos(i, _p); const u = ry === 0 || ry === Math.PI ? C.x[i] : C.z[i]; if (b.style === 2) { if (y % 2 === 1 && b.id % 3 === 0 && u % 3 === col) prop('fesc', i, _p, ry, 1); else if (u % 2 === col && b.id % 3 !== 0) prop('balc', i, _p, ry, 1); else if (R() < .14) prop('wac', i, _p, ry, 1); } else if (b.style === 1 && R() < .16) prop('wac', i, _p, ry, 1); if (b.style > 0 && b.style !== 3 && (y % every_ === 0 || y === 1)) prop('band', i, _p, ry, 1); } } }
  for (const b of city.b) {
    let big = false; for (let i = b.last - 1; i >= b.first; i--) {
      const x = C.x[i], y = C.y[i], z = C.z[i]; if (!(C.ext[i] & 4)) { if (y > 0 && y < 7 && map.signs) signs(i); continue; } cpos(i, _p); _p.y += CS / 2;
      if (b.style !== 3 || R() < .5) for (const [bit, ry] of [[32, 0], [16, Math.PI], [2, Math.PI / 2], [1, -Math.PI / 2]]) if (C.ext[i] & bit) prop('para', i, _p, ry, 1);
      const inner = !(C.ext[i] & 51); if (!big && (inner || R() < .3)) { big = true; prop(R() < .45 && b.h > 7 ? 'mast' : 'tank', i, _p, R() * 6, .9 + R() * .5); } else if (R() < .42) prop('ac', i, _p, (R() * 4 | 0) * Math.PI / 2, .8 + R() * .35);
      if (y > 0 && y < 7 && map.signs) signs(i);
    }
  }
  function signs(i) { for (const [bit, dx, dz, ry] of [[1, 1, 0, Math.PI / 2], [2, -1, 0, -Math.PI / 2], [16, 0, 1, 0], [32, 0, -1, Math.PI]]) if ((C.ext[i] & bit) && R() < .05 * map.signs) { cpos(i, _p); _p.x += dx * 4.3; _p.z += dz * 4.3; const s = prop('sign', i, _p, ry, 1, [4 + R() * 3.5, 3 + R() * 6, 6]); if (s >= 0) propKinds.sign.geometry.attributes.aS.setX(s, R() * 16 | 0); } }
}
function prop(kind, i, p, ry, s, sv) { const m = propKinds[kind]; let k; if (m.ring !== undefined) { k = m.ring++ % m.instanceMatrix.count; m.count = Math.max(m.count, k + 1); } else { if (m.count >= m.instanceMatrix.count) return -1; k = m.count++; } _q.setFromAxisAngle(_ax.set(0, 1, 0), ry); m.setMatrixAt(k, _m4.compose(p, _q, sv ? _s.set(...sv) : _s.setScalar(s))); m.instanceMatrix.needsUpdate = true; let l = city.props.get(i); if (!l) city.props.set(i, l = []); l.push(kind, k); return k; }
function dropProps(i) { const l = city.props.get(i); if (!l) return; for (let a = 0; a < l.length; a += 2) { const m = propKinds[l[a]]; m.setMatrixAt(l[a + 1], _m4.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; if (!['para', 'jag', 'band', 'wac'].includes(l[a]) && city.budget < 60) { cpos(i, _p); _p.y += 5; const q = _p.clone(); addDebris(q, V(rnd(-9, 9), 8, rnd(-9, 9)), 2.6, .4, 1); if (l[a] === 'sign') sparks(q, 14, [1, 2, 3], 25); } } city.props.delete(i); }

// ---- damage and structural collapse
function damageChunk(i, d, dir, pw = 1) {
  const C = city.C; if (i < 0 || !C.alive[i]) return false; C.hp[i] -= d; if (C.hp[i] <= 0) { destroyChunk(i, dir, pw); return true; }
  if (C.slot[i] >= 0) { const a = city.sec[C.sec[i]].geometry.attributes.aDmg; a.setX(C.slot[i], 1 - C.hp[i] / C.max[i]); a.needsUpdate = true; } return false;
}
function removeChunk(i) {
  const C = city.C, b = city.b[C.b[i]], y = C.y[i]; C.alive[i] = 0; grid[gi(C.x[i], y, C.z[i])] = -1; hideChunk(i); dropSplit(i, true); dropProps(i); if (Net.on && !Net.apply) Net.dead.push(i); b.alive--; b.lv[y]--; b.sx[y] -= C.x[i]; b.sz[y] -= C.z[i]; city.dirty.add(b.id); G.collateral += 1.9;
  if (!b.down && b.alive < b.total * .4) { b.down = true; G.buildings++; }
  NB.forEach((d, f) => { const x = C.x[i] + d[0], yy = y + d[1], z = C.z[i] + d[2]; if (x < 0 || z < 0 || yy < 0 || x >= N || z >= N || yy >= NY) return; const o = grid[gi(x, yy, z)]; if (o < 0) return; if (fine.map.has(o)) return; showChunk(o); if (f !== 2 && f !== 3 && C.b[o] === C.b[i] && Math.random() < .8) { cpos(o, _p); _p.x -= d[0] * 4; _p.z -= d[2] * 4; prop('jag', o, _p.clone(), Math.atan2(-d[0], -d[2]), 1); } });
}
function destroyChunk(i, dir, pw = 1) {
  cpos(i, _p); const p = _p.clone(), st = city.b[city.C.b[i]].style; removeChunk(i); wreck(p, dir, pw, st);
}
// rubble stays where it lands and piles up
function rubble(x, z, st) {
  if (groundH(x, z) < 0) return; const m = propKinds.rubble, H = addHeap(x, z, 1.25); if (H > 8.9) return; const k = m.ring++ % m.instanceMatrix.count; m.count = Math.max(m.count, k + 1); const s = rnd(.8, 1.35);
  m.setMatrixAt(k, _m4.compose(_p.set(x + rnd(-3, 3), H - 1.5, z + rnd(-3, 3)), _q.setFromEuler(new THREE.Euler(rnd(-.15, .15), rnd(6.28), rnd(-.15, .15))), _s.set(s, s * rnd(.8, 1.4), s))); if (st === 2) _c.setRGB(1.15, .62, .5); else _c.setScalar(rnd(.75, 1.15)); m.setColorAt(k, _c); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
}
const WCOL = [.3, .45, null, .3, .5];
function wreck(p, dir, pw, st) {
  if (p.y < 14 && Math.random() < .75) rubble(p.x, p.z, st);
  if (city.budget++ > 26) { if (Math.random() < .25) addDebris(p, V(rnd(-8, 8), rnd(-5, 5), rnd(-8, 8)), rnd(2, 3.5)); return; }
  const k = city.budget > 12 ? 2 : 4; for (let a = 0; a < k; a++) { const v = V(rnd(-11, 11), rnd(-2, 16), rnd(-11, 11)).multiplyScalar(.6 + pw * .3); if (dir) v.addScaledVector(dir, rnd(8, 26) * pw); addDebris({ x: p.x + rnd(-3, 3), y: p.y + rnd(-3, 3), z: p.z + rnd(-3, 3) }, v, rnd(1.1, 3.9), st === 2 ? 0x6a3a2c : WCOL[st] * rnd(.7, 1.1)); }
  dust(p, 1.5, city.budget > 12 ? 1 : 2, 3); if (st === 0 || st === 4) for (let a = 0; a < 5; a++) part(glowP, p, jit(16, 3), { life: rnd(.5, 1.3), s: .22, r: .6, g: .8, b: 1, a: .7, grav: 30, drag: .4, streak: .03 }); if (Math.random() < .12) { fire(p, 1.6); city.loose.push({ x: p.x, y: p.y, z: p.z, t: rnd(6, 16) }); } S.crash(p, .9);
}
function blast(p, r, dmg, dir = null, pw = 1) {
  const a = toCell(p.x - r), b = toCell(p.x + r), c = toCell(p.z - r), d = toCell(p.z + r), y0 = Math.max(0, Math.floor((p.y - r) / CS)), y1 = Math.min(NY - 1, Math.floor((p.y + r) / CS)); let n = 0; const o = V();
  for (let y = y0; y <= y1; y++) for (let z = Math.max(0, c); z <= Math.min(N - 1, d); z++) for (let x = Math.max(0, a); x <= Math.min(N - 1, b); x++) { const i = grid[gi(x, y, z)]; if (i < 0) continue; cpos(i, o); const q = Math.max(0, o.distanceTo(p) - 4) / r; if (q > 1) continue; const e = dmg * (1 - q * .6), dv = dir || V().subVectors(o, p).normalize(); if (e > city.C.max[i] * 2.4 && q < .3 && r > 9) { destroyChunk(i, dv, pw); n++; continue; } const c = carveBall(i, p, r, e, dv, pw); if (c < 0) { if (damageChunk(i, e, dv, pw)) n++; } else if (c) n++; } return n;
}
function settle(b) {        // what is still held up?
  const C = city.C; if (b.alive <= 0) return;
  let fail = -1; for (let y = 0; y < b.h - 1; y++) { if (!b.orig[y] || !b.orig[y + 1]) continue; if (b.lv[y] / b.orig[y] < .45 && b.lv[y + 1] > 0) { let above = 0; for (let k = y + 1; k < b.h; k++) above += b.lv[k]; if (above > b.lv[y] * 1.2) { fail = y; break; } } }
  const seen = new Uint8Array(b.last - b.first), q = []; for (let i = b.first; i < b.last; i++) if (C.alive[i] && C.y[i] === 0) { seen[i - b.first] = 1; q.push(i); }
  const flood = (q, cap) => { while (q.length) { const i = q.pop(); cap?.push(i); for (const d of NB) { const x = C.x[i] + d[0], y = C.y[i] + d[1], z = C.z[i] + d[2]; if (y < 0 || y >= NY || x < 0 || z < 0 || x >= N || z >= N) continue; const o = grid[gi(x, y, z)]; if (o < 0 || C.b[o] !== b.id || seen[o - b.first] || (!cap && fail >= 0 && y > fail)) continue; seen[o - b.first] = 1; q.push(o); } } };
  flood(q, null); for (let i = b.first; i < b.last; i++) if (C.alive[i] && !seen[i - b.first]) { seen[i - b.first] = 1; const part_ = []; flood([i], part_); dropSection(b, part_, fail); }
}
function dropSection(b, ids, fail, force) {
  if (!ids.length) return;
  const C = city.C; let y0 = 99, y1 = 0, mx = 0, mz = 0; for (const i of ids) { y0 = Math.min(y0, C.y[i]); y1 = Math.max(y1, C.y[i]); mx += C.x[i]; mz += C.z[i]; } mx /= ids.length; mz /= ids.length;
  // topple toward the side that lost its support
  const L = Math.max(0, y0 - 1); let dx = 0, dz = 0; if (b.orig[L]) { const lost = b.orig[L] - b.lv[L]; if (lost > 0) { dx = (b.ox[L] - b.sx[L]) / lost - b.ox[L] / b.orig[L]; dz = (b.oz[L] - b.sz[L]) / lost - b.oz[L] / b.orig[L]; } } let m = Math.hypot(dx, dz); let pan = m < .35; if (force) { [dx, dz, pan] = force; m = Math.hypot(dx, dz) || 1; } else if (pan) { const a = rnd(6.28); dx = Math.cos(a); dz = Math.sin(a); m = 1; } dx /= m; dz /= m; if (Net.on && !Net.apply) netSend(['d', ids.slice(0, 700), r2(dx), r2(dz), pan ? 1 : 0]);
  const h = (y1 - y0 + 1) * CS, hw = Math.min(b.w, b.d) * CS * .28; const f = { items: [], x: (mx + .5) * CS - HALF + dx * hw, y: y0 * CS, z: (mz + .5) * CS - HALF + dz * hw, ax: V(dz, 0, -dx), th: 0, om: pan ? .02 : ids.length < 14 ? .5 : .16, vy: 0, h, b, lvl: y0, pan, t: 0 };
  for (const i of ids) { const vis = exposed(i) && !fine.map.has(i), p = cpos(i, V()); removeChunkQuiet(i); let s = -1; if (vis && city.fall.free.length) { s = city.fall.free.pop(); writeInfo(city.fall, s, i); } f.items.push({ p: V(p.x - f.x, p.y - f.y, p.z - f.z), s, st: b.style }); }
  city.dirty.delete(b.id); if (!b.down && b.alive < b.total * .4) { b.down = true; G.buildings++; } G.collateral += ids.length * 1.4; city.falling.push(f);
  if (ids.length > 45) for (let k = 0; k < 1 + (ids.length > 200); k++) if (G.bits.filter(b => b.grab).length < 14) addGirder(V(f.x + rnd(-12, 12), f.y + rnd(5, 20), f.z + rnd(-12, 12)), V(rnd(-14, 14), 10, rnd(-14, 14)));
  if (ids.length > 20) { const p = V(f.x, f.y, f.z); noise(p, { f: 300, f2: 60, dur: 2.5, vol: 1, brown: true, att: .2, rev: 1 }); shakeAt(p, .3, 260); for (let k = 0; k < 8; k++) dust(p, 3, 1, 1); }
}
function removeChunkQuiet(i) { const C = city.C, b = city.b[C.b[i]], y = C.y[i]; C.alive[i] = 0; grid[gi(C.x[i], y, C.z[i])] = -1; hideChunk(i); dropSplit(i, true); dropProps(i); b.alive--; b.lv[y]--; b.sx[y] -= C.x[i]; b.sz[y] -= C.z[i]; }
function updateFalling(dt) {
  let total = 0; const w = V(), q = new THREE.Quaternion(), F = city.fall;
  for (const f of city.falling) {
    f.t += dt; f.om += dt * (f.pan ? 6 : 34) / Math.max(14, f.h) * Math.sin(f.th + .05) * 1.3; f.th += f.om * dt; f.vy += (f.pan ? 13 : f.th < .3 ? 5 : 17) * dt; f.y -= f.vy * dt; q.setFromAxisAngle(f.ax, f.th);
    while (f.lvl > 0 && f.y < f.lvl * CS - 3) { f.lvl--; const C = city.C, b = f.b; if (b.lv[f.lvl] > 0) for (let i = b.first; i < b.last; i++) if (C.alive[i] && C.y[i] === f.lvl) destroyChunk(i, null, .8); f.vy *= .8; }
    let n = 0; const sp = f.vy + f.om * f.h * .6;
    for (const it of f.items) {
      w.copy(it.p).applyQuaternion(q); w.x += f.x; w.y += f.y; w.z += f.z; let dead = w.y < footH(w.x, w.z) + 3.2; let o = -1;
      if (!dead && f.t > .15) { o = chunkAt(w.x, w.y, w.z); if (o >= 0) { damageChunk(o, 30 + sp * 3.2, _ax.set(0, -.3, 0), 1); dead = true; } }
      if (!dead) for (const u of G.units) if (!u.gone && w.y < u.pos.y + u.height * .95 && Math.hypot(w.x - u.pos.x, w.z - u.pos.z) < u.radius + 5) { dead = true; if (!u.dead && !u.remote) hurtUnit(u, Math.random() < .5 ? 'ct' : pick(['la', 'ra']), 9, w.clone(), null, null, 'rubble'); if (u === G.player) addTrauma(.12); break; }
      if (dead) { if (it.s >= 0 && Math.random() < .34) addHunk(F, it.s, w, q, V(rnd(-7, 7) + f.ax.z * -sp * .3 * -1, rnd(0, 7), rnd(-7, 7) - f.ax.x * sp * .3)); if (it.s >= 0) { F.setMatrixAt(it.s, _m4.makeScale(0, 0, 0)); F.free.push(it.s); } const p = w.clone(); if (city.budget < 40) { wreck(p, null, 1.2, it.st); if (w.y < 9) { dust(p, 4, 1, 5); if (Math.random() < .5) rubble(p.x, p.z, it.st); if (Math.random() < .2) decal(p.x, p.z, rnd(14, 26), true); crushStreet(p, 7); } } if (city.budget < 6) shakeAt(p, .16, 230); continue; }
      if (it.s >= 0) F.setMatrixAt(it.s, _m4.compose(w, q, _s.setScalar(1))); f.items[n++] = it;
    }
    f.items.length = n; total += n;
    if (n > 24) { const big = Math.min(3, n / 90), y = Math.max(2, f.y); if (Math.random() < dt * 16 * big) { const a = rnd(6.28), c = rnd(.8, 1.15); part(smokeP, { x: f.x + Math.cos(a) * 14, y: rnd(2, Math.min(60, y + 14)), z: f.z + Math.sin(a) * 14 }, V(Math.cos(a) * rnd(10, 26), rnd(1, 7), Math.sin(a) * rnd(10, 26)), { life: rnd(5, 9), s: rnd(8, 13), grow: 4.5, a: .75, r: dustCol[0] * c, g: dustCol[1] * c, b: dustCol[2] * c, drag: .55, fin: .08 }); } }
  }
  city.falling = city.falling.filter(f => f.items.length); if (total) F.instanceMatrix.needsUpdate = true; city.nFall = total; loopSet('quake', Math.min(1.6, total / 90));
}
function updateCity(dt) {
  city.budget = 0; loopSet('rain', city.map.rain && G.state === 'play' ? .045 + (typeof breach !== 'undefined' ? breach.v * .1 : 0) : 0); let k = 0; for (const id of city.dirty) { if (k++ > 5) break; city.dirty.delete(id); settle(city.b[id]); }
  updateFalling(dt); updateFine(dt); updateBits(dt); for (const f of city.loose) { f.t -= dt; if (Math.random() < dt * 9) fire(f, 1.3); if (Math.random() < dt * 2.2) smoke(f, 1.6, .08, 7); } city.loose = city.loose.filter(f => f.t > 0).slice(-14); updateTraffic(dt); updateSky(dt);
}
function rayCity(o, d, max = 1200, step = 2.5) { let x = o.x, y = o.y, z = o.z; for (let t = 0; t < max; t += step) { const i = solidAt(x, y, z); if (i >= 0) return { t: Math.max(0, t - step * .5), i }; if (y < footH(x, z)) return { t, i: -1 }; if (y > NY * CS && d.y >= 0) return null; x += d.x * step; y += d.y * step; z += d.z * step; } return null; }
const lineClear = (a, b) => { const d = V().subVectors(b, a), L = d.length(); d.divideScalar(L); const h = rayCity(a, d, L - 14, 5); return !h; };

// ---- streets
function buildGround(map, root) {
  const g = new THREE.PlaneGeometry(4200, 2400).rotateX(-Math.PI / 2).translate(0, 0, SHORE + 1200), m = patchMat(new THREE.MeshStandardMaterial({ roughness: .9 }), 'ground', {
    vHead: 'varying vec3 vW;', vMain: 'vW=(modelMatrix*vec4(position,1.)).xyz;', fHead: `varying vec3 vW;uniform sampler2D uBlocks;vec3 gEm;float gRo;vec2 gRip;
    float lampRow(vec2 p,vec2 s){vec2 q=vec2(mod(p.x,26.)-13.,min(abs(s.y-2.),abs(s.y-30.)));return exp(-dot(q,q)/46.);}`,
    color: `{vec2 p=vW.xz+${HALF.toFixed(1)};vec2 c=p/8.;vec2 m=mod(c,13.)*8.;vec2 bl=floor(c/13.);float fw=max(fwidth(p.x),fwidth(p.y));float far=smoothstep(.3,1.2,fw);
    bool sx=m.x<32.,sz=m.y<32.;float n=fbm2(vW.xz*.07),f=vn2(vW.xz*1.7);vec3 col;vec2 r=abs(m-16.);gEm=vec3(0);gRo=.9;
    vec3 asp=vec3(.075,.077,.082)*(.7+.6*n)*(.85+.3*f);asp=mix(asp,vec3(.045),step(.62,vn2(floor(vW.xz/vec2(9.,14.))*7.1))*.5);float cr=abs(fbm2(vW.xz*.16)-.5);asp*=1.-.5*smoothstep(.012,0.,cr)*(1.-far);
    vec3 pave=vec3(.27,.265,.26)*(.65+.6*n);vec2 pg=abs(fract(vW.xz/2.)-.5);pave*=1.-.28*smoothstep(.46,.5,max(pg.x,pg.y))*(1.-far);
    bool rx=sx&&r.x<12.,rz=sz&&r.y<12.;float paint=0.;
    if(rx||rz){col=asp;if(rx&&!rz){float o=r.x,al=m.y;paint=max(step(o,.45)*step(.15,o),step(abs(o-6.),.12)*step(.5,fract(al/9.)));if(al<38.)paint=max(paint*0.,step(33.,al)*step(.5,fract(m.x/1.6)));if(al>99.)paint=max(paint*0.,step(al,103.)*step(.5,fract(m.x/1.6)));if(abs(o-6.5)<.12&&al>99.)paint=0.;}
     else if(rz&&!rx){float o=r.y,al=m.x;paint=max(step(o,.45)*step(.15,o),step(abs(o-6.),.12)*step(.5,fract(al/9.)));if(al<38.)paint=step(33.,al)*step(.5,fract(m.y/1.6));if(al>99.)paint=step(al,103.)*step(.5,fract(m.y/1.6));}
     col=mix(col,vec3(.52,.5,.42),paint*(.55+.4*f)*(1.-far*.6));vec2 mh=mod(vW.xz+3.,vec2(37.,41.))-18.;col*=1.-.5*(smoothstep(1.,.85,length(mh)));}
    else if(sx||sz){col=pave;float kb=sx&&sz?max(r.x,r.y):sx?r.x:r.y;if(kb<12.5)col*=1.5;}
    else{vec4 b=(bl.x>=0.&&bl.y>=0.&&bl.x<8.&&bl.y<8.)?texture2D(uBlocks,(bl+.5)/8.):vec4(0);if(b.r>.5){float pa=smoothstep(2.6,2.2,min(abs(m.x-m.y),abs(m.x+m.y-136.)));col=mix(vec3(.07,.1,.04)*(.6+.9*fbm2(vW.xz*.4)),pave,pa);}else col=pave*.6;}
    float lp=0.;if(sx)lp=lampRow(p.yx,vec2(0.,m.x));if(sz)lp=max(lp,lampRow(p,vec2(0.,m.y)));
    gEm=col*vec3(1.,.66,.34)*lp*uNight*5.;
    float pud=smoothstep(.47,.6,fbm2(vW.xz*.045+9.))*uWet;col*=mix(1.,.55,uWet);gRo=mix(gRo,.28,uWet);gRo=mix(gRo,.04,pud);col=mix(col,col*.35,pud);
    gEm+=vec3(1.,.6,.3)*lp*uNight*uWet*(.03+.09*pud);
    vec2 rp=fract(vW.xz*.35)-.5;float rh=h21(floor(vW.xz*.35)),rt=fract(uTime*1.4+rh);float ring=sin(length(rp)*50.-rt*30.)*smoothstep(.45*rt+.05,.45*rt,length(rp))*(1.-rt);gRip=normalize(rp+1e-4)*ring*uWet*(1.-far)*.25*pud;
    diffuseColor.rgb=col*uTint;}`, rough: 'roughnessFactor=gRo;', normal: 'normal=normalize(normal+(viewMatrix*vec4(gRip.x,0,gRip.y,0)).xyz);', emissive: 'totalEmissiveRadiance+=gEm;'
  }, cityU); m.customProgramCacheKey = () => 'ground';
  const gm = new THREE.Mesh(g, m); gm.receiveShadow = true; root.add(gm);
  // sea wall, piers, water
  const parts = [colGeo(box(4200, 26, 6, 0, -12.6, SHORE), .3, .3, .3)]; for (let i = -7; i < 8; i++) parts.push(colGeo(box(14, 3, 60, i * 58 + 10, -1.2, SHORE - 30), .27, .24, .2), colGeo(box(2, 24, 2, i * 58 + 5, -10, SHORE - 55), .2, .17, .14), colGeo(box(2, 24, 2, i * 58 + 15, -10, SHORE - 55), .2, .17, .14));
  const R = rng(4), cc = [[.5, .12, .08], [.1, .25, .42], [.5, .36, .1], [.15, .34, .22], [.5, .5, .48]]; for (let i = 0; i < 170; i++) { const c = cc[R() * 5 | 0]; parts.push(colGeo(box(12, 2.8, 2.6, (R() * 15 - 7.5 | 0) * 58 + 10 + (R() - .5) * 1, 1.7 + (R() * 3 | 0) * 2.8, SHORE - 6 - R() * 48), ...c)); }
  for (const x of [-300, -60, 230]) parts.push(colGeo(box(3, 58, 3, x, 28, SHORE + 3), .6, .3, .08), colGeo(box(3, 58, 3, x + 22, 28, SHORE + 3), .6, .3, .08), colGeo(box(6, 4, 90, x + 11, 58, SHORE - 14), .6, .3, .08), colGeo(box(26, 4, 4, x + 11, 56, SHORE + 3), .6, .3, .08), colGeo(box(1, 26, 1, x + 11, 45, SHORE - 45), .2, .2, .2), colGeo(new THREE.SphereGeometry(.8, 8, 6).translate(x + 11, 61, SHORE - 58), 9, .8, .4));
  const st = new THREE.Mesh(mergeGeometries(parts), vcMat); st.castShadow = st.receiveShadow = true; root.add(st);
  const wm = patchMat(new THREE.MeshStandardMaterial({ color: 0x0c1c24, roughness: .12, metalness: .1 }), 'water', { vHead: 'varying vec3 vW;', vMain: 'vW=(modelMatrix*vec4(position,1.)).xyz;', fHead: 'varying vec3 vW;', normal: `{vec2 q=vW.xz*.045;float e=.35;float t=uTime*.35;float a=fbm2(q+t),b=fbm2(q+vec2(e,0)+t),c=fbm2(q+vec2(0,e)+t);float k=1.-smoothstep(200.,1400.,length(vViewPosition))*.8;normal=normalize(normal+(viewMatrix*vec4((a-b)*1.6*k,0,(a-c)*1.6*k,0)).xyz);}`, color: `{float fo=smoothstep(.6,.75,fbm2(vW.xz*.08+uTime*.2))*smoothstep(${(SHORE - 45).toFixed(1)},${SHORE.toFixed(1)},vW.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.55,.58),fo*.6);}` });
  const wa = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3200).rotateX(-Math.PI / 2).translate(0, -4, SHORE - 1600), wm); wa.receiveShadow = true; root.add(wa);
}
function buildSkyline(map, R, root) {
  const L = []; for (let bj = -1; bj < 15; bj++) for (let bi = -9; bi < 17; bi++) { if (bj < 0 || (bi >= 0 && bi < 8 && bj < 8)) continue; const d = Math.max(0, Math.max(-bi, bi - 7, bj - 7)); if (d > 7 && R() < .4) continue; const x = (4 + 13 * bi + 4.5) * CS - HALF, z = (4 + 13 * bj + 4.5) * CS - HALF; if (R() < .4) L.push([x, z, 64, 64, (5 + R() * 13) * 8 * map.tall]); else for (const [a, b] of [[-18, -18], [18, 18], [-18, 18], [18, -18]]) if (R() < .9) L.push([x + a, z + b, 32, 32, (3 + R() * 11) * 8 * map.tall]); }
  for (let i = 0; i < 90; i++) L.push([(R() - .5) * 3400, SHORE - 1500 - R() * 300, 60 + R() * 60, 50, 40 + R() * R() * 240]);
  const m = facadeMesh(L.length, root); m.count = L.length; m.castShadow = false; m.frustumCulled = false; L.forEach(([x, z, w, d, h], i) => { m.setMatrixAt(i, _m4.compose(_p.set(x, h / 2, z), _q.identity(), _s.set(w / CS, h / CS, d / CS))); const a = m.geometry.attributes; a.aCell.setXYZ(i, w / 2, h / 2, d / 2); a.aInfo.setXYZW(i, R(), map.styles[R() * 5 | 0], 63, .5 + R()); });
  // sizes come through the matrix, so undo the unit-cube assumption in scale()
  m.geometry.scale(1, 1, 1);
  const p = [], bx = 330, S_ = .32; for (const z of [SHORE - 260, SHORE - 760]) { for (const s of [-13, 13]) p.push(colGeo(box(7, 190, 7, bx + s, 80, z), S_, S_ * .5, S_ * .4)); for (const y of [45, 100, 165]) p.push(colGeo(box(30, 6, 5, bx, y, z), S_, S_ * .5, S_ * .4)); p.push(colGeo(new THREE.SphereGeometry(1.6, 8, 6).translate(bx, 178, z), 10, .8, .5)); } p.push(colGeo(box(28, 4, 1100, bx, 40, SHORE - 540), .25, .25, .27)); for (let i = 0; i < 44; i++) for (const s of [-13, 13]) { const z = SHORE - 20 - i * 24, u = ((z - SHORE + 260) / 250), y = Math.min(170, 48 + (Math.abs(((i * 24 + 20 - 510) / 250)) < 1 ? ((i * 24 - 490) / 250) ** 2 * 120 : Math.max(0, 120 - Math.abs(Math.abs(i * 24 - 490) - 250) * .5))); p.push(colGeo(box(.8, y - 40, .8, bx + s, 40 + (y - 40) / 2, z), .3, .2, .18), colGeo(box(1.2, 1.2, 25, bx + s, y, z), .32, .2, .18)); if (i % 2) p.push(colGeo(box(1, 1, 1, bx + s, 48, z), 5, 3.4, 1.8)); }
  const br = new THREE.Mesh(mergeGeometries(p), vcMat); root.add(br);
}
// ---- cars, lamps, trees, helicopters
function buildTraffic(map, R, root) {
  const car = mergeGeometries([colGeo(cbox(1.95, .62, 4.7, .18, .92, .97).translate(0, .72, 0), 1, 1, 1), colGeo(cbox(1.7, .62, 2.6, .12, .78, .62).translate(0, 1.32, .25), .04, .05, .07), colGeo(cbox(1.35, .1, 1.5, .04).translate(0, 1.63, .25), 1, 1, 1), colGeo(box(1.6, .22, .1, 0, .85, -2.32), 7, 6.4, 5), colGeo(box(1.6, .2, .1, 0, .85, 2.32), 5, .3, .2), colGeo(box(2, .5, .8, 0, .35, 1.4), .03, .03, .03), colGeo(box(2, .5, .8, 0, .35, -1.4), .03, .03, .03)]);
  const m = city.cars = new THREE.InstancedMesh(car, vcMat, 760); m.frustumCulled = false; m.castShadow = true; root.add(m); city.carL = [];
  for (let i = 0; i < 760; i++) { const ax = R() < .5, k = R() * 9 | 0, mv = i < 420, side = R() < .5 ? 1 : -1, bus = R() < .07; const c = { ax, k, side, off: side * (mv ? (R() < .5 ? 3.2 : 8.6) : 11), t: (R() - .5) * 2 * HALF, v: mv ? 9 + R() * 9 : 0, s: bus ? 2.1 : 1, fear: 0, dead: 0, vx: 0, vy: 0, vz: 0, y: 0, i }; if (!mv) { const u = ((c.t + HALF) % 104 + 104) % 104; if (u < 36) c.t += 44; } city.carL.push(c); m.setColorAt(i, _c.setHSL(R(), R() < .55 ? .05 : .55, .12 + R() * .45)); placeCar(c); }
  const lamp = mergeGeometries([colGeo(cyl(.12, .2, 9, 0, 4.5, 0, 6), .16, .17, .18), colGeo(box(.18, .18, 3.4, 0, 9, -1.6), .16, .17, .18), colGeo(box(.5, .16, 1.3, 0, 8.85, -3), 11, 7.4, 3.8)]);
  const tree = mergeGeometries([colGeo(cyl(.25, .4, 4, 0, 2, 0, 6), .16, .1, .06), ...[[0, 6.2, 0, 2], [1.5, 5, .7, 1.7], [-1.4, 5.3, -.8, 1.7], [.4, 4.6, -1.5, 1.5], [-.7, 4.5, 1.4, 1.5], [.9, 7, -.7, 1.3], [-.9, 6.9, .6, 1.3]].map(([a, y, c, s], q) => { const g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position, n = p.clone(); for (let i = 0; i < p.count; i++) { const f = 1 + .2 * Math.sin(p.getX(i) * 5.1 + q) * Math.sin(p.getY(i) * 6.3) + .14 * Math.sin(p.getZ(i) * 9 + q * 2); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * .86, p.getZ(i) * f); } g.setAttribute('normal', n); g.normalizeNormals(); const l = .75 + .5 * (y - 4.4) / 2.6; return colGeo(g.translate(a, y, c), .075 * l, .135 * l, .045 * l); })]);
  const Ls = [], Ts = []; for (let k = 0; k < 9; k++) for (let t = 13; t < N * CS; t += 26) { const u = t % 104; if (u < 34) continue; const a = streetC(k), b = t - HALF; for (const s of [-1, 1]) { Ls.push([a + s * 14, b, s > 0 ? Math.PI / 2 : -Math.PI / 2], [b, a + s * 14, s > 0 ? 0 : Math.PI]); if (R() < .6) Ts.push([a + s * 14, b + 9 + R() * 6], [b + 9 + R() * 6, a + s * 14]); } }
  for (let j = 0; j < 64; j++) if (city.parks[j * 4]) { const x = ((j % 8) * 13 + 4) * CS - HALF, z = ((j >> 3) * 13 + 4) * CS - HALF; for (let i = 0; i < 70; i++) { const a = R() * 72, b = R() * 72; if (Math.abs(a - b) > 5 && Math.abs(a + b - 72) > 5) Ts.push([x + a, z + b]); } }
  const put = (g, L, f) => { const m = new THREE.InstancedMesh(g, vcMat, L.length); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; L.forEach((l, i) => m.setMatrixAt(i, f(l))); root.add(m); return { m, L }; };
  city.lamps = put(lamp, Ls, l => _m4.compose(_p.set(l[0], 0, l[1]), _q.setFromAxisAngle(_ax.set(0, 1, 0), l[2]), _s.setScalar(1)));
  city.trees = put(tree, Ts, l => _m4.compose(_p.set(l[0], 0, l[1]), _q.setFromAxisAngle(_ax.set(0, 1, 0), R() * 6), _s.setScalar(.8 + R() * .7)));
  // helicopters with searchlights
  city.helis = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.add(new THREE.Mesh(mergeGeometries([colGeo(new THREE.SphereGeometry(1.7, 10, 8).scale(1, .95, 1.7), .1, .12, .14), colGeo(box(.5, .6, 6, 0, .3, 4.5), .1, .12, .14), colGeo(box(.2, 1.8, 1, 0, 1, 7.2), .5, .1, .08), colGeo(new THREE.SphereGeometry(.2, 6, 5).translate(0, -1.6, 0), 12, .5, .3)]), vcMat)); const ro = new THREE.Mesh(colGeo(box(13, .08, .5, 0, 2, 0), .06, .06, .06), vcMat); g.add(ro); const co = new THREE.Mesh(new THREE.ConeGeometry(11, 90, 20, 1, true).translate(0, -45, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: .02 + .1 * map.night } }, vertexShader: `varying vec3 n,v;varying float y;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);y=-position.y/90.;gl_Position=projectionMatrix*m;}`, fragmentShader: `uniform float k;varying vec3 n,v;varying float y;void main(){float f=pow(abs(dot(normalize(n),v)),2.2);gl_FragColor=vec4(vec3(.7,.82,1.)*f*k*(1.-y)*(1.-y),1.);}` })); g.add(co); root.add(g); city.helis.push({ g, ro, co, a: i * 2.1, r: 90 + i * 35, h: 105 + i * 14 }); }
}
function placeCar(c) { if (c.dead === 2) return; const m = city.cars; const p = streetC(c.k) + c.off; if (c.dead) { _q.setFromAxisAngle(_ax.set(.6, .2, .7).normalize(), c.rot || 0); _p.set(c.x, c.y, c.z); _s.set(1, 1, 1); } else { const f = c.ax ? (c.side > 0 ? -Math.PI / 2 : Math.PI / 2) : (c.side > 0 ? 0 : Math.PI); _q.setFromAxisAngle(_ax.set(0, 1, 0), f); c.x = c.ax ? c.t : p; c.z = c.ax ? p : c.t; _p.set(c.x, 0, c.z); _s.set(c.s > 1 ? 1.3 : 1, c.s > 1 ? 2 : 1, c.s); } m.setMatrixAt(c.i, _m4.compose(_p, _q, _s)); }
function updateTraffic(dt) {
  for (const c of city.carL) {
    if (c.dead === 1) { c.vy -= 30 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rot = (c.rot || 0) + 5 * dt; if (c.y < .3) { c.y = .3; c.vy *= -.3; c.vx *= .4; c.vz *= .4; if (Math.abs(c.vy) < 2) { placeCar(c); c.dead = 2; } } placeCar(c); continue; }
    if (c.dead || !c.v) continue; let near = 0; for (const u of G.units) { const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < 110) near = 1; }
    c.fear = damp(c.fear, near, 1.5, dt); const s = c.ax ? c.side : c.side > 0 ? -1 : 1; c.t += s * c.v * (1 + c.fear * 1.2) * dt; if (c.t > HALF) c.t = -HALF; if (c.t < -HALF) c.t = HALF; if (chunkAt(c.x, 1, c.z) >= 0) continue; placeCar(c);
  }
  city.cars.instanceMatrix.needsUpdate = true;
  const f = G.units.find(u => u !== G.player && !u.dead) || G.player; for (const h of city.helis) { h.a += dt * .13; const fx = f ? f.pos.x : 0, fz = f ? f.pos.z : 0; h.cx = damp(h.cx || 0, fx, .4, dt); h.cz = damp(h.cz || 0, fz, .4, dt); h.g.position.set(h.cx + Math.cos(h.a) * h.r, h.h + Math.sin(h.a * 3) * 3, h.cz + Math.sin(h.a) * h.r); h.g.rotation.y = -h.a + Math.PI; h.ro.rotation.y += 24 * dt; h.co.rotation.set(0, 0, 0); _p.set(h.cx - h.g.position.x, 30 - h.h, h.cz - h.g.position.z).applyAxisAngle(_ax.set(0, 1, 0), -h.g.rotation.y).normalize(); h.co.quaternion.setFromUnitVectors(_ax.set(0, -1, 0), _p); }
}
function crushStreet(p, r) {
  let n = 0; for (const c of city.carL) if (!c.dead && Math.abs(c.x - p.x) < r + 5 && Math.abs(c.z - p.z) < r + 5) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < r) { c.dead = 2; city.cars.setMatrixAt(c.i, _m4.compose(_p.set(c.x, 0, c.z), _q.setFromAxisAngle(_ax.set(0, 1, 0), rnd(6)), _s.set(1.35, .16, 1.25 * c.s))); if (n++ < 3) { sparks({ x: c.x, y: 1.5, z: c.z }, 10, [3, 1.5, .5], 22); if (Math.random() < .4) { fire({ x: c.x, y: 1, z: c.z }, 1); city.loose.push({ x: c.x, y: 1, z: c.z, t: rnd(4, 9) }); } S.metal(V(c.x, 1, c.z), .12); } } else if (d < r + 5) { c.dead = 1; c.y = .6; c.vx = (c.x - p.x) / d * 9; c.vz = (c.z - p.z) / d * 9; c.vy = rnd(6, 13); } }
  for (const [o, h] of [[city.lamps, 1], [city.trees, 0]]) { let ch = false; o.L.forEach((l, i) => { if (l.x) return; if (Math.hypot(l[0] - p.x, l[1] - p.z) < r) { l.x = 1; o.m.setMatrixAt(i, _m4.compose(_p.set(l[0], .1, l[1]), _q.setFromEuler(new THREE.Euler(1.5, rnd(6), 0)), _s.set(1, 1, h ? .2 : .25))); ch = true; if (h) sparks({ x: l[0], y: 6, z: l[1] }, 8, [1.5, 2, 3], 18); } }); if (ch) o.m.instanceMatrix.needsUpdate = true; }
}

// ---- sky, sun, weather
const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(sun, sun.target, hemi); sun.castShadow = true;
{ const s = sun.shadow.camera; s.left = s.bottom = -300; s.right = s.top = 300; s.near = 10; s.far = 1400; sun.shadow.bias = -.0006; sun.shadow.normalBias = .5; }
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, h: { value: new THREE.Color() }, f: { value: new THREE.Color() }, sd: { value: V(0, 1, 0) }, sc: { value: new THREE.Color() }, uTime: U.uTime, uFlash: U.uFlash, uNight: U.uNight, top: { value: new THREE.Color() }, storm: { value: 0 } }, vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`, fragmentShader: NOISE + `varying vec3 d;uniform vec3 top,h,f,sd,sc;uniform float uTime,uFlash,uNight,storm;void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(h,top,pow(y,.55));float s=max(dot(n,sd),0.);c+=sc*(pow(s,900.)*6.*(1.-storm)+pow(s,14.)*.35+pow(s,3.)*.14);
 if(n.y>.01){vec2 q=n.xz/(n.y+.12)*1.4;float cl=fbm2(q+uTime*.012+fbm2(q*1.7)*.6);float k=smoothstep(mix(.45,.28,storm),.85,cl);vec3 cc=mix(h*1.25,top*1.1,.4)+sc*pow(s,5.)*.5+sc*.05;cc*=.65+.7*fbm2(q*2.3+4.);c=mix(c,cc,k*smoothstep(.01,.2,n.y)*.92);c+=vec3(.6,.7,1.)*uFlash*k*smoothstep(.35,.9,fbm2(q*.8+floor(uTime)*3.1))*3.;
  float st=step(.9975,h21(floor(n.xz/(n.y+.3)*260.)))*(1.-k)*uNight*(1.-storm);c+=st*.6;}
 c=mix(f,c,smoothstep(-.02,.16,n.y));gl_FragColor=vec4(c,1.);}` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
let rain = null, envRT = null;
function gradeFor(m) { const f = finalPass?.uniforms; if (!f) return; const g = m.grade; f.uShT.value.set(...g[0]); f.uHiT.value.set(...g[1]); f.uCon.value = g[2]; f.uSat.value = g[3]; }
function buildSky(map) {
  gradeFor(map);
  const u = skyMat.uniforms; u.top.value.set(map.top); u.h.value.set(map.hor); u.f.value.set(map.fog); u.sd.value.set(...map.sunD).normalize(); u.sc.value.set(map.sunC); u.storm.value = map.storm || map.ash ? 1 : 0;
  scene.fog = new THREE.FogExp2(map.fog, map.fd); smokeP.m.material.uniforms.fc.value.set(map.fog); smokeP.m.material.uniforms.fd.value = glowP.m.material.uniforms.fd.value = map.fd; dustCol = map.dust;
  sun.color.set(map.sunC); sun.intensity = map.sunI; hemi.color.set(map.hemi[0]); hemi.groundColor.set(map.hemi[1]); hemi.intensity = map.hemi[2]; U.uNight.value = map.night; U.uWet.value = map.wet; U.uTint.value.setRGB(...map.tint); U.uRimC.value.set(map.hor).multiplyScalar(map.night > .8 ? 7 : .5); renderer.toneMappingExposure = map.exp;
  const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, skyMat)); if (envRT) envRT.dispose(); envRT = pmrem.fromScene(es, .02, .1, 100); scene.environment = envRT.texture; scene.environmentIntensity = map.env; cockScene.environment = envRT.texture; cockScene.environmentIntensity = map.env * .5;
  if (rain) { scene.remove(rain); rain.geometry.dispose(); rain = null; }
  if (map.rain || map.ash) {
    const n = (map.ash ? 5000 : 9000) * Math.min(1, Q().parts) | 0, a = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); a.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uFlash: U.uFlash, v: { value: map.ash ? V(3, -5, 1) : V(16, -95, 5) }, l: { value: map.ash ? .09 : .035 }, c: { value: new THREE.Color(map.ash ? 0xd8d4d0 : 0x8fa6c0) }, o: { value: map.ash ? .55 : .24 } }, vertexShader: `attribute float e;uniform float uTime,l;uniform vec3 v;varying float a;void main(){vec3 B=vec3(150.,110.,150.);vec3 p=position*B+v*uTime*(.85+.3*fract(position.x*91.));p=mod(p-cameraPosition,B)-B*.5+cameraPosition;p-=v*l*e;vec4 m=viewMatrix*vec4(p,1.);a=(1.-e*.7)*smoothstep(75.,30.,-m.z)*smoothstep(2.,8.,-m.z);gl_Position=projectionMatrix*m;}`, fragmentShader: `uniform vec3 c;uniform float o,uFlash;varying float a;void main(){gl_FragColor=vec4(c*(1.+uFlash*3.),a*o);}` })); rain.frustumCulled = false; rain.renderOrder = 8; scene.add(rain);
  }
}
let boltT = 6;
function updateSky(dt) {
  const f = (G.player || { pos: V() }).pos, d = skyMat.uniforms.sd.value, c = G.cam; const tx = Math.round((f.x) / 6) * 6, tz = Math.round((f.z) / 6) * 6; sun.target.position.set(tx, 20, tz); sun.position.copy(sun.target.position).addScaledVector(d, 700);
  U.uFlash.value = Math.max(0, U.uFlash.value - dt * 3.2); if (city.map.storm) { boltT -= dt; if (boltT < 0) { boltT = rnd(7, 20); const fl = settings.flashes ? 1 : .18; U.uFlash.value = fl; setTimeout(() => U.uFlash.value = 1.2 * fl, 110); setTimeout(() => S.thunder(), rnd(500, 1600)); } }
  sun.intensity = city.map.sunI * (1 + U.uFlash.value * 3); hemi.intensity = city.map.hemi[2] * (1 + U.uFlash.value * 1.6);
}
