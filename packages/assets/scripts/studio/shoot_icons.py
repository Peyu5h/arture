import sys; sys.path.insert(0, __import__('os').path.dirname(__file__))
import studio as S, icon as I, icons_a, icons_b, colours, os
size,samples,fin,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],sys.argv[4]; only=sys.argv[5]; i,n=int(sys.argv[-2]),int(sys.argv[-1])
ICONS={**icons_a.ICONS,**icons_b.ICONS}; os.makedirs(out,exist_ok=True)
names=list(ICONS) if only=='all' else only.split(',')
for k in names[i::n]:
    c=colours.of(k).lstrip('#') if fin=='gloss' else 'ffffff'; p=f'{out}/{k.replace(" ","-")}__{fin}__{c}.png'
    if os.path.exists(p): continue
    try:
        S.reset(size,samples); v=S.bpy.context.scene.view_settings; S.camera(9,-24)
        if fin=='gloss': S.room('soft'); S.lights(.8); v.view_transform='Standard'; v.exposure=-.35
        else: S.room('chrome'); S.lights(.22)
        o=I.build(ICONS[k],I.mats(fin,'#'+c)); S.fit(o,2.75); S.shot(p)
    except Exception as e: print('FAIL',k,repr(e),flush=True)
