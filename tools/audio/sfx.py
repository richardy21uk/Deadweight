from dsp import *
OUT={}
def put(name,x,lv=1.): OUT[name]=(fade(trim(x)),lv)
street=ir(2.6,.55,3200);far=ir(3.4,.9,1600,((.11,.5),(.24,.4),(.41,.3),(.7,.2)));room=ir(.7,.14,5000,((.018,.5),(.031,.4),(.047,.3)))
def blast(d,c0,c1,sw,tau): return shaped(d,lambda f,t:lowcut(f,c1+(c0-c1)*np.exp(-t/sw),2))*env(d,.0015,tau)
def rumble(d,fc,a,tau,am=9): x=lp(brown(d),fc,3);m=lp(np.abs(white(d)),am);return norm(x*(.35+m/m.max()))*env(d,a,tau)
# ---- feet
for v in range(3):
    seed(10+v);b=rs.uniform(54,66)
    s=mix((sat(sweep(.9,86,30,.2,.05),2.2),0,1.),(sat(sweep(.5,190,58,.05,.02),2),0,.5),(blast(.5,2600,120,.05,.1),0,.55),(grains(.9,46,.5,lambda:chunk(200,2400),1.9),.012,.5),(plate(1.5,b,46,.55,.45)*env(1.5,.002,.5),.006,.34),(plate(.6,b*3.3,30,.16,.6),.085+rs.rand()*.02,.2),(shaped(.7,lambda f,t:bell(f,2600+1400*t,1.2))*env(.7,.09,.16),.13,.07),(rumble(1.1,120,.02,.35),0,.5))
    put(f'step{v}',space(s,street,.34,1.1),.95)
    seed(20+v);s=mix((sat(sweep(1.,74,25,.25,.06),2.6),0,1.),(blast(.6,900,70,.07,.13),0,.8),(grains(1.,60,.6,lambda:chunk(120,1300,.02,.12),1.7),.01,.55),(grains(.7,9,.16,lambda:chunk(1400,4200,.02,.06),1.),.03,.16),(rumble(1.3,95,.02,.45),0,.7)); put(f'kstep{v}',space(s,street,.3,1.1),.95)
# ---- machinery
for v in range(3):
    seed(30+v);d=rs.uniform(.5,.8);t=T(d);u=t/d;f=rs.uniform(120,170)*(1+1.5*np.sin(np.pi*u)**.8);ph=2*np.pi*np.cumsum(f)/SR;w=sum(np.sin(ph*k)*k**-1.1*(1+.5*np.sin(ph*.25+k)) for k in range(1,14));g=np.sin(np.pi*np.clip(u,0,1))**.5
    w=lp(w*(1+.25*np.sin(ph/3)),2600)*g;n=shaped(d,lambda f_,tt:bell(f_,900+900*np.sin(np.pi*np.clip(tt/d,0,1)),2.2)+.5*bell(f_,3100,3))*g;put(f'servo{v}',space(mix((norm(w),0,.55),(norm(n),0,.4),(plate(.3,240,20,.07,.6),d-.04,.25)),room,.25,.3),.5)
for v in range(2): seed(40+v);d=.9;put(f'hiss{v}',space(shaped(d,lambda f,t:bell(f,3000-900*t,.7)+.4*bell(f,6500,1.5))*env(d,.02,.18,.08)+.25*norm(grains(d,14,.3,lambda:chunk(1500,5000,.005,.02))),room,.2,.2),.45)
for v in range(3):
    seed(50+v);d=1.1;t=T(d);f=rs.uniform(52,84)*(1+.4*np.sin(t*rs.uniform(3,6)+rs.rand()*6)+.12*lp(white(d),9)*30);ph=np.cumsum(f)/SR;st=((ph%1)<.12)*1.*(1+.5*rs.randn(len(t)));x=sum(bp(st,a,a*1.25)*g for a,g in((210,1),(430,.8),(760,.6),(1350,.35)));put(f'creak{v}',space(norm(x)*np.sin(np.pi*t/d)**.6,street,.4,1.),.55)
