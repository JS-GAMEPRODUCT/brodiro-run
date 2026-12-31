import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brodiro_shapes import *
import bpy, time
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
OUT = os.path.join(ROOT, 'production', 'blender'); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; T0 = time.time()
MAT = {}
def mat(name, rgb, rough=.6, metal=0.0):
    m = bpy.data.materials.new(name); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = tuple((c/255)**2.2 for c in rgb)+(1,); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    MAT[name] = m; return m
for n, c, r, m in (('noir', (34, 40, 48), .55, 0), ('brun', (112, 58, 34), .7, 0), ('aile', (150, 108, 76), .7, 0), ('blanc', (240, 236, 226), .7, 0), ('bec', (255, 200, 30), .35, 0), ('patte', (245, 130, 25), .45, 0),
    ('oeil', (250, 250, 250), .08, 0), ('langue', (225, 90, 95), .5, 0), ('sourcil', (62, 72, 86), .7, 0), ('casque', (92, 104, 52), .55, 0), ('or', (255, 190, 50), .25, 1), ('cuir', (110, 62, 34), .6, 0), ('verre', (40, 70, 100), .05, .5),
    ('rouge', (205, 32, 34), .75, 0), ('sac', (112, 118, 66), .8, 0), ('ecusson', (24, 40, 78), .6, 0)): mat(n, c, r, m)
PARTS = {}
def add(ob, m, group, bone):
    ob.data.materials.clear(); ob.data.materials.append(MAT[m]); ob['group'] = group; ob['bone'] = bone; PARTS[ob.name] = ob; return ob
def mirror(ob, name, bone):
    o = ob.copy(); o.data = ob.data.copy(); o.name = name; bpy.context.scene.collection.objects.link(o)
    n = len(o.data.vertices); v = np.empty(n*3); o.data.vertices.foreach_get("co", v); v = v.reshape(-1, 3); v[:, 0] *= -1; o.data.vertices.foreach_set("co", v.ravel()); o.data.flip_normals(); o.data.update()
    o['bone'] = bone; o['group'] = ob['group']; PARTS[name] = o; return o

# ---- corps
add(build('Torso', torso, (-.42, -.42, .12), (.42, .60, 1.16), .012, 1000, sym=True), 'brun', 'body', 'torso')
add(build('Head', head, (-.34, -.36, .86), (.34, .38, 1.50), .010, 950, sym=True), 'noir', 'body', 'head')
add(build('BillUpper', billU, (-.20, -.68, .96), (.20, -.16, 1.24), .0065, 440, sym=True), 'bec', 'body', 'head')
add(build('BillLower', billL, (-.20, -.66, .94), (.20, -.16, 1.16), .0065, 190, sym=True), 'bec', 'body', 'jaw')
add(build('Tongue', tongue, (-.1, -.56, .98), (.1, -.24, 1.06), .006, 70), 'langue', 'body', 'jaw')
w = add(build('Wing_L', wing, (.05, -.22, .32), (.62, .34, .96), .0065, 620), 'aile', 'body', 'wing.L'); mirror(w, 'Wing_R', 'wing.R')
add(build('Tail', tail, (-.26, .28, .36), (.26, .70, .72), .0065, 340), 'blanc', 'body', 'tail')
add(build('TailCurl', curl, (-.05, .36, .50), (.05, .60, .78), .006, 80), 'noir', 'body', 'tail')
f = add(build('Foot_L', foot, (-.06, -.30, -.01), (.32, .16, .38), .0065, 330), 'patte', 'body', 'leg.L'); mirror(f, 'Foot_R', 'leg.R')
add(build('Collar', collar, (-.32, -.36, .74), (.32, .28, .96), .0065, 620), 'blanc', 'body', 'chest')
# yeux, paupieres, sourcils
def uvs(name, c, r, seg, ring):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r); o = bpy.context.object; o.name = name; o.data.name = name
    o.data.transform(__import__('mathutils').Matrix.Rotation(math.pi/2, 4, 'X')); o.data.transform(__import__('mathutils').Matrix.Translation(Vector(c))); smooth(o); return o
