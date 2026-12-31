"""Petite bibliotheque de modelisation par champs de distance (SDF) pour Brodiro Run.
Chaque forme est une fonction f(P)->d, P=(N,3). Les surfaces sont extraites avec OpenVDB,
retopologisees avec QuadriFlow puis reprojetees exactement sur la forme."""
import bpy, math, numpy as np, openvdb
from mathutils import Vector

def V(*a): return np.array(a, dtype=np.float64)
def _len(a): return np.sqrt((a*a).sum(-1))

def rot(ax=0, ay=0, az=0):
    ax, ay, az = map(math.radians, (ax, ay, az))
    cx, sx, cy, sy, cz, sz = math.cos(ax), math.sin(ax), math.cos(ay), math.sin(ay), math.cos(az), math.sin(az)
    Rx = np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]); Ry = np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]); Rz = np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
    return Rz @ Ry @ Rx

def loc(P, c, R=None):
    q = P - np.asarray(c, float)
    return q if R is None else q @ R      # R^T applique a chaque point

def ell(c, r, R=None):
    r = np.asarray(r, float)
    def f(P):
        q = loc(P, c, R); k0 = _len(q/r); k1 = _len(q/(r*r)) + 1e-9
        return k0*(k0-1.0)/k1
    return f
def sph(c, r): return lambda P: _len(P-np.asarray(c, float)) - r
def cap(a, b, ra, rb=None):
    a = np.asarray(a, float); b = np.asarray(b, float); rb = ra if rb is None else rb
    ba = b-a; L = (ba*ba).sum()
    def f(P):
        t = np.clip(((P-a)@ba)/L, 0, 1)
        return _len(P-a-t[:, None]*ba) - (ra+(rb-ra)*t)
    return f
def box(c, s, r=.02, R=None):
    s = np.asarray(s, float)
    def f(P):
        q = np.abs(loc(P, c, R)) - (s-r)
        return _len(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
    return f
def tor(c, R0, r, R=None, sx=1.0, sy=1.0):
    def f(P):
        q = loc(P, c, R); d = np.sqrt((q[:, 0]/sx)**2+(q[:, 1]/sy)**2) - R0
        return np.sqrt(d*d+q[:, 2]**2) - r
    return f
def cyl(c, rad, h, r=.01, R=None):
    def f(P):
        q = loc(P, c, R); dx = np.sqrt(q[:, 0]**2+q[:, 1]**2)-(rad-r); dz = np.abs(q[:, 2])-(h-r)
        return np.minimum(np.maximum(dx, dz), 0)+np.sqrt(np.maximum(dx, 0)**2+np.maximum(dz, 0)**2)-r
    return f
def plane(c, n):
    n = np.asarray(n, float); n = n/np.linalg.norm(n); c = np.asarray(c, float)
    return lambda P: (P-c)@n
def U(*fs, k=0.0):
    def f(P):
        d = fs[0](P)
        for g in fs[1:]:
            e = g(P)
            if k > 0:
                h = np.maximum(k-np.abs(d-e), 0)/k; d = np.minimum(d, e)-h*h*k*.25
            else: d = np.minimum(d, e)
        return d
    return f
def SUB(a, b, k=0.0):
    def f(P):
        d, e = a(P), -b(P)
        if k > 0:
            h = np.maximum(k-np.abs(d-e), 0)/k; return np.maximum(d, e)+h*h*k*.25
        return np.maximum(d, e)
    return f
def INT(a, b, k=0.0): return SUB(a, lambda P: -b(P), k)
def OFF(a, o): return lambda P: a(P)-o
def SHELL(a, t): return lambda P: np.abs(a(P))-t
def MIRX(a):
    def f(P):
        Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); return a(Q)
    return f

def grad(f, P, e=1e-4):
    g = np.empty_like(P)
    for i in range(3):
        d = np.zeros(3); d[i] = e; g[:, i] = (f(P+d)-f(P-d))/(2*e)
    return g
def project(f, P, it=4, lim=.02):
    P = P.copy()
    for _ in range(it):
        d = f(P); g = grad(f, P); s = (d/np.maximum((g*g).sum(-1), .05))[:, None]*g
        n = _len(s)[:, None]; P -= s*np.minimum(1, lim/np.maximum(n, 1e-9))
    return P

def new_obj(name, v, faces, col=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], [tuple(map(int, q)) for q in faces]); me.update()
    ob = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(ob)
    return ob
def only(ob):
    bpy.context.view_layer.update()
    for o in bpy.context.view_layer.objects:
        if o: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
def smooth(ob):
    ob.data.polygons.foreach_set("use_smooth", [True]*len(ob.data.polygons)); ob.data.update()

