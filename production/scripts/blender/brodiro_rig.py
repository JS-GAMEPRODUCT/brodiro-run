"""Squelette, ponderation analytique, animations, export GLB."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brodiro_shapes import *
from sdflib import _len
import bpy, json, time
from mathutils import Matrix, Quaternion, Euler
from bpy_extras import anim_utils
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); S = bpy.context.scene; T0 = time.time()
PID = json.loads(S['PID']); INV = {v: k for k, v in PID.items()}
SLOT = {'Helmet': 'helmet', 'Star': 'helmet', 'Chin_L': 'helmet', 'Chin_R': 'helmet', 'Scarf': 'scarf', 'ScarfKnot': 'scarf', 'ScarfTail_A': 'scarf', 'ScarfTail_B': 'scarf'}
def slot(n): return SLOT.get(n) or ('goggles' if n.startswith('Gog') else 'pack')
WT = WS+WR@V(.17, 0, 0); WE = WS+WR@V(.42, 0, 0); mx = lambda p: (-p[0], p[1], p[2])
def sc_pts(o, d, L): d = V(*d)/np.linalg.norm(d); return [tuple(o+d*L*i/4) for i in range(5)]
SA = sc_pts(KN+V(.01, .02, -.005), (.34, .90, -.16), .58); SB = sc_pts(KN+V(.03, .005, -.02), (.62, .68, -.40), .46)
KZ, AZ = .185, .062
B = [('root', None, (0, 0, 0), (0, 0, .12)), ('hips', 'root', (0, .03, .40), (0, .03, .54)), ('belly', 'hips', (0, -.05, .48), (0, -.28, .46)), ('chest', 'hips', (0, 0, .62), (0, 0, .84)), ('neck', 'chest', (0, -.02, .88), (0, -.02, 1.0)), ('head', 'neck', (0, -.01, 1.02), (0, -.01, 1.30)),
     ('jaw', 'head', (0, -.21, 1.055), (0, -.50, 1.02)), ('helmet', 'head', (0, .01, 1.28), (0, .01, 1.52)), ('tail', 'hips', (0, .31, .445), (0, .52, .60)), ('pack', 'chest', (0, .16, .86), (0, .30, .62))]
for s, m in (('L', lambda p: tuple(p)), ('R', mx)):
    B += [(f'eye.{s}', 'head', m(EYE), m(EYE+V(0, -.1, 0))), (f'lid.{s}', 'head', m(EYE), m(EYE+V(0, 0, .1))), (f'brow.{s}', 'head', m((.112, -.33, 1.31)), m((.112, -.33, 1.36))), (f'wing.{s}', 'chest', m(WS), m(WT)), (f'wingtip.{s}', f'wing.{s}', m(WT), m(WE)),
          (f'thigh.{s}', 'hips', m((FX-.006, .02, .32)), m((FX-.003, .016, KZ))), (f'shin.{s}', f'thigh.{s}', m((FX-.003, .016, KZ)), m((FX, .012, AZ))), (f'foot.{s}', f'shin.{s}', m((FX, .012, AZ)), m((FX, -.10, .03))), (f'toe.{s}', f'foot.{s}', m((FX, -.10, .03)), m((FX, -.24, .025)))]
for n, P_ in (('scarfA', SA), ('scarfB', SB)):
    for i in range(4): B.append((f'{n}{i+1}', 'neck' if i == 0 else f'{n}{i}', P_[i], P_[i+1]))
arm = bpy.data.armatures.new('BrodiroRig'); rig = bpy.data.objects.new('BrodiroRig', arm); S.collection.objects.link(rig); only(rig); bpy.ops.object.mode_set(mode='EDIT')
for n, par, h, t in B:
    b = arm.edit_bones.new(n); b.head = h; b.tail = t; b.roll = 0
    if par: b.parent = arm.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def torso_w(P):
    z = P[:, 2]; W = {}; c = ss(.50, .76, z); nk = ss(.86, .94, z); be = .55*np.exp(-((P[:, 0]/.24)**2+((P[:, 1]+.26)/.20)**2+((z-.48)/.20)**2)); tl = .65*ss(.26, .40, P[:, 1])*ss(.68, .56, z)
    th = .55*ss(.33, .22, z)*np.exp(-((np.abs(P[:, 0])-FX)/.09)**2-((P[:, 1]-.02)/.11)**2); rest = (1-be)*(1-tl)*(1-th)
    W['belly'] = be*(1-th); W['tail'] = tl*(1-be)*(1-th); W['thigh.L'] = th*(P[:, 0] > 0); W['thigh.R'] = th*(P[:, 0] <= 0); W['hips'] = rest*(1-c); W['chest'] = rest*c*(1-nk); W['neck'] = rest*c*nk; return W
def strip_w(P, n, pts):
    a = V(*pts[0]); d = V(*pts[4])-a; L = np.linalg.norm(d); t = np.clip(((P-a)@d)/L/L, 0, 1)*4; W = {'neck': ss(.35, 0, t)}
    for i in range(4): W[f'{n}{i+1}'] = np.clip(1-np.abs(t-(i+.5)), 0, 1)
    W[f'{n}1'] = np.where(t < .5, 1-W['neck'], W[f'{n}1']); W[f'{n}4'] = np.where(t > 3.5, 1, W[f'{n}4']); return W
def weights(nm, P):
    one = np.ones(len(P)); s = nm[-1]
    if nm in ('Torso', 'Shoulder_L', 'Shoulder_R'): W = torso_w(P); return W
    if nm == 'Collar': k = ss(.86, .92, P[:, 2])*.5; return {'chest': 1-k, 'neck': k}
    if nm in ('Head', 'BillUpper', 'Chin_L', 'Chin_R'): return {'head': one}
    if nm in ('BillLower', 'Tongue'): return {'jaw': one}
    if nm.startswith('Wing_'): u = ((P*V(1 if s == 'L' else -1, 1, 1)-WS)@WR)[:, 0]; k = ss(.10, .24, u); return {f'wing.{s}': 1-k, f'wingtip.{s}': k}
    if nm in ('Tail', 'TailCurl'): return {'tail': one}
    if nm.startswith('Foot_'):
        z = P[:, 2]; a = ss(KZ+.05, KZ-.05, z); b = ss(AZ+.035, AZ-.012, z); c = ss(-.07, -.14, P[:, 1])*b; h = ss(.30, .36, z); return {'hips': h, f'thigh.{s}': (1-a)*(1-h), f'shin.{s}': a*(1-b), f'foot.{s}': a*b-c*a, f'toe.{s}': c*a}
    if nm.startswith('Eye_'): return {f'eye.{s}': one}
    if nm.startswith('Lid_'): return {f'lid.{s}': one}
    if nm.startswith('Brow_'): return {f'brow.{s}': one}
    if nm in ('Helmet', 'Star') or nm.startswith('Gog'): return {'helmet': one}
    if nm in ('Scarf', 'ScarfKnot'): return {'neck': one*.75, 'chest': one*.25}
    if nm == 'ScarfTail_A': return strip_w(P, 'scarfA', SA)
    if nm == 'ScarfTail_B': return strip_w(P, 'scarfB', SB)
    return {'pack': one}
def skin(o):
    only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.delete_loose(); bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data; pid = np.empty(len(me.polygons), int); me.attributes['part'].data.foreach_get('value', pid); vp = np.zeros(len(me.vertices), int)
    lt = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', lt); lv = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', lv); vp[lv] = np.repeat(pid, lt); co = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    for p in np.unique(vp[vp > 0]):
        idx = np.where(vp == p)[0]
        for bn, w in weights(INV[p], co[idx]).items():
            g = o.vertex_groups.get(bn) or o.vertex_groups.new(name=bn)
            for i, x in zip(idx.tolist(), w.tolist()):
                if x > .004: g.add([i], x, 'REPLACE')
    m = o.modifiers.new('rig', 'ARMATURE'); m.object = rig; o.parent = rig
body = S.objects['Brodiro_body']; gear = S.objects['Brodiro_gear']
only(gear); pid = np.empty(len(gear.data.polygons), int); gear.data.attributes['part'].data.foreach_get('value', pid); order = ['helmet', 'goggles', 'scarf', 'pack']; sl = np.array([order.index(slot(INV[p])) for p in pid])
objs = [body]
for i, n in enumerate(order):
    o = gear.copy(); o.data = gear.data.copy(); o.name = 'Brodiro_'+n; o.data.name = o.name; S.collection.objects.link(o); only(o)
    o.data.polygons.foreach_set('select', (sl != i)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); o.data.polygons.foreach_set('select', (sl != i)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); objs.append(o)
bpy.data.objects.remove(gear)
for o in objs: skin(o)
# ------------------------------------------------------------------ animation
FPS = 30; S.render.fps = FPS; REST = {b.name: b.matrix_local.to_3x3() for b in arm.bones}; HEAD = {b.name: b.head_local.copy() for b in arm.bones}; ORD = [b[0] for b in B]
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
sin, cos, pi = math.sin, math.cos, math.pi; tau = 2*pi
def sm(a, b, x): t = min(1, max(0, (x-a)/(b-a))); return t*t*(3-2*t)
def lerp(a, b, t): return a+(b-a)*t
def keys(t, *ks):
    """ks: (temps, valeur) interpolation douce"""
    if t <= ks[0][0]: return ks[0][1]
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if t <= b: return lerp(x, y, sm(a, b, t))
    return ks[-1][1]
class Pose:
    def __init__(s): s.r = {}; s.t = {}; s.s = {}; s.feet = {}
    def rot(s, b, x=0, y=0, z=0): a = s.r.get(b, (0, 0, 0)); s.r[b] = (a[0]+x, a[1]+y, a[2]+z); return s
    def mv(s, b, x=0, y=0, z=0): a = s.t.get(b, (0, 0, 0)); s.t[b] = (a[0]+x, a[1]+y, a[2]+z); return s
    def sq(s, b, k): s.s[b] = (1/math.sqrt(k), k, 1/math.sqrt(k)); return s     # ecrasement le long de l'os
    def wings(s, lift=0, swing=0, tip=0, twist=0, asym=0):
        for n, m in (('L', 1), ('R', -1)): s.rot(f'wing.{n}', swing+asym*m, -lift*m, twist*m); s.rot(f'wingtip.{n}', 0, -tip*m, 0)
        return s
    def face(s, lid=0, brow=0, frown=0, jaw=0, lx=0, ly=0):
        for n, m in (('L', 1), ('R', -1)): s.rot(f'lid.{n}', lid); s.mv(f'brow.{n}', 0, 0, brow); s.rot(f'brow.{n}', 0, frown*m); s.rot(f'eye.{n}', ly, 0, lx)
        s.rot('jaw', jaw); return s
    def leg(s, side, y, z, pitch=0, x=0, toe=0): s.feet[side] = (x, y, z, pitch, toe); return s   # cible du pied / repos, repere racine
def E3(e): return Euler([math.radians(a) for a in e], 'XYZ').to_matrix()
def solve(P):
    """-> dict os: (loc, quat, scale) locaux. IK 2 os planaire avec etirement cartoon."""
    out = {}; hR = E3(P.r.get('hips', (0, 0, 0))); rR = E3(P.r.get('root', (0, 0, 0))); hT = Vector(P.t.get('hips', (0, 0, 0)))
    for side, m in (('L', 1), ('R', -1)):
        th, sh, ft = f'thigh.{side}', f'shin.{side}', f'foot.{side}'
        if side in P.feet:
            x, y, z, pitch, toe = P.feet[side]; tgt = HEAD[ft]+Vector((x*m, y, z)); hp = HEAD['hips']; q = hR.inverted()@(tgt-hp-hT)+hp      # dans le repere des hanches
            A = HEAD[th]; d = q-A; l1 = (HEAD[sh]-HEAD[th]).length; l2 = (HEAD[ft]-HEAD[sh]).length; D = max(d.length, .05); k = max(1.0, D/((l1+l2)*.985)); L1, L2 = l1*k, l2*k; ca = max(-1, min(1, (L1*L1+D*D-L2*L2)/(2*L1*D))); a1 = math.acos(ca)
            ang = math.atan2(d.y, -d.z); lat = math.atan2(d.x-(HEAD[ft].x-HEAD[th].x), math.hypot(d.y, d.z)); t1 = ang-a1; kn = Vector((0, sin(t1)*L1, -cos(t1)*L1)); fo = Vector((0, sin(ang)*D, -cos(ang)*D)); v2 = fo-kn; t2 = math.atan2(v2.y, -v2.z)
            P.r[th] = (math.degrees(t1), -math.degrees(lat), 0); P.r[sh] = (math.degrees(t2-t1), 0, 0); hx = P.r.get('hips', (0, 0, 0)); P.r[ft] = (pitch-math.degrees(t2)-hx[0], 0, 0); P.r[f'toe.{side}'] = (toe, 0, 0)
            P.t[sh] = tuple((HEAD[sh]-HEAD[th])*(k-1)); P.t[ft] = tuple((HEAD[ft]-HEAD[sh])*(k-1))
    for b in ORD:
        R = REST[b]; q = (R.inverted()@E3(P.r.get(b, (0, 0, 0)))@R).to_quaternion(); l = R.inverted()@Vector(P.t.get(b, (0, 0, 0))); out[b] = (tuple(l), tuple(q), P.s.get(b, (1, 1, 1)))
    return out
CLIPS = {}
def clip(name, dur, fn, loop=False):
    n = max(2, round(dur*FPS)); fr = [solve(fn(i/n)) for i in range(n+1)]
    if loop: fr[-1] = fr[0]
    act = bpy.data.actions.new(name); act.use_fake_user = True
    if not rig.animation_data: rig.animation_data_create()
    rig.animation_data.action = act; sl_ = act.slots.new(id_type='OBJECT', name='rig') if not act.slots else act.slots[0]; rig.animation_data.action_slot = sl_; cb = anim_utils.action_ensure_channelbag_for_slot(act, sl_); X = list(range(1, n+2))
    for b in ORD:
        qs = [f[b][1] for f in fr]
        for i in range(1, len(qs)):
            if sum(a*c for a, c in zip(qs[i], qs[i-1])) < 0: qs[i] = tuple(-a for a in qs[i])
        for path, vals, k in (('location', [f[b][0] for f in fr], 3), ('rotation_quaternion', qs, 4), ('scale', [f[b][2] for f in fr], 3)):
            for c in range(k):
                v = [x[c] for x in vals]; de = (1.0 if path == 'scale' or (k == 4 and c == 0) else 0.0)
                if path != 'rotation_quaternion' and max(abs(x-de) for x in v) < 1e-5 and b not in ('root', 'hips'): continue
                fc = cb.fcurves.new(f'pose.bones["{b}"].{path}', index=c, group_name=b); fc.keyframe_points.add(len(X)); fc.keyframe_points.foreach_set('co', [w for p in zip(X, v) for w in p]); fc.keyframe_points.foreach_set('interpolation', [1]*len(X)); fc.update()
    CLIPS[name] = {'dur': n/FPS, 'loop': loop}
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'brodiro_clips.py'), encoding='utf-8').read())
rig.animation_data.action = bpy.data.actions['idle']; S.frame_start = 1; S.frame_end = 60
json.dump(CLIPS, open(os.path.join(ROOT, 'production', 'exports', 'clips.json'), 'w'), indent=1)
for m in list(bpy.data.materials):
    if m.users == 0: bpy.data.materials.remove(m)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'production', 'blender', 'brodiro_03_rigged.blend'))
only(rig)
for o in objs: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'production', 'exports', 'brodiro_raw.glb'), use_selection=True, export_format='GLB', export_animation_mode='ACTIONS', export_yup=True, export_skins=True, export_def_bones=False, export_optimize_animation_size=True, export_force_sampling=False, export_attributes=False, export_tangents=False, export_image_format='AUTO')
print('CLIPS', len(CLIPS), 'os', len(ORD), round(time.time()-T0, 1), 's', round(os.path.getsize(os.path.join(ROOT, 'production', 'exports', 'brodiro_raw.glb'))/1e6, 2), 'Mo')
