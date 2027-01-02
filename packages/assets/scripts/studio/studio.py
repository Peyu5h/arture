# the photo studio: one camera, one set of soft boxes, a few finishes. every piece is shot the same way
import bpy, math, sys, os, time
from mathutils import Vector, Matrix
TAU = math.tau

def reset(size=900, samples=72, exposure=0.0, look='AgX - Medium High Contrast'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; c = s.cycles
    c.samples = samples; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.max_bounces = 10; c.transmission_bounces = 10; c.transparent_max_bounces = 12
    c.caustics_reflective = False; c.caustics_refractive = False
    s.render.film_transparent = True; c.film_transparent_glass = False
    s.render.resolution_x = s.render.resolution_y = size
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = look
    except TypeError: pass
    s.view_settings.exposure = exposure
    return s

def hexc(h):
    h = h.lstrip('#'); v = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4) for x in v) + (1,)

# the world seen in reflections: a dark or light room with long soft boxes, or colour all round
def room(kind='soft'):
    s = bpy.context.scene; w = bpy.data.worlds.new('room'); s.world = w; w.use_nodes = True
    nt = w.node_tree; N = nt.nodes; L = nt.links; N.clear()
    out = N.new('ShaderNodeOutputWorld'); bg = N.new('ShaderNodeBackground'); L.new(bg.outputs[0], out.inputs[0])
    tc = N.new('ShaderNodeTexCoord')
    if kind == 'soft':
        sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs[0])
        mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1
        L.new(sep.outputs[2], mr.inputs[0])
        r = N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0], r.inputs[0]); L.new(r.outputs[0], bg.inputs[0])
        e = r.color_ramp.elements; e[0].position = .15; e[0].color = (.42, .42, .47, 1); e[1].position = .9; e[1].color = (1, 1, 1, 1)
        bg.inputs[1].default_value = .75
    elif kind == 'chrome':
        # horizon bands: what makes metal read as metal
        sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs[0])
        ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.1; ns.inputs['Detail'].default_value = 0; L.new(tc.outputs['Generated'], ns.inputs['Vector'])
        ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .9; L.new(ns.outputs[0], ad.inputs[0]); L.new(sep.outputs[2], ad.inputs[2])
        mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -.55; mr.inputs[2].default_value = 1.45; L.new(ad.outputs[0], mr.inputs[0])
        r = N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0], r.inputs[0]); L.new(r.outputs[0], bg.inputs[0])
        cr = r.color_ramp; cr.interpolation = 'EASE'
        stops = [(0, .18), (.16, .85), (.27, .95), (.33, .05), (.43, .015), (.49, .5), (.56, 1.5), (.66, 1.1), (.72, .09), (.8, .3), (.9, 1.3), (1, 1.1)]
        e = cr.elements
        e[0].position, e[0].color = stops[0][0], (stops[0][1],)*3+(1,)
        e[1].position, e[1].color = stops[-1][0], (stops[-1][1],)*3+(1,)
        for p, v in stops[1:-1]:
            x = e.new(p); x.color = (v*.97, v*.985, v*1.03, 1)
        bg.inputs[1].default_value = 1.0
    elif kind == 'ice':
        # clear glass is drawn by its dark edges, so this room has both: pale boxes, blue depth, a hint of rose
        ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.25; ns.inputs['Detail'].default_value = 0; ns.inputs['Distortion'].default_value = .4
        L.new(tc.outputs['Generated'], ns.inputs['Vector'])
        r = N.new('ShaderNodeValToRGB'); L.new(ns.outputs[0], r.inputs[0]); L.new(r.outputs[0], bg.inputs[0])
        cr = r.color_ramp; cr.interpolation = 'B_SPLINE'
        cols = [(.3, '#0a2a6b'), (.38, '#3f86ff'), (.44, '#bfe3ff'), (.5, '#ffffff'), (.56, '#e9f3ff'), (.61, '#7db4ff'), (.66, '#ffe3f2'), (.72, '#ffffff'), (.8, '#2b5fd0')]
        e = cr.elements; e[0].position, e[0].color = cols[0][0], hexc(cols[0][1]); e[1].position, e[1].color = cols[-1][0], hexc(cols[-1][1])
        for p, h in cols[1:-1]: e.new(p).color = hexc(h)
        bg.inputs[1].default_value = 1.1
    elif kind == 'aurora':
        ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.5; ns.inputs['Detail'].default_value = 0; ns.inputs['Distortion'].default_value = .6
        L.new(tc.outputs['Generated'], ns.inputs['Vector'])
        r = N.new('ShaderNodeValToRGB'); L.new(ns.outputs[0], r.inputs[0]); L.new(r.outputs[0], bg.inputs[0])
        cr = r.color_ramp; cr.interpolation = 'B_SPLINE'
        cols = [(.28, '#1b1030'), (.36, '#3a5bff'), (.42, '#7fe0ff'), (.47, '#ffffff'), (.52, '#ffd1f0'), (.57, '#ff5fb8'), (.63, '#ffb37a'), (.7, '#fff6d8'), (.78, '#8f7bff')]
        e = cr.elements; e[0].position, e[0].color = cols[0][0], hexc(cols[0][1]); e[1].position, e[1].color = cols[-1][0], hexc(cols[-1][1])
        for p, h in cols[1:-1]: e.new(p).color = hexc(h)
        bg.inputs[1].default_value = 1.15