e = add(uvs('Eye_L', EYE, ER, 18, 12), 'oeil', 'body', 'eye.L'); mirror(e, 'Eye_R', 'eye.R')
def lid(name):
    r = ER*1.055; v = []; q = []; nu, nv = 16, 5; tilt = math.radians(50)
    for j in range(nv+1):
        ph = (math.pi*.5)*j/nv          # 0 = bord, pi/2 = pole (haut/arriere)
        for i in range(nu):
            a = 2*math.pi*i/nu; p = V(math.cos(a)*math.cos(ph), math.sin(a)*math.cos(ph), math.sin(ph)); p = rot(-math.degrees(tilt), 0, 0)@p; p = rot(0, -9, 12)@p; v.append(EYE+p*r)
    for j in range(nv):
        for i in range(nu): k = (i+1) % nu; q.append((j*nu+i, j*nu+k, (j+1)*nu+k, (j+1)*nu+i))
    b = len(v)                            # epaisseur du bord
    for i in range(nu): v.append(EYE+(v[i]-EYE)*.95)
    for i in range(nu): k = (i+1) % nu; q.append((b+i, b+k, k, i))
    o = new_obj(name, v, q); only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); smooth(o); return o
l = add(lid('Lid_L'), 'noir', 'body', 'lid.L'); mirror(l, 'Lid_R', 'lid.R')
browS = U(cap((.036, -.340, 1.292), (.112, -.347, 1.322), .022, .027), cap((.112, -.347, 1.322), (.206, -.274, 1.296), .027, .012), k=.02)
b = add(build('Brow_L', browS, (0, -.40, 1.22), (.25, -.22, 1.36), .0055, 130), 'sourcil', 'body', 'brow.L'); mirror(b, 'Brow_R', 'brow.R')

# ---- equipement
add(build('Helmet', helmet, (-.42, -.42, 1.10), (.42, .44, 1.62), .0085, 760, sym=True), 'casque', 'gear', 'helmet')
def star(name, f, c, R, up=(0, 0, 1), h=.022):
    c = project(f, np.array([c], float), 8, .2)[0]; n = grad(f, c[None])[0]; n /= np.linalg.norm(n); u = np.asarray(up, float); u = u-(u@n)*n; u /= np.linalg.norm(u); s = np.cross(u, n)
    v = []; q = []; ring = []
    for i in range(10):
        a = math.pi*i/5; r = R if i % 2 == 0 else R*.47; ring.append((math.sin(a)*r, math.cos(a)*r))
    for sc_, off in ((1.12, -.01), (1.12, .008), (1.0, .012)):
        for (x, y) in ring:
            p = c+s*x*sc_+u*y*sc_; p = project(f, p[None], 6, .1)[0]; v.append(p+n*off)
    v.append(c+n*h); m = 30
    for a in range(2):
        for i in range(10): k = (i+1) % 10; q.append((a*10+i, a*10+k, a*10+10+k, a*10+10+i))
    for i in range(10): q.append((20+i, 20+(i+1) % 10, m))
    o = new_obj(name, v, q); only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); return o
hs = OFF(helmet, 0)
add(star('Star', helo, (0, -.225, 1.545), .072), 'or', 'gear', 'helmet')
# lunettes
def gog():
    objs = []
    for sx in (1, -1):
        c = project(helo, np.array([[.112*sx, -.32, 1.418]]), 8, .2)[0]; n = grad(helo, c[None])[0]; n /= np.linalg.norm(n); n = n+V(0, -.35, -.10); n /= np.linalg.norm(n)
        R = frame(np.cross(V(0, 0, 1), n), np.cross(n, np.cross(V(0, 0, 1), n))); R[:, 2] = n
        cc = c+n*.018; s = 'L' if sx > 0 else 'R'
        cup = SUB(cyl(cc, .082, .034, .012, R), cyl(cc+n*.03, .064, .03, .004, R), k=.004)
        objs.append((f'GogCup_{s}', cup, cc, .008, 110, 'cuir')); objs.append((f'GogRim_{s}', tor(cc+n*.034, .071, .0145, R), cc, .006, 150, 'or'))
        objs.append((f'GogLens_{s}', ell(cc+n*.026, (.066, .066, .024), R), cc, .007, 60, 'verre'))
    return objs
