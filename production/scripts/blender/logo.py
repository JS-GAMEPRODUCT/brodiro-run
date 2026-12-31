"""Logo original « BRODIRO RUN » en relief, casque et lunettes de Brodiro posés sur le premier O. -- sortie.png largeur hauteur"""
import bpy, sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from studio import *; from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--')+1:]; out = os.path.abspath(a[0]); W, H = int(a[1]), int(a[2]); root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
keep = {}
for o in list(bpy.data.objects):
    if o.name in ('Brodiro_helmet', 'Brodiro_goggles'):
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n = bpy.data.objects.new('L_'+o.name, me); S.collection.objects.link(n); keep[o.name] = n
for o in list(bpy.data.objects):
    if not o.name.startswith('L_'): bpy.data.objects.remove(o)
cam = setup(W, H, 96, True, (.75, .82, .95), 1.0, ortho=8.0); look(cam, (0, -20, .17), (0, 0, .17))
font = bpy.data.fonts.load(os.path.join(root, 'production/textures/fonts/lilita-one-latin-400-normal.woff2'))
navy = mat('navy', '#14264f', .5); navy2 = mat('navy2', '#0c1836', .6); cream = mat('cream', '#fff4d8', .35, coat=.6); gold = mat('gold', '#ffb400', .3, .1, coat=.7); orange = mat('orange', '#ff7a14', .35, coat=.6); olive = mat('olive', '#5d7d2e', .5); red = mat('red', '#e0332f', .4, coat=.4)
def letter(ch, x, z, size, rot, face, side, depth=.2, out_=.11, y=0, o2=.055):
    for k, (m, off, dep, yy) in enumerate([(face, 0, depth, y), (side, out_, depth*.8, y+.14), (navy2, out_+o2, depth*.9, y+.34)]):
        c = bpy.data.curves.new(ch, 'FONT'); c.body = ch; c.font = font; c.size = size; c.extrude = dep; c.offset = off; c.bevel_depth = .045 if k == 0 else .03; c.bevel_resolution = 4; c.align_x = 'CENTER'; c.materials.append(m); o = bpy.data.objects.new(ch, c); S.collection.objects.link(o); o.rotation_euler = (math.radians(90), rot, 0); o.location = (x, yy, z)
word = 'BRODIRO'; adv = {'B': .98, 'R': 1.0, 'O': 1.04, 'D': 1.02, 'I': .56}; tot = sum(adv[c] for c in word); x = -tot/2; oc = None
for i, c in enumerate(word):
    cx = x+adv[c]/2; u = cx/(tot/2); z = .02+.34*(1-u*u); s = 1.62+.16*abs(u); letter(c, cx, z, s, -u*-.10, cream, navy)
    if i == 2: oc = (cx, z, u)
    x += adv[c]
x = -1.48
for c in 'RUN': w = {'R': .92, 'U': .96, 'N': .98}[c]; letter(c, x+w/2+.05, -1.22-.0*x, 1.5, -.06, gold, orange, .22, .055, -.35, .05); x += w
def poly(pts, y, d, m, bev=.03):
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = d; cu.bevel_depth = bev; cu.bevel_resolution = 3; sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for p, (px, pz) in zip(sp.points, pts): p.co = (px, pz, 0, 1)
    sp.use_cyclic_u = True; cu.materials.append(m); o = bpy.data.objects.new('p', cu); S.collection.objects.link(o); o.rotation_euler = (math.radians(90), 0, 0); o.location.y = y; return o
def star(cx, cz, R, rot=0): return [(cx+math.sin(rot+i*math.pi/5)*(R if i % 2 == 0 else R*.47), cz+math.cos(rot+i*math.pi/5)*(R if i % 2 == 0 else R*.47)) for i in range(10)]
for sx in (-1, 1):   # traits de vitesse et étoiles
    for j, (l, zz) in enumerate([(1.35, -.62), (1.75, -.86), (1.15, -1.10)]):
        x0 = sx*(1.32+.05*j); sk = .06; pts = [(x0+sk, zz+.075), (x0+sx*l, zz+.04), (x0+sx*l, zz-.0), (x0-sk, zz-.075)]; poly(pts if sx > 0 else pts, -.1, .05, [gold, red, gold][j]); poly([(px+(.05 if px > x0 else -.05), pz+(.055 if pz > zz else -.055)) for px, pz in pts], .1, .05, navy2)
poly(star(-1.62, -1.42, .30, .2), -.5, .07, gold, .04); poly(star(-1.62, -1.42, .42, .2), -.3, .06, navy2, .03); poly(star(1.98, -1.38, .24, -.25), -.5, .07, red, .04); poly(star(1.98, -1.38, .35, -.25), -.3, .06, navy2, .03)
h = keep['Brodiro_helmet']; g = keep['Brodiro_goggles']; cen = sum((Vector(c) for c in h.bound_box), Vector())/8; T = Matrix.Translation((oc[0]-.02, .42, oc[1]+1.20)) @ Matrix.Rotation(-.16, 4, 'Y') @ Matrix.Rotation(.10, 4, 'X') @ Matrix.Rotation(.35, 4, 'Z') @ Matrix.Scale(1.55, 4) @ Matrix.Translation(-cen)
h.matrix_world = T; g.matrix_world = T
S.render.filepath = out; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(root, 'production/blender/logo.blend'), compress=True); bpy.ops.render.render(write_still=True); print('LOGO', out)