# ---- guns
for v in range(3):
    seed(60+v);k=rs.uniform(.94,1.06);s=mix((crack(.05,2200,.005),0,1.),(sat(blast(.9,9500*k,170,.07,.16),2.4),.001,1.),(sat(sweep(.9,118*k,29,.24,.05),2.8),0,1.),(rumble(1.4,170,.01,.4),.02,.6),(plate(.6,128,22,.12,.5),.004,.14)); put(f'cannon{v}',sat(norm(space(s,street,.5,2.3)),1.1),1.)
    seed(63+v);put(f'breech{v}',space(mix((shaped(.16,lambda f,t:bell(f,500+5200*t,1.6))*env(.16,.05,.05),0,.5),(plate(.5,172,34,.12,.75),.1,.9),(plate(.4,390,26,.07,.8),.27,.7),(sweep(.2,110,60,.05),.1,.6),(modes(.9,[1160,1715,2490,3350],[.3,.2,.14,.1],[1,.7,.5,.3]),.52,.1)),room,.3,.35),.5)
for v in range(4): seed(70+v);k=rs.uniform(.93,1.07);s=mix((crack(.03,2600,.003),0,.8),(sat(blast(.22,8200*k,380,.022,.035),2.2),0,1.),(sat(sweep(.2,165*k,58,.045,.02),2.2),0,.9)); put(f'gat{v}',sat(norm(space(s,street,.3,.55)),1.3),.8)
for v in range(2):
    seed(80+v);d=.9;t=T(d);f=90+5200*np.exp(-t/.035);z=np.sin(2*np.pi*np.cumsum(f)/SR+3*np.sin(2*np.pi*np.cumsum(f*1.51)/SR))*np.exp(-t/.09)
    s=mix((crack(.08,1500,.01),0,1.1),(z,0,.7),(sat(blast(1.1,11000,200,.06,.2),2.6),.002,1.),(sat(sweep(1.1,98,24,.34,.07),3),0,1.1),(grains(.9,40,.7,lambda:bp(white(.02),3000,9500)*env(.02,.0005,.004),1.5),.03,.3),(modes(1.8,[613,917,1291,2003],[.6,.45,.3,.2],[1,.8,.5,.4]),.01,.1)); put(f'rail{v}',sat(norm(space(s,far,.55,2.6)),1.1),1.)
for v in range(2):
    seed(90+v);d=.5;t=T(d);f=240+2600*np.exp(-t/.05);z=np.sin(2*np.pi*np.cumsum(f)/SR+2.2*np.sin(2*np.pi*np.cumsum(f*2.003)/SR)*np.exp(-t/.08))*np.exp(-t/.11);put(f'laser{v}',space(mix((z,0,.9),(shaped(d,lambda f_,tt:bell(f_,5200-4000*np.minimum(tt/.3,1),1.4))*env(d,.002,.09),0,.5),(sweep(.4,140,46,.1),0,.9)),street,.3,.9),.75)
for v in range(3):
    seed(100+v);d=1.7;k=rs.uniform(.9,1.1);cr=np.zeros(int(d*SR));cr[rs.randint(0,len(cr),900)]=rs.randn(900);cr=bp(cr,500,6000)*env(d,.05,.5)
    s=mix((crack(.05,900,.01),0,.5),(sat(sweep(.4,150,52,.09),2),0,.8),(shaped(d,lambda f,t:bell(f,(520+2100*np.exp(-t/.5))*k,.8)+.8*lowcut(f,320,2))*env(d,.03,.42),.01,.9),(cr,0,.5)); put(f'missile{v}',sat(norm(space(s,street,.3,1.)),1.4),.8)
# ---- big bangs
for v in range(3):
    seed(110+v);k=rs.uniform(.9,1.1);d=2.4
    s=mix((crack(.06,1400,.009),0,.9),(sat(blast(1.6,8200*k,120,.13,.34),3),0,1.),(sat(sweep(1.6,92*k,23,.46,.09),3.2),0,1.15),(rumble(2.6,150,.04,.8,6),.05,1.),(blast(.9,1500,110,.12,.25),.13+rs.rand()*.05,.45),(grains(2.6,110,2.1,lambda:chunk(260,3000),1.3),.25,.34),(grains(2.6,26,2.2,lambda:plate(.3,rs.uniform(300,900),12,.06,.7)*.5,1.2),.3,.14)); put(f'boom{v}',sat(norm(space(s,far,.45,2.)),1.15),1.)
