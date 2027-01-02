# blurred colour fields with a little grain, mixed in oklab so that the middles stay clean
import numpy as np, sys, os
from PIL import Image
from scipy import ndimage as nd
def lin(h): h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
M1=np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]])
M2=np.array([[.2104542553,.793617785,-.0040720468],[1.9779984951,-2.428592205,.4505937099],[.0259040371,.7827717662,-.808675766]])
lab=lambda h: M2@np.cbrt(M1@lin(h))
def rgb(L):
    c=(L@np.linalg.inv(M2).T)**3@np.linalg.inv(M1).T; c=np.clip(c,0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def noise(rng,n,f):
    k=int(f)+4; g=rng.standard_normal((k,k)); z=nd.zoom(g,(n*1.0)/f/1.0 if False else n/(k-3),order=3)[:n,:n]; return z
def field(seed,cols,n=1600,warp=.16,soft=.62,swirl=0.,power=2.4):
    # every colour pulls at the points round its own spot, on a sheet that has been pulled about
    r=np.random.default_rng(seed); y,x=np.mgrid[0:n,0:n]/n
    wx,wy=noise(r,n,1.6),noise(r,n,1.6); x=x+warp*wx; y=y+warp*wy
    if swirl:
        dx,dy=x-.5,y-.5; q=np.hypot(dx,dy); a=swirl*np.exp(-(q/.42)**2); x,y=.5+dx*np.cos(a)-dy*np.sin(a),.5+dx*np.sin(a)+dy*np.cos(a)
    num=np.zeros((n,n,3)); den=np.zeros((n,n))
    for h,px,py,s in cols:
        w=(s**2/((x-px)**2+(y-py)**2+.03))**2.1; num+=w[...,None]*lab(h); den+=w
    L=num/den[...,None]; f=noise(r,n,2.2); t=x*2.2+y*3.1+1.4*f; L[...,0]+=.035*np.sin(t*2.6)*np.exp(-((y-.5)/.6)**2); return L
def finish(L,seed,grain=.011,folds=0):
    n=L.shape[0]; r=np.random.default_rng(seed+99); g=r.standard_normal((n,n)); g=.75*g+.9*nd.gaussian_filter(g,.8)*1.6; L=L.copy(); L[...,0]+=grain*g; return (rgb(L)*255+r.random((n,n,1))).clip(0,255).astype('uint8')
P={
 'sunset haze':(3,[('#1a1036',.1,.05,1.1),('#5b2a8c',.85,.1,.9),('#ff5a36',.3,.55,1),('#ffb45c',.8,.72,.9),('#ffe3b8',.45,1,.8)]),
 'deep sea':(7,[('#03101f',.5,0,1.2),('#0b3d6b',.1,.5,1),('#18a0b8',.85,.55,.8),('#c8fff0',.6,.95,.55),('#062338',.15,1,1)]),
 'peach cloud':(11,[('#fff4ea',.2,.1,1.1),('#ffd0b5',.8,.2,1),('#ff9e8f',.25,.75,.9),('#f7c6ff',.85,.85,.9),('#fffaf2',.5,.5,.6)]),
 'acid bloom':(14,[('#0b0d0a',.05,.1,1.1),('#d7ff3e',.62,.42,.75),('#12512f',.15,.85,1),('#effff0',.95,.1,.6),('#0e1f17',.95,.95,1)]),
 'rose smoke':(21,[('#2b0b1c',.1,.1,1),('#a81e4d',.75,.25,.9),('#ff8fae',.35,.62,.8),('#ffe2e6',.85,.85,.75),('#4a1030',.05,.95,.9)]),
 'electric blue':(25,[('#04061a',.15,.1,1.1),('#1b2cff',.7,.35,.9),('#6fb7ff',.3,.72,.7),('#eaf4ff',.6,.92,.5),('#0a0f4a',.95,.95,1)]),
 'lavender milk':(31,[('#f6f0ff',.2,.15,1.1),('#c9b6ff',.8,.25,.95),('#a9d0ff',.2,.8,.9),('#ffd9ee',.85,.85,.9),('#ffffff',.5,.5,.5)]),
 'ember':(36,[('#0c0504',.5,.05,1.2),('#4a0d06',.1,.5,1),('#ff3d0a',.62,.62,.75),('#ffc56b',.7,.95,.5),('#140605',.1,1,1)]),
 'forest mist':(41,[('#0f2a20',.1,.05,1),('#3f7a5a',.8,.25,.95),('#bcd9b0',.3,.65,.85),('#f5f3df',.8,.9,.8),('#1d4636',.05,.95,.9)]),
 'mango lassi':(44,[('#fff2c9',.15,.1,1),('#ffc93c',.75,.2,.95),('#ff8a1f',.3,.7,.95),('#ffe9d6',.85,.8,.8),('#ff5f45',.05,1,.7)]),
 'ocean glass':(52,[('#e8fbff',.2,.1,1),('#8fe3e8',.8,.25,.95),('#3aa7d8',.25,.8,.95),('#d6fff0',.85,.85,.8),('#ffffff',.5,.45,.5)]),
 'midnight plum':(57,[('#08060f',.1,.05,1.1),('#2c1550',.85,.3,1),('#7a3cc4',.35,.7,.75),('#f3b6ff',.72,.95,.45),('#0e0a1c',.02,.95,1)]),
 'clay sunrise':(63,[('#f4e9dc',.15,.1,1),('#dca07c',.8,.3,1),('#a84f32',.2,.85,.9),('#f7d9b8',.7,.85,.9),('#fff8ee',.5,.45,.6)]),
 'mint signal':(68,[('#f2fff8',.15,.1,1),('#7ff0c0',.8,.2,.9),('#0fa37a',.25,.85,.9),('#d9ffe9',.8,.8,.9),('#eaf7ff',.45,.45,.7)]),
 'pearl':(73,[('#fdfbf7',.1,.1,1),('#e4e2ec',.85,.25,.9),('#f7e5dc',.25,.8,.9),('#dfe9ee',.85,.85,.9),('#ffffff',.5,.5,.7)]),
 'graphite':(77,[('#0a0a0b',.1,.05,1.1),('#2c2e33',.85,.25,.9),('#6b7078',.4,.75,.6),('#15161a',.9,.95,1),('#1d1e22',.05,.95,.9)]),
 'holi':(82,[('#ffe14d',.15,.1,.9),('#ff3d8b',.8,.2,.9),('#22c3c9',.2,.85,.9),('#7b3ff2',.85,.85,.85),('#ff8a3c',.5,.48,.6)]),
 'candy sky':(88,[('#8ec5ff',.15,.1,1),('#ffc2e2',.8,.3,.95),('#fff0b8',.3,.85,.9),('#b9a6ff',.9,.9,.85),('#ffffff',.5,.5,.5)]),
}
if __name__=='__main__':
    out,n=sys.argv[1],int(sys.argv[2]); os.makedirs(out,exist_ok=True)
    for i,(k,(s,c)) in enumerate(P.items()):
        L=field(s,c,n,swirl=(0,1.6,-1.2)[i%3]); Image.fromarray(finish(L,s)).save(f'{out}/{k.replace(" ","-")}.png')
