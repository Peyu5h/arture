# abstract forms, all from formulas: each returns the objects it made
import bpy, math, random
from math import sin, cos, pi, tau
from mathutils import Vector, noise
from studio import mesh, smooth

def tube(fn, n=400, r=.22, k=40, closed=True, rf=None, twist=0, section=None):
    # a pipe along a curve, with parallel frames so it never pinches
    P = [Vector(fn(i/n)) for i in range(n if closed else n+1)]; m = len(P)
    T = [(P[(i+1) % m]-P[i-1]).normalized() if closed or 0 < i < m-1 else ((P[1]-P[0]) if i == 0 else (P[-1]-P[-2])).normalized() for i in range(m)]
    a = Vector((0, 0, 1)) if abs(T[0].z) < .9 else Vector((1, 0, 0)); U = [(a-T[0]*a.dot(T[0])).normalized()]
    for i in range(1, m): U.append((T[i-1].rotation_difference(T[i]) @ U[-1]).normalized())
    off = 0
    if closed:
        e = T[-1].rotation_difference(T[0]) @ U[-1]; off = math.atan2(T[0].dot(e.cross(U[0])), e.dot(U[0]))
    V = []
    for i in range(m):
        w = T[i].cross(U[i]); q = i/m; base = off*q + twist*tau*q; rr = (rf(q) if rf else r)
        for j in range(k):
            s = tau*j/k; d = section(s) if section else 1; c = s+base
            V.append(P[i] + (U[i]*cos(c)+w*sin(c))*rr*d)
    F = [(i*k+j, i*k+(j+1) % k, ((i+1) % m)*k+(j+1) % k, ((i+1) % m)*k+j) for i in range(m if closed else m-1) for j in range(k)]
    if not closed: F += [tuple(range(k))[::-1], tuple(range((m-1)*k, m*k))]
    return smooth(mesh('tube', V, F))

def grid(fn, nu, nv, cu=True, cv=True):
    V = [fn(u/nu, v/nv) for u in range(nu+(not cu)) for v in range(nv+(not cv))]; W = nv+(not cv); H = nu+(not cu)
    F = [(u*W+v, ((u+1) % H)*W+v, ((u+1) % H)*W+(v+1) % W, u*W+(v+1) % W) for u in range(nu) for v in range(nv)]
    return smooth(mesh('grid', V, F))

def add(mod, o, **kw):
    m = o.modifiers.new(mod, mod)
    for k, v in kw.items(): setattr(m, k, v)
    return o

def ball(r=1, at=(0, 0, 0), seg=96):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg//2, radius=r, location=at); return smooth(bpy.context.object)

def metaballs(pts, res=.045, thr=.6):
    d = bpy.data.metaballs.new('mb'); d.resolution = res; d.render_resolution = res; d.threshold = thr
    o = bpy.data.objects.new('mb', d); bpy.context.collection.objects.link(o)
    for x, y, z, r in pts:
        e = d.elements.new(); e.co = (x, y, z); e.radius = r
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    n = bpy.data.objects.new('blob', me); bpy.context.collection.objects.link(n); smooth(n)
    add('SMOOTH', n, factor=.5, iterations=12); return n

def puffy(pts, depth=.5, inflate=.35, sub=3):
    # a flat outline turned into a balloon: fat in the middle, round at the edge
    return None

# star or flower in polar form blown up like a cushion
def cushion(rad, thick=.5, n=360, rings=48, power=.5):
    V = []; F = []
    for side in (1, -1):
        b = len(V); V.append((0, -side*thick, 0))
        for k in range(1, rings+1):
            t = k/rings; t2 = sin(t*pi/2)
            for i in range(n):
                a = tau*i/n; r = rad(a)*t2
                V.append((r*cos(a), -side*thick*max(0, 1-t2**2)**power*(.55+.45*rad(a)), r*sin(a)))
        for i in range(n):
            f = (b, b+1+i, b+1+(i+1) % n); F.append(f if side > 0 else f[::-1])
        for k in range(rings-1):
            for i in range(n):
                p = b+1+k*n; q = (p+i, p+n+i, p+n+(i+1) % n, p+(i+1) % n); F.append(q if side > 0 else q[::-1])
    o = mesh('cushion', V, F); add('WELD', o, merge_threshold=.0005); return smooth(o)

