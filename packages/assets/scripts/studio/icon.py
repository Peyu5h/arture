import studio as S, solid as D, bpy, math
from mathutils import Vector
def onball(o, r):
    # lays a flat line drawing on a ball
    for v in o.data.vertices:
        x, y, z = v.co*50; q = min(.999, math.hypot(x, z)/r); d = -y; v.co = Vector((x, 0, z))/50; k = math.sqrt(1-q*q)
        n = Vector((x/r, -k, z/r)); v.co = n*((r+d*.6)/50)
    return o
def build(layers, mats):
    out = []
    for role, how, d, kw in layers:
        kw = dict(kw); ball = kw.pop('ball', None); tilt = kw.pop('tilt', None)
        if how == 't': o = D.rod(d, **kw)
        else: o = (D.puff if how == 'p' else D.slab)(d, **kw)
        if ball: onball(o, ball)
        if tilt is not None:
            a = math.radians(tilt); o.rotation_euler = (0, a, 0)
        S.put(o, mats[role]); out.append(o)
    return out
def mats(finish, c):
    if finish == 'gloss':
        f = lambda h: S.mat(color=h, rough=.3, coat=.8, coatr=.06)
        mix = lambda a, b, t: tuple(x*(1-t)+y*t for x, y in zip(a, b))
        b = S.hexc(c)
        return dict(c=f(b), l=f(mix(b, (1, 1, 1, 1), .55)), d=f(tuple(x*.5 for x in b[:3])+(1,)), w=f('#f4f4f2'), k=f('#1c1c20'))
    if finish == 'chrome':
        return dict(c=S.chrome(), l=S.chrome(rough=.22), d=S.chrome('#9b9ca3', .06), w=S.chrome('#ffffff', .3), k=S.chrome('#3a3a40', .12))
