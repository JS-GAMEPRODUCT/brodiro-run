"""Constructeur de decors : un seul materiau (atlas x couleur de sommet), AO precalculee par sommet."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, math, json, numpy as np, random
from mathutils import Vector, Matrix, Euler
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
AT = json.load(open(os.path.join(ROOT, 'production', 'textures', 'src', 'atlas.json')))['r']
def hexc(h): return tuple(int(h[i:i+2], 16)/255 for i in (1, 3, 5))
def lin(c): return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c)
PAL = {'olive': '#7d8b45', 'olived': '#5b6833', 'olivel': '#a3ae62', 'khaki': '#c9b37c', 'sand': '#e2cd98', 'wood': '#c98f52', 'woodd': '#8a5a30', 'woodl': '#e3b577', 'steel': '#98a4aa', 'steeld': '#5f6b73', 'steell': '#c9d2d6', 'dark': '#34383c', 'black': '#23262a', 'white': '#ffffff', 'cream': '#f4ead0', 'red': '#d8332f', 'redd': '#97221f', 'yellow': '#ffc832', 'orange': '#f0852a', 'navy': '#20386e', 'navyd': '#142448', 'blue': '#3f86c9', 'sky': '#8fd0ee', 'gold': '#ffbf38', 'goldd': '#c98618', 'rust': '#a4562c', 'rustd': '#6b3620', 'concrete': '#c2bcae', 'concreted': '#8d887c', 'pine': '#3f7a43', 'pined': '#2b5a38', 'pinel': '#62a04f', 'leaf': '#6fae3f', 'leafl': '#9ccb52', 'leafd': '#4a8534', 'trunk': '#7b5232', 'rock': '#9a958c', 'rockd': '#716c66', 'grass': '#7fb548', 'tan': '#d9b98a', 'snow': '#f2f8ff', 'snowd': '#c3dcf0', 'ice': '#9adcf5', 'cactus': '#5d9a4a', 'ruin': '#d8b57e', 'teal': '#2f8f8a', 'rubber': '#2c2e31', 'pink': '#f3a3a8', 'glass': '#7cc4e6', 'purple': '#6d4aa3', 'brown': '#6b432a'}
ASSETS = []
for _o in list(bpy.data.objects): bpy.data.objects.remove(_o)
BEV = {'crateA': '#a5703c', 'crateB': '#66743a', 'crateC': '#9a6a3c', 'hazard': '#e8b524', 'star': '#5d6c34', 'signB': '#8f5e33', 'stop': '#e0322c', 'door': '#55622c', 'camo': '#6d7a3e', 'net': '#55622f', 'flag': '#1b3260', 'sign': '#c98d1c', 'rust': '#a4562c', 'poster': '#5a3a1c'}
class A:
    def __init__(s, name, ao=1.0, grad=.12, ground=True, kind='scenery'):
        s.name = name; s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new('UVMap'); s.col = s.bm.loops.layers.float_color.new('Col'); s.ao = ao; s.grad = grad; s.ground = ground; s.kind = kind; s.M = Matrix(); ASSETS.append(s)
    # -- bas niveau
    def _fin(s, faces, col, tex=None, M=None, face_tex=None, smooth=False, var=0):
        c = PAL.get(col, col); c = lin(hexc(c)); v = 1+random.uniform(-var, var); c = tuple(min(1, x*v) for x in c)
        for f in faces:
            f.smooth = smooth; t = tex
            for l in f.loops: l[s.col] = (*c, 1)
            s._uv(f, t)
        if M is not None or s.M != Matrix():
            vs = {v for f in faces for v in f.verts}; T = s.M@(M or Matrix())
            for v in vs: v.co = T@v.co
            if T.determinant() < 0:
                for f in faces: f.normal_flip()
        return faces
    def _uv(s, f, t):
        if not t:
            x, y, w, h = AT['white']; u = ((x+w/2)/1024, 1-(y+h/2)/1024)
            for l in f.loops: l[s.uv].uv = u
            return
        rep = 1; flip = False
        if isinstance(t, tuple): t, rep = t
        x, y, w, h = AT[t]; x += 1.5; y += 1.5; w -= 3; h -= 3; f.normal_update(); n = f.normal
        if abs(n.z) > .8: ax, ay = Vector((1, 0, 0)), Vector((0, 1, 0)) if n.z > 0 else Vector((0, -1, 0))
        else: ax = Vector((0, 0, 1)).cross(n).normalized(); ay = n.cross(ax)
        P = [(l.vert.co.dot(ax), l.vert.co.dot(ay)) for l in f.loops]; mu = min(p[0] for p in P); Mu = max(p[0] for p in P); mv = min(p[1] for p in P); Mv = max(p[1] for p in P)
        for l, p in zip(f.loops, P): a = (p[0]-mu)/max(1e-6, Mu-mu); b = (p[1]-mv)/max(1e-6, Mv-mv); l[s.uv].uv = ((x+a*w)/1024, 1-(y+(1-b)*h)/1024)
    def at(s, c=(0, 0, 0), r=(0, 0, 0), sc=1): s.M = Matrix.Translation(c)@Euler([math.radians(a) for a in r]).to_matrix().to_4x4()@Matrix.Scale(sc, 4); return s
    def reset(s): s.M = Matrix(); return s
    # -- formes
    def box(s, c, d, col='olive', bev=.03, tex=None, r=(0, 0, 0), sides=None, taper=None, seg=1, var=0, sub=0):
        """d = dimensions completes. sides={'+x':tex,...} textures par face. taper=(sx,sy) reduction du haut"""
        b2 = bmesh.new(); bmesh.ops.create_cube(b2, size=1)
        for v in b2.verts:
            k = (v.co.z+.5); tx, ty = taper or (1, 1); v.co = Vector((v.co.x*d[0]*(1+(tx-1)*k), v.co.y*d[1]*(1+(ty-1)*k), v.co.z*d[2]))
        if sub: bmesh.ops.subdivide_edges(b2, edges=[e for e in b2.edges if abs((e.verts[0].co-e.verts[1].co).z) > .5*d[2]], cuts=sub, use_grid_fill=True)
        if bev > 0: bmesh.ops.bevel(b2, geom=[e for e in b2.edges if e.calc_face_angle(0) > .5], offset=min(bev, min(d)*.45), segments=seg, affect='EDGES', profile=.7)
        nf = s._merge(b2); mx = [(f, f.normal.copy()) for f in nf if (f.normal_update() or True)]; ft = {}
        for f, n in mx:
            for k, ax in (('+x', (1, 0, 0)), ('-x', (-1, 0, 0)), ('+y', (0, 1, 0)), ('-y', (0, -1, 0)), ('+z', (0, 0, 1)), ('-z', (0, 0, -1))):
                if n.dot(Vector(ax)) > .92: ft[f] = k
        M = Matrix.Translation(c)@Euler([math.radians(a) for a in r]).to_matrix().to_4x4(); cc = lin(hexc(PAL.get(col, col))); v_ = 1+random.uniform(-var, var); cc = tuple(min(1, x*v_) for x in cc)
        tb = tex or next((x if isinstance(x, str) else x[0] for x in (sides or {}).values() if x), None); cb = lin(hexc(BEV[tb])) if tb in BEV and col == 'white' else cc
        for f in nf:
            f.smooth = bev > 0; k = ft.get(f); t = (sides or {}).get(k, tex if k else None); cl = cc if (t or tex is None and sides is None) else cb
            if isinstance(t, tuple) and len(t) == 2 and isinstance(t[1], str): t, cl = t[0], lin(hexc(PAL.get(t[1], t[1])))
            for l in f.loops: l[s.col] = (*cl, 1)
            s._uv(f, t)
        T = s.M@M
        for v in {v for f in nf for v in f.verts}: v.co = T@v.co
        return s
    def _merge(s, b2):
        me = bpy.data.meshes.new('t'); b2.normal_update(); b2.to_mesh(me); b2.free(); n = len(s.bm.faces); s.bm.from_mesh(me); bpy.data.meshes.remove(me); s.bm.faces.ensure_lookup_table(); return [s.bm.faces[i] for i in range(n, len(s.bm.faces))]
    def cyl(s, a, b, r, col='steel', n=12, r2=None, bev=0, tex=None, cap=True, smooth=True, captex=None, var=0):
        a, b = Vector(a), Vector(b); d = b-a; b2 = bmesh.new(); r2 = r if r2 is None else r2
        bmesh.ops.create_cone(b2, cap_ends=cap, segments=n, radius1=max(r, 1e-4), radius2=max(r2, 1e-4), depth=d.length)
        if r2 == 0 or r == 0: bmesh.ops.remove_doubles(b2, verts=b2.verts[:], dist=2e-4)
        if bev: bmesh.ops.bevel(b2, geom=[e for e in b2.edges if len(e.link_faces) == 2 and any(len(f.verts) > 4 for f in e.link_faces)], offset=bev, segments=1, affect='EDGES')
        nf = s._merge(b2); M = Matrix.Translation((a+b)/2)@d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); capf = [f for f in nf if len(f.verts) > 4]; side = [f for f in nf if len(f.verts) <= 4]; KM = s.M; s.M = Matrix(); s._fin(side+capf, col, None, var=var); s.M = KM
        for f in side: f.smooth = smooth
        if tex:
            x, y, w, h = AT[tex]
            for f in side:
                for l in f.loops: an = math.atan2(l.vert.co.y, l.vert.co.x)/math.tau+.5; l[s.uv].uv = ((x+2+(an % 1)*(w-4))/1024, 1-(y+2+(0.0 if l.vert.co.z > 0 else 1)*(h-4))/1024)
        if captex:
            for f in capf: s._uv(f, captex)
        T = s.M@M
        for v in {v for f in nf for v in f.verts}: v.co = T@v.co
        return s
    def ball(s, c, r, col='rock', sub=2, sc=(1, 1, 1), noise=0, flat=False, var=0, seed=None, cut=None):
        b2 = bmesh.new(); bmesh.ops.create_icosphere(b2, subdivisions=sub, radius=1); rd = random.Random(seed if seed is not None else hash((s.name, round(c[0], 2), round(c[2], 2))) & 0xffff); ph = [rd.uniform(0, 6.28) for _ in range(6)]
        for v in b2.verts:
            p = v.co; k = 1+noise*(math.sin(p.x*2.7+ph[0])*math.sin(p.y*3.1+ph[1])+.6*math.sin(p.z*4.3+ph[2]+p.x*2)+.4*math.sin(p.y*6+ph[3])*math.sin(p.x*5+ph[4])); v.co = Vector((p.x*r*sc[0]*k, p.y*r*sc[1]*k, p.z*r*sc[2]*k))
            if cut is not None and v.co.z < cut*r: v.co.z = cut*r
        nf = s._merge(b2); s._fin(nf, col, None, Matrix.Translation(c), smooth=not flat, var=var); return s
    def prism(s, pts, depth, col='olive', c=(0, 0, 0), r=(0, 0, 0), bev=0, tex=None, axis='y', smooth=False, sidecol=None, sidetex=None, endtex=None):
        """profil 2D (x,z) extrude selon y, centre"""
        b2 = bmesh.new(); fa = b2.faces.new([b2.verts.new((p[0], -depth/2, p[1])) for p in pts]); ex = bmesh.ops.extrude_face_region(b2, geom=[fa]); bmesh.ops.translate(b2, vec=(0, depth, 0), verts=[g for g in ex['geom'] if isinstance(g, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(b2, faces=b2.faces[:])
        if bev: bmesh.ops.bevel(b2, geom=[e for e in b2.edges if e.calc_face_angle(0) > .6], offset=bev, segments=1, affect='EDGES')
        nf = s._merge(b2); ends = [f for f in nf if abs(f.normal.y) > .95]; sd = [f for f in nf if abs(f.normal.y) <= .95]; M = Matrix.Translation(c)@Euler([math.radians(a) for a in r]).to_matrix().to_4x4()
        cE = lin(hexc(PAL.get(col, col))); cS = lin(hexc(PAL.get(sidecol or col, sidecol or col)))
        for f in ends:
            f.smooth = False
            for l in f.loops: l[s.col] = (*cE, 1)
            s._uv(f, endtex or tex)
        for f in sd:
            f.smooth = smooth
            for l in f.loops: l[s.col] = (*cS, 1)
            s._uv(f, sidetex)
        T = s.M@M
        for v in {v for f in nf for v in f.verts}: v.co = T@v.co
        return s
    def tube(s, pts, r, col='steel', n=8, rf=None, smooth=True, closed=False):
        P = [Vector(p) for p in pts]; rings = []; m = len(P); up = Vector((0, 0, 1)); T_ = s.M
        if m > 2:
            nv = sum(((P[i]-P[i-1]).cross(P[(i+1) % m]-P[i]) for i in range(0 if closed else 1, m if closed else m-1)), Vector())
            if nv.length > 1e-5: up = nv.normalized()
        for i, p in enumerate(P):
            t = ((P[(i+1) % m]-P[i-1]) if closed else (P[min(i+1, m-1)]-P[max(i-1, 0)])).normalized(); a = t.cross(up); a = a.normalized() if a.length > .05 else Vector((1, 0, 0)); b = a.cross(t); rr = r*(rf(i/(m-1)) if rf else 1); rings.append([s.bm.verts.new(T_@(p+a*math.cos(math.tau*k/n)*rr+b*math.sin(math.tau*k/n)*rr)) for k in range(n)])
        nf = []
        for i in range(m if closed else m-1):
            q, w = rings[i], rings[(i+1) % m]
            for k in range(n): nf.append(s.bm.faces.new((q[k], q[(k+1) % n], w[(k+1) % n], w[k])))
        if not closed: nf.append(s.bm.faces.new(rings[0][::-1])); nf.append(s.bm.faces.new(rings[-1]))
        c = lin(hexc(PAL.get(col, col)))
        for f in nf:
            f.smooth = smooth
            for l in f.loops: l[s.col] = (*c, 1)
            s._uv(f, None)
        return s
    def quad(s, p, col='white', tex=None, two=False):
        vs = [s.bm.verts.new(s.M@Vector(q)) for q in p]; fs = [s.bm.faces.new(vs)]
        if two: fs.append(s.bm.faces.new([s.bm.verts.new(s.M@Vector(q)) for q in p][::-1]))
        c = lin(hexc(PAL.get(col, col)))
        for j, f in enumerate(fs):
            f.smooth = False; cr = [(0, 0), (1, 0), (1, 1), (0, 1)]; cr = cr if j == 0 else cr[::-1]
            for l, (a, b) in zip(f.loops, cr):
                l[s.col] = (*c, 1)
                if tex: x, y, w, h = AT[tex]; l[s.uv].uv = ((x+2+a*(w-4))/1024, 1-(y+2+(1-b)*(h-4))/1024)
            if not tex: s._uv(f, None)
        return s
    def star(s, c, R, depth=.05, col='gold', r=(0, 0, 0)): return s.prism([(math.sin(math.pi*i/5)*(R if i % 2 == 0 else R*.46), math.cos(math.pi*i/5)*(R if i % 2 == 0 else R*.46)) for i in range(10)], depth, col, c, r)
    def wheel(s, c, r, w, col='rubber', hub='olive', ax='x', n=16):
        d = Vector((w/2, 0, 0)) if ax == 'x' else Vector((0, w/2, 0)); c = Vector(c); s.cyl(c-d, c+d, r, col, n, bev=min(.05, w*.25)); s.cyl(c-d*1.06, c+d*1.06, r*.55, hub, n, bev=.015); return s.cyl(c-d*1.16, c+d*1.16, r*.2, 'steeld', 8)
    # -- finition
    def finish(s):
        s.bm.normal_update(); me = bpy.data.meshes.new(s.name); s.bm.to_mesh(me); s.bm.free(); o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o); s.ob = o; o['kind'] = s.kind
        m = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60
        return o
def arc(R, a0, a1, n, cx=0, cz=0, sx=1, sz=1): return [(cx+math.cos(math.radians(a0+(a1-a0)*i/n))*R*sx, cz+math.sin(math.radians(a0+(a1-a0)*i/n))*R*sz) for i in range(n+1)]
def rrect(w, h, r, n=3, cx=0, cz=0):
    o = []
    for qx, qz, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)): o += arc(r, a, a+90, n, cx+qx*(w/2-r), cz+qz*(h/2-r))
    return o
def bake_all(out, sheet=None):
    S = bpy.context.scene; S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    S.cycles.device = 'GPU'; S.cycles.samples = 32; S.world = S.world or bpy.data.worlds.new('w'); obs = [a.finish() for a in ASSETS]
    mat = bpy.data.materials.new('World'); nt = mat.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .8; im = bpy.data.images.load(os.path.join(ROOT, 'production', 'textures', 'atlas.png')); ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = im; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
    ia = [i for i in mx.inputs if i.type == 'RGBA']; nt.links.new(ti.outputs[0], ia[0]); nt.links.new(at.outputs[0], ia[1]); nt.links.new([o for o in mx.outputs if o.type == 'RGBA'][0], b.inputs['Base Color'])
    fm = bpy.data.meshes.new('gr'); fm.from_pydata([(-80, -80, 0), (80, -80, 0), (80, 80, 0), (-80, 80, 0)], [], [(0, 1, 2, 3)]); fl = bpy.data.objects.new('gr', fm); S.collection.objects.link(fl); rep = {}; bpy.context.view_layer.update()
    S.render.bake.target = 'VERTEX_COLORS'
    for o in obs: o.hide_render = True
    for a, o in zip(ASSETS, obs):
        me = o.data; me.materials.append(mat); o.hide_render = False; fl.hide_render = not a.ground; size = max(o.dimensions); S.world.light_settings.distance = max(.35, min(3.0, size*.35)); c = np.empty(len(me.loops)*4, np.float32); me.color_attributes['Col'].data.foreach_get('color', c); c = c.reshape(-1, 4)
        if a.ao > 0:
            ao = me.color_attributes.new('AO', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = ao
            for x in bpy.context.view_layer.objects: x.select_set(False)
            o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO'); g = np.empty(len(me.loops)*4, np.float32); me.color_attributes['AO'].data.foreach_get('color', g); g = np.clip(g.reshape(-1, 4)[:, 0], 0, 1); me.color_attributes.remove(me.color_attributes['AO'])
            lv = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', lv); z = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', z); z = z.reshape(-1, 3)[lv, 2]; z = (z-z.min())/max(1e-3, z.max()-z.min()); g = 1-a.ao*(1-g)*.80; tint = np.stack([g**1.0, g**1.06, g**.92], -1)*(1-a.grad+a.grad*1.25*z)[:, None]; c[:, :3] = np.clip(c[:, :3]*tint, 0, 1)
        me.color_attributes['Col'].data.foreach_set('color', c.ravel()); me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = 0; o.hide_render = True
        only_apply(o); rep[o.name] = [sum(len(p.vertices)-2 for p in o.data.polygons), [round(x, 2) for x in o.dimensions]]
    bpy.data.objects.remove(fl); bpy.context.view_layer.update()
    for o in obs: o.hide_render = False
    return obs, rep
def only_apply(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='wn')
def export(obs, path):
    for o in bpy.context.view_layer.objects: o.select_set(o in obs)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_yup=True, export_animations=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_extras=True, export_normals=True)
def contact(obs, path, cols=6, cell=300, names=None):
    """planche contact : chaque modele cadre automatiquement"""
    S = bpy.context.scene; cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; cam.lens = 70
    L = bpy.data.lights.new('s', 'SUN'); L.energy = 3.4; L.angle = .15; L.color = (1, .95, .86); lo = bpy.data.objects.new('s', L); S.collection.objects.link(lo); lo.rotation_euler = Vector((.5, -.7, .9)).to_track_quat('Z', 'Y').to_euler()
    bg = next(n for n in S.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .70, .90, 1); bg.inputs[1].default_value = .8
    gm = bpy.data.meshes.new('g'); gm.from_pydata([(-300, -300, 0), (300, -300, 0), (300, 300, 0), (-300, 300, 0)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('g', gm); S.collection.objects.link(g); m = bpy.data.materials.new('g'); next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.36, .50, .22, 1); gm.materials.append(m)
    S.cycles.samples = 12; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.resolution_x = S.render.resolution_y = cell; S.view_settings.view_transform = 'Standard'; S.render.image_settings.media_type = 'IMAGE'; S.render.image_settings.file_format = 'PNG'; S.render.use_persistent_data = False
    sel = [o for o in obs if not names or o.name in names]; rows = math.ceil(len(sel)/cols); W = np.ones((rows*cell, cols*cell, 4), np.float32); tmp = path+'.t.png'
    for o in obs: o.hide_render = True
    for i, o in enumerate(sel):
        o.hide_render = False; bb = [o.matrix_world@Vector(c) for c in o.bound_box]; c = sum(bb, Vector())/8; R = max((b-c).length for b in bb); g.location.z = min(b.z for b in bb)-.02; d = Vector((.62, -1, .52)).normalized(); co.location = c+d*R*4.3; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.clip_end = 2000; S.render.filepath = tmp; bpy.ops.render.render(write_still=True); o.hide_render = True
        im = bpy.data.images.load(tmp, check_existing=False); px = np.empty(cell*cell*4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im); r = rows-1-i//cols; W[r*cell:(r+1)*cell, (i % cols)*cell:(i % cols+1)*cell] = px.reshape(cell, cell, 4)
    im = bpy.data.images.new('s', cols*cell, rows*cell); im.pixels.foreach_set(W.ravel()); im.filepath_raw = path; im.file_format = 'PNG'; im.save(); os.remove(tmp); print('SHEET', path, len(sel), [o.name for o in sel])
def main(kit):
    a = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; os.makedirs(os.path.join(ROOT, 'tmp'), exist_ok=True)
    obs, rep = bake_all(None); export(obs, os.path.join(ROOT, 'production', 'exports', f'{kit}_raw.glb')); json.dump(rep, open(os.path.join(ROOT, 'production', 'exports', f'{kit}.json'), 'w'), indent=0); print(kit, len(obs), 'modeles', sum(r[0] for r in rep.values()), 'triangles'); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'production', 'blender', f'kit_{kit}.blend'))
    if a: contact(obs, os.path.join(ROOT, 'tmp', f'{kit}.png'), int(a[0]), int(a[1]), a[2].split(',') if len(a) > 2 else None)