for nme, f_, c_, h_, fc, m_ in gog(): add(build(nme, f_, c_-.13, c_+.13, h_, fc), m_, 'gear', 'goggles')
br = cap((.036, -.362, 1.428), (-.036, -.362, 1.428), .013)
add(build('GogBridge', br, (-.08, -.43, 1.38), (.08, -.30, 1.48), .005, 50), 'or', 'gear', 'goggles')
# sangle de lunettes autour du casque
sp = []
for a in np.linspace(-62, 242, 15): r = math.radians(a); sp.append((math.cos(r)*.36, .012+math.sin(r)*.38, 1.412-.02*math.sin(r)))
add(ribbon('GogStrap', helo, sp, .050, .010, 40), 'cuir', 'gear', 'goggles')
def buckle(name, f, c, w, h, t, up=(0, 0, 1), bone='pack', off=.012):
    c = project(f, np.array([c], float), 8, .2)[0]; n = grad(f, c[None])[0]; n /= np.linalg.norm(n); u = np.asarray(up, float); u = u-(u@n)*n; u /= np.linalg.norm(u); s = np.cross(u, n); R = np.stack([s, u, n], -1); c = c+n*off
    fr = SUB(box(c, (w, h, t), t*.8, R), box(c, (w*.62, h*.58, t*3), .003, R), k=.002); fr = U(fr, cap(c-R[:, 1]*h*.8, c+R[:, 1]*h*.8, t*.55), k=.002)
    e = max(w, h)*1.5; return add(build(name, fr, c-e, c+e, .0042, 110), 'or', 'gear', bone)
buckle('GogBuckle', helo, (0, .36, 1.392), .036, .032, .007, bone='goggles')
# jugulaire
for sx, s in ((1, 'L'), (-1, 'R')):
    add(ribbon(f'Chin_{s}', head, [(sx*.28, .0, 1.30), (sx*.27, -.02, 1.17), (sx*.235, -.06, 1.05), (sx*.13, -.10, .97)], .030, .007, 10), 'cuir', 'gear', 'head')
# sac
add(build('Pack', packm, PC-.30, PC+.30, .011, 260, sym=True), 'sac', 'gear', 'pack')
add(build('PackFlap', flap, PC-.30, PC+.30, .0075, 430, sym=True), 'sac', 'gear', 'pack')
add(build('PackPocket', pocket, PC+V(.13, -.12, -.18), PC+V(.30, .12, .06), .0065, 150), 'sac', 'gear', 'pack')
add(build('Canteen', canteen, PC+V(-.32, -.10, -.18), PC+V(-.14, .12, .06), .0065, 150), 'casque', 'gear', 'pack')
pf = U(packm, flap)
for sx, s in ((1, 'L'), (-1, 'R')):
    add(ribbon(f'PackStrap_{s}', OFF(packm, .016), [(sx*.098, .20, .885), (sx*.098, .33, .865), (sx*.098, .42, .76), (sx*.098, .42, .66), (sx*.098, .40, .585)], .034, .007, 14), 'cuir', 'gear', 'pack')
    buckle(f'PackBuckle_{s}', OFF(packm, .016), (sx*.098, .45, .650), .027, .024, .006)
    add(ribbon(f'Shoulder_{s}', torso, [(sx*.115, .15, .86), (sx*.150, .04, .89), (sx*.165, -.12, .84), (sx*.185, -.24, .72), (sx*.235, -.20, .59), (sx*.285, -.05, .52), (sx*.24, .16, .56)], .050, .013, 26, off=.004), 'sac', 'gear', 'chest')
