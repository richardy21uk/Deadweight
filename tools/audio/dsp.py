import numpy as np
from scipy.signal import fftconvolve, stft, istft, butter, sosfilt
SR=48000
rs=np.random.RandomState(7)
T=lambda d:np.arange(int(d*SR))/SR
def seed(s): rs.seed(s)
def pad(x,n): return x[:n] if len(x)>=n else np.concatenate([x,np.zeros(n-len(x))])
def mix(*L):
    n=max(len(a)+int(o*SR) for a,o,g in L);y=np.zeros(n)
    for a,o,g in L: i=int(o*SR);y[i:i+len(a)]+=a*g
    return y
def white(d): return rs.randn(int(d*SR))
def brown(d): x=np.cumsum(white(d+.1));x=hp(x,18)[int(.1*SR):];return x/np.abs(x).max()
def hp(x,f,o=2): return sosfilt(butter(o,min(f,SR*.49),'hp',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,min(f,SR*.49),'lp',fs=SR,output='sos'),x)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'bp',fs=SR,output='sos'),x)
def env(d,a,tau,hold=0): t=T(d);return np.minimum(t/max(a,1e-4),1)*np.exp(-np.maximum(t-a-hold,0)/tau)
def norm(x,p=1.): return x/(np.abs(x).max()+1e-9)*p
def sat(x,k): return np.tanh(x*k)/np.tanh(k)
def shaped(d,mask,src=None,nf=1024):
    """noise (or src) through a filter that moves: mask(f[:,None],t[None,:]) -> gain"""
    x=white(d) if src is None else src;f,t,Z=stft(x,SR,nperseg=nf,noverlap=nf*3//4);Z*=mask(f[:,None]+1e-3,t[None,:]);_,y=istft(Z,SR,nperseg=nf,noverlap=nf*3//4);return pad(y,len(x))
lowcut=lambda f,fc,o=4:1/np.sqrt(1+(f/np.maximum(fc,10))**(2*o))
bell=lambda f,fc,q:1/(1+((f/fc-fc/f)*q)**2)
def sweep(d,f0,f1,tau,curve=.05):
    t=T(d);f=f1+(f0-f1)*np.exp(-t/curve);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.minimum(t/.0015,1)*np.exp(-t/tau)
def modes(d,fs,taus,amps):
    t=T(d);y=np.zeros(len(t))
    for f,a,g in zip(fs,taus,amps):
        if f>SR*.45: continue
        m=min(len(t),int(a*8*SR));y[:m]+=g*np.sin(2*np.pi*f*t[:m]+rs.rand()*6.28)*np.exp(-t[:m]/a)
    return y
def plate(d,base,n=50,tau=1.,bright=.7,damp=.35):
    k=np.arange(1,n+1);f=base*(k**1.22)*(1+rs.randn(n)*.035);f[0]=base;return norm(modes(d,f,tau/(1+damp*(f/base-1)**.8)*rs.uniform(.7,1.3,n),k**-(1.35-bright)*rs.uniform(.4,1,n)))*np.pad(np.ones(max(0,int(d*SR)-400)),(0,min(400,int(d*SR))))[:int(d*SR)]
def grains(d,n,span,mk,shape=1.6,g0=1.,g1=.25):
    y=np.zeros(int(d*SR))
    for _ in range(n):
        u=rs.rand()**shape;i=int(u*span*SR);g=mk();g=g[:max(0,len(y)-i)];y[i:i+len(g)]+=g*(g0+(g1-g0)*u)*rs.uniform(.3,1)
    return y
def chunk(lo=250,hi=2200,a=.015,b=.09):
    f=np.exp(rs.uniform(np.log(lo),np.log(hi)));d=rs.uniform(a,b);return bp(white(d+.02),f*.6,min(f*1.7,20000))*env(d+.02,.001,d*.35)
def shard():
    f=rs.uniform(2400,9500);return modes(.25,[f,f*rs.uniform(1.3,1.7),f*rs.uniform(2,2.5)],[.05,.035,.02],[1,.6,.4])*.35
def bubble(lo=180,hi=900):
    f=np.exp(rs.uniform(np.log(lo),np.log(hi)));d=rs.uniform(.03,.11);t=T(d);return np.sin(2*np.pi*np.cumsum(f*(1+t/d*rs.uniform(.3,1.3)))/SR)*np.sin(np.pi*np.minimum(t/d,1))**2*(300/f)**.35
def ir(d,tau,dark=2500,slaps=((.07,.5),(.13,.38),(.21,.3),(.34,.22),(.52,.14)),pre=.012):
    t=T(d);x=white(d)*np.exp(-t/tau);x=shaped(d,lambda f,tt:lowcut(f,dark*np.exp(-tt/(tau*1.6))+260,1),x);x=norm(x)*.5;x[:int(pre*SR)]=0
    for a,g in slaps:
        i=int(a*SR*rs.uniform(.92,1.08));k=lp(white(.03),dark)*env(.03,.001,.008);x[i:i+len(k)]+=norm(k)*g*2.2
    return x/np.sqrt((x**2).sum())
def space(x,I,wet,tail=None,dark=None):
    d=len(x)/SR+(len(I)/SR if tail is None else tail);w=fftconvolve(x,I)[:int(d*SR)];w=lp(w,dark) if dark else w;return pad(x,int(d*SR))+pad(w,int(d*SR))*wet
def crack(d=.05,f=1800,tau=.006): t=T(d);return norm(hp(white(d),f)*np.exp(-t/tau)+np.concatenate([np.linspace(1,-1,60),np.zeros(len(t)-60)])*1.6)
def fade(x,a=.002,b=.05):
    n=int(a*SR);m=int(b*SR);x=x.copy();x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m)**2;return x
def trim(x,db=-54):
    th=np.abs(x).max()*10**(db/20);i=np.where(np.abs(x)>th)[0];return x[:min(len(x),i[-1]+2400)]