def build(name, f, lo, hi, h, faces=None, sym=False, reproject=True, col=None, relax=0):
    """SDF -> maillage quad propre."""
    lo = np.asarray(lo, float); hi = np.asarray(hi, float)
    n = np.ceil((hi-lo)/h).astype(int)+1
    ax = [lo[i]+np.arange(n[i])*h for i in range(3)]
    X, Y, Z = np.meshgrid(*ax, indexing='ij'); P = np.stack([X.ravel(), Y.ravel(), Z.ravel()], -1)
    d = np.empty(len(P)); step = 400000
    for i in range(0, len(P), step): d[i:i+step] = f(P[i:i+step])
    d = np.clip(d, -4*h, 4*h).reshape(n).astype(np.float32)
    g = openvdb.FloatGrid(float(4*h)); g.copyFromArray(d)
    v, q = g.convertToQuads(isovalue=0.0); v = v.astype(np.float64)*h+lo
    ob = new_obj(name, v, q[:, ::-1] if False else q, col)
    # orientation vers l'exterieur
    me = ob.data; pc = np.empty(len(me.polygons)*3); pn = pc.copy()
    me.polygons.foreach_get("center", pc); me.polygons.foreach_get("normal", pn); pc = pc.reshape(-1, 3); pn = pn.reshape(-1, 3)
    if ((grad(f, pc)*pn).sum(-1)).mean() < 0: me.flip_normals()
    if faces:
        only(ob)
        try: r = bpy.ops.object.quadriflow_remesh(target_faces=faces, mode='FACES', use_mesh_symmetry=sym, use_preserve_sharp=False, seed=1)
        except RuntimeError as e: r = {'ERR'}; print("QF", name, e)
        if 'FINISHED' not in r or len(ob.data.polygons) > faces*2.5:
            m = ob.modifiers.new("d", 'DECIMATE'); m.ratio = min(1, faces*2/max(1, len(ob.data.polygons)*2)); bpy.ops.object.modifier_apply(modifier="d")
    if reproject:
        me = ob.data; v = np.empty(len(me.vertices)*3); me.vertices.foreach_get("co", v); v = project(f, v.reshape(-1, 3), lim=h*2)
        me.vertices.foreach_set("co", v.ravel()); me.update()
    smooth(ob); return ob

def ribbon(name, f, pts, width, thick, seg=24, up=None, off=0.0, closed=False, col=None, cross=6, widthf=None):
    """Sangle posee sur la surface f, suivant la polyligne pts (projetee)."""
    pts = [np.asarray(p, float) for p in pts]
    if closed: pts = pts+[pts[0]]
    P = np.array(pts); L = np.r_[0, np.cumsum(_len(np.diff(P, axis=0)))]; t = np.linspace(0, L[-1], seg+1)
    # lissage Catmull-Rom
    def cr(tt):
        out = []
        for x in tt:
            i = min(max(np.searchsorted(L, x)-1, 0), len(P)-2); u = (x-L[i])/(L[i+1]-L[i])
            p1, p2 = P[i], P[i+1]
            p0 = P[i-1] if i > 0 else (P[-2] if closed else 2*p1-p2); p3 = P[i+2] if i+2 < len(P) else (P[1] if closed else 2*p2-p1)
            out.append(.5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u**3))
        return np.array(out)
    C = cr(t)
    if closed: C = C[:-1]
    if f is not None: C = project(f, C, 8, .2); N = grad(f, C); N /= _len(N)[:, None]
    else: N = np.tile(np.asarray(up, float), (len(C), 1))
    T = np.roll(C, -1, 0)-np.roll(C, 1, 0)
    if not closed: T[0] = C[1]-C[0]; T[-1] = C[-1]-C[-2]
    T /= _len(T)[:, None]; B = np.cross(T, N); B /= _len(B)[:, None]; N = np.cross(B, T)
    v = []; q = []; m = len(C); luv = []; S_ = np.r_[0, np.cumsum(_len(np.diff(C, axis=0)))]
    prof = [(-1, -.6), (-.96, .5), (-.8, 1), (.8, 1), (.96, .5), (1, -.6)]
    for i in range(m):
        w = width*(widthf(i/(m-1)) if widthf else 1)
        for (a, b) in prof: v.append(C[i]+B[i]*a*w*.5+N[i]*(off+b*thick)); luv += [S_[i], a, 1.0]
    k = len(prof)
    for i in range(m if closed else m-1):
        j = (i+1) % m
        for a in range(k): b = (a+1) % k; q.append((i*k+a, i*k+b, j*k+b, j*k+a))
    if not closed: q.append(tuple(range(k))[::-1]); q.append(tuple((m-1)*k+a for a in range(k)))
    ob = new_obj(name, v, q, col); only(ob)
    at = ob.data.attributes.new('luv', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', luv)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    smooth(ob); return ob