for v in range(3): seed(120+v);s=mix((crack(.04,2000,.005),0,.8),(sat(blast(.5,7600,260,.04,.09),2.5),0,1.),(sat(sweep(.5,140,44,.13,.04),2.4),0,.9),(grains(.9,26,.6,lambda:chunk(500,4000,.01,.05),1.5),.04,.3)); put(f'pop{v}',sat(norm(space(s,street,.35,.9)),1.3),.85)
for v in range(3):
    seed(130+v);d=3.
    s=mix((sat(blast(.5,3000,140,.05,.12),2),0,.8),(sat(sweep(.9,80,30,.22),2.2),0,.7),(grains(d,240,2.5,lambda:chunk(130,2300,.02,.14),1.5,1.,.2),0,.8),(rumble(d,210,.08,.9,10),0,.9),(grains(d,40,1.9,shard,1.2),.12,.16),(grains(d,8,1.5,lambda:plate(.9,rs.uniform(110,260),20,.3,.6),1.),.05,.16),(shaped(d,lambda f,t:bell(f,700,.5))*env(d,.35,.7),.1,.14)); put(f'crash{v}',sat(norm(space(s,street,.3,1.2)),1.3),.95)
for v in range(3): seed(140+v);put(f'glass{v}',space(mix((hp(white(.05),3500)*env(.05,.001,.012),0,.6),(grains(1.5,110,1.1,shard,2.,1.,.3),.005,.9)),street,.25,.5),.5)
for v in range(2): seed(145+v);put(f'rubble{v}',space(grains(2.2,90,1.9,lambda:chunk(220,2600,.01,.08),1.2,1.,.2)+.5*rumble(2.2,170,.1,.6),street,.3,.6),.6)
# ---- steel on steel, steel on meat
for v in range(4):
    seed(150+v);b=rs.uniform(84,132);s=mix((crack(.03,1500,.004),0,.5),(plate(2.6,b,80,1.05,.75,.3),0,.95),(grains(.4,24,.16,lambda:plate(.12,rs.uniform(300,1500),9,.03,.8),1.2),0,.5),(sat(sweep(.5,118,38,.14),2.4),0,.9),(blast(.3,5200,300,.03,.06),0,.6)); put(f'clang{v}',sat(norm(space(s,street,.4,1.1)),1.3),.9)
seed(160);put('block0',sat(norm(space(mix((plate(1.5,118,60,.38,.6,.4),0,1.),(sat(sweep(.6,130,42,.16),2.5),0,1.),(blast(.3,2600,200,.03,.07),0,.7)),street,.3,.8)),1.4),.9)
seed(161);put('parry0',norm(space(mix((crack(.03,3000,.004),0,.6),(plate(3.2,236,70,1.7,.95,.16),0,1.),(modes(3.,[1410,2113,2822,4230,5651],[1.1,.9,.7,.5,.4],[1,.8,.6,.4,.3]),.01,.25),(sat(sweep(.9,110,32,.25),2.5),0,1.)),far,.45,1.8)),.95)
for v in range(4):
    seed(170+v);s=mix((sat(blast(.35,1900,150,.04,.075),2.4),0,1.),(sat(sweep(.5,112,38,.13),2.6),0,1.),(grains(.6,22,.35,lambda:bubble(150,620),1.6),.02,.5),(shaped(.4,lambda f,t:bell(f,420+900*t,2.5))*env(.4,.02,.08),.02,.4),(grains(.3,8,.1,lambda:chunk(900,3200,.01,.03)),0,.2)); put(f'flesh{v}',sat(norm(space(s,street,.2,.6)),1.4),.9)
