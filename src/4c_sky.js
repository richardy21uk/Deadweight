// ============================================================ SKY AND WEATHER: sun, moon, clouds and storms all driven from one place
const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(sun, sun.target, hemi); sun.castShadow = true;
{ const s = sun.shadow.camera; s.left = s.bottom = -300; s.right = s.top = 300; s.near = 10; s.far = 1400; sun.shadow.bias = -.0006; sun.shadow.normalBias = .5; }
// light by time of day. o* are the overcast versions of the sky colours
const TIME = {
  day: { top: 0x2f68ad, hor: 0xb4c9da, fog: 0xa9b8c4, oTop: 0x59646f, oHor: 0x949fa9, oFog: 0x87929b, c: 0xffeed2, i: 6.6, hs: 0xbccadb, hg: 0x7d756a, hi: 1.55, env: .95, exp: .82, night: 0, rays: .4, grade: [[.985, 1, 1.03], [1.04, 1.01, .95], .34, 1.02] },
  dusk: { top: 0x2a4f92, hor: 0xd08a5e, fog: 0xa07a68, oTop: 0x474a5c, oHor: 0x94807c, oFog: 0x7f726f, c: 0xffa868, i: 6.2, hs: 0x7f9fdc, hg: 0x5a4a48, hi: 1.5, env: .95, exp: .92, night: .4, rays: .26, grade: [[.92, .98, 1.1], [1.07, 1, .91], .38, 1.06] },
  dawn: { top: 0x33558f, hor: 0xe9b0a0, fog: 0xb09aa0, oTop: 0x4b5262, oHor: 0x8f888c, oFog: 0x7d7a7f, c: 0xffc09c, i: 5, hs: 0x8aa6de, hg: 0x554c4c, hi: 1.45, env: .9, exp: .95, night: .35, rays: .38, grade: [[.9, .98, 1.13], [1.06, 1, .95], .36, 1.08] },
  night: { top: 0x050a19, hor: 0x1f3352, fog: 0x15202f, oTop: 0x0a1018, oHor: 0x33475a, oFog: 0x18222e, c: 0xa9c0ee, i: 2.5, hs: 0x5a7498, hg: 0x20242c, hi: 1.45, env: .55, exp: 1.25, night: 1, rays: .09, grade: [[.95, 1, 1.08], [1.05, 1, .94], .16, 1.1] },
  haze: { top: 0x59636f, hor: 0xc2ab94, fog: 0x8f8a86, oTop: 0x565b62, oHor: 0xa09488, oFog: 0x827e7b, c: 0xffd2a0, i: 4.6, hs: 0x9fb0c8, hg: 0x5a5450, hi: 1.15, env: .7, exp: .98, night: .12, rays: .4, grade: [[.92, .98, 1.1], [1.07, 1.01, .92], .46, 1.05] }
};
// cov cloud cover, dk how dark the cloud is, fog haze multiplier, sun how much direct light gets through
const COND = {
  clear: { cov: .16, dk: 0, rain: 0, snow: 0, ash: 0, fog: 1, mist: 0, wind: .25, bolt: 0, sun: 1 },
  cloudy: { cov: .56, dk: .25, rain: 0, snow: 0, ash: 0, fog: 1.15, mist: .03, wind: .5, bolt: 0, sun: .72 },
  showers: { cov: .42, dk: .3, rain: .45, snow: 0, ash: 0, fog: 1.2, mist: .08, wind: .55, bolt: 0, sun: .8 },
  rain: { cov: .74, dk: .55, rain: .75, snow: 0, ash: 0, fog: 1.45, mist: .14, wind: .65, bolt: 0, sun: .5 },
  storm: { cov: .95, dk: .95, rain: 1.15, snow: 0, ash: 0, fog: 1.65, mist: .2, wind: 1.1, bolt: 1, sun: .42 },
  fog: { cov: .5, dk: .2, rain: 0, snow: 0, ash: 0, fog: 7.4, mist: .55, wind: .1, bolt: 0, sun: .5 },
  snow: { cov: .7, dk: .12, rain: 0, snow: 1, ash: 0, fog: 2, mist: .14, wind: .4, bolt: 0, sun: .6 },
  ash: { cov: .5, dk: .4, rain: 0, snow: 0, ash: 1, fog: 1.4, mist: .1, wind: .3, bolt: 0, sun: .95 }
};
const TIMES_UI = { map: 'City default', day: 'Day', dusk: 'Sunset', night: 'Moonlit night', cycle: 'Day and night cycle' };
const WEATHER_UI = { auto: 'Changing', clear: 'Clear', cloudy: 'Cloudy', showers: 'Showers', rain: 'Rain', storm: 'Thunderstorm', fog: 'Fog', snow: 'Snow', ash: 'Falling ash' };
const FORECAST = { harbour: ['showers', 'storm', 'cloudy', 'clear', 'rain', 'storm'], meridian: ['clear', 'cloudy', 'showers', 'storm', 'clear'], vostra: ['ash', 'fog', 'snow', 'cloudy', 'ash'] };
const FRONT = { clear: 'Skies clearing.', cloudy: 'Cloud building.', showers: 'Showers moving in.', rain: 'Heavy rain inbound.', storm: 'Storm front inbound. Watch the lightning.', fog: 'Fog rolling in. Lock range is dropping, for them too.', snow: 'Snow inbound. Watch your footing.', ash: 'Ashfall detected. Cooling will suffer.' };
const col3 = (r, g, b) => new THREE.Color(r, g, b);
const Wx = { rain: 0, snow: 0, ash: 0, wind: .3, push: 1, cov: .3, dk: 0, bolt: 0, wet: 0, lay: 0, dir: V(0, 1, 0), sd: V(0, 1, 0), md: V(0, 1, 0), lc: col3(1, 1, 1), fogC: col3(), top: col3(), hor: col3(), I: 1, H: 1, night: 0, seq: ['clear'], i: 0, hold: 60, t: 1, a: COND.clear, b: COND.clear, day: .3, off: V(), cl: new THREE.Vector2(), sunUp: 1, boltT: 6, boltD: V(0, .5, -1) };
const TK = {}; for (const k in TIME) { const T = TIME[k], o = TK[k] = { ...T }; for (const c of ['top', 'hor', 'fog', 'oTop', 'oHor', 'oFog', 'c', 'hs', 'hg']) o[c] = new THREE.Color(T[c]); }
const mixT = (a, b, k, o = Wx.T_ ||= {}) => { for (const n in a) { const x = a[n], y = b[n]; if (x.isColor) (o[n] ||= new THREE.Color()).copy(x).lerp(y, k); else if (n === 'grade') o.grade = [0, 1].map(i => x[i].map((v, j) => lerp(v, y[i][j], k))).concat(lerp(x[2], y[2], k), lerp(x[3], y[3], k)); else o[n] = lerp(x, y, k); } return o; };
const SDIR = { day: V(.86, .78, -.34), dusk: V(.5, .27, -1), dawn: V(-.5, .24, -1), haze: V(-.55, .42, -1), night: V(.2, -.6, .5) }, MDIR = V(-.17, .4, -1).normalize(); for (const k in SDIR) SDIR[k].normalize();
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { cA: { value: null }, cB: { value: null }, cK: { value: 0 }, h: { value: Wx.hor }, f: { value: Wx.fogC }, top: { value: Wx.top }, sd: { value: Wx.sd }, md: { value: Wx.md }, ld: { value: Wx.dir }, sc: { value: Wx.lc }, sunC: { value: col3(1, 1, 1) }, bd: { value: Wx.boltD }, cw: { value: Wx.cl }, cov: { value: 0 }, dk: { value: 0 }, uEnv: { value: 0 }, uTime: U.uTime, uFlash: U.uFlash, uNight: U.uNight }, vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`, fragmentShader: NOISE + `varying vec3 d;uniform sampler2D cA,cB;uniform float cK;uniform vec3 top,h,f,sd,md,ld,sc,sunC,bd;uniform vec2 cw;uniform float uTime,uFlash,uNight,cov,dk,uEnv;
void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(h,top,pow(y,.55)),fc=f;
 float cs=max(dot(n,sd),0.),sv=smoothstep(-.12,.03,sd.y),th=1.-.75*dk,lo=1.-smoothstep(0.,.5,sd.y);
 vec3 gl=sunC*sv*(pow(cs,14.)*.35*(.35+.3*lo)+pow(cs,3.)*.14*(.15+lo));c+=gl*th;fc+=gl*th*.55;
 // cloud first, so the sun and moon can sit behind it
 vec2 su=n.xz/(1.+max(n.y,0.))*.5+.5;float ck=smoothstep(0.,1.,cK);vec2 ct=1./vec2(textureSize(cA,0));vec4 C=vec4(0.);for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?1.:-1.,(i&1)==0?.6:-.6)*ct*1.25;if(i>2)o=o.yx*vec2(1.,1.);C+=mix(texture2D(cA,su+o),texture2D(cB,su+o),ck)*.2;}float thru=C.a;
 // stars and a faint band of milky way
 if(uEnv<.5&&n.y>0.&&uNight>.5){float sn=(uNight-.5)*2.*(1.-dk);for(int L=0;L<2;L++){float S=L==0?95.:210.;vec2 sp=n.xz/(n.y+.45)*S,i=floor(sp),g=fract(sp)-.5;float r=h21(i+float(L)*37.);vec2 o=vec2(h21(i+3.1),h21(i+7.7))-.5;float st=step(L==0?.965:.93,r)*smoothstep(L==0?.16:.2,0.,length(g-o*.6))*(.55+.45*sin(uTime*(2.+r*4.)+r*90.));c+=mix(vec3(1.,.86,.7),vec3(.75,.86,1.),fract(r*77.))*st*thru*sn*(L==0?1.5:.5)*smoothstep(.02,.3,n.y);}
  float mw=exp(-pow(dot(n,normalize(vec3(.6,.35,.3))),2.)*22.);c+=vec3(.16,.19,.3)*mw*fbm2(n.xz*7.+n.y*5.)*.42*thru*sn;}
 // the moon: a lit ball with seas and craters
 float ma=length(n-md);if(md.y>-.1){float mv=smoothstep(-.02,.08,md.y)*mix(.16,1.,uNight);vec3 u=normalize(cross(vec3(0.,1.,0.),md)),v=cross(md,u);vec2 m=vec2(dot(n,u),dot(n,v))/.036;float r=length(m);if(r<1.&&dot(n,md)>0.){vec3 N=vec3(m,sqrt(1.-r*r));float li=smoothstep(-.04,.42,dot(N,normalize(vec3(.62,.3,.72))));float sea=smoothstep(.42,.6,fbm2(m*1.5+vec2(3.7,8.1)));float cr=0.;for(int i=0;i<7;i++){float I=float(i);vec2 o=vec2(h11(I*3.+1.),h11(I*7.+2.))*1.5-.75;float R=.05+.13*h11(I*5.+4.);float D=length(m-o);cr+=smoothstep(R*.35,0.,abs(D-R))*.2-smoothstep(R,R*.6,D)*.16;}cr+=smoothstep(.5,.0,abs(fract(atan(m.y+.62,m.x-.1)*3.2)-.5))*smoothstep(.9,.1,length(m-vec2(.1,-.62)))*.1;
   vec3 mc=vec3(1.,.97,.9)*(.95-.6*sea+cr*1.3)*(li*.92+.012)*(.75+.25*N.z);float eg=smoothstep(1.,.95,r);c=mix(c,(uEnv>.5?mc*.5:mc)+c*(1.-uNight),eg*thru*mv);}
   c+=sc*uNight*mv*(exp(-ma*30.)*.3+exp(-ma*8.)*.06)*(.35+.65*thru)*(1.-dk*.7);}
 // the sun: a hot disc, darker at the limb, inside its own glare
 float sa=length(n-sd),R=.026;if(sa<R&&sv>0.){float l=sqrt(max(0.,1.-sa*sa/(R*R)));c=mix(c,sunC*(uEnv>.5?3.:9.+9.*l),smoothstep(0.,.35,l)*thru*sv);}
 c+=sunC*sv*(exp(-sa*34.)*1.2+exp(-sa*10.)*.2)*mix(.25,1.,thru)*(1.-dk*.8)*(uEnv>.5?.5:1.);
 if(C.a<.999){float k=1.-C.a,cl=max(dot(n,ld),0.);float far=1.-exp(-C.b*60000./mix(46000.,26000.,cov));vec3 am=mix(h*1.05,top*1.5,.42)*(1.-.58*dk),cc=sc*C.r*mix(1.02,.085,uNight)*(1.-.72*dk)+am*C.g*mix(1.,.8,uNight);cc+=sunC*sv*lo*C.r*.22*(1.-dk);cc+=vec3(.6,.7,1.)*uFlash*(.06+1.25*pow(max(dot(n,bd),0.),9.))*(.3+C.g*1.5)*k;vec3 hzc=mix(c,mix(h,f,.35),.6);c=c*C.a+mix(cc,hzc*k,far*(1.-.35*dk));}
 c=mix(fc,c,smoothstep(-.02,.15,n.y));if(uEnv>.5)c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.5);gl_FragColor=vec4(c,1.);}` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = 5; scene.add(sky);
const _hg = new THREE.Color(); const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(sky.geometry, skyMat)); let envRT = null, envT = 0, envSig = [];
function bakeEnv() { skyMat.uniforms.uEnv.value = 1; const old = envRT; envRT = pmrem.fromScene(envScene, .02, .1, 100); skyMat.uniforms.uEnv.value = 0; scene.environment = cockScene.environment = envRT.texture; old?.dispose(); }
function gradeFor(m) { const f = finalPass?.uniforms; if (!f || !m.grade) return; const g = m.grade; f.uShT.value.set(...g[0]); f.uHiT.value.set(...g[1]); f.uCon.value = g[2]; f.uSat.value = g[3]; }

// ---- what falls out of it
let rainM = null, flakeM = null;
function buildFall() {
  for (const m of [rainM, flakeM]) if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
  const k = Math.min(1.2, Q().parts), n = 13000 * k | 0, a = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const p = [Math.random(), Math.random(), Math.random()]; a.set([...p, ...p], i * 6); e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
  const un = () => ({ off: { value: Wx.off }, v: { value: V(0, -95, 0) }, k: { value: 0 }, c: { value: col3(1, 1, 1) }, uFlash: U.uFlash, uTime: U.uTime, mx: { value: 0 }, px: { value: 600 } });
  rainM = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: un(), vertexShader: `attribute float e;uniform float k;uniform vec3 v,off;varying float a;void main(){float s=fract(position.x*91.7+position.z*13.3);vec3 B=vec3(150.,110.,150.);vec3 p=position*B+off*(.88+.24*s);p=mod(p-cameraPosition,B)-B*.5+cameraPosition;p-=v*.033*(.7+.6*s)*e;vec4 m=viewMatrix*vec4(p,1.);a=step(s,k)*(1.-e*.75)*smoothstep(75.,28.,-m.z)*smoothstep(2.,8.,-m.z);gl_Position=projectionMatrix*m;}`, fragmentShader: `uniform vec3 c;uniform float uFlash;varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(c*(1.+uFlash*1.2),a*.2);}` }));
  const N2 = 20000 * k | 0, b = new Float32Array(N2 * 3); for (let i = 0; i < b.length; i++) b[i] = Math.random(); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(b, 3));
  flakeM = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...un(), off: { value: Wx.off2 = V() } }, vertexShader: `uniform float k,uTime,mx,px;uniform vec3 off;varying float a,vr;void main(){float s=fract(position.x*91.7+position.z*13.3),s2=fract(position.y*57.3+position.x*7.1);vec3 B=vec3(120.,90.,120.);vec3 p=position*B+off*(.7+.6*s);p.xz+=vec2(sin(uTime*(.8+s)+s2*40.),cos(uTime*(.7+s2)+s*40.))*(1.+2.*s2);p=mod(p-cameraPosition,B)-B*.5+cameraPosition;vec4 m=viewMatrix*vec4(p,1.);float z=-m.z;a=step(s2,k)*smoothstep(60.,30.,z)*smoothstep(1.5,6.,z);vr=s*6.;gl_PointSize=clamp(px*mix(.3,.17,mx)*(.6+.9*s)/max(z,.5),1.2,26.);gl_Position=projectionMatrix*m;}`, fragmentShader: `uniform vec3 c;uniform float mx,uFlash;varying float a,vr;void main(){vec2 p=gl_PointCoord-.5;p*=mat2(cos(vr),sin(vr),-sin(vr),cos(vr));p.y*=1.+mx*1.6;float o=smoothstep(.5,.12,length(p))*a;if(o<.02)discard;gl_FragColor=vec4(c*(1.+uFlash*2.),o*.85);}` }));
  for (const m of [rainM, flakeM]) { m.frustumCulled = false; m.renderOrder = 8; scene.add(m); }
}
function buildSky(map) { city.map = { ...map }; scene.fog = new THREE.FogExp2(map.fog, map.fd); dustCol = map.dust; U.uTint.value.setRGB(...map.tint); buildFall(); startWeather(map); CL.ready = false; updateSky(0); }
const wxTarget = c => ({ wet: Math.min(1, c.rain * 1.6), lay: c.snow });
function setCond(k, now) { const b = COND[k]; Wx.name = k; Wx.a = Object.fromEntries(Object.keys(b).map(q => [q, now ? b[q] : Wx[q === 'fog' ? 'fogK' : q === 'sun' ? 'sunK' : q] ?? b[q]])); Wx.b = b; Wx.t = now ? 1 : 0; }
function startWeather(map) {
  if (!map) return; const key = Object.keys(MAPS).find(k => MAPS[k] === map), on = typeof Net !== 'undefined' && Net.on, w = on ? 'auto' : settings.weather, F = FORECAST[key] || ['clear']; Wx.seq = w === 'auto' ? (on ? F.slice(0, 1) : F) : [w]; Wx.i = 0; Wx.hold = 80; setCond(Wx.seq[0], true);
  Wx.mode = on ? 'map' : settings.time; Wx.nat = { harbour: 'night', meridian: 'dusk', vostra: 'haze' }[key] || 'day'; Wx.day = { night: .62, dusk: .42, haze: .3 }[Wx.nat]; const t = wxTarget(Wx.b); Wx.base = map.wet * (settings.weather === 'clear' && !Net.on ? .2 : 1); Wx.wet = Math.max(Wx.base, t.wet); Wx.lay = t.lay; Wx.boltT = 5; envT = 0; envSig = [];
}
function timeNow() {   // colours, plus where the sun and moon are
  if (Wx.mode !== 'cycle') { const k = Wx.mode === 'map' ? Wx.nat : Wx.mode; Wx.sd.copy(SDIR[k]); Wx.md.copy(MDIR); if (k !== 'night') Wx.md.set(-.8, -.4, .4).normalize(); Wx.sunUp = k === 'night' ? 0 : 1; Wx.lk = 1; return TK[k]; }
  const a = Wx.day * Math.PI * 2 * 1, up = Wx.day < .5, e = Math.sin(a) * .85; Wx.sd.set(.3, e, Math.cos(a)).normalize(); const f = clamp((Wx.day - .47) / .5, 0, 1) * Math.PI; Wx.md.set(-.25, Math.sin(f) * .8 - .02, -Math.cos(f)).normalize(); if (Wx.day < .46) Wx.md.y = -.5;
  Wx.sunUp = e > -.05 ? 1 : 0; Wx.lk = Wx.sunUp ? smooth((e + .05) / .14) : smooth((-.05 - e) / .14); const lo = Math.cos(a) < 0 ? TK.dusk : TK.dawn; return e > .08 ? mixT(lo, TK.day, smooth((e - .12) / .4)) : mixT(TK.night, lo, smooth((e + .2) / .26));
}
function updateSky(dt) {
  if (!city.map) return; weatherRules(); const M = city.map, c = G.cam, u = skyMat.uniforms, play = G.state === 'play';
  if (Wx.mode === 'cycle' && play) Wx.day = (Wx.day + dt / 540) % 1;
  if (play && Wx.seq.length > 1) { Wx.hold -= dt; if (Wx.hold < 0) { Wx.i = (Wx.i + 1) % Wx.seq.length; Wx.hold = rnd(70, 110); setCond(Wx.seq[Wx.i]); if (!G.player?.dead) say(FRONT[Wx.name]); } }
  Wx.t = Math.min(1, Wx.t + dt / 18); const k = smooth(Wx.t), A = Wx.a, B = Wx.b; for (const q of ['cov', 'dk', 'rain', 'snow', 'ash', 'mist', 'bolt']) Wx[q] = lerp(A[q], B[q], k); Wx.fogK = lerp(A.fog, B.fog, k); Wx.sunK = lerp(A.sun, B.sun, k); Wx.wind0 = lerp(A.wind, B.wind, k);
  const gt = U.uTime.value; Wx.wind = Wx.wind0 * (.75 + .3 * Math.sin(gt * .37) + .25 * Math.sin(gt * .93 + 1)); Wx.push = .4 + Wx.wind * 2.4; U.uWindV.value = Wx.wind;
  { const t = wxTarget(Wx); t.wet = Math.max(t.wet, Wx.base * .55); Wx.wet += clamp(t.wet - Wx.wet, -.008 * dt, .05 * dt); Wx.lay += clamp(t.lay - Wx.lay, -.02 * dt, .022 * dt); }
  const T = timeNow(), g = clamp(Wx.cov ** 1.6 * .55 + Wx.dk * .55, 0, 1); Wx.top.copy(T.top).lerp(T.oTop, g); Wx.hor.copy(T.hor).lerp(T.oHor, g); Wx.fogC.copy(T.fog).lerp(T.oFog, g); Wx.lc.copy(T.c); Wx.night = T.night; Wx.dir.copy(Wx.sunUp ? Wx.sd : Wx.md); Wx.rays = T.rays;
  Wx.I = T.i * Math.pow(Wx.sunK, lerp(1.9, 1, T.night)) * Wx.lk; Wx.H = T.hi * (1 - .12 * Wx.dk);
  Wx.off.x = (Wx.off.x + (6 + 26 * Wx.wind) * dt) % 15000; Wx.off.y = (Wx.off.y - 98 * dt) % 11000; Wx.off.z += (2 + 8 * Wx.wind) * dt; const o2 = Wx.off2; if (o2) { o2.x += (1 + 13 * Wx.wind) * dt; o2.y -= (4.5 + 2 * Wx.snow) * dt; o2.z += (1 + 4 * Wx.wind) * dt; } Wx.cl.x += dt * (.004 + .013 * Wx.wind); Wx.cl.y += dt * .003;
  u.cov.value = Wx.cov; u.dk.value = Wx.dk; u.sunC.value.copy(Wx.mode === 'cycle' && !Wx.sunUp ? TK.dusk.c : T.c); U.uNight.value = Math.max(T.night, .28 * Wx.dk); U.uWet.value = Wx.wet; U.uSnow.value = Wx.lay; U.uRain.value = Math.min(1, Wx.rain); U.uRimC.value.copy(Wx.hor).multiplyScalar(lerp(.5, 7, smooth((T.night - .5) * 2)));
  scene.fog.color.copy(Wx.fogC); scene.fog.density = Math.min(.0062, M.fd0 * Wx.fogK); { const s = smokeP.m.material.uniforms; s.uSunV.value.copy(Wx.dir).transformDirection(camera.matrixWorldInverse); s.uDim.value = lerp(1, .42, U.uNight.value) + U.uFlash.value * .5; s.uSunK.value = clamp(Wx.I / 4.5, .12, 1); cityU.uSkyH.value.copy(Wx.hor); cityU.uSkyT.value.copy(Wx.top); s.fc.value.copy(Wx.fogC); s.fd.value = glowP.m.material.uniforms.fd.value = scene.fog.density; bloodP.m.material.uniforms.fc.value.copy(Wx.fogC); bloodP.m.material.uniforms.fd.value = scene.fog.density; }
  const f = (G.player || { pos: V() }).pos, tx = Math.round(f.x / 6) * 6, tz = Math.round(f.z / 6) * 6; sun.target.position.set(tx, 20, tz); sun.position.copy(sun.target.position).addScaledVector(Wx.dir, 700);
  U.uFlash.value = Math.max(0, U.uFlash.value - dt * 3.2); if (Wx.bolt > .3 && dt > 0) { Wx.boltT -= dt * Wx.bolt; if (Wx.boltT < 0) { Wx.boltT = rnd(4, 13); if (!play || !boltAt()) strike(play && Math.random() < .3); } }
  sun.color.copy(Wx.lc); sun.intensity = Wx.I * (1 + U.uFlash.value * 2.4); hemi.color.copy(T.hs); { const l = hemi.color.r * .3 + hemi.color.g * .59 + hemi.color.b * .11; hemi.color.lerp(_hg.setRGB(l, l, l), .5); } hemi.groundColor.copy(T.hg); hemi.intensity = Wx.H * (1 + U.uFlash.value * 1.6); renderer.toneMappingExposure = T.exp; scene.environmentIntensity = T.env; cockScene.environmentIntensity = T.env * .8; M.grade = T.grade; gradeFor(M); M.mistNow = Math.min(1.1, M.mist * .8 * lerp(1, .4, clamp((T.i * Wx.lk - 5) * 1.6, 0, 1) * (Wx.mode === 'map' ? 0 : 1)) + Wx.mist);
  if (rainM) { const r = rainM.material.uniforms; rainM.visible = Wx.rain > .01; r.k.value = Wx.rain; r.v.value.set(6 + 26 * Wx.wind, -98, 2 + 8 * Wx.wind); r.c.value.copy(Wx.hor).lerp(_c.setRGB(1, 1, 1), .25).multiplyScalar(lerp(1.1, 2, T.night)); const q = flakeM.material.uniforms, fl = Math.max(Wx.snow, Wx.ash * .75); flakeM.visible = fl > .01; q.k.value = fl; q.mx.value = Wx.ash / (Wx.ash + Wx.snow + .001); q.px.value = renderer.domElement.height; q.c.value.copy(Wx.hor).lerp(_c.setRGB(1, 1, 1), .5).multiplyScalar(lerp(1.15, .9, T.night) * (1 - .45 * q.mx.value)); }
  envT -= dt; if (envT <= 0) { const s = [Wx.top.r, Wx.top.g, Wx.hor.r, Wx.hor.g, Wx.hor.b, Wx.dir.x, Wx.dir.y, Wx.dir.z, Wx.cov, Wx.dk]; if (!envSig.length || s.some((v, i) => Math.abs(v - envSig[i]) > .035)) { envSig = s; bakeEnv(); } envT = 2.5; }
  if (play && dt > 0 && Wx.rain > .25 && every('spray', .05)) for (const w of G.units) if (!w.gone && w !== G.player && w.pos.distanceTo(c.position) < 260) { const h = pick(w.hits); if (h?.w) part(smokeP, { x: h.w.x + rnd(-3, 3), y: h.w.y + h.r * .9, z: h.w.z + rnd(-3, 3) }, { x: rnd(-3, 3) + Wx.wind * 5, y: rnd(1, 4), z: rnd(-3, 3) }, { life: .7, s: 1, grow: 3, a: .16 * Wx.rain, r: Wx.hor.r * 1.6, g: Wx.hor.g * 1.6, b: Wx.hor.b * 1.6, drag: 1, wind: 3 }); }
}
// what the weather does to the fight
function weatherRules() {
  const fogD = scene.fog ? scene.fog.density : .001; G.sight = clamp(1.15 / fogD - Wx.rain * 30, 150, 900); Wx.cool = 1 + Math.min(1, Wx.rain) * .25 + U.uSnow.value * .15 - Wx.ash * .2;
  const n = []; if (G.sight < 480) n.push(`LOCK RANGE ${Math.round(G.sight / 10) * 10} M`); if (Wx.bolt > .4) n.push('LIGHTNING: STAY LOW'); if (U.uSnow.value > .3) n.push('ICE: LEGS SLOW, POOR GRIP'); if (Wx.cool > 1.08) n.push(`COOLING +${Math.round((Wx.cool - 1) * 100)}%`); else if (Wx.cool < .92) n.push(`ASH IN VENTS: COOLING ${Math.round((Wx.cool - 1) * 100)}%`); G.wxNote = n.slice(0, 2).join('     ');
}
// a bolt looks for the tallest thing about. In the air over the rooftops, that is you
function boltAt() {
  if (Net.on) return false; const L = G.units.filter(u => !u.dead && !u.under && (u.fly || u.perch || (!u.grounded && u.pos.y > 26) || Math.random() < .05)); if (!L.length || Math.random() < .35) return false; const u = pick(L), at = u.bone('head', 0, 6, 0), c = G.cam.position; zap(V(at.x + rnd(-90, 90), 520, at.z + rnd(-90, 90)), at, { w: .7, col: [3.4, 4.2, 6.5], dur: .34, jag: .16, n: 6, forks: 7 }); for (let i = 0; i < 3; i++) zap(at, u.bone(pick(['laL', 'laR', 'hip']), 0, -8, 0), { w: .16, dur: .4 }); U.uFlash.value = settings.flashes ? 1.3 : .2; Wx.boltD.set(at.x - c.x, 400, at.z - c.z).normalize(); lightAt(at, 0xbfd4ff, 12000, .4, 320); sparks(at, 40, [2.4, 3, 5], 60); setTimeout(() => G.state === 'play' && S.thunder(at.distanceTo(c)), 60);
  if (u === G.player) { u.emp = 3.2; u.heat = Math.min(96, u.heat + 14); G.core = Math.min(1, (G.core || 0) + .35); addTrauma(.5); cockSparks(20); feed('LIGHTNING STRIKE: SYSTEMS DOWN, CORE CHARGED', true); } else { u.stag = Math.max(u.stag, 2); if (u === G.target || at.distanceTo(c) < 300) feed(u.name + ' STRUCK BY LIGHTNING', true); } empNear(at, 80, 1.6, u); return true;
}
function empNear(at, r, t, skip) { const p = G.player; for (const u of G.units) if (u !== skip && !u.dead && !u.under && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < r) { if (u === p) { u.emp = Math.max(u.emp || 0, t); cockSparks(8); say('Electrical surge.', true); } else if (!u.isK && !u.remote) u.stag = Math.max(u.stag, 1.1); } }
// lightning: somewhere over the city, or onto the tallest thing nearby
function strike(near) {
  const c = G.cam.position, fw = V(0, 0, -1).applyQuaternion(G.cam.quaternion), az = Math.atan2(fw.x, -fw.z) + rnd(-1.1, 1.1) * (Math.random() < .75 ? .75 : 2.4); let D = rnd(650, 2100), x, z, y = -4;
  if (near && G.player) { let b = null; for (let i = 0; i < 26; i++) { const a = az + rnd(-.5, .5), r = rnd(130, 380), X = c.x + Math.sin(a) * r, Z = c.z - Math.cos(a) * r, h = rayCity(V(X, 240, Z), V(0, -1, 0), 236, 1); const Y = h && h.t > 0 ? 240 - h.t : 0; if (Y > 24 && (!b || Y > b[1])) b = [X, Y, Z, r]; } if (b) [x, y, z, D] = b; else near = false; }
  if (!near) { x = c.x + Math.sin(az) * D; z = c.z - Math.cos(az) * D; }
  const fl = (settings.flashes ? 1 : .18) * (near ? 1.35 : clamp(1.25 - D / 2600, .4, 1)), topP = V(x + rnd(-140, 140), rnd(420, 560) + D * .12, z + rnd(-90, 90)), at = V(x, y, z); Wx.boltD.copy(topP).sub(c).normalize(); U.uFlash.value = fl;
  const go = () => { zap(topP, at, { w: near ? .5 : .3 + D * .00055, col: [3.4, 4.2, 6.5], dur: near ? .34 : .28, jag: .16, n: 6, forks: 7 }); }; go(); setTimeout(() => { if (G.state === 'play' || G.state === 'menu') { U.uFlash.value = fl * .9; go(); } }, 95);
  if (near) { empNear(at, 95, 1.7); lightAt(at.clone().add(V(0, 8, 0)), 0xbfd4ff, 14000, .4, 420); explosion(at, 1.1); zap(at, at.clone().add(jit(18)), { w: .25, dur: .3 }); for (let i = 0; i < 12; i++) fire({ x: x + rnd(-4, 4), y: y + 1, z: z + rnd(-4, 4) }, 1.4); for (let i = 0; i < 8; i++) addDebris(at, V(rnd(-24, 24), rnd(8, 34), rnd(-24, 24)), rnd(.8, 2), .4); shakeAt(at, .5, 420); }
  if (G.state === 'play') setTimeout(() => G.state === 'play' && S.thunder(D), Math.min(3800, D * (near ? .6 : 1.9)));
}
function weatherSound() { const p = G.state === 'play', br = typeof breach !== 'undefined' ? breach.v : 0, inn = !outside(); loopSet('rain', p ? Wx.rain * (.05 + br * .1 + (inn ? 0 : .05)) : 0); loopSet('patter', p && inn ? Wx.rain * .3 : 0); loopSet('gale', p ? clamp(Wx.wind - .25, 0, 1.2) * (.12 + br * .1) : 0); }
