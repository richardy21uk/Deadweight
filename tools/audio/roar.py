from dsp import *
valley=ir(3.2,.85,1800,((.16,.5),(.31,.4),(.52,.28),(.8,.18)))
def curve(pts,d): x,y=zip(*pts);t=T(d)/d;return np.interp(t,x,y)
def voice(d,f,mouth,F,effort,rough,am=(24,.5),breath=.5,sub=.6,seed_=1,two=0,bw=5.):
    """f: pitch in Hz over time. mouth 0..1 opens the formants. effort drives harmonics. rough: how far the cords lose step"""
    seed(seed_);n=int(d*SR);t=T(d);wob=lp(white(d),7)*14;wob/=np.abs(wob).max();jit=lp(white(d),38);jit/=np.abs(jit).max()
    fi=f*(1+.05*wob+(.04+.13*rough)*jit);ph=np.cumsum(fi)/SR;cyc_=np.floor(ph).astype(int);r=rs.rand(cyc_.max()+3);frac=ph%1
    shim=1-rough*.65*r[cyc_];alt=np.where(cyc_%2==0,1.,1-.75*np.clip(rough*1.3,0,1))                      # every other beat weaker: the octave-down rasp of a strained throat
    oq=.34-.12*effort;pulse=np.where(frac<oq,np.sin(np.pi*frac/oq)**2,0)-np.where((frac>=oq)&(frac<oq+.07),.9*np.sin(np.pi*(frac-oq)/.07),0);src=pulse*shim*alt
    if two: p2=np.cumsum(fi*two)/SR%1;src+=.6*np.where(p2<oq,np.sin(np.pi*p2/oq)**2,0)*shim
    src=np.diff(src,prepend=0)*9+src*.55;nz=white(d)*(.25+1.2*np.clip(pulse,0,1)+.35*rough)*breath*.55;x=src+nz
    ffs=[np.interp(t,np.linspace(0,d,len(mouth)),a+(b-a)*np.array(mouth)) for a,b in F]
    def mask(fr,tt):
        m=0
        for i,ff in enumerate(ffs): fc=np.interp(tt[0],t,ff)[None,:];m=m+bell(fr,fc,bw*(1-.12*i))*[1,.85,.6,.42,.25][i]
        return m+.05*lowcut(fr,3800,1)
    y=shaped(d,mask,x,2048);low=lp(y if sub==0 else shaped(d,lambda fr,tt:lowcut(fr,190,3),src),220)
    rate=am[0]*(1+.12*wob);fl=.5+.5*np.sin(2*np.pi*np.cumsum(rate)/SR);y=norm(y)*(1-am[1]*fl**2)+norm(low)*sub;return y
def finish(y,e,wet=.32,drive=2.4,tail=1.6): y=norm(y)*e;y=sat(y,drive);y=hp(y,28);return norm(space(y,valley,wet,tail))
SP={ # pitch, formants closed->open, roughness, flutter, second voice
 'mawler':dict(f=78,F=[(260,430),(620,1050),(1500,2300),(2700,3600)],r=.55,am=(27,.45),sub=.7),
 'bilehorn':dict(f=60,F=[(180,300),(420,720),(1000,1500),(2000,2700)],r=.5,am=(17,.6),sub=.8),
 'tyrannus':dict(f=47,F=[(210,380),(520,880),(1350,2050),(2500,3300)],r=.75,am=(21,.4),sub=1.1,two=1.5),
 'scarp':dict(f=205,F=[(620,980),(1500,2250),(2900,3900),(4600,5800)],r=.6,am=(34,.5),sub=.25),
 'dredge':dict(f=52,F=[(140,240),(330,560),(800,1250),(1700,2300)],r=.9,am=(12,.65),sub=1.),
 'harrow':dict(f=300,F=[(800,1250),(1900,2900),(3600,4700),(5600,6900)],r=.5,am=(26,.35),sub=.15,two=1.06)}
def make():
    O={}
    for i,(k,s) in enumerate(SP.items()):
        V=lambda d,pc,m,ef,r,sd,**o:voice(d,s['f']*curve(pc,d),m,s['F'],ef,np.clip(r,0,1),**{**dict(am=s['am'],sub=s['sub'],two=s.get('two',0),seed_=sd),**o})
        hi=k in('scarp','harrow');D=2.1 if hi else 2.9
        for v in range(2):
            pc=[[(0,.72),(.14,1.55),(.4,1.9),(.7,1.5),(1,.55)],[(0,1.1),(.1,1.7),(.28,1.35),(.5,1.85),(.8,1.2),(1,.6)]][v];m=[[.1,.85,1,.9,.3],[.3,1,.7,1,.8,.2]][v];e=curve([(0,0),(.05,.7),(.16,1),(.66,.9),(1,0)],D);O[f'{k}_roar{v}']=(finish(V(D,pc,m,.9,s['r'],300+i*10+v),e),1.)
        for v in range(2):
            d=.85+.15*v;O[f'{k}_hurt{v}']=(finish(V(d,[(0,1.9),(.12,2.5-.3*v),(.5,1.9),(1,1.)],[.7,1,.8,.3],1,s['r']+.2,320+i*10+v),curve([(0,0),(.03,1),(.5,.8),(1,0)],d),.28,2.8,1.1),.95)
        for v in range(2):       # a growl is slow pulses heard one at a time
            d=1.9;O[f'{k}_growl{v}']=(finish(V(d,[(0,.42),(.3,.5),(.7,.44),(1,.34)],[0,.15,.1,0],.4,.85,340+i*10+v,am=(s['am'][0]*.6,.55),breath=.35,sub=s['sub']*1.2),curve([(0,0),(.2,.8),(.6,1),(1,0)],d),.2,2,.7),.7)
        d=3.9;O[f'{k}_death0']=(finish(V(d,[(0,1.7),(.1,2.1),(.3,1.4),(.6,.8),(.85,.5),(1,.3)],[.6,1,.9,.6,.3,.1],.9,s['r']+.25,360+i*10,am=(s['am'][0]*.7,.7)),curve([(0,0),(.03,1),(.35,.9),(.7,.5),(1,0)],d),.4,2.4,2.),1.)
    return O
