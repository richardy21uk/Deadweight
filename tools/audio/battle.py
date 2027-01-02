# the fight: two layers the same length, always in step. calm = waiting for it, fight = it is here
from dsp import *
import dsp,soundfile as sf,subprocess,os
seed(9);BPM=96;B=60/BPM;BARS=16;L=BARS*4*B;N_=int(L*SR);PAD=int(1.*SR);mid=lambda m:440*2**((m-69)/12)
def put2(buf,x,t,g=1.,pan=0.): i=int(t*SR)%N_;n=len(x);idx=(np.arange(n)+i)%N_;np.add.at(buf[0],idx,x*g*np.cos((pan+1)*np.pi/4)*1.41);np.add.at(buf[1],idx,x*g*np.sin((pan+1)*np.pi/4)*1.41)
def saw(f,d,mx=24): t=T(d);p=rs.rand()*6;return sum(np.sin(2*np.pi*f*k*t+p*k)/k for k in range(1,min(mx,int(9000/f))+1))
RT=[38,38,34,36, 38,38,39,36, 38,38,34,36, 41,39,34,33]
def taiko(f=62,d=.9,g=1.):      # a big skin: pitch drop, a few drum modes, stick, room
    x=sat(sweep(d,f*2.3,f,.2*g,.03),2)+.5*modes(d,[f*1.59,f*2.14,f*2.65,f*3.2],[.12,.09,.07,.05],[1,.7,.5,.35])+.35*pad(bp(white(.05),500,4200)*env(.05,.0008,.008),int(d*SR));return norm(x)
def anvil(): return plate(1.2,rs.uniform(420,520),30,.35,.9)
def brass(f,d,peak):
    t=T(d);y=saw(f,d,30)+saw(f*1.004,d,30)+.7*saw(f*.5,d,30);e=np.minimum(t/.06,1)*np.where(t>d-.5,np.clip((d-t)/.5,0,1),1)*(.55+.45*np.minimum(t/(d*.6),1));return norm(shaped(d,lambda fr,tt:lowcut(fr,260+peak*np.minimum(tt/(d*.55),1)**1.4,2),y*e,2048))
calm=np.zeros((2,N_));fight=np.zeros((2,N_))
for b in range(0,BARS):
    r=RT[b];d=4*B+1.2;t=T(d);e=np.minimum(t/.8,1)*np.clip((d-t)/1.2,0,1)
    for iv,g in((0,1),(7,.6),(12,.5),(15 if r in(38,33) else 14,.3)):
        for det,pn in((-.05,-.6),(.05,.6)): put2(calm,lp(saw(mid(r+iv+det),d,12),520+160*np.sin(b))*e,b*4*B,.035*g,pn)
    f=mid(r-12);put2(calm,np.sin(2*np.pi*f*t)*e,b*4*B,.16);
    if b%2==0:
        for k in(0,.32): put2(calm,sweep(.6,70,38,.14),b*4*B+k,.3)
    if b%4==3: put2(calm,norm(bp(saw(mid(r+24),2.5,20)*np.sin(np.pi*T(2.5)/2.5)**2,500,2400)),b*4*B+B,.03,.4)
    if b%4==1: put2(calm,plate(2.4,311,24,.9,.8),(b*4+2.5)*B,.035,-.5)
    # the fight
    for s,g in((0,1.),(3,.5),(6,.8),(8,.55),(10,.85),(13,.5),(14,.6)): put2(fight,taiko(58 if s in(0,6,10) else 84,.9,1.),b*4*B+s*B/4+rs.randn()*.004,.34*g,rs.uniform(-.35,.35))
    if b%4==3:
        for s in range(8): put2(fight,taiko(110-s*5,.45,.6),(b*4+2)*B+s*B/4,.1+.03*s,.5-s*.14)
    put2(fight,space(taiko(44,1.4),ir(1.8,.5,1500),.5,.8),b*4*B,.3)
    for s in range(16):
        iv=[0,0,12,0,0,7,0,0,3,0,0,12,0,5,3,0][s] if r==38 else [0,0,12,0,0,7,0,0,0,0,0,12,0,7,7,0][s];tt=.2;y=lp(saw(mid(r+iv),tt,20)+saw(mid(r+iv+.07),tt,20),700+650*(s%4==0)+300*np.sin(b*.8)**2)*env(tt,.004,.07);put2(fight,y,b*4*B+s*B/4,.1,-.25 if s%2 else .25)
    if b%4==0: put2(fight,brass(mid(r),3.6*B,1900),b*4*B,.3,-.15);put2(fight,brass(mid(r+7),3.6*B,1500),b*4*B,.17,.25)
    elif b%4==2: put2(fight,brass(mid(r+12),3.4*B,1300),b*4*B,.2,.15);put2(fight,brass(mid(r),3.4*B,1200),b*4*B,.18,-.2)
    for s in(4,12): put2(fight,bp(white(.3),700,5000)*env(.3,.001,.06),b*4*B+s*B/4,.16);put2(fight,anvil(),b*4*B+s*B/4,.06,.3 if s==4 else -.3)
I=ir(3.4,.95,3000,((.03,.2),(.06,.17),(.11,.13)),.02)
def fin(x,wet,drive,name,top):
    o=[]
    for q in x: w=np.fft.irfft(np.fft.rfft(q)*np.fft.rfft(pad(I,N_)),N_);o.append(q+w*wet)
    m=np.array(o);m=np.array([hp(np.concatenate([q[-20000:],q]),30)[20000:] for q in m]);m/=np.abs(m).max();m=np.tanh(m*drive)/np.tanh(drive)*top;y=np.concatenate([m[:,-PAD:],m,m[:,:PAD]],axis=1)
    sf.write(f'/tmp/bank/{name}.wav',y.T.astype(np.float32),SR);p=f'/home/claude/mech/bank/{name}.ogg';subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'/tmp/bank/{name}.wav','-c:a','libopus','-b:a','64k',p],check=True);print(name,round(L,4),'rms',round(20*np.log10(np.sqrt((m**2).mean())),1),os.path.getsize(p)//1024,'KB')
fin(calm,.5,1.1,'mus_calm',.6);fin(fight,.22,1.7,'mus_fight',.8)
