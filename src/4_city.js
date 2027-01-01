// ============================================================ CITY: every building is a grid of destructible chunks
const CS = 8, N = 179, NY = 22, HALF = N * CS / 2, SHORE = -HALF - 14;
const MAPS = {
  harbour: { key: 'harbour', name: 'Port Halcyon', blurb: 'Neon harbour district. Night, heavy storm.', seed: 11, night: 1, wet: 1, rain: 1, lit: .3, tall: 1, signs: 1, styles: [0, 1, 1, 2, 4], tint: [.93, .95, 1], mist: .62, rays: .22, grade: [[.95, 1, 1.08], [1.05, 1, .94], .16, 1.1], fog: 0x18222e, fd: .00155, fd0: .00098, sunC: 0x9fb8e8, sunI: 1.5, sunD: [-.45, .62, .5], hemi: [0x5a7498, 0x20242c, 1.5], top: 0x0a1018, hor: 0x33475a, env: .55, exp: 1.25, dust: [.15, .17, .2], storm: true },
  meridian: { key: 'meridian', name: 'Meridian Financial', blurb: 'Glass towers at sundown. Clear skies.', seed: 77, night: .35, wet: 0, rain: 0, lit: .22, tall: 1.45, signs: .3, styles: [0, 0, 4, 4, 1], tint: [1, .97, .92], mist: .34, rays: .85, grade: [[.86, .97, 1.16], [1.08, 1, .9], .4, 1.12], fog: 0xb98f78, fd: .0007, fd0: .0007, sunC: 0xffb478, sunI: 6.4, sunD: [.55, .36, .52], hemi: [0x7f9fdc, 0x5a4a48, 1.5], top: 0x2a4f92, hor: 0xe8a070, env: .95, exp: .92, dust: [.62, .5, .4] },
  vostra: { key: 'vostra', name: 'Old Vostra', blurb: 'Brick and smokestacks under falling ash.', seed: 205, night: .12, wet: .35, rain: 0, ash: 1, lit: .12, tall: .62, signs: .15, styles: [2, 2, 3, 1, 2], tint: [1, .93, .88], mist: .7, rays: .75, grade: [[.92, .98, 1.1], [1.07, 1.01, .92], .46, 1.05], fog: 0x8f8a86, fd: .0016, fd0: .00115, sunC: 0xffd9a8, sunI: 4.2, sunD: [-.62, .4, .5], hemi: [0x9fb0c8, 0x5a5450, 1.15], top: 0x59636f, hor: 0xc2ab94, env: .7, exp: .98, dust: [.55, .53, .5] }
};
const groundH = (x, z) => z > SHORE ? 0 : Math.max(-20, (z - SHORE) * .3 - 5);

