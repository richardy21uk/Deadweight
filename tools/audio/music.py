# menu track: 84 bpm, slow bright chords, a soft arpeggio, warm bass and half-time drums. Loops seamlessly
from dsp import *
seed(5);BPM=84;B=60/BPM;BARS=32;L=BARS*4*B;N_=int(L*SR);PAD=int(1.5*SR)
mid=lambda m:440*2**((m-69)/12)
def put2(buf,x,t,g=1.,pan=0.):     # everything wraps round, so the tail of the last bar lands on the first
    i=int(t*SR)%N_;n=len(x);l=g*np.cos((pan+1)*np.pi/4);r=g*np.sin((pan+1)*np.pi/4);idx=(np.arange(n)+i)%N_;np.add.at(buf[0],idx,x*l);np.add.at(buf[1],idx,x*r)
def saw(f,d,ph=0,mx=18):
    t=T(d);y=np.zeros(len(t))
    for k in range(1,min(mx,int(9000/f))+1): y+=np.sin(2*np.pi*f*k*t+ph*k)/k
    return y
# Am9  Fmaj9  Cmaj9  G6/9 | Am9  Dm9  Fmaj9  E7sus -> every chord two bars
CH=[(45,[57,60,64,67,71]),(41,[57,60,64,67,69]),(48,[55,59,62,64,71]),(43,[55,59,62,64,69]),(45,[57,60,64,67,72]),(38,[57,60,64,65,72]),(41,[57,60,64,67,76]),(40,[57,59,62,64,71])]
SC=[57,60,62,64,67,69,71,72,74,76,79,81]
pads=np.zeros((2,N_));arp=np.zeros((2,N_));bass=np.zeros((2,N_));drum=np.zeros((2,N_));lead=np.zeros((2,N_));air=np.zeros((2,N_))
for rep in range(2):
    for c,(root,notes) in enumerate(CH):
        t0=(rep*8+c)*2*4*B;d=8*B+1.6;t=T(d);e=np.minimum(t/1.1,1)*np.where(t>8*B-.2,np.exp(-(t-8*B+.2)/.5),1)
        for i,m in enumerate(notes):
            for det,pan in((-.06,-.7),(.05,.7),(0,0)):
                y=saw(mid(m+det),d,rs.rand()*6,10);put2(pads,y*e,t0,.05*(1 if pan else .8),pan*(.6+.1*i))
        for st in(0,):                       # bass: root held, an octave nudge before the change
            f=mid(root-12 if root>43 else root);tt=T(7.4*B);y=np.tanh(1.5*(np.sin(2*np.pi*f*tt)+.28*np.sin(4*np.pi*f*tt)+.1*np.sin(6*np.pi*f*tt)))*np.minimum(tt/.03,1)*np.where(tt>6.6*B,np.exp(-(tt-6.6*B)/.12),1);put2(bass,y,t0,.15)
            tt=T(.5*B);y=np.sin(2*np.pi*f*2*tt)*np.minimum(tt/.01,1)*np.exp(-tt/.2);put2(bass,y,t0+7.5*B,.11)
        pool=[n for n in notes]+[n+12 for n in notes];pat=[0,2,4,6,3,5,7,4, 1,3,5,8,6,4,2,5]
        for s in range(32):
            if rs.rand()<.16: continue
            bar=(rep*16+c*2+s//16);lev=np.clip((bar-2)/6,0,1);m=pool[pat[s%16]%len(pool)]+12;f=mid(m);tt=T(.55);br=1.6+1.3*np.sin(2*np.pi*(bar+s/16)/16)
            y=(np.sin(2*np.pi*f*tt+br*np.sin(2*np.pi*f*2*tt)*np.exp(-tt/.09))+.25*np.sin(4*np.pi*f*tt))*np.minimum(tt/.004,1)*np.exp(-tt/.16);put2(arp,y,t0+s*B/4+(.018 if s%2 else 0),(.135+.05*(s%4==0))*lev,.55*np.sin(s*1.3))
# a sparse glassy lead on the second half
for bar,beat,m,ln in[(8,0,76,3),(8,3,79,1),(9,0,74,4),(11,2,71,2),(12,0,72,3),(13,2,69,2),(16,0,81,3),(17,0,79,2),(17,2,76,2),(19,0,74,4),(20,0,76,2),(20,2,79,2),(21,0,83,3),(24,0,84,3),(25,1,81,3),(27,0,76,4),(28,0,79,3),(29,0,77,3),(30,2,76,2)]:
    d=ln*B+1.;t=T(d);f=mid(m);vib=1+.0035*np.sin(2*np.pi*4.8*t)*np.clip((t-.5)/.6,0,1);ph=2*np.pi*np.cumsum(f*vib)/SR;y=(np.sin(ph)+.3*np.sin(ph*2.001)+.12*np.sin(ph*3))*np.minimum(t/.07,1)*np.where(t>ln*B,np.exp(-(t-ln*B)/.35),np.exp(-t/3.5));put2(lead,y,(bar*4+beat)*B,.125,.15*np.sin(bar))
def kick(): return sat(sweep(.5,118,43,.17,.035),1.6)+.12*pad(crack(.02,1500,.003),int(.5*SR))
def snap(): x=bp(white(.35),900,5200)*env(.35,.002,.07);return x+.5*np.pad(x,(int(.012*SR),0))[:len(x)]+.35*sweep(.35,230,170,.05)
def hat(o): return hp(white(.25),7500)*env(.25,.001,.09 if o else .018)
KT=[]
for bar in range(4,BARS):
    for b in([0,2.5] if bar%2==0 else [0,1.75,2.5]): put2(drum,kick(),(bar*4+b)*B,.5 if b==0 else .36);KT.append((bar*4+b)*B)
    put2(drum,snap(),(bar*4+2)*B+.008,.15)
    if bar>=6:
        for s in range(16):
            if s%4==0 and s!=8 and rs.rand()<.5: continue
            put2(drum,hat(s==14),(bar*4+s/4)*B+(.022 if s%2 else 0)+rs.randn()*.002,(.05 if s%4==2 else .026)*rs.uniform(.7,1.1),.35*np.sin(s*2.1))
# slow air: filtered noise that breathes, and a soft riser into each half
for k in(0,1): x=white(L);x=np.fft.irfft(np.fft.rfft(x)*bell(np.fft.rfftfreq(len(x),1/SR)+1,1400,.5),len(x));air[k]=norm(x[:N_])*.014*(1+.6*np.sin(2*np.pi*np.arange(N_)/N_*8+k))
# moving filter on the pads, done on the circle so that it joins up
def circ(buf,fn):
    o=[]
    for x in buf: y=np.concatenate([x[-SR*2:],x,x[:SR*2]]);o.append(shaped(len(y)/SR,lambda f,t:fn(f,t-2),y,2048)[SR*2:SR*2+N_])
    return np.array(o)
pads=circ(pads,lambda f,t:lowcut(f,750+900*(.5-.5*np.cos(2*np.pi*t/L*4))+500*np.sin(2*np.pi*t/L*2)**2,2)*(f/(f+110)))
def delay(buf,t,fb,mixg):       # ping-pong on dotted eighths
    o=buf.copy();d=int(t*SR);s=buf.copy()
    for k in range(1,6): s=np.roll(s[::-1],d,axis=1)*fb;s=np.array([lp(np.concatenate([q[-4000:],q]),3800-400*k)[4000:] for q in s]);o+=s*mixg
    return o
arp=delay(arp,.75*B,.58,.62);lead=delay(lead,.75*B,.5,.5)
def hall(buf,d,tau,dark,g):
    seed(77);o=np.zeros_like(buf)
    for k in(0,1): I=ir(d,tau,dark,((.029,.2),(.047,.17),(.071,.14)),.02);F=np.fft.rfft(buf[k]);H=np.fft.rfft(pad(I,N_));o[k]=np.fft.irfft(F*H,N_)
    return o*g
wet=hall(pads*.8+arp*1.1+lead*1.3+drum*.1,4.5,1.25,5200,.5)
# everything ducks a little under the kick
duck=np.ones(N_)
for t in KT: i=int(t*SR);n=int(.42*SR);e=1-.38*np.exp(-np.arange(n)/SR/.13);idx=(np.arange(n)+i)%N_;duck[idx]=np.minimum(duck[idx],e)
m=(pads*1.25+arp*1.15+lead*1.1+air+wet)*duck+bass*(.55+.45*duck)+drum
side=(m[0]-m[1])/2;midc=(m[0]+m[1])/2;side=np.array(hp(np.concatenate([side[-9000:],side]),160)[9000:]);m=np.array([midc+side*1.15,midc-side*1.15])
m=np.array([hp(np.concatenate([q[-20000:],q]),28)[20000:] for q in m]);m=m/np.abs(m).max();m=np.tanh(m*1.15)/np.tanh(1.15)*.72
y=np.concatenate([m[:,-PAD:],m,m[:,:PAD]],axis=1)
if __name__=='__main__':
    import soundfile as sf,subprocess,os
    sf.write('/tmp/bank/menu.wav',y.T.astype(np.float32),SR);o='/home/claude/mech/bank/mus_menu.ogg';subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/bank/menu.wav','-c:a','libopus','-b:a','72k','-application','audio',o],check=True)
    r=20*np.log10(np.sqrt((m**2).mean()));print('loop',round(L,4),'s pad',PAD/SR,'rms',round(r,1),'dB',os.path.getsize(o)//1024,'KB','join jump',abs(m[0,0]-m[0,-1]))
    for n,b in(('pads',pads),('arp',arp),('bass',bass),('drum',drum),('lead',lead),('wet',wet)): print(n,round(20*np.log10(np.sqrt((b**2).mean())+1e-9),1))