# ecusson
def patch(name, f, c, w, h, nx=8, ny=5, off=.004):
    v = []; q = []; bd = .006
    for j in range(ny+1):
        for i in range(nx+1):
            x = -w/2+w*i/nx; z = -h/2+h*j/ny; v.append((c[0]+x, c[1], c[2]+z))
    P = project(f, np.array(v, float), 10, .2); N = grad(f, P); N /= _len(N)[:, None]
    n = len(P); v = np.concatenate([P+N*off, P-N*.004]); idx = lambda i, j: j*(nx+1)+i
    for j in range(ny):
        for i in range(nx): q.append((idx(i, j), idx(i, j+1), idx(i+1, j+1), idx(i+1, j)))
    bdv = [idx(i, 0) for i in range(nx)]+[idx(nx, j) for j in range(ny)]+[idx(i, ny) for i in range(nx, 0, -1)]+[idx(0, j) for j in range(ny, 0, -1)]
    for a in range(len(bdv)): b_ = bdv[(a+1) % len(bdv)]; q.append((bdv[a], b_, b_+n, bdv[a]+n))
    o = new_obj(name, v, q); only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); smooth(o); return o
from sdflib import _len
add(patch('Patch', OFF(packm, .017), (0, .5, .770), .158, .124), 'ecusson', 'gear', 'pack')
# echarpe
add(build('Scarf', scarf, (-.32, -.36, .82), (.32, .28, 1.08), .0085, 430), 'rouge', 'gear', 'neck')
add(build('ScarfKnot', knot, KN-.10, KN+.11, .0075, 90), 'rouge', 'gear', 'neck')
SCARF = {}
def tailstrip(name, p0, d, L, w0, w1, ph, thick=.012, nu=12, nw=4):
    v = []; q = []; d = V(*d)/np.linalg.norm(d); side = np.cross(d, V(0, 0, 1)); side /= np.linalg.norm(side); up = np.cross(side, d); cl = []
    for i in range(nu+1):
        t = i/nu; c = V(*p0)+d*L*t+up*(.022*math.sin(t*5+ph)*t)+side*(.012*math.sin(t*4+ph)*t); cl.append(c); w = w0+(w1-w0)*min(1, t*1.6)
        for top in (1, -1):
            for j in range(nw+1):
                s = -1+2*j/nw; ed = 1-.25*(abs(s)**6); v.append(c+side*s*w*.5+up*(top*thick*.5*ed+.010*math.cos(s*3.0+ph)*min(1, t*2)-(.018 if i == nu and j % 2 else 0)*0)+d*((.018 if j % 2 else -.004) if i == nu else 0))
    k = nw+1; idx = lambda i, top, j: i*2*k+(0 if top else k)+j
    for i in range(nu):
        for j in range(nw): q.append((idx(i, 1, j), idx(i+1, 1, j), idx(i+1, 1, j+1), idx(i, 1, j+1))); q.append((idx(i, 0, j), idx(i, 0, j+1), idx(i+1, 0, j+1), idx(i+1, 0, j)))
        for j in (0, nw): q.append((idx(i, 1, j), idx(i, 0, j), idx(i+1, 0, j), idx(i+1, 1, j)))
    for i in (0, nu):
        for j in range(nw): q.append((idx(i, 1, j), idx(i, 1, j+1), idx(i, 0, j+1), idx(i, 0, j)))
    o = new_obj(name, v, q); only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); smooth(o)
    SCARF[name] = [list(map(float, c)) for c in cl]; return o
add(tailstrip('ScarfTail_A', KN+V(.01, .02, -.005), (.34, .90, -.16), .58, .090, .150, 0.0), 'rouge', 'gear', 'scarfA')
add(tailstrip('ScarfTail_B', KN+V(.03, .005, -.02), (.62, .68, -.40), .46, .080, .125, 1.7), 'rouge', 'gear', 'scarfB')
import json; sc['scarf'] = json.dumps(SCARF)
tri = 0; rep = {}
for n, o in PARTS.items():
    t = sum(len(p.vertices)-2 for p in o.data.polygons); tri += t; rep[n] = t
print('TRIS', tri, rep); print('TIME', round(time.time()-T0, 1))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'brodiro_01_geometry.blend'))