const cityU = { uHeap: { value: null }, uSkyH: { value: new THREE.Color() }, uSkyT: { value: new THREE.Color() }, uAx: { value: null }, uLot: { value: null }, uLit: { value: .4 } };
const FACADE_V = `attribute vec3 aCell;attribute vec4 aInfo;attribute float aDmg;varying vec3 vP,vN,vView;flat varying vec4 vI;varying float vDm;varying vec3 vL;varying vec2 vWp;flat varying vec3 vSz;`;
const FACADE_F = `varying vec3 vP,vN,vView;flat varying vec4 vI;varying float vDm;varying vec3 vL;varying vec2 vWp;flat varying vec3 vSz;uniform float uLit;uniform sampler2D uHeap;uniform vec3 uSkyH,uSkyT;
vec3 fEm;float fRo,fMe;vec2 fBump;
float gFur=0.;vec3 rEm;
float ln1(float x,float w,float f){return 1.-smoothstep(w,w+f,abs(x));}
float bx2(vec2 p,vec2 c,vec2 h,float f){vec2 q=abs(p-c)-h;return 1.-smoothstep(0.,f,max(q.x,q.y));}
// broken concrete: aggregate, form lines, stubs of bar, never a flat grey
vec3 conc(vec2 uv,float fw){float l=1.-smoothstep(.01,.09,fw),a=fbm2(uv*1.3),b=vn2(uv*19.),d=vn2(uv*47.);vec3 c=vec3(.36,.345,.32)*(.55+.75*a);c*=mix(1.,.72+.38*b+.2*d,l);vec2 g=uv*16.,i=floor(g);float s=h21(i),r=length(fract(g)-.5-.25*(vec2(h21(i+7.),h21(i+3.))-.5));c=mix(c,mix(vec3(.5,.45,.38),vec3(.2,.2,.21),fract(s*7.)),step(.6,s)*smoothstep(.34,.26,r)*l*.75);float cr=abs(fbm2(uv*2.1+7.)-.49);c*=1.-.55*smoothstep(.0035+fw*.6,0.,cr)*smoothstep(.4,.6,vn2(uv*.6));c=mix(c,vec3(.2,.095,.05),smoothstep(.66,.8,fbm2(uv*vec2(1.6,.5)+20.))*.35);return c;}
vec3 floorCol(vec2 uv,float sd,float st,float f,out float ro){float h=fract(sd*23.7+.0),l=1.-smoothstep(.03,.22,f),b=fbm2(uv*2.1);vec3 c;ro=.8;bool home=st>1.5&&st<2.7||st>4.5&&st<5.9;
 if(home?h<.62:h<.22){float r=floor(uv.y/.14);float x=uv.x+h21(vec2(r,sd))*3.;vec2 id=vec2(floor(x/1.5),r);float k=h21(id+3.),gr=vn2(vec2(x*2.+k*30.,uv.y*70.))*.6+vn2(vec2(x*9.+k*9.,uv.y*160.))*.4;c=mix(vec3(.3,.17,.085),vec3(.5,.32,.17),k*.7+.15)*mix(.95,.68+.55*gr,l);c*=1.-.6*max(ln1(fract(uv.y/.14)*.14,.003,f),ln1(fract(x/1.5)*1.5,.003,f))*l;ro=.45;}
 else if(h<.55){vec2 p=uv/.6,i=floor(p);float k=h21(i+sd*9.);c=mix(vec3(.12,.15,.2),vec3(.22,.21,.2),step(.5,fract(sd*41.)))*(.8+.35*k);c*=mix(1.,.6+.7*vn2(uv*(mod(i.x+i.y,2.)<.5?vec2(300.,26.):vec2(26.,300.))*.5),l);c+=vec3(.1,.05,.02)*step(.86,k);vec2 e=(.5-abs(fract(p)-.5))*.6;c*=1.-.35*(1.-smoothstep(0.,.008+f,min(e.x,e.y)))*l;ro=.97;}
 else if(h<.8){vec2 p=uv/.45,i=floor(p);c=mix(vec3(.55,.53,.49),vec3(.2,.2,.21),mod(i.x+i.y,2.)*step(.5,fract(sd*17.)))*(.85+.2*h21(i));vec2 e=(.5-abs(fract(p)-.5))*.45;c*=1.-.55*(1.-smoothstep(.003,.006+f,min(e.x,e.y)))*l;ro=.3;}
 else{c=vec3(.42,.4,.37);vec2 g=uv*34.,i=floor(g);float s=h21(i);c=mix(c,mix(vec3(.62,.58,.5),vec3(.18,.15,.14),fract(s*9.)),step(.45,s)*l*smoothstep(.45,.3,length(fract(g)-.5)));ro=.28;}
 float du=smoothstep(.42,.72,fbm2(uv*.8+sd*5.));c=mix(c,vec3(.36,.34,.31)*(.7+.5*b),du*.6);ro=mix(ro,.95,du*.7);vec2 g=uv*5.,i=floor(g);float s=h21(i+sd);c=mix(c,vec3(.5,.48,.43)*(.6+.6*fract(s*5.)),step(.8,s)*smoothstep(.16*fract(s*31.)+.05,.03,length(fract(g)-.5-.3*(fract(s*vec2(13.,29.))-.5)))*l);return c;}
vec3 ceilCol(vec2 uv,float sd,float st,float f,out float ro){float l=1.-smoothstep(.03,.22,f);ro=.95;vec2 p=uv/.6,i=floor(p),e=(.5-abs(fract(p)-.5))*.6;float k=h21(i+sd*13.);bool home=st>1.5&&st<2.7;if(home){vec3 c=vec3(.6,.58,.53)*(.75+.3*fbm2(uv*1.2+sd));c*=1.-.3*smoothstep(.6,.75,fbm2(uv*.6+sd*3.));return c;}
 vec3 c=vec3(.56,.555,.53)*(.88+.16*k);c*=1.-.28*l*step(.62,vn2(uv*62.))-.1*l*vn2(uv*30.);c=mix(c,vec3(.4,.31,.2),.5*step(.9,fract(k*7.))*smoothstep(.45,.1,length(fract(p)-.5)));
 float gone=step(.83,fract(k*31.));vec3 v=vec3(.035)+vec3(.3,.31,.32)*ln1(fract(uv.y/1.7)*1.7-.6,.1,f)*(.5+.5*sin((fract(uv.y/1.7)*1.7-.5)*15.))+vec3(.32,.05,.03)*ln1(fract(uv.x/2.3)*2.3-.9,.035,f)+vec3(.2,.13,.04)*ln1(fract(uv.x/3.1+.02*sin(uv.y*3.))*3.1-1.9,.015,f);c=mix(c,v,gone);
 c=mix(c,vec3(.68),(1.-smoothstep(.012,.016+f,min(e.x,e.y)))*l);float vent=step(.93,fract(k*57.))*(1.-gone);c=mix(c,vec3(.45)*step(.4,fract(length(fract(p)-.5)*13.)),vent*step(max(e.x,e.y),.3)*step(.07,min(e.x,e.y))*l);return c;}
// uv.y runs up from the slab: the floor surface is at .56, the ceiling just under 4
vec3 wallCol(vec2 uv,float ed,float sd,float st,float f,out float ro){float y=fract(uv.y/4.)*4.-.56,lv=floor(uv.y/4.),h=fract(sd*19.3+lv*.37),l=1.-smoothstep(.02,.16,f);ro=.85;bool home=st>1.5&&st<2.7||st>4.5&&st<5.9;vec3 A=.42+.16*cos(6.28*(vec3(0.,.12,.24)+h*3.)),c;A=mix(vec3(dot(A,vec3(.33)))*1.15,A,home?.85:.4);
 if(home&&h<.4){float s=fract(uv.x/.16);c=A*(.9+.16*step(.5,s));vec2 p=vec2(uv.x/.32,y/.4),i=floor(p);p.x+=.5*mod(i.y,2.);vec2 q=(fract(p)-.5)*vec2(.32,.4);float a=atan(q.y,q.x),r=length(q);c=mix(c,A*1.35+.04,l*(1.-smoothstep(.055+.03*cos(a*4.),.065+.03*cos(a*4.)+f,r))*.7);c=mix(c,A*.6,l*ln1(r-.1-.015*cos(a*8.),.004,f)*.6);}
 else if(h<.62){c=mix(A*.62,A*1.2+.05,smoothstep(1.12,1.12+f,y));c=mix(c,vec3(.55,.52,.46),ln1(y-1.12,.03,f));c*=.93+.1*fbm2(uv*3.);}
 else if(h<.8){vec2 b=uv*vec2(4.6,13.);b.x+=.5*mod(floor(b.y),2.);vec2 g=(.5-abs(fract(b)-.5))/vec2(4.6,13.);c=mix(vec3(.4,.19,.13),vec3(.52,.3,.2),h21(floor(b)))*(.75+.4*vn2(uv*23.));c=mix(vec3(.45,.43,.4),c,mix(1.,smoothstep(.004,.009+f,min(g.x,g.y)),l));if(fract(sd*7.7)<.6)c=mix(c,vec3(.62,.6,.56)*(.85+.2*fbm2(uv*4.)),.82);ro=.95;}
 else{c=vec3(.6,.59,.56)*(.9+.12*fbm2(uv*2.));c*=1.-.18*l*ln1(fract(uv.x/1.2)*1.2-.6,.004,f);}
 // skirting, sockets, switches
 float sk=step(y,.13);c=mix(c,mix(vec3(.6,.58,.54),vec3(.12),step(.6,fract(h*11.))),sk);c*=1.-.5*ln1(y-.13,.006,f)*l;c*=mix(1.,.62+.38*smoothstep(0.,.5,y),.8)*mix(1.,.75+.25*smoothstep(3.44,2.9,y),1.);
 float cx=floor(uv.x/2.4),X=fract(uv.x/2.4)*2.4,k=h21(vec2(cx,lv)+sd*31.),k2=fract(k*17.3);
 {vec2 p=vec2(X-.35,y-.32);float s=bx2(p,vec2(0.),vec2(.075,.045),f);c=mix(c,vec3(.75,.74,.7),s);c=mix(c,vec3(.05),l*max(bx2(abs(p),vec2(.034,-.004),vec2(.011,.011),f*.6),0.));}
 if(ed>.0){bool room=ed>.02;
 if(k<.24){float w=.46;vec2 p=vec2(X-1.3,y);float fr=bx2(p,vec2(0.,1.03),vec2(w+.09,1.12),f),dr=bx2(p,vec2(0.,1.),vec2(w,1.02),f);vec3 dc=mix(vec3(.34,.2,.11)*(.75+.5*vn2(vec2(uv.x*55.,y*2.5))),vec3(.5,.5,.47),step(.5,k2));vec2 pn=abs(vec2(abs(p.x)-.21,mod(p.y,.92)-.5));float inn=ln1(max(pn.x-.14,pn.y-.33),.012,f);dc*=1.-.4*inn*l;c=mix(c,vec3(.55,.52,.47),fr);c=mix(c,dc,dr);c*=1.-.6*ln1(max(abs(p.x)-w,p.y-2.02),.006,f)*step(0.,p.y);c=mix(c,vec3(.75,.66,.4),(1.-smoothstep(.028,.032+f,length(p-vec2(.37,1.)))));ro=mix(ro,.45,dr);}
 else if(k<.62){float w=.28+.35*k2,hh=.22+.2*fract(k*37.);vec2 p=vec2(X-1.25,y-1.62),t=p;float a=(fract(k*71.)-.5)*.3*step(.6,fract(k*53.));t=vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));float sh=bx2(t+vec2(-.02,.03),vec2(0.),vec2(w,hh),.05),o=bx2(t,vec2(0.),vec2(w,hh),f),i=bx2(t,vec2(0.),vec2(w-.03,hh-.03),f),m=bx2(t,vec2(0.),vec2(w-.09,hh-.08),f);c*=1.-.35*sh;c=mix(c,k2<.5?vec3(.05,.045,.04):vec3(.45,.3,.14),o);c=mix(c,vec3(.72,.7,.65),i);vec2 z=t*3.+k*40.;vec3 art=.4+.35*cos(6.28*(vec3(0.,.2,.45)+fbm2(z)*1.6+k*3.));art=mix(vec3(dot(art,vec3(.33))),art,.42)*vec3(1.,.93,.82);if(k2>.62){float hz=vn2(vec2(t.x*9.+k*30.,2.))*.12;art=mix(vec3(.5,.62,.75),mix(vec3(.14,.24,.1),vec3(.35,.3,.18),step(.5,fract(k*91.))),smoothstep(hz,hz-.02,t.y+.03));}c=mix(c,art,m);ro=mix(ro,.2,i);}
 else if(k<.76&&!home){vec2 p=vec2(X-1.2,y-1.6);float o=bx2(p,vec2(0.),vec2(.95,.52),f),i=bx2(p,vec2(0.),vec2(.92,.49),f);c=mix(c,vec3(.55),o);vec3 wb=vec3(.82,.83,.82);float r=floor((p.y+.5)/.13),tx=step(.35,vn2(vec2(p.x*34.+r*9.,r*3.)))*step(abs(fract((p.y+.5)/.13)-.5),.2+.12*vn2(vec2(p.x*60.,r)))*step(p.x,-.1+.6*h21(vec2(r,k)))*step(-.8,p.x)*step(.3,h21(vec2(r,k*3.)));wb=mix(wb,mix(vec3(.1,.15,.5),vec3(.6,.08,.06),step(.6,h21(vec2(r,9.)))),tx*l*.8);float bar=step(.45,p.x)*step(p.x,.85)*step(p.y,-.3+.55*h21(vec2(floor(p.x*10.),k)))*step(-.35,p.y)*step(.25,fract(p.x*10.));wb=mix(wb,vec3(.1,.4,.3),bar*l*.8);c=mix(c,wb,i);ro=mix(ro,.25,i);}
 else if(k<.86){vec2 p=vec2(X-1.2,y-.42);float o=bx2(p,vec2(0.),vec2(.6,.27),f);float s=.5+.5*sin(p.x*62.);c*=1.-.3*bx2(p,vec2(.0,-.05),vec2(.64,.3),.08);c=mix(c,vec3(.68,.67,.63)*(.55+.5*s*l+.25*(1.-l)),o);}
 else if(k<.93){vec2 p=vec2(X-1.2,y-2.45);float r=length(p);c=mix(c,vec3(.04),1.-smoothstep(.17,.172+f,r));c=mix(c,vec3(.8),1.-smoothstep(.155,.157+f,r));float a=atan(p.x,p.y);c=mix(c,vec3(.05),l*step(.12,r)*step(r,.145)*step(abs(fract(a*1.9099)-.5),.06));vec2 q=vec2(cos(k*40.),sin(k*40.));c=mix(c,vec3(.05),l*(ln1(dot(p,vec2(-q.y,q.x)),.006,f)*step(0.,dot(p,q))*step(r,.11)+ln1(p.x*.6+p.y*.2,.005,f)*step(0.,p.y)*step(r,.13)));}}
 // plaster: scuffs, drips of damp, and patches knocked off down to the brick
 float dm=fbm2(uv*.8+sd*9.),hole=smoothstep(.68,.692,dm+.09*(vn2(uv*5.)-.5));vec2 b=uv*vec2(4.6,13.);b.x+=.5*mod(floor(b.y),2.);vec2 g=(.5-abs(fract(b)-.5))/vec2(4.6,13.);vec3 bk=mix(vec3(.33,.32,.3),mix(vec3(.38,.18,.12),vec3(.46,.26,.17),h21(floor(b)))*(.7+.4*vn2(uv*21.)),smoothstep(.004,.01+f,min(g.x,g.y)));c=mix(c,vec3(.6,.58,.54),smoothstep(.66,.672,dm+.09*(vn2(uv*5.)-.5)));c=mix(c,bk,hole);ro=mix(ro,.95,hole);c*=1.-.35*smoothstep(.6,.85,vn2(vec2(uv.x*1.7,uv.y*.22+sd)));{float m=1.-smoothstep(.004,.03,f);c*=mix(1.,.9+.13*vn2(uv*95.)+.09*vn2(uv*230.),m);c*=1.-.22*m*smoothstep(.72,.8,vn2(uv*vec2(7.,31.)+sd))*smoothstep(1.4,.3,y);c=mix(c,c*1.25+.04,m*.5*smoothstep(.88,.9,vn2(uv*13.+sd*3.)));}float cr=abs(fbm2(uv*1.7+sd*3.)-.5);c*=1.-.45*smoothstep(.0025+f*.5,0.,cr)*smoothstep(.45,.6,vn2(uv*.45+sd));return c;}
float rbox(vec3 o,vec3 id,vec3 a,vec3 b){vec3 p=(a-o)*id,q=(b-o)*id,m=min(p,q),M=max(p,q);float n=max(max(m.x,m.y),m.z),f=min(min(M.x,M.y),M.z);return n<f&&n>0.?n:1e5;}
vec3 roomCol(vec2 uv,vec2 sz,float dep,vec3 d,float h,out float lum){
 rEm=vec3(0);vec3 o=vec3(uv*sz,0.);vec3 t3=vec3(((d.x>0.?sz.x:0.)-o.x)/d.x,((d.y>0.?sz.y:0.)-o.y)/d.y,dep/max(d.z,.02));float t=min(min(t3.x,t3.y),t3.z);vec3 q=o+d*t;
 vec3 wall=mix(vec3(.75,.7,.62),vec3(.5,.6,.68),h);wall=mix(wall,vec3(.7,.45,.35),step(.86,fract(h*7.)));vec3 c;
 if(gFur>.5){float rk;float fz=.012;if(t==t3.y){if(d.y>0.){c=ceilCol(q.xz+h*40.,h,1.,fz,rk)*2.;vec2 lg=abs(fract(q.xz/vec2(2.4,1.8))-.5)*vec2(2.4,1.8);c+=step(lg.x,.55)*step(lg.y,.25)*1.1;}else c=floorCol(q.xz+h*40.,h,h*3.,fz,rk)*2.1;}else c=wallCol(vec2((t==t3.z?q.x:q.z)+floor(h*9.)*3.,q.y+.56),2.,h*7.+(t==t3.z?0.:3.),h*3.,fz,rk)*(t==t3.z?1.4:1.1);}
 else if(t==t3.y)c=d.y>0.?vec3(.95)+step(.62,fract(q.x*.5))*1.5:vec3(.32,.27,.23);else if(t==t3.z){c=wall*.85;c*=1.-.75*step(q.y,1.1+h)*step(.35,fract(q.x*.45+h));}else c=wall*.6;
 lum=1.-.55*q.z/dep;
 if(gFur>.5){vec3 id=1./(d+vec3(1e-4));float h2=fract(h*13.7),h3=fract(h*41.3),h4=fract(h*97.1),w=min(sz.x*.42,1.9),bt=1e5,k;vec3 bc=c;
  vec3 a=vec3(sz.x*(.08+.4*h2),0.,dep*(.22+.25*h3));vec3 wd=mix(vec3(.5,.36,.22),vec3(.62,.62,.6),step(.5,h4));
  k=rbox(o,id,a+vec3(0.,.62,0.),a+vec3(w,.76,.85));if(k<bt){bt=k;bc=wd;}
  k=rbox(o,id,a+vec3(.06,0.,.06),a+vec3(w*.3,.62,.8));if(k<bt){bt=k;bc=wd*.7;}
  k=rbox(o,id,a+vec3(w*.45,.76,.5),a+vec3(w*.45+.6,1.18,.56));if(k<bt){bt=k;bc=vec3(.05);rEm=vec3(.25,.5,.75)*step(.35,h3);}
  k=rbox(o,id,a+vec3(w*.4,.42,1.1),a+vec3(w*.4+.55,1.05,1.65));if(k<bt){bt=k;bc=mix(vec3(.08,.1,.14),vec3(.4,.1,.07),step(.7,h2));rEm=vec3(0);}
  float sx=sz.x*(.1+.55*h3);k=rbox(o,id,vec3(sx,0.,dep-.55),vec3(sx+sz.x*.3,1.1+1.2*h4,dep));if(k<bt){bt=k;vec3 s=o+d*k;float hb=h21(floor(s.xy*vec2(9.,2.4)));bc=mix(wd*.6,mix(vec3(.2+.4*fract(hb*7.)),.32+.3*cos(6.28*(vec3(0.,.12,.3)+hb)),.45),step(.12,fract(s.y*2.4)));rEm=vec3(0);}
  if(h4>.55){float px=sz.x*(.5+.32*sin(uTime*.35*h2+h*60.)),pz=dep*(.35+.3*h3);k=rbox(o,id,vec3(px-.22,0.,pz-.14),vec3(px+.22,1.42,pz+.14));if(k<bt){bt=k;vec3 s=o+d*k;bc=s.y<.8?vec3(.07,.08,.12):.12+.4*cos(6.28*(vec3(0.,.33,.67)+h2))*cos(6.28*(vec3(0.,.33,.67)+h2));rEm=vec3(0);}k=rbox(o,id,vec3(px-.12,1.46,pz-.12),vec3(px+.12,1.76,pz+.12));if(k<bt){bt=k;bc=vec3(.6,.42,.32);rEm=vec3(0);}}
  if(bt<t){vec3 s=o+d*bt;c=bc;lum=(1.-.5*s.z/dep)*(.7+.3*clamp(s.y/1.2,0.,1.));}else rEm=vec3(0);}
 return c;}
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
 else if(st<4.5)base=mix(vec3(.62,.6,.56),vec3(.2,.21,.24),step(.5,hs));
 else if(st<5.2)base=mix(vec3(.62,.6,.52),vec3(.5,.56,.58),hs);else if(st<5.9)base=mix(vec3(.34,.16,.11),vec3(.46,.3,.21),hs);
 else if(st<7.5)base=mix(vec3(.5,.49,.47),vec3(.4,.4,.41),hs);else base=mix(vec3(.4,.37,.31),vec3(.33,.31,.28),hs);
 base*=uTint;
 if(abs(n.y)>.5){
  if(ext){float rk_=fract(sd*41.3),nr=1.-smoothstep(.04,.3,fw),mf=1.-smoothstep(.3,1.,fw);if(rk_<.38){col=mix(vec3(.2,.19,.175),vec3(.32,.295,.26),hs)*(.7+.5*grime);col*=1.+(vn2(uv*9.)-.5)*.9*nr;}else if(rk_<.7){col=mix(vec3(.075,.077,.085),vec3(.13,.125,.12),hs)*(.75+.6*grime);float sm=abs(fract(uv.x/1.1)-.5);col*=1.+.5*smoothstep(.47,.5,sm)*mf;col*=.9+.25*h21(vec2(floor(uv.x/1.1),sd*9.))*mf;}else{col=vec3(.42,.42,.41)*(.62+.5*grime);vec2 g=abs(fract(uv/vec2(3.,9.))-.5);col*=1.-.3*smoothstep(.48,.5,max(g.x,g.y))*mf;}col*=(.85+.3*fine);float pd=smoothstep(.5,.66,fbm2(uv*.16+sd*19.));col*=1.-.42*pd;col=mix(col,col*.55,smoothstep(.03,0.,abs(pd-.3))*.7*mf);{vec2 q=uv/vec2(7.,6.),qi=floor(q);float qh=h21(qi+sd*51.);vec2 qe=abs(fract(q)-.5)-vec2(.12+.2*fract(qh*9.),.1+.2*fract(qh*17.));col=mix(col,mix(vec3(.07),vec3(.36),step(.5,fract(qh*5.))),step(.8,qh)*step(max(qe.x,qe.y),0.)*.6*mf);}fRo=mix(.92-.25*pd,.25,uWet*smoothstep(.45,.6,grime));
   if(st>6.5&&st<7.5){vec2 s=uv*vec2(1.7,1.25),si=floor(s);float hh=h21(si+sd*9.);vec3 seat=mix(vec3(.5,.06,.04),vec3(.07,.16,.42),step(.5,vn2(floor(uv/9.))));vec3 cr=.45+.4*cos(6.28*(vec3(0.,.33,.67)+hh*4.));col=mix(seat*(.55+.45*step(.3,fract(s.y))),cr*.8,step(.62,hh)*step(length(fract(s)-.5),.34)*(1.-smoothstep(.3,1.2,fw)));}
   else if(st>5.95&&st<6.5){col=vec3(.2)*(.7+.5*grime);col=mix(col,vec3(.6),step(abs(fract(uv.x/2.7)-.5),.03)*step(abs(fract(uv.y/16.)-.5),.32)*(1.-smoothstep(.2,1.,fw)));}}
  else{float rk;col=sol?(n.y>0.?floorCol(uv,sd,st,fw,rk):ceilCol(uv,sd,st,fw,rk)):vec3(.3,.29,.27)*(.5+.7*fbm2(uv*.7+sd))*(.8+.4*fine);if(sol){float rag=smoothstep(.5,.62,fbm2(uv*.5+sd*7.)*.75+.25*vn2(uv*3.)+vDm*.3);vec3 cc=conc(uv,fw);col=mix(col,cc,rag);fRo=mix(rk,.95,rag);col*=.72+.4*fbm2(uv*.35+sd*3.);if(n.y<0.)col*=1.25;}}
 if(sol&&!ext&&n.y<-.5){vec2 li=floor(uv/vec2(2.4,1.8)),lg=abs(fract(uv/vec2(2.4,1.8))-.5)*vec2(2.4,1.8);float hh=h21(li+sd*50.),on=step(.55,hh)*step(.25+.0*hh,fract(sin(floor(uTime*7.)+sd*90.)*43.7)+step(hh,.9));float pn=step(lg.x,.58)*step(lg.y,.28);col=mix(col,vec3(.62),pn*step(.4,hh));fEm+=vec3(1.,.93,.8)*step(lg.x,.55)*step(lg.y,.25)*on*(.8+.2*step(.06,abs(fract(uv.y*6.)-.5)))*mix(.5,2.2,uNight);}
 }else if(!ext&&sol){float rk;float wd=abs(n.x)>.5?vSz.z:vSz.x;float ed=wd*.5-abs(abs(n.x)>.5?vL.z:vL.x);bool thin=wd<1.2||vSz.y<1.;col=thin?conc(uv,fw):wallCol(uv,ed,sd+fi*3.1,st,fw,rk);if(thin&&vSz.y>1.){float ph=fract(uv.y/4.)*4.;vec3 pt=mix(vec3(.55,.53,.48),base,.25)*(.85+.2*fine);col=mix(pt,col,smoothstep(.5,.6,fbm2(uv*1.1+sd*9.)+vDm*.3));col=mix(col,vec3(.62,.5,.05)*step(.5,fract((uv.x+uv.y)*2.)),step(ph,1.55)*step(1.05,ph)*step(.62,fract(sd*5.))*step(2.6,st)*step(st,3.6)*.8);rk=.9;}fRo=rk;col*=.75+.35*grime;fEm+=col*vec3(1.,.86,.68)*.2;
 }else if(!ext){ // torn-open interior: slabs, columns, wrecked rooms
  float fl=fract(uv.y/4.)*4.,id=floor(uv.y/4.);float slab=1.-step(.55,fl)*step(fl,3.75);float colm=step(abs(fract(uv.x/4.)-.5),.07);
  vec3 d=normalize(vec3(dot(vView,tx),vView.y,max(-dot(vView,n),.05)));vec2 ruv=vec2(fract(uv.x/8.),fract(uv.y/4.));float lum;float hh=h21(vec2(floor(uv.x/8.)+fi*7.,id+sd*91.));gFur=step(fw,.7);
  vec3 rc=roomCol(ruv,vec2(8.,4.),6.5,d,hh,lum);float nr=smoothstep(.12,.03,fw);col=rc*lum*mix(mix(.34,.22,uNight),.62,nr)*(.6+.7*fbm2(uv*.9));fEm+=rEm*.35*(.25+.75*uNight);fEm+=rc*lum*mix(vec3(.62,.72,1.)*.38,vec3(1.,.86,.68),step(.25,hh))*mix(.2,mix(.3,.4,nr),uNight)*smoothstep(1.4,.3,fw);
  float rag=vn2(vec2(uv.x*1.3,id*7.+sd))*.42+vn2(vec2(uv.x*4.7,id*3.+sd))*.26+vn2(uv*vec2(13.,9.))*.16;colm=step(abs(fract(uv.x/4.)-.5),.055+.03*vn2(vec2(uv.y*2.3,floor(uv.x/4.)))+.014*vn2(uv*8.));slab=1.-step(.3+rag*.5,fl)*step(fl,3.8-rag*.4);
  float ag=vn2(uv*17.),ck=abs(fbm2(uv*2.6+sd*5.)-.48)*2.2;vec3 cc=vec3(.42,.4,.37)*(.45+.45*fine+.35*ag*(1.-smoothstep(.03,.2,fw)))*(1.-.55*smoothstep(.02,0.,ck));cc=mix(cc,vec3(.17,.075,.045),step(.86,fract(uv.x*2.6))*step(fl,.34+.2*fine)*step(.3,vn2(vec2(floor(uv.x*2.6),id)))*(1.-smoothstep(.06,.3,fw)));col=mix(col,cc,max(slab,colm));fRo=.95;
  float em=smoothstep(.66,.8,fbm2(uv*.45+sd*7.))*(1.-slab);fEm+=vec3(1.8,.45,.08)*em*(.6+.4*sin(uTime*7.+uv.x*3.+uv.y))*.9;
  fEm+=vec3(1.,.9,.7)*step(.93,hh)*step(.4,fract(sin(floor(uTime*9.)+hh*99.)*43.))*.35*(1.-slab)*uNight;
 }else{
  vec2 ws;vec4 fr; // window module size, frame l/r/b/t (metres)
  if(st<.5){ws=vec2(2.,4.);fr=vec4(.07,.07,.9,.08);}else if(st<1.5){ws=vec2(4.,4.);fr=vec4(.35,.35,1.2,.55);}else if(st<2.5){ws=vec2(3.2,4.);fr=vec4(.85,.85,1.05,.7);}else if(st<3.5){ws=vec2(8.,8.);fr=vec4(1.2,1.2,4.8,1.);}else if(st<4.5){ws=vec2(2.667,4.);fr=vec4(.5,.5,.5,.35);}else if(st<5.9){ws=vec2(4.,4.);fr=vec4(1.2,1.2,1.1,.9);}else if(st<6.5){ws=vec2(8.,4.);fr=vec4(.3,.3,1.15,.35);}else if(st<7.5){ws=vec2(8.,32.);fr=vec4(1.3,1.3,.3,26.4);}else{ws=vec2(4.,8.);fr=vec4(1.2,1.2,1.6,.7);}
  bool deck=st>5.95&&st<7.5,stk=st>2.3&&st<2.5,shop=!stk&&uv.y<5.&&(st<2.5||abs(st-4.)<.45);if(shop){ws=vec2(4.,5.);fr=vec4(.18,.18,.5,1.5);}
  vec2 c=uv/ws,id=floor(c),f=fract(c)*ws;float hw=h21(id+vec2(sd*317.+fi*19.,sd*77.)),hr=h21(vec2(floor(id.x/3.),id.y)+vec2(sd*517.+fi*23.,3.));
  vec2 lo=smoothstep(fr.xz-fw*.6,fr.xz+fw*.6,f),hi=smoothstep(ws-fr.yw+fw*.6,ws-fr.yw-fw*.6,f);float win=lo.x*lo.y*hi.x*hi.y;if(st>7.5){float ar=ws.y-fr.w-1.6;win*=1.-step(ar,f.y)*step(.8*(1.-(f.y-ar)/1.6),abs(f.x-2.));}
  float lod=smoothstep(.35,1.6,fw);float avg=(ws.x-fr.x-fr.y)*(ws.y-fr.z-fr.w)/(ws.x*ws.y);win=mix(win,avg,lod);if(stk)win=0.;
  // walls
  vec3 wc=base*(.72+.5*grime);
  if((st>1.5&&st<2.5)||(st>5.2&&st<5.9)){vec2 b=uv*vec2(1.6,4.);b.x+=.5*mod(floor(b.y),2.);vec2 bf=abs(fract(b)-.5);float m=smoothstep(.44,.5,max(bf.x,bf.y));wc*=mix(mix(.8+.4*h21(floor(b)),.62,m),.85,smoothstep(.1,.4,fw));wc=mix(wc,vec3(.5,.47,.42)*uTint,step(3.55,f.y)*step(.6,hs)*(1.-lod));}
  else if(st>2.5&&st<3.5){float r=sin(uv.x*9.);wc*=.85+.2*r*(1.-smoothstep(.1,.35,fw));wc=mix(wc,vec3(.28,.12,.06),smoothstep(.5,.75,fbm2(uv*vec2(.5,.12)+sd*9.)));fRo=.6;fMe=.35;}
  else if(st>4.5&&st<5.2){wc*=1.-.28*smoothstep(.82,1.,fract(uv.y*3.2))*(1.-smoothstep(.06,.3,fw));}
  else if(st<.5){fRo=.35;fMe=.6;}
  else if(st>6.5&&st<7.5){float rb=abs(fract(uv.x/2.)-.5);wc*=mix(1.,.62+.5*smoothstep(.1,.3,rb),step(7.,uv.y)*(1.-lod));wc=mix(wc,mix(vec3(.5,.06,.04),vec3(.07,.16,.42),step(.5,fract(uv.x/64.))),step(24.,uv.y)*step(uv.y,28.5));wc=mix(wc,vec3(.7),step(22.8,uv.y)*step(uv.y,23.6));fEm+=vec3(1.,.9,.7)*step(22.8,uv.y)*step(uv.y,23.6)*uNight*1.4;}
  else{vec2 pj=abs(fract(uv/vec2(4.,4.))-.5);wc*=1.-.3*smoothstep(.485-fw*.2,.5,max(pj.x,pj.y))*(1.-lod);}
  wc*=1.-.45*smoothstep(.45,.85,vn2(vec2(uv.x*.9,uv.y*.05+sd*5.)))*(1.-smoothstep(0.,30.,fw*20.)*.3); // rain streaks
  if(stk){vec2 bb=vec2(uv.x*1.5+.5*mod(floor(uv.y*3.4),2.),uv.y*3.4),bq=abs(fract(bb)-.5);float e=(uv.x-4.)*.25,dt_=1.-smoothstep(.08,.4,fw),bd=abs(fract(uv.y/12.)-.5)*12.;wc=mix(vec3(.36,.19,.135),vec3(.3,.21,.17),hs)*(.72+.45*mix(.5,h21(floor(bb)),dt_)+.3*(grime-.5));wc*=1.-.35*dt_*smoothstep(.4,.5,max(bq.x,bq.y));wc=mix(wc,vec3(.1,.085,.075),step(bd,.34));wc*=1.-.6*smoothstep(.35,.9,fbm2(vec2(uv.x*.5,uv.y*.045)+sd*5.))*.8;wc*=1.-.5*e*e*e*e;wc*=mix(1.,.45,smoothstep(40.,95.,uv.y));}
  // recessed frame shading
  float edge=(1.-lod)*win;vec2 dl=f-fr.xz,dh=ws-fr.yw-f;fBump=(smoothstep(.22,0.,dl)-smoothstep(.22,0.,dh))*edge;
  // glass and the room behind it
  bool frm=st>4.5&&st<5.9;if(frm){vec2 e=abs(f-vec2(2.,2.15))-vec2(.8,1.);float q=max(e.x,e.y);wc=mix(wc,vec3(.72,.71,.68),step(0.,q)*step(q,.2)*(1.-lod));}
  col=wc;float br=smoothstep(.12,.75,vDm),litv=0.;if(win>.002){
  vec3 d=normalize(vec3(dot(vView,tx),vView.y,max(-dot(vView,n),.05)));float lum=.55;gFur=win*step(fw,.16);vec3 rc=vec3(.42),rE=vec3(0.);if(lod<.99){rc=mix(roomCol(fract(c),ws,shop?7.:5.,d,hr,lum),rc,lod);rE=rEm*(1.-lod);lum=mix(lum,.55,lod);}
  litv=step(1.-uLit*vI.w*(shop?1.7:1.),mix(hr,hw,.35));litv=mix(litv,uLit*.8,smoothstep(1.2,3.,fw));
  float flick=1.-step(.985,hw)*step(.5,fract(uTime*(1.+hw*3.)));vec3 lc=mix(vec3(1.,.72,.42),vec3(.72,.88,1.),step(.62,fract(hr*9.)));if(shop)lc=mix(lc,.5+.5*cos(6.28*(vec3(0.,.33,.67)+hr*3.)),.55);
  float blind=step(fract(c).y,1.-.55*step(.6,fract(hw*17.)))*.75+.25;
  vec3 gc=mix(vec3(.02,.028,.035),rc*.09,.7);if(st<.5)gc=mix(gc,mix(vec3(.02,.07,.09),vec3(.06,.05,.03),hs),.55);
  if(frm){gc=mix(gc,vec3(.5),step(abs(f.x-2.),.05)*(1.-lod));}
  if(deck)gc=rc*lum*.16+vec3(1.,.95,.8)*step(3.35,f.y)*step(abs(f.x-4.),1.2)*.3*uNight;
  // breakage
  float smashed=step(hw,br*1.3);vec2 sh=f-ws*.5;float jag=step(.35+.4*vn2(vec2(atan(sh.y,sh.x)*3.,hw*50.)),length(sh/ws)*1.4);
  float hole=smashed*(1.-jag*.8)*(1.-lod*.5);gc=mix(gc,vec3(.006),hole);
  col=mix(wc,gc,win);fRo=mix(fRo,mix(st<.5?.06:.12,.95,hole),win);fMe=mix(fMe,0.,win);
  {vec2 wq=vec2(h21(id+sd*71.),h21(id+sd*13.+5.))-.5;float ey=d.y+wq.y*.07+(vn2(uv*.8+wq*40.)-.5)*.035,ex=d.x/max(d.z,.2)+wq.x*.12;float sk=.02+.3*vn2(vec2(ex*2.3+sd*37.+fi*9.,3.))+.16*step(.5,vn2(vec2(floor(ex*7.+sd*90.),7.)));vec3 sky=mix(uSkyH,uSkyT,clamp(ey*1.5,0.,1.));vec3 bd=uSkyH*(.2+.14*step(.5,fract(ey*26.))*step(.4,fract(ex*11.)));sky=mix(sky*.95,bd,smoothstep(sk+.015,sk-.015,ey));sky=mix(vec3(dot(sky,vec3(.3,.59,.11))),sky,.55);float fre=deck?0.:(st<.5?.3:.17)+.7*pow(1.-clamp(d.z,0.,1.),4.);fEm+=sky*fre*win*(1.-hole)*(1.-.5*uWet);}
  fEm+=win*(1.-hole)*litv*flick*blind*rc*lum*lc*mix(.12,1.15,uNight)*(shop?1.5:1.)*(deck||st>7.5?.12:1.);
  fEm+=win*(1.-hole)*rE*.5*mix(.15,1.,uNight);if(st>7.5)fEm+=win*(1.-hole)*(.5+.5*cos(6.28*(vec3(0.,.33,.67)+h21(floor(uv*vec2(1.6,1.1))+sd*9.))))*mix(.05,.9,uNight)*(1.-lod*.6);}
  if(st>3.5&&st<4.5){float fin=smoothstep(.12+fw,.12,min(f.x,ws.x-f.x));col=mix(col,base*1.1,fin*(1.-lod));}
  if(vDm>.05){float cr=abs(fbm2(uv*.9+sd*3.)-.5);col=mix(col,vec3(.03),smoothstep(.014*br,0.,cr)*(1.-win*.5));}
  if(shop){float un=floor(uv.x/12.),h1=h21(vec2(un+fi*31.,sd*57.)),near_=1.-smoothstep(.05,.3,fw);vec3 ac=.5+.5*cos(6.28*(vec3(0.,.3,.6)+h1*5.+sd));
   float fa=step(3.55,uv.y)*step(uv.y,4.75),ux=mod(uv.x,12.);vec3 fc=mix(ac*.28,vec3(.05),step(.6,h1));vec2 g=vec2((ux-1.6)/.62,(uv.y-3.8)/.14);vec2 gi_=floor(g*vec2(4.,1.));float ch=floor(g.x),nl=4.+floor(h1*9.);float cx_=mod(gi_.x,4.);float bit=step(.42,h21(vec2(ch*5.+min(cx_,2.),gi_.y)+sd*13.+un))*step(cx_,2.5)*step(0.,g.x)*step(ch,nl)*step(0.,gi_.y)*step(gi_.y,4.);fc=mix(fc,mix(vec3(.85,.82,.75),ac+.25,step(.5,fract(h1*7.))),bit*near_);col=mix(col,fc,fa);fEm+=(ac+.3)*(bit*near_*2.2+.1)*fa*step(.3,h1)*mix(.12,1.,uNight);
   float dr=step(1.,mod(floor(uv.x/4.)+floor(sd*3.),3.))*0.+step(mod(floor(uv.x/4.)+floor(sd*3.),3.),.5);float dx=abs(f.x-2.);col=mix(col,base*.5,dr*step(.92,dx)*step(dx,1.12)*step(uv.y,3.5));col=mix(col,vec3(.5,.42,.2),dr*near_*step(abs(f.x-1.35),.05)*step(abs(uv.y-1.4),.3));col=mix(col,base*.6,dr*step(abs(uv.y-2.75),.07)*step(dx,1.));
   float sh=(1.-dr)*step(uv.y,2.3)*step(.55,uv.y)*near_;vec2 gd=vec2(uv.x*2.6,uv.y*1.7);float gh=h21(floor(gd)+sd*71.);vec2 gf=abs(fract(gd)-.5);float it=step(gf.x,.12+.26*gh)*step(fract(gd.y),.25+.6*fract(gh*5.))*sh;vec3 ic=.5+.5*cos(6.28*(vec3(0.,.33,.67)+gh*3.));ic=mix(vec3(dot(ic,vec3(.33))),ic,.55);col=mix(col,ic*.16,it*win*.8);fEm+=ic*it*win*litv*.3*mix(.15,1.,uNight);
   float aw=step(3.25,uv.y)*step(uv.y,3.56)*step(.45,fract(h1*3.));col=mix(col,mix(ac*.4,vec3(.6),step(.5,fract(ux*1.2))),aw);col*=1.-.45*step(3.05,uv.y)*step(uv.y,3.25)*step(.45,fract(h1*3.));}
 }
 if(vDm>.2)col=mix(col,vec3(.025,.022,.02),smoothstep(.56,1.,fbm2(uv*.22+sd*11.)+(vn2(uv*1.9)-.5)*.22+(vn2(uv*7.)-.5)*.12+vDm*.75-.14)*smoothstep(.2,.7,vDm));
 if(ext&&abs(n.y)<.5){float m=1.-smoothstep(.004,.04,fw);if(m>.001){col*=mix(1.,.8+.2*vn2(uv*23.)+.13*vn2(uv*71.)+.1*vn2(uv*170.),m);col*=1.-.2*m*smoothstep(.88,.93,vn2(uv*21.+sd*5.));}}{float fd=1.-smoothstep(.02,.16,fw),g1=fd>0.?vn2(uv*11.):0.,g2=vn2(uv*vec2(2.2,.35)+sd*3.);col*=1.-(.16*(1.-g1)*fd+.1*g2);}
 {float hpD=texture2D(uHeap,(vWp+${HALF.toFixed(1)})/${(N * CS).toFixed(1)}).g;if(hpD>.003){float du=hpD*(abs(n.y)>.5?1.:exp(-vP.y/16.))*smoothstep(.25,.6,fbm2(uv*.3+sd)+.22);col=mix(col,vec3(.4,.38,.345)*(.8+.3*fine),du*.75*(1.-uWet*.6));fRo=mix(fRo,.95,du*.8);fEm*=1.-du*.8;}}
 col*=mix(.55,1.,smoothstep(0.,22.,vP.y));
 fEm+=col*vec3(1.,.62,.3)*exp(-vP.y/9.)*uNight*1.1*step(abs(n.y),.5);
 col*=mix(1.,.62,uWet);if(uWet>.5&&abs(n.y)<.5)fRo*=.7;
 diffuseColor.rgb=col;}
`;
function facadeMat() {
  return patchMat(new THREE.MeshStandardMaterial({ roughness: 1 }), 'facade', {
    vHead: FACADE_V, vMain: `vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*sc;vSz=sc*8.;vP=aCell+vL;vN=normal;vI=aInfo;vDm=aDmg;vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);vWp=wp.xz;vec3 vw=wp.xyz-cameraPosition;mat3 rm=mat3(instanceMatrix[0].xyz/max(sc.x,1e-4),instanceMatrix[1].xyz/max(sc.y,1e-4),instanceMatrix[2].xyz/max(sc.z,1e-4));vView=vw*rm;`,
    fHead: FACADE_F, color: FACADE_COLOR, rough: 'roughnessFactor=fRo;', metal: 'metalnessFactor=fMe;',
    normal: `{vec3 tn=normalize(dFdx(vViewPosition)),ub=normalize((viewMatrix*vec4(0,1,0,0)).xyz);vec3 si=normalize(cross(ub,normal)+1e-4);if(abs(vN.y)<.5)normal=normalize(normal-si*fBump.x*.7-ub*fBump.y*.7);}`,
    emissive: 'totalEmissiveRadiance+=fEm;'
  }, cityU);
}
const FAC = facadeMat();
// vertex colours above 1 glow
const vcMat = patchMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .2 }), 'vc', { color: 'vec3 vcE=max(vColor.rgb-1.,0.);diffuseColor.rgb=min(diffuseColor.rgb,vec3(1.));', emissive: 'totalEmissiveRadiance+=vcE*mix(.07,1.,smoothstep(0.,.5,uNight));' });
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