def box(loc, size, energy, color=(1, 1, 1), at=(0, 0, 0), size_y=None):
    d = bpy.data.lights.new('box', 'AREA'); d.energy = energy; d.size = size; d.color = color
    if size_y: d.shape = 'RECTANGLE'; d.size_y = size_y
    o = bpy.data.objects.new('box', d); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o

def lights(k=1.0):
    box((-4.5, -4, 5.5), 3.5, 520*k)            # key, top left
    box((5, -3, 1.5), 3, 130*k, (.9, .94, 1))   # fill
    box((2.5, 4.5, 4), 2.5, 620*k)              # rim
    box((-4, 3.5, -1), 2, 160*k, (1, .95, .9))  # kicker

def camera(pitch=12, yaw=0, lens=85, dist=9.0, ortho=None):
    d = bpy.data.cameras.new('cam'); d.lens = lens
    if ortho: d.type = 'ORTHO'; d.ortho_scale = ortho
    o = bpy.data.objects.new('cam', d); bpy.context.collection.objects.link(o)
    p, y = math.radians(pitch), math.radians(yaw)
    o.location = (dist*math.sin(y)*math.cos(p), -dist*math.cos(y)*math.cos(p), dist*math.sin(p))
    o.rotation_euler = (-Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    return o

def fit(objs, size=2.55):
    # centre what was built and bring it to one size, as the camera sees it
    bpy.context.view_layer.update()
    cam = bpy.context.scene.camera; M = cam.matrix_world.to_3x3().inverted() if cam else Matrix.Identity(3)
    deps = bpy.context.evaluated_depsgraph_get(); lo = Vector((1e9,)*3); hi = -lo
    for o in objs:
        ev = o.evaluated_get(deps)
        try: me = ev.to_mesh()
        except RuntimeError: continue
        W = M @ ev.matrix_world.to_3x3(); T = M @ ev.matrix_world.translation
        for v in me.vertices:
            p = W @ v.co + T
            lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
        ev.to_mesh_clear()
    c = M.inverted() @ ((lo+hi)/2); k = size/max(hi.x-lo.x, hi.y-lo.y)
    e = bpy.data.objects.new('hub', None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.scale = (k, k, k); e.location = -c*k

# finishes
def mat(name='m', **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    for k, v in kw.items():
        key = {'color': 'Base Color', 'metal': 'Metallic', 'rough': 'Roughness', 'glass': 'Transmission Weight', 'ior': 'IOR', 'coat': 'Coat Weight',
               'coatr': 'Coat Roughness', 'sss': 'Subsurface Weight', 'sssr': 'Subsurface Radius', 'ssss': 'Subsurface Scale', 'film': 'Thin Film Thickness',
               'filmior': 'Thin Film IOR', 'sheen': 'Sheen Weight', 'spec': 'Specular IOR Level', 'aniso': 'Anisotropic', 'alpha': 'Alpha',
               'glow': 'Emission Strength', 'glowc': 'Emission Color', 'sheenr': 'Sheen Roughness'}[k]
        if isinstance(v, str): v = hexc(v)
        b.inputs[key].default_value = v
    return m

def clay(c, rough=.42): return mat(color=c, rough=rough, sss=.25, sssr=(.6, .35, .25), ssss=.12, coat=.25, coatr=.25)
def candy(c): return mat(color=c, rough=.22, sss=.2, sssr=(.6, .4, .3), ssss=.1, coat=1.0, coatr=.04)
def chrome(c='#f4f5f8', rough=.035): return mat(color=c, metal=1, rough=rough)
def gold(rough=.13): return mat(color='#f5bd55', metal=1, rough=rough)
def rose(rough=.14): return mat(color='#e9a68f', metal=1, rough=rough)
def glass(c='#ffffff', rough=.02, ior=1.45, film=0): return mat(color=c, glass=1, rough=rough, ior=ior, film=film, filmior=1.6)
def pearl(c='#f6f0f2'): return mat(color=c, rough=.16, coat=1, coatr=.05, film=420, filmior=1.9, spec=1.0, metal=.35)
def holo(): return mat(color='#ffffff', metal=1, rough=.1, film=480, filmior=1.8)

def smooth(o, angle=None):
    for p in o.data.polygons: p.use_smooth = True
    if angle:
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.shade_auto_smooth(angle=math.radians(angle)); o.select_set(False)
    return o

def mesh(name, verts, faces):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def put(o, m):
    o.data.materials.clear(); o.data.materials.append(m); return o

def shot(path):
    s = bpy.context.scene; s.render.filepath = path; t = time.time()
    bpy.ops.render.render(write_still=True); print('shot', os.path.basename(path), round(time.time()-t, 1), flush=True)