def star(points=4, sharp=3.0, inner=.18):
    # soft-pointed sparkle; sharp drives how thin the arms are
    return lambda a: inner+(1-inner)*(abs(cos(points*a/2+ (pi/2)*points/2 )))**sharp if points % 2 else inner+(1-inner)*abs(cos(points*a/2))**sharp
def petals(n=6, dip=.28): return lambda a: 1-dip*(1-abs(cos(n*a/2))**.8)

def knot(p, q, R=1, r=.42): return lambda t: ((R+r*cos(q*tau*t))*cos(p*tau*t), (R+r*cos(q*tau*t))*sin(p*tau*t), r*1.2*sin(q*tau*t))

ABS = {}
def form(name):
    def d(f): ABS[name] = f; return f
    return d

def tilt(objs, x=0, y=0, z=0):
    for o in objs: o.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
    return objs

@form('trefoil')
def _(): return tilt([tube(knot(2, 3, 1, .45), 600, .27)], 75, 12, 0)
@form('knot')
def _(): return tilt([tube(knot(3, 4, 1, .4), 900, .17)], 62, -14, 20)
@form('rings')
def _():
    out = []
    for i in range(3):
        o = tube(lambda t: (cos(tau*t), sin(tau*t), 0), 200, .2); o.rotation_euler = [(1.35, .2, .3), (.5, 1.1, .2), (.9, -.75, .9)][i]; out.append(o)
    return out
@form('torus')
def _(): return tilt([tube(lambda t: (cos(tau*t), sin(tau*t), 0), 200, .46, 64)], 52, 24, 0)
@form('twisted torus')
def _(): return tilt([tube(lambda t: (cos(tau*t), sin(tau*t), 0), 500, .46, 96, twist=1.25, section=lambda s: .8+.2*abs(cos(2*s))**.7)], 50, 22, 0)
@form('ribbed ring')
def _(): return tilt([tube(lambda t: (cos(tau*t), sin(tau*t), 0), 900, .42, 160, twist=1, section=lambda s: .86+.14*cos(12*s))], 48, 20, 0)
@form('liquid blob')
def _():
    o = ball(1, seg=256)
    for v in o.data.vertices:
        p = v.co.copy(); v.co = p*(1+.5*noise.noise(p*.95+Vector((3.1, 7, 1))))
    return [o]
@form('wavy blob')
def _():
    o = ball(1, seg=300)
    for v in o.data.vertices:
        p = v.co.copy(); v.co = p*(1+.1*sin(4.4*p.z+1.8*sin(1.9*p.x+p.y))+.16*noise.noise(p*.9+Vector((9, 2, 4))))
    return [o]
@form('droplets')
def _():
    random.seed(8); return [metaballs([(0, 0, .15, 1.15), (.95, .1, .75, .62), (-.95, -.1, -.45, .72), (.55, -.2, -.95, .55), (-.75, 0, .95, .42), (1.35, 0, -.35, .3), (1.25, .1, 1.28, .26), (-1.55, 0, .25, .27), (-.25, 0, -1.45, .24)])]
@form('sparkle')
def _():
    import solid, pen
    return tilt([solid.puff("M50 2C53 34 66 47 98 50C66 53 53 66 50 98C47 66 34 53 2 50C34 47 47 34 50 2Z", 15, full=.42)], 0, 6, -20)
@form('puffy star')
def _():
    import solid, pen
    return tilt([solid.puff("M50 6C55 6 57 11 62 24C65 32 68 34 77 34C90 35 96 36 97 41C98 46 93 49 83 57C76 62 75 66 78 74C82 87 84 92 80 95C76 98 71 95 61 88C54 83 46 83 39 88C29 95 24 98 20 95C16 92 18 87 22 74C25 66 24 62 17 57C7 49 2 46 3 41C4 36 10 35 23 34C32 34 35 32 38 24C43 11 45 6 50 6Z", 21)], 0, 6, -20)