for v in range(2): seed(176+v);put(f'rip{v}',space(mix((grains(1.,150,.75,lambda:chunk(400,3600,.004,.02),.9),0,.9),(shaped(1.,lambda f,t:bell(f,500+1100*t,1.8))*env(1.,.2,.28),0,.6),(grains(1.1,40,.9,lambda:bubble(160,700),1.),0,.5)),street,.2,.5),.8)
for v in range(2): seed(178+v);put(f'bone{v}',space(mix((crack(.03,1200,.005),0,1.),(modes(.3,[430,980,1630,2400],[.03,.022,.015,.01],[1,.8,.6,.4]),0,1.),(grains(.4,10,.2,lambda:chunk(700,2800,.005,.02),1.),.02,.6),(sweep(.3,120,50,.08),0,.7)),street,.25,.5),.8)
for v in range(3): seed(180+v);d=.75;c=rs.uniform(.3,.4);put(f'whoosh{v}',shaped(d,lambda f,t:bell(f,130+900*np.exp(-((t-c)/.14)**2),.9))*np.exp(-((T(d)-c)/.15)**2)+.5*shaped(d,lambda f,t:lowcut(f,160,3))*np.exp(-((T(d)-c)/.18)**2),.85)
# ---- water
for v in range(3):
    seed(190+v);d=3.;s=mix((sat(blast(.4,5200,260,.05,.1),1.8),0,.9),(sat(sweep(.9,88,28,.24),2.2),0,.9),(shaped(d,lambda f,t:bell(f,900+1500*np.exp(-t/.5),.45)+.4*bell(f,4200,.8))*env(d,.16,.55),.03,.9),(grains(d,130,1.6,lambda:bubble(140,1100),1.4),.05,.5),(grains(d,260,2.5,lambda:chunk(1800,6500,.004,.02),.8,.5,.2),.35,.28),(rumble(1.8,140,.05,.5),0,.6)); put(f'splash{v}',norm(space(s,far,.22,.8)),.95)
    seed(195+v);d=1.7;u=T(d)/d;s=mix((shaped(d,lambda f,t:bell(f,420+520*np.sin(np.pi*np.minimum(t/d,1)),.55))*np.sin(np.pi*u)**1.3,0,.9),(grains(d,90,1.5,lambda:bubble(130,800),.9,.7,.7),0,.55),(shaped(d,lambda f,t:bell(f,2600,.7))*np.sin(np.pi*u)**2,0,.22),(grains(d,70,1.5,lambda:chunk(1600,5000,.004,.016),.9,.5,.4),.1,.2)); put(f'wade{v}',s,.75)
# ---- the rocket in the elbow, jets, dash
seed(200);d=1.8;u=T(d);cr=np.zeros(len(u));cr[rs.randint(0,len(u),2600)]=rs.randn(2600);s=mix((crack(.06,900,.012),0,.9),(sat(sweep(.9,130,40,.2),2.6),0,1.),(shaped(d,lambda f,t:bell(f,420+900*np.minimum(t/.25,1),.6)+lowcut(f,260,2))*env(d,.03,.4,.45),0,1.),(bp(cr,400,7000)*env(d,.03,.4,.4),0,.9)); put('rocket0',sat(norm(space(s,street,.4,1.4)),1.8),1.)
for v in range(2): seed(202+v);d=1.1;put(f'thrust{v}',sat(norm(space(mix((sat(sweep(.6,120,44,.14),2.4),0,.9),(shaped(d,lambda f,t:bell(f,380+700*np.exp(-t/.3),.6)+lowcut(f,220,2))*env(d,.02,.3),0,1.)),street,.3,.9)),1.5),.9)
# ---- charge, power up and down
seed(210);d=1.3;t=T(d);f=60*np.exp(np.log(14)*(t/d)**1.4);ph=2*np.pi*np.cumsum(f)/SR;z=sum(np.sin(ph*k)/k for k in(1,2,3,5,7))*(t/d)**1.2;put('charge0',space(mix((lp(z,4200),0,.7),(shaped(d,lambda f_,tt:bell(f_,500+3600*(tt/d)**2,2.))*(t/d)**2,0,.6)),room,.3,.2),.7)
seed(211);d=1.7;t=T(d);f=60+330*np.exp(-t/.45);ph=2*np.pi*np.cumsum(f)/SR;put('down0',space(lp(sum(np.sin(ph*k)/k for k in range(1,9)),1400)*env(d,.01,.5),room,.3,.3),.6)
# ---- panel sounds
def blip(fs,d=.09,gap=.055,tau=.045,fm=.6): return mix(*[(np.sin(2*np.pi*f*T(d+.25)+fm*np.sin(2*np.pi*f*2.01*T(d+.25))*np.exp(-T(d+.25)/.03))*env(d+.25,.002,tau),i*gap,1.) for i,f in enumerate(fs)])
verb=ir(.9,.22,7000,((.021,.3),(.037,.25)))
seed(220);put('uiOver',space(blip([1480],.03,0,.014,.2),verb,.18,.2),.22);put('uiClick',space(mix((blip([740,1110],.05,.03,.03),0,1.),(lp(white(.01),5000),0,.3)),verb,.25,.4),.42);put('uiGo',space(mix((blip([440,660,990,1320],.12,.06,.11),0,.8),(sweep(.5,110,55,.16),0,.8)),verb,.4,.7),.6);put('uiBack',space(blip([880,587],.06,.05,.04),verb,.25,.4),.4)
