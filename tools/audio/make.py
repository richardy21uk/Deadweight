import sys,os,subprocess,numpy as np,soundfile as sf
sys.path.insert(0,'/tmp/bank');from dsp import *
import sfx,roar
O=dict(sfx.OUT);O.update(roar.make());D='/home/claude/mech/bank/';[os.remove(D+f) for f in os.listdir(D) if not f.startswith('mus_')]
def lufs(x): # short-term loudness of the loudest 200 ms, roughly weighted
    y=hp(x,60);y=y+.6*hp(y,1600);n=int(.2*SR);c=np.cumsum(np.concatenate([[0],y*y]));return 10*np.log10(((c[n:]-c[:-n])/n).max()+1e-9) if len(y)>n else 10*np.log10((y*y).sum()/n+1e-9)
tot=0;R=[]
for k,(x,l) in O.items():
    x=np.nan_to_num(x);r_=k.split('_')[0] in roar.SP
    if not k.startswith(('ui','servo','hiss','glass','parry')): x=x-.5*lp(x,95)+(.9*hp(x,1300) if r_ else 1.05*hp(x,480))+.35*hp(x,3200)
    x=fade(x);g=min(10**((-15-lufs(x))/20)*l, .97/np.abs(x).max());x=x*g;sf.write('/tmp/bank/w.wav',x.astype(np.float32),SR);br='44k' if k.split('_')[0] in roar.SP else '50k'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/bank/w.wav','-ac','1','-c:a','libopus','-b:a',br,'-vbr','on','-application','audio',D+k+'.ogg'],check=True);s=os.path.getsize(D+k+'.ogg');tot+=s;R.append((k,round(len(x)/SR,2),round(np.abs(x).max(),2),round(lufs(x),1)))
print(len(O),'clips',tot//1024,'KB',round(sum(r[1] for r in R)),'s')