const PROP_R = { ac: 520, para: 640, jag: 420, rubble: 460, balc: 430, fesc: 430, wac: 320, band: 560 };
function buildCity(map) { cullers.length = 0; layOut(map);
  if (city.root) { scene.remove(city.root); city.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); }); }
  const R = rng(map.seed), root = city.root = new THREE.Group(); scene.add(root); grid = new Int32Array(N * NY * N).fill(-1);
  city.map = map; city.b = []; city.dirty = new Set(); city.falling = []; city.loose = []; city.budget = 0; cityU.uLit.value = map.lit;
  const cx = [], cy = [], cz = [], cb = [];
  const add = (x0, z0, w, d, h, style, inside, x_ = {}) => {
    h = clamp(Math.round(h), 1, NY - 1); const id = city.b.length, b = { id, x0, z0, w, d, h, style, seed: R(), lit: .5 + R(), x: x_, sv: x_.stack ? 2.4 : style === 5 && x_.brick ? 5.5 : style, use: x_.school ? 'school' : x_.hall ? (style === 8 ? 'pews' : 'works') : x_.deck ? 'deck' : x_.low || x_.shops ? 'shop' : [0, 'office', 'flat', 'works', 'office', 'flat', 'deck', 'stand', 'pews'][style] || 'office', dz: -1, orig: new Int32Array(NY), lv: new Int32Array(NY), sx: new Float64Array(NY), sz: new Float64Array(NY), ox: new Float64Array(NY), oz: new Float64Array(NY), alive: 0, total: 0, first: cx.length, down: false }; city.b.push(b);
    for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { if (inside && !inside(x, y, z)) continue; const X = x0 + x, Z = z0 + z; if (X < 0 || Z < 0 || X >= N || Z >= N) continue; if (grid[gi(X, y, Z)] >= 0) continue; grid[gi(X, y, Z)] = cx.length; cx.push(X); cy.push(y); cz.push(Z); cb.push(id); b.orig[y]++; b.sx[y] += X; b.sz[y] += Z; b.total++; }
    for (let y = 0; y < NY; y++) { b.lv[y] = b.orig[y]; b.ox[y] = b.sx[y]; b.oz[y] = b.sz[y]; } b.alive = b.total; b.last = cx.length; { const q = ST.bz.find(q => z0 >= q.a && z0 < q.a + q.n); if (q && z0 + d / 2 > q.a + q.n / 2) b.dz = 1; } if (style === 1 && b.seed > .55) b.use = 'flat';
  };
  fillBlocks(map, R, add);
  // chunk state
  const n = city.n = cx.length, C = city.C = { x: Int16Array.from(cx), y: Int16Array.from(cy), z: Int16Array.from(cz), b: Int16Array.from(cb), hp: new Float32Array(n), max: new Float32Array(n), ext: new Uint8Array(n), sec: new Int16Array(n), slot: new Int32Array(n).fill(-1), alive: new Uint8Array(n).fill(1) };
  city.props = new Map(); const SEC = 6, sc = N / SEC, cnt = new Int32Array(SEC * SEC);
  for (let i = 0; i < n; i++) { const b = city.b[C.b[i]]; C.hp[i] = C.max[i] = [70, 105, 85, 65, 95, 34, 95, 110, 115][b.style] * (b.x.tough || 1) * (1 + .25 * (C.y[i] < 2)); C.sec[i] = Math.min(SEC - 1, C.x[i] / sc | 0) + SEC * Math.min(SEC - 1, C.z[i] / sc | 0); cnt[C.sec[i]]++; NB.forEach((d, f) => { const x = C.x[i] + d[0], y = C.y[i] + d[1], z = C.z[i] + d[2]; const o = y < 0 ? -2 : x < 0 || z < 0 || x >= N || z >= N || y >= NY ? -1 : grid[gi(x, y, z)]; if (o === -1 || (o >= 0 && C.b[o] !== C.b[i])) C.ext[i] |= 1 << f; }); }
  city.sec = []; for (let s = 0; s < SEC * SEC; s++) city.sec.push(facadeMesh(Math.max(1, cnt[s]), root));
  for (let i = 0; i < n; i++) if (exposed(i)) showChunk(i);
  city.sec.forEach(m => m.computeBoundingSphere());
  city.fall = facadeMesh(3500, root); city.fall.count = 3500; city.fall.frustumCulled = false; city.fall.free = []; for (let i = 3499; i >= 0; i--) { city.fall.setMatrixAt(i, _m4.makeScale(0, 0, 0)); city.fall.free.push(i); }
  lotTexture();
  resetFine(root); resetRuin(root); buildProps(map, R, root); buildGround(map, root); buildSkyline(map, R, root); buildTraffic(map, R, root); buildSky(map);
}
function facadeMesh(cap, root) {
  const g = new THREE.BoxGeometry(CS, CS, CS); for (const [k, s] of [['aCell', 3], ['aInfo', 4], ['aDmg', 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s));
  const m = new THREE.InstancedMesh(g, FAC, cap); m.count = 0; m.castShadow = m.receiveShadow = true; root.add(m);
  const z = new THREE.InstancedMesh(g, facZ, 1); z.instanceMatrix = m.instanceMatrix; z.renderOrder = -2; Object.defineProperty(z, 'count', { get: () => m.count, set() { } }); Object.defineProperty(z, 'boundingSphere', { get: () => m.boundingSphere, set() { } }); Object.defineProperty(z, 'frustumCulled', { get: () => m.frustumCulled, set() { } }); z.castShadow = false; root.add(z); return m;
}
// the fronts are the dearest thing on screen and most of them stand behind another: depth first, then paint only what shows
const facZ = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: .5, polygonOffsetUnits: 1 });
const cpos = (i, o = V()) => { const C = city.C; return o.set((C.x[i] + .5) * CS - HALF, (C.y[i] + .5) * CS, (C.z[i] + .5) * CS - HALF); };
function exposed(i) { const C = city.C; for (let f = 0; f < 6; f++) { const d = NB[f], x = C.x[i] + d[0], y = C.y[i] + d[1], z = C.z[i] + d[2]; if (y < 0) continue; if (x < 0 || z < 0 || x >= N || z >= N || y >= NY || grid[gi(x, y, z)] < 0 || fine.map.has(grid[gi(x, y, z)])) return true; } return false; }
function writeInfo(m, s, i) { const C = city.C, b = city.b[C.b[i]], a = m.geometry.attributes; a.aCell.setXYZ(s, (C.x[i] - b.x0 + .5) * CS, (C.y[i] + .5) * CS, (C.z[i] - b.z0 + .5) * CS); a.aInfo.setXYZW(s, b.seed, b.sv, C.ext[i], b.lit); a.aDmg.setX(s, Math.max(C.gl ? C.gl[i] : 0, 1 - C.hp[i] / C.max[i])); a.aCell.needsUpdate = a.aInfo.needsUpdate = a.aDmg.needsUpdate = true; }
function showChunk(i) { const C = city.C, m = city.sec[C.sec[i]]; if (C.slot[i] >= 0 || fine.map.has(i)) return; const s = C.slot[i] = m.count++; m.setMatrixAt(s, _m4.makeTranslation(cpos(i, _p))); m.instanceMatrix.needsUpdate = true; writeInfo(m, s, i); }
function hideChunk(i) { const C = city.C, m = city.sec[C.sec[i]]; if (C.slot[i] < 0) return; m.setMatrixAt(C.slot[i], _m4.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; C.slot[i] = -1; }

// ---- rooftop kit, parapets, neon signs, torn slabs: all pinned to a chunk and lost with it
const propKinds = {}, rubMat = patchMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), 'rub', { vHead: 'varying vec3 vO;', vMain: 'vO=position+vec3(instanceMatrix[3].x*.37,0.,instanceMatrix[3].z*.61);', fHead: 'varying vec3 vO;float kH;', color: `{float lod=1.-smoothstep(.05,.5,length(fwidth(vO)));float a=fbm3(vO*.7),b=vn3(vO*4.),c=vn3(vO*13.);vec3 k=diffuseColor.rgb*(.5+.55*a+.22*b);k=mix(k,k*(.6+.7*c),lod*.6);float cr=abs(fbm3(vO*.9+8.)-.48);k*=1.-.45*smoothstep(.005,0.,cr)*lod;{vec3 g=vO*5.5,i=floor(g);float s=h31(i),r=length(fract(g)-.5-.2*(vec3(h31(i+3.),h31(i+5.),h31(i+9.))-.5));float p=step(.5,s)*smoothstep(.42,.3,r)*lod;k=mix(k,k*mix(vec3(.55,.55,.58),vec3(1.5,1.35,1.12),fract(s*13.)),p*.75);k*=1.-.25*lod*step(.8,vn3(vO*31.));kH=p*.022;}k=mix(k,k*vec3(.55,.5,.46),smoothstep(.58,.75,vn3(vO*.9+20.))*.5);kH+=b*.1+c*.035*lod+vn3(vO*31.)*.006*lod-smoothstep(.008,0.,cr)*.05;k*=1.-.4*uWet;diffuseColor.rgb=k;}`, rough: 'roughnessFactor=mix(.95,.5,uWet);', normal: BUMP.replace(/pB\.x/g, 'clamp(dFdx(kH),-.3,.3)').replace(/pB\.y/g, 'clamp(dFdy(kH),-.3,.3)') });
function buildProps(map, R, root) {
  const mk = (name, geo, cap, mat = vcMat) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); propKinds[name] = m; if (PROP_R[name]) farCull(m, PROP_R[name]); };
  const G1 = (...a) => mergeGeometries(a);
  mk('ac', G1(colGeo(box(3, 1.6, 2, -1.6, .8, 0), .5, .5, .5), colGeo(cyl(.7, .7, .3, -2.2, 1.75, 0), .12, .12, .13), colGeo(cyl(.7, .7, .3, -.9, 1.75, 0), .12, .12, .13), colGeo(box(2, 2.4, 2.4, 2, 1.2, 1), .42, .42, .4), colGeo(box(.5, .5, 6, .4, .35, 0), .3, .3, .32), colGeo(box(1.4, 1, 1.4, 1.8, .5, -2.2), .36, .37, .4)), 2600);
  mk('tank', G1(colGeo(cyl(2.1, 2.1, 4, 0, 5, 0, 14), .34, .22, .15), colGeo(new THREE.ConeGeometry(2.4, 1.4, 14).translate(0, 7.6, 0), .2, .17, .15), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => colGeo(box(.25, 3, .25, a * 1.4, 1.5, b * 1.4), .15, .15, .16))), 260);
  mk('mast', G1(colGeo(cyl(.12, .4, 20, 0, 10, 0, 6), .5, .5, .52), colGeo(box(3, .15, .15, 0, 9, 0), .4, .4, .4), colGeo(box(2, .15, .15, 0, 13, 0), .4, .4, .4), colGeo(cyl(.9, .9, .3, .8, 6, 0, 12).rotateX(0), .7, .7, .7), colGeo(new THREE.SphereGeometry(.5, 8, 6).translate(0, 20, 0), 9, .6, .4), colGeo(new THREE.SphereGeometry(.35, 8, 6).translate(0, 11, .3), 7, .5, .3)), 220);
  mk('para', G1(colGeo(box(CS, 1.3, .45, 0, .65, -CS / 2 + .22), .36, .35, .34), colGeo(box(CS, .2, .8, 0, 1.3, -CS / 2 + .15), .45, .44, .42)), 9000);
  const jg = [], r = rng(3); for (const y of [-4, 0]) for (let i = 0; i < 6; i++) jg.push(colGeo(shardGeo(20 + i + y, 1.6, .5, rnd(1, 3)).translate(-3.4 + i * 1.35, y + .3, .5), .4, .38, .35)); for (let i = 0; i < 12; i++) jg.push(colGeo(new THREE.CylinderGeometry(.045, .045, 1.6 + r() * 2.4, 4).rotateX(1.57 + (r() - .5) * .9).rotateY((r() - .5) * .8).translate((r() - .5) * 7.4, (i % 2 ? -3.7 : .3), 1.6), .2, .1, .07));
  mk('jag', mergeGeometries(jg), 2600, rubMat); propKinds.jag.ring = 0;
  const rb = [], rr = rng(44); for (let i = 0; i < 15; i++) { const a = rr() * 6.28, d = Math.sqrt(rr()) * 5.2, s = 1 + rr() * 1.6, h = (1 - d / 6) * 2.6, g = .24 + rr() * .2; rb.push(colGeo(shardGeo(60 + i, s * 1.5, s * (.35 + rr() * .7), s * 1.3).rotateX((rr() - .5) * 1.2).rotateZ((rr() - .5) * 1.2).translate(Math.cos(a) * d, h * rr() + .5, Math.sin(a) * d), g, g * .96, g * .9)); } for (let i = 0; i < 9; i++) rb.push(colGeo(new THREE.CylinderGeometry(.06, .06, 3 + rr() * 3, 4).rotateX((rr() - .5) * 2.4).rotateZ((rr() - .5) * 2.4).translate((rr() - .5) * 8, 2, (rr() - .5) * 8), .2, .1, .07));
  mk('rubble', mergeGeometries(rb), 2600, rubMat); propKinds.rubble.ring = 0; propKinds.rubble.setColorAt(0, new THREE.Color(1, 1, 1)); 
  const sg = box(1, 1, .06); sg.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(900), 1));
  mk('sign', sg, 900, new THREE.ShaderMaterial({ uniforms: { m: { value: city.atlas ||= signAtlas() }, uNight: U.uNight, uTime: U.uTime, fd: { value: map.fd }, fc: { value: new THREE.Color(map.fog) } }, vertexShader: `attribute float aS;varying vec2 u;varying float s,d;void main(){u=uv;s=aS;vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-mv.z;gl_Position=projectionMatrix*mv;}`, fragmentShader: `uniform sampler2D m;uniform float uNight,uTime,fd;uniform vec3 fc;varying vec2 u;varying float s,d;void main(){vec2 c=vec2(mod(s,4.),3.-floor(s/4.));vec3 t=texture2D(m,(u*.98+.01+c)/4.).rgb;float fl=1.-.8*step(.97,fract(s*3.7+uTime*.31))*step(.5,fract(uTime*13.));t*=mix(.7,2.4,uNight)*fl;gl_FragColor=vec4(mix(fc,t,exp(-d*d*fd*fd)),1.);}` }));
  const rail = (w, d, y) => [colGeo(box(w, .08, .08, 0, y, -CS / 2 - d), .16, .16, .17), ...Array.from({ length: 7 }, (_, i) => colGeo(box(.05, 1, .05, (i / 6 - .5) * w, y - .5, -CS / 2 - d), .16, .16, .17))];
  mk('balc', G1(...[-4, 0].flatMap(y => [colGeo(box(5.4, .28, 1.7, 0, y + 1, -CS / 2 - .8), .42, .4, .37), ...rail(5.2, 1.6, y + 2.1), colGeo(box(.9, .8, .6, 1.8, y + 1.5, -CS / 2 - 1), .2, .28, .13)])), 2600);
  mk('fesc', G1(...[-4, 0].flatMap(y => [colGeo(box(6, .12, 1.8, 0, y + .8, -CS / 2 - .95), .13, .1, .09), ...rail(6, 1.8, y + 1.9), colGeo(new THREE.BoxGeometry(.9, .1, 5).rotateX(-.98).rotateY(1.57).translate(y ? 1 : -1, y + 2.8, -CS / 2 - 1.1), .13, .1, .09)])), 1300);
  mk('wac', G1(...[[-2.4, -2.4], [1.6, -2.4], [-1.2, 1.6], [2.8, 1.6]].flatMap(([a, y]) => [colGeo(box(1.1, .8, .7, a, y, -CS / 2 - .35), .46, .46, .44), colGeo(box(.8, .55, .06, a, y, -CS / 2 - .72), .1, .1, .1)]), colGeo(box(.16, CS, .16, 3.6, 0, -CS / 2 - .12), .24, .22, .2)), 2200);
  mk('band', G1(colGeo(box(CS + .9, .7, 1, 0, CS / 2 - .4, -CS / 2 - .1), .5, .48, .45), colGeo(box(CS + .5, .35, .6, 0, CS / 2 - .9, -CS / 2 - .1), .4, .38, .36)), 3600);
  roofKinds(mk); const C = city.C, SIDE = [[32, 0], [16, Math.PI], [2, Math.PI / 2], [1, -Math.PI / 2]];
  for (const b of city.b) { const every_ = 3 + (b.id % 3), col = b.id % 2; if (b.x.stack) continue; for (let i = b.first; i < b.last; i++) { const y = C.y[i]; if (y < 1 || !(C.ext[i] & 51)) continue; for (const [bit, ry] of SIDE) if (C.ext[i] & bit) { cpos(i, _p); const u = ry === 0 || ry === Math.PI ? C.x[i] : C.z[i]; if (b.style === 2) { if (y % 2 === 1 && b.id % 3 === 0 && u % 3 === col) prop('fesc', i, _p, ry, 1); else if (u % 2 === col && b.id % 3 !== 0) prop('balc', i, _p, ry, 1); else if (R() < .14) prop('wac', i, _p, ry, 1); } else if (b.style === 1 && R() < .16) prop('wac', i, _p, ry, 1); if (b.style > 0 && b.style !== 3 && b.style < 5 && (y % every_ === 0 || y === 1)) prop('band', i, _p, ry, 1); } } }
  for (const b of city.b) {
    roofTops(b); if (b.style >= 5 && b.style !== 6) continue; const plain = b.x.stack || b.x.roof || b.x.mast; let big = !!plain || b.x.low || b.style === 6; for (let i = b.last - 1; i >= b.first; i--) {
      const x = C.x[i], y = C.y[i], z = C.z[i]; if (!(C.ext[i] & 4)) { if (y > 0 && y < 7 && map.signs) signs(i); continue; } cpos(i, _p); _p.y += CS / 2;
      if (plain) continue; if (b.style !== 3 || R() < .5) for (const [bit, ry] of [[32, 0], [16, Math.PI], [2, Math.PI / 2], [1, -Math.PI / 2]]) if (C.ext[i] & bit) prop('para', i, _p, ry, 1);
      const inner = !(C.ext[i] & 51); if (!big && (inner || R() < .3)) { big = true; prop(R() < .45 && b.h > 7 ? 'mast' : 'tank', i, _p, R() * 6, .9 + R() * .5); } else if (R() < .42) prop('ac', i, _p, (R() * 4 | 0) * Math.PI / 2, .8 + R() * .35);
      if (y > 0 && y < 7 && map.signs) signs(i);
    }
  }
  function signs(i) { for (const [bit, dx, dz, ry] of [[1, 1, 0, Math.PI / 2], [2, -1, 0, -Math.PI / 2], [16, 0, 1, 0], [32, 0, -1, Math.PI]]) if ((C.ext[i] & bit) && R() < .05 * map.signs) { cpos(i, _p); _p.x += dx * 4.3; _p.z += dz * 4.3; const s = prop('sign', i, _p, ry, 1, [4 + R() * 3.5, 3 + R() * 6, 6]); if (s >= 0) propKinds.sign.geometry.attributes.aS.setX(s, R() * 16 | 0); } }
}
function prop(kind, i, p, ry, s, sv) { const m = propKinds[kind]; let k; if (m.ring !== undefined) { k = m.ring++ % m.instanceMatrix.count; m.count = Math.max(m.count, k + 1); } else { if (m.count >= m.instanceMatrix.count) return -1; k = m.count++; } _q.setFromAxisAngle(_ax.set(0, 1, 0), ry); m.setMatrixAt(k, _m4.compose(p, _q, sv ? _s.set(...sv) : _s.setScalar(s))); m.instanceMatrix.needsUpdate = true; let l = city.props.get(i); if (!l) city.props.set(i, l = []); l.push(kind, k); return k; }
function dropDoor(i) { const l = city.props.get(i); if (l) for (let a = 0; a < l.length; a += 2) if (l[a] === 'door') { propKinds.door.setMatrixAt(l[a + 1], _m4.makeScale(0, 0, 0)); propKinds.door.instanceMatrix.needsUpdate = true; } }
function dropProps(i) { const l = city.props.get(i); if (!l) return; for (let a = 0; a < l.length; a += 2) { const m = propKinds[l[a]]; m.setMatrixAt(l[a + 1], _m4.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; if (!['para', 'jag', 'band', 'wac'].includes(l[a]) && city.budget < 60) { cpos(i, _p); _p.y += 5; const q = _p.clone(); addDebris(q, V(rnd(-9, 9), 8, rnd(-9, 9)), 2.6, .4, 1); if (l[a] === 'sign') sparks(q, 14, [1, 2, 3], 25); } } city.props.delete(i); }

// ---- damage and structural collapse
function damageChunk(i, d, dir, pw = 1) {
  const C = city.C; if (i < 0 || !C.alive[i]) return false; C.hp[i] -= d; if (C.hp[i] <= 0) { destroyChunk(i, dir, pw); return true; }
  if (C.slot[i] >= 0) { const a = city.sec[C.sec[i]].geometry.attributes.aDmg; a.setX(C.slot[i], Math.max(C.gl[i], 1 - C.hp[i] / C.max[i])); a.needsUpdate = true; } return false;
}
function removeChunk(i) {
  const C = city.C, b = city.b[C.b[i]], y = C.y[i]; C.alive[i] = 0; grid[gi(C.x[i], y, C.z[i])] = -1; hideChunk(i); dropSplit(i, true); dropProps(i); if (Net.on && !Net.apply) Net.dead.push(i); b.alive--; b.lv[y]--; b.sx[y] -= C.x[i]; b.sz[y] -= C.z[i]; city.dirty.add(b.id); G.collateral += 1.9;
  if (!b.down && b.alive < b.total * .4) { b.down = true; G.buildings++; }
  NB.forEach((d, f) => { const x = C.x[i] + d[0], yy = y + d[1], z = C.z[i] + d[2]; if (x < 0 || z < 0 || yy < 0 || x >= N || z >= N || yy >= NY) return; const o = grid[gi(x, yy, z)]; if (o < 0) return; if (fine.map.has(o)) return; showChunk(o); if (f !== 2 && f !== 3 && C.b[o] === C.b[i] && Math.random() < .8) { cpos(o, _p); _p.x -= d[0] * 4; _p.z -= d[2] * 4; prop('jag', o, _p.clone(), Math.atan2(-d[0], -d[2]), 1); } });
}
function destroyChunk(i, dir, pw = 1) {
  cpos(i, _p); const p = _p.clone(), st = city.b[city.C.b[i]].style; evacuate(city.b[city.C.b[i]], p); removeChunk(i); if (city.budget < 40) frayRound(i, clamp(.7 + pw * .25, .7, 1.3)); wreck(p, dir, pw, st);
}
// rubble stays where it lands and piles up
function rubble(x, z, st) {
  if (groundH(x, z) < 0) return; const m = propKinds.rubble, H = addHeap(x, z, 1.25); layDust(x, z, 26, .16); if (H > 8.9) return; const k = m.ring++ % m.instanceMatrix.count; m.count = Math.max(m.count, k + 1); const s = rnd(.8, 1.35);
  m.setMatrixAt(k, _m4.compose(_p.set(x + rnd(-3, 3), H - 1.5, z + rnd(-3, 3)), _q.setFromEuler(new THREE.Euler(rnd(-.15, .15), rnd(6.28), rnd(-.15, .15))), _s.set(s, s * rnd(.8, 1.4), s))); if (st === 2) _c.setRGB(1.15, .62, .5); else _c.setScalar(rnd(.75, 1.15)); m.setColorAt(k, _c); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
}
const WCOL = [.3, .45, null, .3, .5, .55, .42, .45, .4];
function wreck(p, dir, pw, st) {
  if (p.y < 14 && Math.random() < .75) rubble(p.x, p.z, st);
  if (city.budget++ > 26) { if (Math.random() < .25) addDebris(p, V(rnd(-8, 8), rnd(-5, 5), rnd(-8, 8)), rnd(2, 3.5)); return; }
  const k = city.budget > 12 ? 2 : 4; for (let a = 0; a < k; a++) { const v = V(rnd(-11, 11), rnd(-2, 16), rnd(-11, 11)).multiplyScalar(.6 + pw * .3); if (dir) v.addScaledVector(dir, rnd(8, 26) * pw); addDebris({ x: p.x + rnd(-3, 3), y: p.y + rnd(-3, 3), z: p.z + rnd(-3, 3) }, v, rnd(1.1, 3.9), st === 2 || (st === 5 && Math.random() < .5) ? 0x6a3a2c : WCOL[st] * rnd(.7, 1.1)); }
  dust(p, 1.5, city.budget > 12 ? 1 : 2, 3); if (st === 0 || st === 4) for (let a = 0; a < 5; a++) part(glowP, p, jit(16, 3), { life: rnd(.5, 1.3), s: .22, r: .6, g: .8, b: 1, a: .7, grav: 30, drag: .4, streak: .03 }); if (Math.random() < .12) { fire(p, 1.6); city.loose.push({ x: p.x, y: p.y, z: p.z, t: rnd(6, 16) }); } S.crash(p, .9);
}
function blast(p, r, dmg, dir = null, pw = 1) {
  hitObjs(p, r); flingPeople(p, r, pw);
  const a = toCell(p.x - r), b = toCell(p.x + r), c = toCell(p.z - r), d = toCell(p.z + r), y0 = Math.max(0, Math.floor((p.y - r) / CS)), y1 = Math.min(NY - 1, Math.floor((p.y + r) / CS)); let n = 0; const o = V();
  for (let y = y0; y <= y1; y++) for (let z = Math.max(0, c); z <= Math.min(N - 1, d); z++) for (let x = Math.max(0, a); x <= Math.min(N - 1, b); x++) { const i = grid[gi(x, y, z)]; if (i < 0) continue; cpos(i, o); const q = Math.max(0, o.distanceTo(p) - 4) / r; if (q > 1) continue; const e = dmg * (1 - q * .6), dv = dir || V().subVectors(o, p).normalize(); if (e > city.C.max[i] * 2.4 && q < .3 && r > 9) { destroyChunk(i, dv, pw); n++; continue; } const c = carveBall(i, p, r, e, dv, pw); if (c < 0) { if (damageChunk(i, e, dv, pw)) n++; } else if (c) n++; } return n;
}
function settle(b) {        // what is still held up?
  const C = city.C; if (b.alive <= 0) return;
  let fail = -1; for (let y = 0; y < b.h - 1; y++) { if (!b.orig[y] || !b.orig[y + 1]) continue; if (b.lv[y] / b.orig[y] < (b.site ? .24 : .45) && b.lv[y + 1] > 0) { let above = 0; for (let k = y + 1; k < b.h; k++) above += b.lv[k]; if (above > b.lv[y] * 1.2) { fail = y; break; } } }
  const seen = new Uint8Array(b.last - b.first), q = []; for (let i = b.first; i < b.last; i++) if (C.alive[i] && C.y[i] === 0) { seen[i - b.first] = 1; q.push(i); }
  const flood = (q, cap) => { while (q.length) { const i = q.pop(); cap?.push(i); for (const d of NB) { const x = C.x[i] + d[0], y = C.y[i] + d[1], z = C.z[i] + d[2]; if (y < 0 || y >= NY || x < 0 || z < 0 || x >= N || z >= N) continue; const o = grid[gi(x, y, z)]; if (o < 0 || C.b[o] !== b.id || seen[o - b.first] || (!cap && fail >= 0 && y > fail)) continue; seen[o - b.first] = 1; q.push(o); } } };
  flood(q, null); for (let i = b.first; i < b.last; i++) if (C.alive[i] && !seen[i - b.first]) { seen[i - b.first] = 1; const part_ = []; flood([i], part_); dropSection(b, part_, fail); }
}
function dropSection(b, ids, fail, force) {
  if (!ids.length) return;
  const C = city.C; let y0 = 99, y1 = 0, mx = 0, mz = 0; for (const i of ids) { y0 = Math.min(y0, C.y[i]); y1 = Math.max(y1, C.y[i]); mx += C.x[i]; mz += C.z[i]; } mx /= ids.length; mz /= ids.length;
  // topple toward the side that lost its support
  const L = Math.max(0, y0 - 1); let dx = 0, dz = 0; if (b.orig[L]) { const lost = b.orig[L] - b.lv[L]; if (lost > 0) { dx = (b.ox[L] - b.sx[L]) / lost - b.ox[L] / b.orig[L]; dz = (b.oz[L] - b.sz[L]) / lost - b.oz[L] / b.orig[L]; } } let m = Math.hypot(dx, dz); let pan = m < .35; if (force) { [dx, dz, pan] = force; m = Math.hypot(dx, dz) || 1; } else if (pan) { const a = rnd(6.28); dx = Math.cos(a); dz = Math.sin(a); m = 1; } dx /= m; dz /= m; if (Net.on && !Net.apply) netSend(['d', ids.slice(0, 700), r2(dx), r2(dz), pan ? 1 : 0]);
  const h = (y1 - y0 + 1) * CS, hw = Math.min(b.w, b.d) * CS * .28; const f = { items: [], x: (mx + .5) * CS - HALF + dx * hw, y: y0 * CS, z: (mz + .5) * CS - HALF + dz * hw, ax: V(dz, 0, -dx), vx: 0, vz: 0, gen: 0, ck: rnd(.35, .8), n0: ids.length, th: 0, om: pan ? .02 : ids.length < 14 ? .5 : .16, vy: 0, h, b, lvl: y0, pan, t: 0 };
  const edge = []; if (ids.length < 900) for (const i of ids) if (C.y[i] === y0 || Math.random() < .04) edge.push([C.x[i], C.y[i], C.z[i]]);
  for (const i of ids) { const vis = exposed(i) && !fine.map.has(i), p = cpos(i, V()); removeChunkQuiet(i); let s = -1; if (vis && city.fall.free.length) { s = city.fall.free.pop(); writeInfo(city.fall, s, i); city.fall.geometry.attributes.aDmg.setX(s, Math.max(rnd(.3, .55), 1 - C.hp[i] / C.max[i])); } f.items.push({ p: V(p.x - f.x, p.y - f.y, p.z - f.z), s, st: b.style }); }
  for (const [x, y, z] of edge) for (const d of NB) { const X = x + d[0], Y = y + d[1], Z = z + d[2]; if (X < 0 || Y < 0 || Z < 0 || X >= N || Y >= NY || Z >= N) continue; const o = grid[gi(X, Y, Z)]; if (o >= 0 && C.b[o] === b.id) frayAt(o, -d[0], -d[1], -d[2], 1.2); }
  city.dirty.delete(b.id); if (!b.down && b.alive < b.total * .4) { b.down = true; G.buildings++; } G.collateral += ids.length * 1.4; city.falling.push(f);
  if (ids.length > 45) for (let k = 0; k < 1 + (ids.length > 200); k++) if (G.bits.filter(b => b.grab).length < 14) addGirder(V(f.x + rnd(-12, 12), f.y + rnd(5, 20), f.z + rnd(-12, 12)), V(rnd(-14, 14), 10, rnd(-14, 14)));
  if (ids.length > 20) { const p = V(f.x, f.y, f.z); noise(p, { f: 300, f2: 60, dur: 2.5, vol: 1, brown: true, att: .2, rev: 1 }); shakeAt(p, .3, 260); for (let k = 0; k < 8; k++) dust(p, 3, 1, 1); }
}
function removeChunkQuiet(i) { const C = city.C, b = city.b[C.b[i]], y = C.y[i]; C.alive[i] = 0; grid[gi(C.x[i], y, C.z[i])] = -1; hideChunk(i); dropSplit(i, true); dropProps(i); b.alive--; b.lv[y]--; b.sx[y] -= C.x[i]; b.sz[y] -= C.z[i]; }
function updateFalling(dt) {
  let total = 0; const w = V(), q = new THREE.Quaternion(), F = city.fall;
  for (const f of city.falling) {
    f.t += dt; f.om += dt * (f.pan ? 6 : 34) / Math.max(14, f.h) * Math.sin(f.th + .05) * 1.3; f.th += f.om * dt; f.vy += (f.pan ? 13 : f.th < .3 ? 5 : 17) * dt; f.y -= f.vy * dt; f.x += (f.vx || 0) * dt; f.z += (f.vz || 0) * dt; if (f.items.length > 35 && (f.ck -= dt * (.6 + f.vy * .05 + f.om)) < 0) { f.ck = rnd(.35, .9); crackBody(f); } q.setFromAxisAngle(f.ax, f.th); peel(f, q, dt);
    while (f.lvl > 0 && f.y < f.lvl * CS - 3) { f.lvl--; const C = city.C, b = f.b; if (b.lv[f.lvl] > 0) for (let i = b.first; i < b.last; i++) if (C.alive[i] && C.y[i] === f.lvl) destroyChunk(i, null, .8); f.vy *= .8; const b_ = f.b, m = Math.min(1, f.items.length / 90); for (let k = 0; k < 10 * m * Q().parts; k++) { const s = k & 3, u = Math.random(), dx = [1, -1, 0, 0][s], dz = [0, 0, 1, -1][s]; jetDust({ x: (b_.x0 + (dx ? (dx > 0 ? b_.w : 0) : u * b_.w)) * CS - HALF, y: f.lvl * CS + rnd(1, 6), z: (b_.z0 + (dz ? (dz > 0 ? b_.d : 0) : u * b_.d)) * CS - HALF }, dx, dz, .7 + m * .5); } }
    let n = 0; const sp = f.vy + f.om * f.h * .6;
    for (const it of f.items) {
      w.copy(it.p).applyQuaternion(q); w.x += f.x; w.y += f.y; w.z += f.z; let dead = w.y < footH(w.x, w.z) + 3.2; let o = -1;
      if (!dead && f.t > .15) { o = chunkAt(w.x, w.y, w.z); if (o >= 0) { damageChunk(o, 30 + sp * 3.2, _ax.set(0, -.3, 0), 1); dead = true; } }
      if (!dead) for (const u of G.units) if (!u.gone && w.y < u.pos.y + u.height * .95 && Math.hypot(w.x - u.pos.x, w.z - u.pos.z) < u.radius + 5) { dead = true; if (!u.dead && !u.remote) hurtUnit(u, Math.random() < .5 ? 'ct' : pick(['la', 'ra']), u === G.player ? 3 : 9, w.clone(), null, null, 'rubble'); if (u === G.player) addTrauma(.12); break; }
      if (dead) { if (it.s >= 0 && Math.random() < .34) addHunk(F, it.s, w, q, V(rnd(-7, 7) + f.ax.z * -sp * .3 * -1, rnd(0, 7), rnd(-7, 7) - f.ax.x * sp * .3)); if (it.s >= 0) { F.setMatrixAt(it.s, _m4.makeScale(0, 0, 0)); F.free.push(it.s); } const p = w.clone(); if (city.budget < 40) { wreck(p, null, 1.2, it.st); if (w.y < 9) { if (f.n0 > 24) dustFront(f.x, f.z, f.n0 / 260, Math.min(f.b.w, f.b.d) * 3); if (Math.random() < .3) layDust(p.x, p.z, 46, .1); if (Math.random() < .5) jetDust({ x: p.x, y: 2.5, z: p.z }, Math.cos(f.t * 9 + n), Math.sin(f.t * 9 + n), .8); dust(p, 3, 1, 5); if (Math.random() < .5) rubble(p.x, p.z, it.st); if (Math.random() < .2) decal(p.x, p.z, rnd(14, 26), true); crushStreet(p, 7); } } if (city.budget < 6) shakeAt(p, .16, 230); continue; }
      if (it.s >= 0) F.setMatrixAt(it.s, _m4.compose(w, q, _s.setScalar(1))); f.items[n++] = it;
    }
    f.items.length = n; total += n;
    if (n > 24) { const big = Math.min(3, n / 90), y = Math.max(2, f.y); if (Math.random() < dt * 16 * big) { const a = rnd(6.28), c = rnd(.8, 1.15); part(smokeP, { x: f.x + Math.cos(a) * 14, y: rnd(2, Math.min(60, y + 14)), z: f.z + Math.sin(a) * 14 }, V(Math.cos(a) * rnd(10, 26), rnd(1, 7), Math.sin(a) * rnd(10, 26)), { life: rnd(5, 9), s: rnd(8, 13), grow: 4.5, a: .75, r: dustCol[0] * c, g: dustCol[1] * c, b: dustCol[2] * c, drag: .55, fin: .08 }); } }
  }
  city.falling = city.falling.filter(f => f.items.length); if (total) F.instanceMatrix.needsUpdate = true; city.nFall = total; loopSet('quake', Math.min(1.6, total / 90));
}
function updateCity(dt) {
  city.budget = 0; weatherSound(); let k = 0; for (const id of city.dirty) { if (k++ > 5) break; city.dirty.delete(id); settle(city.b[id]); }
  updateFalling(dt); updateRuin(dt); updateFine(dt); updateBits(dt); for (const f of city.loose) { f.t -= dt; if (Math.random() < dt * 9) fire(f, 1.3); if (Math.random() < dt * 2.2) smoke(f, 1.6, .08, 7); } city.loose = city.loose.filter(f => f.t > 0).slice(-14); updateTraffic(dt); updateObjs(dt); updateInside(dt); updateJets(dt); updateSky(dt);
}
function rayCity(o, d, max = 1200, step = 2.5) { let x = o.x, y = o.y, z = o.z; for (let t = 0; t < max; t += step) { const i = solidAt(x, y, z); if (i >= 0) return { t: Math.max(0, t - step * .5), i }; if (y < footH(x, z)) return { t, i: -1 }; if (y > NY * CS && d.y >= 0) return null; x += d.x * step; y += d.y * step; z += d.z * step; } return null; }
const lineClear = (a, b) => { const d = V().subVectors(b, a), L = d.length(); d.divideScalar(L); const h = rayCity(a, d, L - 14, 5); return !h; };

// ---- streets
function buildGround(map, root) {
  const g = new THREE.PlaneGeometry(5200, 3400).rotateX(-Math.PI / 2).translate(0, 0, SHORE + 1700), m = patchMat(new THREE.MeshStandardMaterial({ roughness: .9 }), 'ground', {
    vHead: 'varying vec3 vW;', vMain: 'vW=(modelMatrix*vec4(position,1.)).xyz;', fHead: `varying vec3 vW;uniform sampler2D uAx,uLot,uHeap;vec3 gEm;float gRo;vec2 gRip;
    vec4 axO(float v){float k=floor((abs(v)-${HALF.toFixed(1)}-36.)/112.);return vec4(sign(v)*(${HALF.toFixed(1)}+92.+112.*max(k,0.)),14.,20.,0.);}
    float lampRow(float t,float r,vec4 a){vec2 q=vec2(mod(t+${HALF.toFixed(1)},26.)-13.,r-a.y-2.);return exp(-dot(q,q)/46.);}
    float pnt(float o,float hw,float al,float co,float t){if(al<co)return 0.;if(al<co+5.4)return step(co+1.,al)*step(al,co+4.6)*step(.5,fract(o/1.6))*step(o,hw-.5);if(al<co+6.7)return step(co+6.1,al)*step(.4,o);
     if(hw>15.)return max(step(abs(o-1.95),.1),max((step(abs(o-7.),.11)+step(abs(o-11.8),.11)+step(abs(o-16.6),.11))*step(.5,fract(t/9.)),step(abs(o-20.2),.09)*step(.55,fract(t/6.))));
     return max(step(o,.45)*step(.15,o),hw>11.?max(step(abs(o-6.2),.12)*step(.5,fract(t/9.)),step(abs(o-11.3),.08)*step(.55,fract(t/6.))):0.);}`,
    color: `{vec2 P=vW.xz;ivec2 ci=ivec2(floor((P+${HALF.toFixed(1)})/8.));bool ix=abs(P.x)<${HALF.toFixed(1)},iz=abs(P.y)<${HALF.toFixed(1)};vec4 ax=ix?texelFetch(uAx,ivec2(ci.x,0),0):axO(P.x),az=iz?texelFetch(uAx,ivec2(ci.y,1),0):axO(P.y);
    vec2 r=abs(P-vec2(ax.x,az.x));float fw=max(fwidth(P.x),fwidth(P.y)),far=smoothstep(.3,1.2,fw);bool sx=r.x<ax.z,sz=r.y<az.z;float n=fbm2(P*.07),f=vn2(P*1.7);vec3 col;gEm=vec3(0);gRo=.9;
    vec3 asp=vec3(.075,.077,.082)*(.7+.6*n)*(.85+.3*f);{vec2 pc=P/vec2(9.,14.),pi=floor(pc),pf=abs(fract(pc)-.5);float ph=h21(pi+3.);vec2 ps=vec2(.18+.28*fract(ph*7.),.12+.34*fract(ph*13.)),pe=(pf-ps)*vec2(9.,14.);float pin=step(.66,ph)*smoothstep(.04+fw,0.,max(pe.x,pe.y));asp=mix(asp,vec3(.05,.051,.054)*(.85+.3*f),pin*.7);asp*=1.-.45*step(.66,ph)*smoothstep(.16,.05,abs(max(pe.x,pe.y)))*(1.-far);}float cr=far<.99?abs(fbm2(P*.16)-.5):1.,near_=1.-smoothstep(.02,.16,fw),gz=near_>0.?vn2(P*13.):.5;asp*=1.-.55*smoothstep(.011,0.,cr)*(1.-far);asp*=1.+(gz-.5)*.7*near_;asp=mix(asp,vec3(.21,.2,.19),step(.9,vn2(P*29.))*near_*.35);gRo=.8+.18*n;
    vec3 pave=vec3(.27,.265,.26)*(.65+.6*n);vec2 pg=abs(fract(P/2.)-.5);float pt=h21(floor(P/2.)+.5);pave*=mix(1.,.86+.24*pt,1.-far*.6);pave*=1.-.3*smoothstep(.46,.5,max(pg.x,pg.y))*(1.-far);pave*=1.-.3*smoothstep(.62,.8,vn2(P*.55+40.))*(1.-.5*far);pave*=1.+(gz-.5)*.3*near_;pave*=1.-.35*near_*step(.975,h21(floor(P*3.1)))*smoothstep(.4,.2,length(fract(P*3.1)-.5));
    bool gr_=!(sx||sz);vec3 grass=vec3(.075,.105,.042)*(.6+.9*(gr_&&far<.99?fbm2(P*.4):n))*(.8+.4*f);if(gr_)grass=mix(grass,grass*vec3(1.5,1.2,.75),smoothstep(.5,.75,vn2(P*.19+70.))*.6)*(1.+(gz-.5)*.9*near_);
    bool rx=sx&&r.x<ax.y,rz=sz&&r.y<az.y;if(sx&&sz&&!rx&&!rz){vec2 k=r-vec2(ax.y,az.y);if(k.x<6.&&k.y<6.&&length(k-6.)>6.)rx=rz=true;}
    if(rx||rz){col=asp;{float o=rx?r.x:r.y,hw=rx?ax.y:az.y,jn=float(rx&&rz),al=rx?P.y:P.x,lc=hw>15.?min(min(abs(o-4.6),abs(o-9.4)),abs(o-14.2)):hw>11.?min(abs(o-3.2),abs(o-8.7)):abs(o-3.4),w_=(.55+.75*vn2(vec2(al*.07,o*.3+5.)))*(1.-.75*jn);col*=1.-.3*w_*exp(-pow((lc-.82)*3.2,2.));col*=1.-.34*w_*exp(-lc*lc*7.)*(.3+.9*vn2(vec2(al*.35,o)));gRo-=.2*w_*exp(-lc*lc*7.);col*=1.-.45*smoothstep(1.1,.1,hw-o)*(1.-jn);}float paint=0.;if(rx&&!sz)paint=pnt(r.x,ax.y,r.y,az.z,P.y);else if(rz&&!sx)paint=pnt(r.y,az.y,r.x,ax.z,P.x);
     col=mix(col,vec3(.52,.5,.42)*(.8+.3*gz),paint*(paint>0.&&far<.99?mix(1.,smoothstep(.26,.42,fbm2(P*1.9+13.)+.12*gz),.75*(1.-far)):1.)*(.65+.35*f)*(1.-far*.6));if(rx&&!sz&&ax.w>.5&&r.x<1.7&&r.y>az.z+6.7||rz&&!sx&&az.w>.5&&r.y<1.7&&r.x>ax.z+6.7)col=mix(pave*1.2,grass,step(rx?r.x:r.y,1.3));
     vec2 mh=mod(P+3.,vec2(37.,41.))-18.;col*=1.-.5*(smoothstep(1.,.85,length(mh)));}
    else if(sx||sz){col=pave;float kb=sx&&sz?min(r.x-ax.y,r.y-az.y):sx?r.x-ax.y:r.y-az.y;if(kb<.5){float kj=rx?0.:abs(fract((sx&&!sz?P.y:P.x)/2.4)-.5);col=vec3(.36,.355,.345)*(.75+.35*n)*(1.-.4*smoothstep(.48,.5,kj)*(1.-far))*(.9+.2*gz);}}
    else if(ix&&iz){float lt=floor(texelFetch(uLot,ci,0).r*12.75+.5);vec4 bx=texelFetch(uAx,ivec2(ci.x,2),0),bz=texelFetch(uAx,ivec2(ci.y,3),0);vec2 l=P-vec2(bx.x,bz.x),hb=vec2(bx.y,bz.y),al=abs(l);
     if(lt<.5)col=pave*.6;
     else if(lt<1.5||lt>6.5&&lt<7.5){float pa=smoothstep(2.6,2.2,min(abs(al.x-al.y),abs(length(l)-19.)));col=mix(grass,pave*vec3(1.1,1.,.85),pa*step(16.,length(l)+.01));if(lt>6.5){float w=smoothstep(11.,10.4,length(l)+(n-.5)*3.);col=mix(col,vec3(.02,.035,.035),w);gRo=mix(gRo,.05,w);}}
     else if(lt<2.5){float u=mod(l.x+hb.x,24.),bk=hb.y-al.y,h=h21(vec2(floor((l.x+hb.x)/24.)+bx.x,sign(l.y)*3.+bz.x));col=grass*mix(vec3(1.),vec3(1.25,1.2,1.1),step(.5,fract(P.x/2.4)))*1.15;
      float fe=step(min(u,24.-u),.12)*step(7.,bk);col=mix(col,vec3(.17,.12,.08),fe);if(bk<9.&&u>18.6&&u<22.)col=pave*.95;if(bk<8.&&abs(u-6.)<.7)col=pave;if(bk>16.&&bk<19.)col=mix(col,pave*vec3(1.05,.95,.85),step(3.,u)*step(u,15.));
      if(h<.3){vec2 q=abs(vec2(u-9.,bk-25.))-vec2(4.2,2.);float e=max(q.x,q.y);col=mix(col,pave*1.5,step(e,.7));if(e<0.){col=vec3(.05,.3,.36)*(.8+.4*vn2(P*1.4+uTime));gRo=.06;}}}
     else if(lt<3.5){vec2 e=hb-24.;col=grass*mix(.95,1.35,step(.5,fract(P.x/11.)))*1.15;float g=min(abs(al.x-e.x+3.),abs(al.y-e.y+3.));bool in2=al.x<e.x-2.8&&al.y<e.y-2.8;float w=in2?max(max(step(g,.22),step(al.x,.2)),step(abs(length(l)-6.),.2)):0.;if(in2)w=max(w,step(e.x-11.,al.x)*step(al.y,9.2)*max(step(abs(al.y-9.),.2),step(abs(al.x-e.x+11.),.2)));col=mix(col,vec3(.6),w*.9);if(max(al.x-e.x,al.y-e.y)>-1.)col=vec3(.28,.1,.06)*(.8+.3*f);}
     else if(lt<4.5){col=asp*1.15;float v=mod(l.y+hb.y,16.)-8.;col=mix(col,vec3(.5),step(abs(fract((l.x+hb.x)/2.8)-.5),.035)*step(2.6,abs(v))*step(abs(v),7.6)*(1.-far));}
     else if(lt<5.5){col=mix(vec3(.17,.14,.105),vec3(.1,.095,.09),smoothstep(.35,.65,n))*(.75+.5*f);col*=1.-.35*step(.8,vn2(P*vec2(.9,.06)));}
     else if(lt<6.5){float c_=length(l);col=pave*mix(1.05,.72,step(.5,fract(c_/7.)))*mix(vec3(1.),vec3(1.05,.95,.85),step(.5,fract(c_/14.)));}
     else{col=grass*1.1;vec2 q=l-vec2(0.,hb.y*.35),e=abs(q)-vec2(20.,10.);float m=max(e.x,e.y);if(m<2.)col=vec3(.09,.17,.24)*(.8+.4*n);if(m<0.)col=vec3(.3,.12,.07)*(.8+.4*n);float w=max(step(abs(m),.18),step(m,0.)*max(step(abs(q.x),.16),step(abs(length(q)-3.4),.16)));col=mix(col,vec3(.62),w);}}
    else col=mix(pave*.55,grass,.6);
    float lp=0.;if(sx&&!sz)lp=lampRow(P.y,r.x,ax);if(sz&&!sx)lp=max(lp,lampRow(P.x,r.y,az));
    gEm=col*vec3(1.,.66,.34)*lp*uNight*5.;
    float pud=uWet>.001?smoothstep(.47,.6,fbm2(vW.xz*.045+9.))*uWet:0.;col*=mix(1.,.55,uWet);gRo=mix(gRo,.28,uWet);gRo=mix(gRo,.04,pud);col=mix(col,col*.35,pud);
    gEm+=vec3(1.,.6,.3)*lp*uNight*uWet*(.03+.09*pud);
    if(pud>.001&&far<.99){vec2 rp=fract(vW.xz*.35)-.5;float rh=h21(floor(vW.xz*.35)),rt=fract(uTime*1.4+rh);float ring=sin(length(rp)*50.-rt*30.)*smoothstep(.45*rt+.05,.45*rt,length(rp))*(1.-rt);gRip=normalize(rp+1e-4)*ring*uWet*(1.-far)*.25*pud;}else gRip=vec2(0.);
    {vec2 hu=(vW.xz+${HALF.toFixed(1)})/${(N * CS).toFixed(1)};if(hu.x>0.&&hu.y>0.&&hu.x<1.&&hu.y<1.){vec4 hd=textureLod(uHeap,hu,0.);if(hd.g+hd.r>.001){float gr=vn2(vW.xz*2.3),g3=vn2(vW.xz*8.);float du=smoothstep(.1,.75,hd.g*1.25+(fbm2(vW.xz*.12+4.)-.5)*.7);col=mix(col,vec3(.36,.345,.315)*(.75+.35*gr),du*.85*(1.-uWet*.5));float gv=step(.8-hd.g*.3-hd.r,vn2(vW.xz*3.7))*step(.12,hd.g)*(1.-far);col=mix(col,vec3(.27,.26,.245)*(.5+.8*g3),gv*.8);gRo=mix(gRo,.96,du*(1.-uWet*.6));gEm*=1.-du*.5;}}}
    if(near_>.01){float e=.03,a=vn2(P*13.),b=vn2(P*3.3);gRip+=near_*(1.-.8*uWet)*vec2(a-vn2((P+vec2(e,0))*13.)+(b-vn2((P+vec2(e*3.,0))*3.3))*.6,a-vn2((P+vec2(0,e))*13.)+(b-vn2((P+vec2(0,e*3.))*3.3))*.6)*.9;}
    diffuseColor.rgb=col*uTint;}`, rough: 'roughnessFactor=gRo;', normal: 'normal=normalize(normal+(viewMatrix*vec4(gRip.x,0,gRip.y,0)).xyz);', emissive: 'totalEmissiveRadiance+=gEm;'
  }, cityU); m.customProgramCacheKey = () => 'ground';
  const gm = new THREE.Mesh(g, m); gm.receiveShadow = true; gm.renderOrder = 2; root.add(gm);
  // sea wall, piers, water
  const parts = [colGeo(box(5200, 26, 6, 0, -12.6, SHORE), .3, .3, .3)]; for (let i = -11; i < 12; i++) parts.push(colGeo(box(14, 3, 60, i * 58 + 10, -1.2, SHORE - 30), .27, .24, .2), colGeo(box(2, 24, 2, i * 58 + 5, -10, SHORE - 55), .2, .17, .14), colGeo(box(2, 24, 2, i * 58 + 15, -10, SHORE - 55), .2, .17, .14));
  const R = rng(4), cc = [[.5, .12, .08], [.1, .25, .42], [.5, .36, .1], [.15, .34, .22], [.5, .5, .48]]; for (let i = 0; i < 250; i++) { const c = cc[R() * 5 | 0]; parts.push(colGeo(box(12, 2.8, 2.6, (R() * 23 - 11.5 | 0) * 58 + 10 + (R() - .5) * 1, 1.7 + (R() * 3 | 0) * 2.8, SHORE - 6 - R() * 48), ...c)); }
  for (const x of [-520, -300, -60, 230, 480]) parts.push(colGeo(box(3, 58, 3, x, 28, SHORE + 3), .6, .3, .08), colGeo(box(3, 58, 3, x + 22, 28, SHORE + 3), .6, .3, .08), colGeo(box(6, 4, 90, x + 11, 58, SHORE - 14), .6, .3, .08), colGeo(box(26, 4, 4, x + 11, 56, SHORE + 3), .6, .3, .08), colGeo(box(1, 26, 1, x + 11, 45, SHORE - 45), .2, .2, .2), colGeo(new THREE.SphereGeometry(.8, 8, 6).translate(x + 11, 61, SHORE - 58), 9, .8, .4));
  const st = new THREE.Mesh(mergeGeometries(parts), vcMat); st.castShadow = st.receiveShadow = true; root.add(st);
  const wm = patchMat(new THREE.MeshStandardMaterial({ color: 0x0c1c24, roughness: .12, metalness: .1 }), 'water', { vHead: 'varying vec3 vW;', vMain: 'vW=(modelMatrix*vec4(position,1.)).xyz;', fHead: 'varying vec3 vW;', normal: `{vec2 q=vW.xz*.045;float e=.35;float t=uTime*.35;float a=fbm2(q+t),b=fbm2(q+vec2(e,0)+t),c=fbm2(q+vec2(0,e)+t);float k=1.-smoothstep(200.,1400.,length(vViewPosition))*.8;normal=normalize(normal+(viewMatrix*vec4((a-b)*1.6*k,0,(a-c)*1.6*k,0)).xyz);}`, color: `{float fo=smoothstep(.6,.75,fbm2(vW.xz*.08+uTime*.2))*smoothstep(${(SHORE - 45).toFixed(1)},${SHORE.toFixed(1)},vW.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.55,.58),fo*.6);}` });
  const wa = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3200).rotateX(-Math.PI / 2).translate(0, -4, SHORE - 1600), wm); wa.receiveShadow = true; root.add(wa);
}
function buildSkyline(map, R, root) {
  buildRidges(map, root);
  const L = [], houses = [], far = [0, 1, 2, 3, 4, 5].map(k => HALF + 36 + 112 * k), xs = [...ST.bx.map(b => b.c), ...far, ...far.map(v => -v)], zs = [...ST.bz.map(b => b.c), ...far]; for (const z of zs) for (const x of xs) { if (Math.abs(x) < HALF && z < HALF) continue; const d = Math.max(Math.abs(x), z) - HALF; if (d < 330 && z > -300) { for (let i = 0; i < 9; i++) if (R() < .8) houses.push([x + (R() - .5) * 78, z + (R() - .5) * 78, 14 + R() * 10, 9, 7 + R() * 4]); if (R() < .5) L.push([x + 20, z + 10, 24, 40, (2 + R() * 4) * 8]); continue; } if (R() < .4) L.push([x, z, 64, 64, (4 + R() * 9) * 8 * map.tall * (z > -200 ? .5 : 1)]); else for (const [a, b] of [[-18, -18], [18, 18], [-18, 18], [18, -18]]) if (R() < .8) L.push([x + a, z + b, 32, 32, (2 + R() * 7) * 8 * map.tall * (z > -200 ? .5 : 1)]); }
  { const m = new THREE.InstancedMesh(mergeGeometries([colGeo(box(1, .7, 1, 0, .35, 0), .6, .56, .5), colGeo(prism(1, .4, 1, .05).translate(0, .7, 0), .24, .17, .14)]), vcMat, houses.length); m.receiveShadow = true; houses.forEach(([x, z, w, d, h], i) => { m.setMatrixAt(i, _m4.compose(_p.set(x, 0, z), _q.setFromAxisAngle(_ax.set(0, 1, 0), (i % 2) * Math.PI / 2), _s.set(d, h, w))); }); m.computeBoundingSphere(); root.add(m); }
  buildFarCity(map, root);
  const m = facadeMesh(L.length, root); m.count = L.length; m.castShadow = false; m.frustumCulled = false; L.forEach(([x, z, w, d, h], i) => { m.setMatrixAt(i, _m4.compose(_p.set(x, h / 2, z), _q.identity(), _s.set(w / CS, h / CS, d / CS))); const a = m.geometry.attributes; a.aCell.setXYZ(i, w / 2, h / 2, d / 2); a.aInfo.setXYZW(i, R(), map.styles[R() * 5 | 0], 63, .5 + R()); });
  // sizes come through the matrix, so undo the unit-cube assumption in scale()
  m.geometry.scale(1, 1, 1);
  const p = [], bx = 330, S_ = .32; for (const z of [SHORE - 260, SHORE - 760]) { for (const s of [-13, 13]) p.push(colGeo(box(7, 190, 7, bx + s, 80, z), S_, S_ * .5, S_ * .4)); for (const y of [45, 100, 165]) p.push(colGeo(box(30, 6, 5, bx, y, z), S_, S_ * .5, S_ * .4)); p.push(colGeo(new THREE.SphereGeometry(1.6, 8, 6).translate(bx, 178, z), 10, .8, .5)); } p.push(colGeo(box(28, 4, 1100, bx, 40, SHORE - 540), .25, .25, .27)); for (let i = 0; i < 44; i++) for (const s of [-13, 13]) { const z = SHORE - 20 - i * 24, u = ((z - SHORE + 260) / 250), y = Math.min(170, 48 + (Math.abs(((i * 24 + 20 - 510) / 250)) < 1 ? ((i * 24 - 490) / 250) ** 2 * 120 : Math.max(0, 120 - Math.abs(Math.abs(i * 24 - 490) - 250) * .5))); p.push(colGeo(box(.8, y - 40, .8, bx + s, 40 + (y - 40) / 2, z), .3, .2, .18), colGeo(box(1.2, 1.2, 25, bx + s, y, z), .32, .2, .18)); if (i % 2) p.push(colGeo(box(1, 1, 1, bx + s, 48, z), 5, 3.4, 1.8)); }
  const br = new THREE.Mesh(mergeGeometries(p), vcMat); root.add(br);
}
