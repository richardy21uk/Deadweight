// ============================================================ CINEMATIC LIGHTING: runs on the world only, before the cockpit is drawn over it
// contact shadows, street and water reflections, sun shafts, ground mist, camera motion blur
const FSV = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const FSH = `varying vec2 vUv;uniform sampler2D tC,tD,tA,tR;uniform mat4 uPI,uCW,uVP,uPV;uniform vec2 uRes,uSun;uniform float uT,uWetA,uShore,uMist,uRay,uBlur,uAO,uSSR,uSunOn;uniform vec3 uCam,uFog,uSunC,uSunD;` + NOISE + `
vec3 vpos(vec2 u){vec4 v=uPI*vec4(u*2.-1.,texture2D(tD,u).r*2.-1.,1.);return v.xyz/v.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
class WorldFX extends Pass {
  constructor(q) {
    super(); this.q = q; const u = this.u = { tC: { value: null }, tD: { value: null }, tA: { value: null }, tR: { value: null }, uPI: { value: new THREE.Matrix4() }, uCW: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uPV: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() }, uSun: { value: new THREE.Vector2() }, uT: U.uTime, uWetA: U.uWet, uShore: { value: -446 }, uMist: { value: .5 }, uRay: { value: .5 }, uBlur: { value: 0 }, uAO: { value: 1 }, uSSR: { value: q.fx > 1 ? 1 : 0 }, uSunOn: { value: 0 }, uCam: { value: new THREE.Vector3() }, uFog: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3() } };
    const mk = f => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: FSV, fragmentShader: FSH + f, depthTest: false, depthWrite: false, toneMapped: false })), rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.a = rt(); this.r = rt();
    this.qa = mk(`void main(){float d=texture2D(tD,vUv).r;float ao=1.;vec3 p=vpos(vUv);if(d<.99999){vec2 e=1./uRes;vec3 a=vpos(vUv+vec2(e.x,0.))-p,b=p-vpos(vUv-vec2(e.x,0.)),c=vpos(vUv+vec2(0.,e.y))-p,f=p-vpos(vUv-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(f.z)?c:f));
      float o=0.,r0=ign(gl_FragCoord.xy)*6.283;for(int k=0;k<2;k++){float R=k==0?2.6:11.;float pr=clamp(R*uVP[1][1]*0.+R/(-p.z)*.75,e.y*2.,.16);for(int i=0;i<8;i++){float fi=(float(i)+.5)/8.;float an=r0+fi*14.;vec2 u=vUv+vec2(cos(an)*uRes.y/uRes.x,sin(an))*pr*fi;vec3 v=vpos(u)-p;float l=length(v)+1e-3;o+=max(0.,dot(v/l,n)-.12-(-p.z)*.0004)*smoothstep(R*1.2,R*.15,l);}}
      ao=clamp(1.-o/16.*2.7,0.,1.);ao=mix(ao,1.,smoothstep(350.,900.,-p.z));}
      float ray=0.;if(uSunOn>.01){vec2 dl=(uSun-vUv)/30.;vec2 u=vUv+dl*ign(gl_FragCoord.xy);float w=1.;for(int i=0;i<30;i++){vec2 q=clamp(u,.001,.999);ray+=step(.99999,texture2D(tD,q).r)*w*smoothstep(.75,.0,length((q-uSun)*vec2(uRes.x/uRes.y,1.)));w*=.955;u+=dl;}ray/=16.;}
      gl_FragColor=vec4(ao,ray*uSunOn,-p.z,1.);}`);
    this.qr = mk(`void main(){gl_FragColor=vec4(0.);if(uSSR<.5)return;float d=texture2D(tD,vUv).r;if(d>.99999)return;vec3 v=vpos(vUv);vec3 w=(uCW*vec4(v,1.)).xyz;bool sea=w.z<uShore&&w.y<-2.5;if(!sea&&(uWetA<.05||w.y>.9))return;
      float pud=sea?1.:smoothstep(.44,.6,fbm2(w.xz*.045+9.));float dist=length(v);vec2 g=sea?vec2(fbm2(w.xz*.06+uT*.4)-.47,fbm2(w.xz*.06+7.+uT*.35)-.47)*.16:(vec2(vn2(w.xz*1.7+uT*2.),vn2(w.xz*1.7+31.-uT*2.))-.5)*mix(.05,.014,pud);
      vec3 n=normalize(vec3(g.x,1.,g.y)),V=normalize(w-uCam),r=reflect(V,n);if(r.y<.01)r.y=.01;float jit=ign(gl_FragCoord.xy);float t=1.2+jit*1.6;vec2 hu=vec2(-1.);for(int i=0;i<34;i++){vec4 c=uVP*vec4(w+r*t,1.);if(c.w<1.)break;vec2 q=c.xy/c.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float sd=-vpos(q).z;if(c.w>sd+.25&&c.w-sd<4.+t*.22){float lo=t/1.19,hi=t;for(int j=0;j<4;j++){float m=(lo+hi)*.5;vec4 k=uVP*vec4(w+r*m,1.);vec2 z=k.xy/k.w*.5+.5;if(k.w>-vpos(z).z+.25)hi=m;else lo=m;q=z;}hu=q;break;}t*=1.19;}
      if(hu.x<0.)return;float fr=.05+.95*pow(1.-max(dot(-V,n),0.),4.);vec2 ed=smoothstep(vec2(0.),vec2(.1),hu)*smoothstep(vec2(0.),vec2(.1),1.-hu);float a=clamp(fr*2.1,0.,1.)*mix(.42,1.,pud)*ed.x*ed.y*(sea?.8:min(1.,uWetA));gl_FragColor=vec4(min(texture2D(tC,hu).rgb,vec3(9.)),a);}`);
    this.qc = mk(`void main(){float d=texture2D(tD,vUv).r;vec3 v=vpos(vUv);vec3 w=(uCW*vec4(v,1.)).xyz;vec3 c=texture2D(tC,vUv).rgb;
      if(uBlur>0.){vec4 pv=uPV*vec4(w,1.);vec2 vel=(vUv-(pv.xy/pv.w*.5+.5))*uBlur;float m=length(vel);if(pv.w>0.&&m>.0008){vel*=min(1.,.035/m);float j=ign(gl_FragCoord.xy)-.5;vec3 s=c;for(int i=1;i<8;i++)s+=texture2D(tC,clamp(vUv+vel*((float(i)+j)/7.-.5),.001,.999)).rgb;c=s/8.;}}
      vec2 e=2./uRes;float A=0.,W=0.,ray=0.;for(int x=-2;x<=1;x++)for(int y=-2;y<=1;y++){vec3 s=texture2D(tA,vUv+(vec2(float(x),float(y))+.5)*e).rgb;float k=exp(-abs(s.z+v.z)/(1.+-v.z*.012));A+=s.x*k;W+=k;ray+=s.y;}A=W>.01?A/W:1.;ray/=16.;
      if(d<.99999){float lu=dot(c,vec3(.3,.59,.11));c*=mix(1.,pow(A,1.25),uAO*(1.-smoothstep(.55,1.6,lu)));}
      if(uSSR>.5){vec4 s=vec4(0.);float sw=0.;for(int i=-3;i<=3;i++){vec4 q=texture2D(tR,vUv+vec2(float(i-(i/2)*2)*.6,float(i)*1.7)*e);s+=vec4(q.rgb*q.a,q.a);sw+=1.;}if(s.a>.001){vec3 rc=s.rgb/s.a;c=mix(c,rc,clamp(s.a/sw,0.,.92));}}
      vec3 V=normalize(w-uCam);float ph=pow(max(dot(V,uSunD),0.),6.);float dist=d<.99999?length(v):1600.;
      float hy=d<.99999?max(w.y,0.):60.;float ms=uMist*(1.-exp(-dist*.0036))*exp(-hy/17.)*(.45+1.1*fbm2(w.xz*.011+vec2(uT*.05,uT*.02)));vec3 mc=uFog*1.15+uSunC*ph*.35;c=mix(c,mc,clamp(ms,0.,.8));
      c+=uSunC*ray*uRay*(.25+ph*1.3);gl_FragColor=vec4(c,1.);}`);
  }
  setSize(w, h) { this.u.uRes.value.set(w, h); this.a.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.r.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
  render(R, wb, rb, dt) {
    const u = this.u, c = camera, s = V_a.set(...(city.map?.sunD || [0, 1, 0])).normalize(); u.tC.value = rb.texture; u.tD.value = rb.depthTexture; u.uPI.value.copy(c.projectionMatrixInverse); u.uCW.value.copy(c.matrixWorld); u.uVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u.uCam.value.setFromMatrixPosition(c.matrixWorld); u.uSunD.value.copy(s);
    if (this.cut || G.camCut) { this.pv = null; G.camCut = false; } if (!this.pv) this.pv = u.uVP.value.clone(); u.uPV.value.copy(this.pv); this.pv.copy(u.uVP.value); u.uBlur.value = settings.blur && this.q.fx > 1 && dt > 0 ? Math.min(1.1, .5 * (1 / 60) / dt + .2) : 0;
    const p = V_b.copy(c.position).addScaledVector(s, 1000).project(c), on = p.z < 1; u.uSun.value.set(p.x * .5 + .5, p.y * .5 + .5); const M = city.map; u.uSunOn.value = on && M ? smooth(1.6 - Math.max(Math.abs(p.x), Math.abs(p.y))) : 0; if (M) { u.uFog.value.set(M.fog); u.uSunC.value.set(M.sunC); u.uMist.value = M.mist ?? .5; u.uRay.value = M.rays ?? .4; u.uShore.value = SHORE; }
    const ac = R.autoClear; R.autoClear = false; R.setRenderTarget(this.a); this.qa.render(R); u.tA.value = this.a.texture; if (u.uSSR.value) { R.setRenderTarget(this.r); this.qr.render(R); } u.tR.value = this.r.texture; R.setRenderTarget(this.renderToScreen ? null : wb); this.qc.render(R); R.autoClear = ac;
  }
  dispose() { this.a.dispose(); this.r.dispose(); for (const q of [this.qa, this.qr, this.qc]) { q.material.dispose(); q.dispose(); } }
}
const V_a = new THREE.Vector3(), V_b = new THREE.Vector3();
