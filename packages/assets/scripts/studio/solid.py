# flat drawings on a 100 by 100 sheet turned into solids: blown up like a balloon, or cut from a soft slab
import numpy as np, skia
from scipy import ndimage as nd
from scipy.sparse import diags
from skimage import measure
import bpy
from studio import mesh, smooth

PAD = 14
def raster(d, px, width=0, evenodd=False):
    n = int((100+2*PAD)*px); look = f'fill="none" stroke="#fff" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"' if width else f'fill="#fff" fill-rule="{"evenodd" if evenodd else "nonzero"}"'
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-PAD} {-PAD} {100+2*PAD} {100+2*PAD}" width="{n}" height="{n}"><path {look} d="{d}"/></svg>'
    s = skia.Surface(n, n); c = s.getCanvas(); c.clear(skia.ColorBLACK)
    dom = skia.SVGDOM.MakeFromStream(skia.MemoryStream(svg.encode(), True)); dom.setContainerSize((n, n)); dom.render(c)
    return s.toarray()[:, :, 1].astype(float)/255

def sdf(a):
    # negative inside, exact to a fraction of a pixel thanks to the grey edge
    i = a > .5; d = nd.distance_transform_edt(~i)-nd.distance_transform_edt(i)
    return nd.gaussian_filter(np.where(np.abs(d) < 1.6, d*.5+(.5-a)*.9, d-np.sign(d)*.35), .8)

def poisson(inside, it=420):
    # the height of a soap film blown over the outline; coarse first, so that it settles fast
    lv = []; m = inside
    while min(m.shape) > 48: lv.append(m); m = m[::2, ::2]
    lv.append(m); u = np.zeros(m.shape)
    for k, m in enumerate(lv[::-1]):
        if k: u = np.kron(u, np.ones((2, 2)))[:m.shape[0], :m.shape[1]]*4; u = np.pad(u, [(0, m.shape[0]-u.shape[0]), (0, m.shape[1]-u.shape[1])])
        for _ in range(it if k == 0 else 90):
            u = np.where(m, (np.roll(u, 1, 0)+np.roll(u, -1, 0)+np.roll(u, 1, 1)+np.roll(u, -1, 1)+1)/4, 0)
    return u

def body(F, px, z0, step, name):
    v, f, _, _ = measure.marching_cubes(F, 0)
    # array is (row, col, depth): x right, z up, y towards the camera is negative
    V = np.stack([v[:, 1]/px-PAD-50, -(v[:, 2]*step+z0), -(v[:, 0]/px-PAD-50)], 1)/50
    o = mesh(name, V.tolist(), f[:, ::1].tolist())
    me = o.data; me.flip_normals() if me.polygons and sum(p.normal.dot(p.center) for p in me.polygons[:400]) < 0 else None
    m = o.modifiers.new('s', 'CORRECTIVE_SMOOTH') if False else o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 14
    return smooth(o)

# px: samples per unit. fat: half the depth at the thickest point, in units of the sheet
def puff(d, fat=16, px=3.2, width=0, evenodd=False, z=0, full=.5):
    a = raster(d, px, width, evenodd); s = sdf(a); u = poisson(a > .5); u = nd.gaussian_filter(u, .7); u /= u.max()
    # inside the square of the height, outside minus the distance, so the skin crosses zero smoothly
    g = np.abs(np.gradient(u)[0])+np.abs(np.gradient(u)[1]); edge = g[(s > -2) & (s < 0)].mean()
    h2 = np.where(s < 0, u, -s*edge); h = np.sign(h2)*np.abs(h2)**(2*full)*fat**2
    zs = np.arange(-fat-2, fat+2.01, 1/px); F = h[:, :, None]-zs[None, None, :]**2
    F = nd.gaussian_filter(F/(2*np.sqrt(np.abs(h[:, :, None])+zs**2+1)), 1.2)
    return body(-F, px, zs[0]+z, 1/px, 'puff')

def slab(d, thick=8, round_=3, px=3.2, width=0, evenodd=False, z=0):
    s = sdf(raster(d, px, width, evenodd))/px; r = min(round_, thick)
    zs = np.arange(-thick-2, thick+2.01, 1/px)
    qx = s[:, :, None]+r; qz = np.abs(zs)[None, None, :]-thick+r
    F = np.minimum(np.maximum(qx, qz), 0)+np.hypot(np.maximum(qx, 0), np.maximum(qz, 0))-r
    F = nd.gaussian_filter(F, 1.1)
    return body(F, px, zs[0]+z, 1/px, 'slab')

def rod(d, width, z=0, px=3.2):
    # a round rod along a line: a circle wherever it is cut
    s = sdf(raster(d, px, .6))/px; s = np.maximum(s, 0); r = width/2
    zs = np.arange(-r-2, r+2.01, 1/px); F = nd.gaussian_filter(np.hypot(s[:, :, None], zs[None, None, :])-r, .9)
    return body(F, px, zs[0]+z, 1/px, 'rod')
