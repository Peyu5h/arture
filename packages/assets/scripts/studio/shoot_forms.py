import sys; sys.path.insert(0, __import__('os').path.dirname(__file__))
import studio as S, forms as F, os
size,samples,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; only=sys.argv[4].split(','); fins=sys.argv[5].split(','); i,n=int(sys.argv[-2]),int(sys.argv[-1])
os.makedirs(out,exist_ok=True)
V=S.bpy
def scene(f):
    V.context.scene.view_settings.exposure=0
    if f=='chrome': S.room('chrome'); S.lights(.22); return S.chrome()
    if f=='gloss':
        S.room('soft'); S.lights(.8); v=V.context.scene.view_settings; v.view_transform='Standard'; v.exposure=-.35
        return S.mat(color='#ff4a2e',rough=.25,coat=1,coatr=.05)
    if f=='glass': S.room('ice'); S.lights(.5); return S.glass('#ffffff',.015,1.42)
    if f=='holo': S.room('aurora'); S.lights(.2); return S.holo()
    if f=='pearl': S.room('aurora'); S.lights(.5); return S.pearl()
jobs=[(k,f) for k in (F.ABS if only==['all'] else only) for f in fins]
for k,f in jobs[i::n]:
    p=f'{out}/{k.replace(" ","-")}__{f}.png'
    if os.path.exists(p): continue
    try:
        S.reset(size,samples); S.camera(); m=scene(f); o=F.ABS[k](); [S.put(x,m) for x in o]; S.fit(o); S.shot(p)
    except Exception as e: print('FAIL',k,f,repr(e),flush=True)