@form('burst')
def _():
    import solid, pen
    return tilt([solid.puff(pen.star(50, 50, 47, .5, 12), 14, full=.42)], 0, 6, -20)
@form('puffy flower')
def _(): return tilt([cushion(petals(6, .42), .46)], 6, 10, -18)
@form('daisy')
def _():
    return tilt([cushion(petals(10, .36), .34)], 10, 6, -20)
@form('clover')
def _(): return tilt([cushion(petals(4, .5), .5)], 0, 45, 0)
@form('spiral')
def _():
    f = lambda t: ((.18+.95*t)*cos(tau*3.1*t), (.18+.95*t)*sin(tau*3.1*t), 0)
    return tilt([tube(f, 700, .15, 48, closed=False, rf=lambda q: .17*(.35+.65*min(1, q*5))*min(1, (1-q)*14+.35))], 78, 0, 18)
@form('coil spring')
def _():
    f = lambda t: (.62*cos(tau*5*t), .62*sin(tau*5*t), 2.1*(t-.5))
    o = tube(f, 1000, .14, 48, closed=False); add('BEVEL', o, width=.05, segments=6, limit_method='ANGLE', angle_limit=1.2)
    return tilt([o], 18, 38, 0)
def strip(path, n=500, w=.5, t=.07, turns=0, closed=False, taper=0, side=None):
    # a flat ribbon with round edges along a path, turning as it goes. half turns close on themselves
    P = [Vector(path(i/n)) for i in range(n+(not closed))]; m = len(P); V = []; k = 28
    T = [(P[(i+1) % m]-P[i-1]).normalized() if closed or 0 < i < m-1 else ((P[1]-P[0]) if i == 0 else P[-1]-P[-2]).normalized() for i in range(m)]
    up = Vector((0, 0, 1))
    for i in range(m):
        q = i/n; s1 = Vector(side) if side else (T[i].cross(up)).normalized(); s2 = s1.cross(T[i]).normalized(); a = pi*turns*q
        u, v = s1*cos(a)+s2*sin(a), -s1*sin(a)+s2*cos(a); g = 1 if not taper else max(.02, min(1, q/taper, (1-q)/taper))**.5
        for j in range(k):
            c, d = cos(tau*j/k), sin(tau*j/k); V.append(P[i]+u*w*g*math.copysign(abs(c)**.35, c)+v*t*math.copysign(abs(d)**.8, d))
    F = []
    for i in range(m if closed else m-1):
        for j in range(k):
            if i == m-1 and turns % 2: a, b = (j+k//2) % k, (j+1+k//2) % k
            else: a, b = j, (j+1) % k
            i2 = (i+1) % m; F.append((i*k+j, i*k+(j+1) % k, i2*k+b, i2*k+a))
    if not closed: F += [tuple(range(k))[::-1], tuple(range((m-1)*k, m*k))]
    return smooth(mesh('strip', V, F))
@form('mobius')
def _(): return tilt([strip(lambda t: (cos(tau*t), sin(tau*t), 0), 500, .36, .075, 3, True)], 60, 16, 30)
@form('discs')
def _():
    out = []
    for i in range(6):
        r = 1-.035*i; o = tube(lambda t: (cos(tau*t)*(r-.1), sin(tau*t)*(r-.1), 0), 200, .1, 32)
        bpy.ops.mesh.primitive_cylinder_add(radius=r-.1, depth=.2, vertices=200); c = smooth(bpy.context.object, 40)
        for k in (o, c): k.location = (.1*sin(i*1.1), .1*cos(i*1.3), .34*(i-2.5)); k.rotation_euler = (.1*sin(i), .12*cos(i*1.7), 0)
        out += [o, c]
    from studio import bpy as _b
    return tipped(out, 32, 12)
def tipped(objs, x, y, z=0):
    e = bpy.data.objects.new('tip', None); bpy.context.collection.objects.link(e); e.rotation_euler = tuple(map(math.radians, (x, y, z)))
    for o in objs: o.parent = e
    return objs
@form('arches')
def _():
    out = []
    for i, r in enumerate((1.1, .76, .42)):
        f = lambda t: (r*cos(pi*t), 0, r*sin(pi*t))
        out.append(tube(f, 120, .155, 40, closed=False)); add('BEVEL', out[-1], width=.05, segments=6, limit_method='ANGLE', angle_limit=1.2)
    return tipped(out, 8, 0, 32)
@form('cubes')
def _():
    out = []
    for x, y, z, s in [(0, 0, 0, 1), (.78, .1, .82, .52), (-.8, -.25, .62, .4), (.55, -.6, -.72, .36)]:
        bpy.ops.mesh.primitive_cube_add(size=s*1.1, location=(x, y, z)); o = bpy.context.object; o.rotation_euler = (.3*x+.5, .5*z, .7+x)
        add('BEVEL', o, width=.11*s, segments=10); add('WEIGHTED_NORMAL', o); out.append(smooth(o))
    return out
@form('gyroid')
def _():
    o = ball(1, seg=300)
    for v in o.data.vertices:
        p = v.co*3.3; g = sin(p.x)*cos(p.y)+sin(p.y)*cos(p.z)+sin(p.z)*cos(p.x); v.co = v.co*(1+.2*math.tanh(2.2*g))
    return tilt([o], 20, 30, 10)
@form('petal orb')
def _():
    def f(u, v):
        a = tau*u; b = pi*v; r = 1+.17*abs(cos(5*a+1.9*b))**.6
        return (r*sin(b)*cos(a), r*sin(b)*sin(a), .92*r*cos(b))
    o = grid(f, 720, 180, True, False); return tilt([o], 28, 20, 0)
@form('capsules')
def _():
    out = []
    for i in range(5):
        a = i*pi/5; f = lambda t: ((t-.5)*1.9*cos(a), (i-2)*.02, (t-.5)*1.9*sin(a))
        out.append(tube(f, 60, .2, 48, closed=False))
        for e in (-.95, .95): out.append(ball(.2, (e*cos(a), (i-2)*.02, e*sin(a)), 48))
    return tipped(out, 0, 9, -24)
@form('heart loop')
def _():
    f = lambda t: (.062*16*sin(tau*t)**3, 0, .062*(13*cos(tau*t)-5*cos(2*tau*t)-2*cos(3*tau*t)-cos(4*tau*t)))
    return tilt([tube(f, 400, .2, 48)], 0, 8, -24)
@form('heart balloon')
def _():
    import solid; from pen import HEART
    return tilt([solid.puff(HEART, 26)], 0, 8, -22)
@form('twisted column')
def _(): return tilt([tube(lambda t: (0, 0, 2.6*(t-.5)), 300, .5, 120, closed=False, twist=.8, section=lambda s: .74+.26*abs(cos(2*s))**.8)], 16, 34, 0)
@form('pebbles')
def _():
    out = []
    for i, (x, z, r, q) in enumerate([(0, -.75, 1, .42), (.1, -.12, .78, .36), (-.06, .4, .56, .3), (.03, .8, .34, .22)]):
        o = ball(1, seg=128); o.scale = (r, r*.85, q); o.location = (x, 0, z); o.rotation_euler = (0, .09*(-1)**i, i); out.append(o)
    return tipped(out, 12, 0)
@form('bubbles')
def _():
    import random; random.seed(4); out = []
    for x, y, z, r in [(0, 0, 0, .8), (.98, .2, .55, .42), (-.95, -.1, .5, .34), (.72, -.4, -.72, .3), (-.7, .1, -.78, .46), (.2, 0, 1.12, .24), (-1.42, 0, -.15, .17), (1.38, 0, -.2, .16), (-.35, 0, 1.02, .13)]: out.append(ball(r, (x, y, z), 128))
    return out
@form('pill stack')
def _():
    out = []
    for i in range(4):
        x = (-.28, .22, -.12, .3)[i]; z = .56*(i-1.5); out.append(tube(lambda t: (x+1.5*(t-.5), 0, z), 40, .26, 64, closed=False))
        for e in (-.75, .75): out.append(ball(.26, (x+e, 0, z), 64))
    return tipped(out, 10, 0, 28)
@form('sphere rings')
def _():
    out = [ball(.62, seg=128)]
    for i in range(3):
        r = .92+.2*i; o = tube(lambda t: (r*cos(tau*t), r*sin(tau*t), 0), 240, .055, 32); o.rotation_euler = (.5+.35*i, .35-.3*i, 0); out.append(o)
    return out
@form('infinity')
def _():
    f = lambda t: (1.25*cos(tau*t), .25*sin(tau*t), .55*sin(2*tau*t))
    return tilt([tube(f, 400, .21, 48)], 0, -6, 12)
@form('arrow')
def _():
    f = lambda t: (-.9+1.9*t, 0, -.75+1.15*t+.45*sin(tau*t*1.1))
    return None
ABS.pop('arrow', None)

@form('wave band')
def _(): return tipped([strip(lambda t: (3.3*(t-.5), 0, .5*sin(tau*1.5*t)), 500, .62, .07, side=(0, 1, 0))], 26, 0, 32)
@form('loop band')
def _(): return tipped([strip(lambda t: (3.4*(t-.5)+.95*sin(tau*t)*(-1), .9*(t-.5), .78*(1-cos(tau*t))-.7), 600, .36, .06, side=(0, 1, 0))], 14, 0, 30)
@form('curl')
def _(): return tipped([strip(lambda t: ((1.05-.35*t)*cos(tau*2.4*t), (1.05-.35*t)*sin(tau*2.4*t), 2.5*(t-.5)), 900, .34, .055, side=(0, 0, 1))], 10, 14, 0)
@form('chain links')
def _():
    f = lambda t: (.78*cos(tau*t)+.42*math.copysign(min(1, abs(cos(tau*t))*3), cos(tau*t)), .62*sin(tau*t), 0)
    a, b, c = tube(f, 300, .17, 40), tube(f, 300, .17, 40), tube(f, 300, .17, 40)
    a.location = (-1.55, 0, 0); b.rotation_euler = (pi/2, 0, 0); c.location = (1.55, 0, 0); return tipped([a, b, c], 48, -28, 24)
def puffed(d, fat, full=.42): import solid; return tilt([solid.puff(d, fat, full=full)], 0, 6, -20)
@form('puffy plus')
def _(): import pen; return puffed("M36 6H64V36H94V64H64V94H36V64H6V36H36Z", 17)
@form('puffy moon')
def _(): return puffed("M60 6A45 45 0 1 0 94 66A38 38 0 0 1 60 6Z", 17)
@form('puffy cloud')
def _(): return puffed("M28 80A20 20 0 0 1 24 40A24 24 0 0 1 69 31A23 23 0 1 1 74 80Z", 22)
@form('puffy bolt')
def _(): return puffed("M60 4L16 56H46L36 96L84 42H54Z", 15)
@form('puffy arrow')
def _(): return puffed("M8 38H52V14L94 50L52 86V62H8Z", 16)
@form('puffy smile')
def _():
    import solid, pen
    a = solid.puff(pen.C(50, 50, 44), 25); eyes = [solid.puff(pen.C(x, 41, 5, 9), 5, z=21) for x in (35, 65)]; m = solid.rod("M27 60C36 76 64 76 73 60", 7, 20)
    return tilt([a, *eyes, m], 0, 6, -20)
@form('heart chain')
def _():
    import solid, pen; out = []
    for i, (x, z, k) in enumerate([(-1, .35, .8), (.25, -.3, 1.15), (1.35, .55, .62)]):
        o = solid.puff(pen.HEART, 25); o.scale = (k, k, k); o.location = (x, .3*i, z); o.rotation_euler = (0, (-.3, .12, .4)[i], -.35); out.append(o)
    return out
