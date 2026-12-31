"""UV + peinture procedurale par position. Produit body/gear : color, normal, orm."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brodiro_shapes import *
from sdflib import _len
import bpy, time
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); TEX = os.path.join(ROOT, 'production', 'textures')
S = bpy.context.scene; T0 = time.time(); RES = 1024
SLOT = {'Helmet': 'helmet', 'Star': 'helmet', 'Chin_L': 'helmet', 'Chin_R': 'helmet', 'Scarf': 'scarf', 'ScarfKnot': 'scarf', 'ScarfTail_A': 'scarf', 'ScarfTail_B': 'scarf'}
def slot(n): return SLOT.get(n) or ('goggles' if n.startswith('Gog') else 'pack')
names = [o.name for o in S.objects if o.type == 'MESH']; PID = {n: i+1 for i, n in enumerate(sorted(names))}; INV = {v: k for k, v in PID.items()}
SCALE = {'Eye_L': 1.7, 'Eye_R': 1.7, 'BillUpper': 1.25, 'Patch': 2.7, 'Head': .95, 'Tongue': .6, 'Torso': .85, 'Pack': .6, 'Helmet': 1.0, 'Star': 1.3, 'Canteen': .8, 'Collar': .8, 'Foot_L': .8, 'Foot_R': .8}
GRP = {g: [n for n in names if S.objects[n]['group'] == g] for g in ('body', 'gear')}
def join(group):
    obs = [S.objects[n] for n in GRP[group]]
    for o in obs:
        me = o.data; a = me.attributes.new('part', 'INT', 'FACE'); a.data.foreach_set('value', [PID[o.name]]*len(me.polygons))
        if 'luv' not in me.attributes: me.attributes.new('luv', 'FLOAT_VECTOR', 'POINT')
        if 'bone' in o: pass
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
        me.uv_layers.new(name='UVMap'); a = me.attributes.new('sharpf', 'BOOLEAN', 'FACE')
    only(obs[0])
    for o in obs: o.select_set(True)
    bpy.ops.object.join(); o = bpy.context.object; o.name = 'Brodiro_'+group; o.data.name = o.name
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.002, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data; pid = np.empty(len(me.polygons), int); me.attributes['part'].data.foreach_get('value', pid); tot = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', tot); lp = np.repeat(pid, tot)
    uv = np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    for n, s in SCALE.items():
        if n in PID: uv[lp == PID[n]] *= s
    me.uv_layers[0].data.foreach_set('uv', uv.ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.005, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    return o
OB = {g: join(g) for g in ('body', 'gear')}
# --------------------------------------------------------------- bakes
S.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
for d in pr.devices: d.use = d.type == 'OPTIX'
S.cycles.device = 'GPU'; S.render.bake.margin = 0
if not S.world: S.world = bpy.data.worlds.new('w')
S.world.light_settings.distance = .22
bm = bpy.data.materials.new('bake'); nt = bm.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(em.outputs[0], out.inputs[0]); tex = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active = tex
geo = nt.nodes.new('ShaderNodeNewGeometry'); at = nt.nodes.new('ShaderNodeAttribute'); vm = nt.nodes.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY_ADD'; nt.links.new(vm.outputs[0], em.inputs[0])
def bake(o, kind):
    im = bpy.data.images.new(kind, RES, RES, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0); tex.image = im; o.data.materials.clear(); o.data.materials.append(bm); only(o)
    for l in list(vm.inputs[0].links): nt.links.remove(l)
    src, mul, add_ = {'pos': (geo.outputs['Position'], .25, .5), 'nrm': (geo.outputs['Normal'], .5, .5), 'part': (at.outputs['Fac'], .01, 0), 'luv': (at.outputs['Vector'], .25, .5), 'ao': (geo.outputs['Position'], 1, 0)}[kind]
    at.attribute_name = 'part' if kind == 'part' else 'luv'; nt.links.new(src, vm.inputs[0]); vm.inputs[1].default_value = (mul,)*3; vm.inputs[2].default_value = (add_,)*3
    S.cycles.samples = 64 if kind == 'ao' else 1
    bpy.ops.object.bake(type='AO' if kind == 'ao' else 'EMIT', use_clear=False)
    a = np.empty(RES*RES*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(RES, RES, 4); return a if kind == 'ao' else np.dstack([(a[..., :3]-add_)/mul, a[..., 3]])
# --------------------------------------------------------------- outils peinture
def C(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)])/255.
def hash3(I):
    n = (I[..., 0].astype(np.int64)*374761393+I[..., 1].astype(np.int64)*668265263+I[..., 2].astype(np.int64)*2147483647) & 0xffffffff
    n = ((n ^ (n >> 13))*1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff)/65535.
def noise(P):
    I = np.floor(P); F = P-I; F = F*F*(3-2*F); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (F[:, 0] if dx else 1-F[:, 0])*(F[:, 1] if dy else 1-F[:, 1])*(F[:, 2] if dz else 1-F[:, 2]); r = r+w*hash3(I+np.array([dx, dy, dz]))
    return r
def fbm(P, o=3): return sum(noise(P*2**i+i*17.3)*.5**i for i in range(o))/sum(.5**i for i in range(o))
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def mix(a, b, t): t = np.asarray(t)[..., None] if np.ndim(t) else t; return a*(1-t)+b*t
def scales(th, z, R, rowH, fw, over=.75):
    """plumes en ecailles : renvoie (t: 0 base ->1 pointe, bord, alea, a lateral)"""
    n = len(z); res = [np.zeros(n) for _ in range(4)]; done = np.zeros(n, bool); r0 = np.floor(z/rowH)
    for dr in (1, 0):                      # la rangee du dessus recouvre
        r = r0+dr; zc = (r+1)*rowH; N = np.maximum(6, np.round(2*np.pi*np.maximum(R, .03)/fw)); u = (th/(2*np.pi)+.5)*N+.5*(r % 2); cu = np.floor(u); a = (u-cu-.5)*2
        rnd = hash3(np.stack([cu % N, r+500, N*0+3], -1)); L = rowH*(1+over*(1-np.abs(a)**1.9)*(.85+.3*rnd)); t = (zc-z)/L; ins = (t <= 1) & ~done
        for k, v in enumerate((t, (1-t)*L, rnd, a)): res[k][ins] = v[ins]
        done |= ins
    return res
def paint_body(P, N, part, luv, ao):
    n = len(P); col = np.zeros((n, 3)); H = np.zeros(n); ro = np.full(n, .72); me = np.zeros(n)
    def sel(*ns): return np.isin(part, [PID[x] for x in ns])
    grain = lambda p, s, q: noise(np.stack([np.arctan2(p[:, 0], -p[:, 1])*s, p[:, 2]*q, p[:, 1]*s*.2], -1))
    m = sel('Torso'); p = P[m]; th = np.arctan2(p[:, 0], -(p[:, 1]-.05)); R = np.hypot(p[:, 0], p[:, 1]-.05); t, e, rnd, a = scales(th, p[:, 2], R, .056, .070)
    fib = noise(np.stack([th*R*260+a*3, p[:, 2]*30, th*0], -1)); base = mix(C('#7d4326'), C('#96562f'), ss(.45, .85, p[:, 2]+.25*np.cos(th)*.4)); base = mix(base, C('#5f3220'), ss(.40, .22, p[:, 2])*.55)
    bd = p[:, 1]*1.0-.75*(p[:, 2]-.5)+.03*np.sin(th*19)+.022*np.sin(th*7+p[:, 2]*40)     # flancs arriere beige
    cream = mix(C('#b98a5e'), C('#d3a878'), rnd); base = mix(base, cream, ss(.10, .22, bd+.05*(rnd-.5))*ss(.62, .50, p[:, 2])*.85); base = mix(base, C('#ecd9b6'), ss(.30, .22, p[:, 2]+.02*np.sin(th*17))*.55)
    base = mix(base, C('#4a2b1e'), ss(.33, .40, p[:, 1])*.6)
    c = base*(.86+.20*rnd[:, None]); c = c*(1-.30*ss(.35, 0, t)[:, None]); c = mix(c, np.minimum(c*1.28+.03, 1), ss(.012, .004, e)*ss(1.0, .5, np.abs(a))*.75); c = c*(.93+.14*fib[:, None])
    H[m] = .0040*t**1.5+.0008*fib; nk = ss(.885, .905, p[:, 2]); col[m] = mix(c, C('#20262c'), nk)
    m = sel('Head'); p = P[m]; th = np.arctan2(p[:, 0], -p[:, 1]); f1 = grain(p, 70, 16); f2 = grain(p+3, 30, 9); sh = ss(.10, .75, fbm(p*5)); c = mix(C('#1c2126'), C('#2a3138'), f1)
    side = ss(.35, .95, np.abs(np.sin(th)))*ss(1.24, 1.08, p[:, 2]); c = mix(c, C('#1f5a4c'), side*sh*.70); c = mix(c, C('#2c3a5e'), ss(1.14, 1.32, p[:, 2])*.40*sh); c = mix(c, C('#2c5f58'), ss(-.2, 1, np.cos(th+math.pi))*ss(1.26, 1.05, p[:, 2])*(.35+.5*f2))
    d = np.minimum(_len(p-EYE), _len(p-EYE*V(-1, 1, 1))); c = mix(c, C('#0d1013'), ss(ER*1.22, ER*1.0, d)*.7); col[m] = c*(.90+.2*f1[:, None]); H[m] = .0022*f1+.0012*f2; ro[m] = .50
    m = sel('BillUpper', 'BillLower'); p = P[m]; up = N[m][:, 2]; tt = (BY0-p[:, 1])/BL; c = mix(C('#ffc21f'), C('#ffd84a'), ss(.0, .8, up)); c = mix(c, C('#f59a16'), ss(.30, -.05, tt)*.55); c = mix(c, C('#f0960f'), ss(.2, -.5, up)*.5)
    c = c*(.96+.08*fbm(p*22)[:, None]); isU = part[m] == PID['BillUpper']; inner = isU & (up < -.55) & (np.abs(p[:, 0]) < bw(np.clip(tt, 0, 1))*.80) & (tt < .93); c[inner] = C('#8d2f30')
    il = ~isU & (up > .5) & (np.abs(p[:, 0]) < bw(np.clip(tt, 0, 1))*.74) & (tt < .84); c[il] = C('#b8474a')
    c = mix(c, C('#2b2224'), isU*ss(1.12, .90, _len((p-V(0, -.628, 1.066))/V(.066, .060, .060)))*ss(-.6, -.2, up)); d = np.minimum(_len((p-V(.047, -.368, 1.108))/V(.013, .025, .03)), _len((p-V(-.047, -.368, 1.108))/V(.013, .025, .03))); c = mix(c, C('#5b3208'), isU*ss(1.25, .85, d)); col[m] = c; ro[m] = .34; H[m] = .0006*fbm(p*30)
    m = sel('Tongue'); col[m] = mix(C('#d9575f'), C('#f08a8c'), ss(0, 1, N[m][:, 2])); ro[m] = .4
    for s, nm in ((1, 'Wing_L'), (-1, 'Wing_R')):
        m = sel(nm); p = P[m]*V(s, 1, 1); q = (p-WS)@WR; q[:, 2] += .9*np.maximum(q[:, 0]-.05, 0)**2+1.2*q[:, 1]**2
        def fe(u0, w0, n0, ang, L, W, T):
            an = math.radians(ang); Rm = np.array([[math.cos(an), -math.sin(an), 0], [math.sin(an), math.cos(an), 0], [0, 0, 1]]); c = np.array([u0, w0, n0])+Rm@np.array([L*.5, 0, 0]); l = (q-c)@Rm; return ell(c, (L*.5, W, T), Rm)(q), l[:, 0]/L+.5, l[:, 1]/W
        F = [fe(.10, -.045+.030*i, -.006-.005*i, -10+13*i, .33-.022*i, .046, .017) for i in range(5)]+[fe(.07, -.05+.034*i, .014-.004*i, -8+12*i, .215-.012*i, .045, .017) for i in range(4)]+[fe(.02, -.05+.04*i, .030-.004*i, -8+10*i, .150, .045, .020) for i in range(3)]
        D = np.stack([f[0] for f in F]); k = D.argmin(0); u = np.stack([f[1] for f in F])[k, np.arange(len(k))]; w = np.stack([f[2] for f in F])[k, np.arange(len(k))]; D2 = np.sort(D, 0); gap = D2[1]-D2[0]; arm = ell((.085, .005, 0), (.15, .108, .052))(q); isarm = arm < D2[0]-.001
        cc = np.array([C('#a98563')*(1-.03*i) for i in range(5)]+[C('#c9ab86')*(1-.03*i) for i in range(4)]+[C('#8a5937')]*3)[k]; ti = np.array([C('#6d4c36')]*5+[C('#e6d2b0')]*4+[C('#b88257')]*3)[k]
        c = mix(cc, ti, ss(.62, 1.0, u)*.8); barb = noise(np.stack([(u*34+np.abs(w)*9), np.sign(w)*3+k, w*2], -1)); c = c*(.90+.18*barb[:, None]); c = c*(1-.42*ss(.0045, 0, gap)[:, None]); c = mix(c, c*.68, ss(.10, .03, np.abs(w))*.8*(k < 9)); H[m] = .0016*barb+.003*ss(0, .006, gap)
        t, e, rnd, a = scales(q[:, 1]*9, -q[:, 0]+.5, np.full(len(q), 1/(9.)), .042, .05); ca = mix(C('#5d3a26'), C('#86573a'), rnd)*(1-.3*ss(.4, 0, t)[:, None]); ca = mix(ca, C('#a97850'), ss(.009, .003, e)*.7); c[isarm] = ca[isarm]; h = H[m]; h[isarm] = .0035*t[isarm]; H[m] = h; inn = q[:, 2] < -.035; c[inn] *= .8; col[m] = c
    m = sel('Tail'); p = P[m]; F = []
    for c_, r_, R_ in TFE: l = (p-c_)@R_; F.append((ell(c_, r_, R_)(p), l[:, 1]/r_[1], l[:, 0]/r_[0]))
    D = np.stack([f[0] for f in F]); k = D.argmin(0); u = np.stack([f[1] for f in F])[k, np.arange(len(k))]; w = np.stack([f[2] for f in F])[k, np.arange(len(k))]; D2 = np.sort(D, 0); gap = D2[1]-D2[0]
    cc = np.array([C('#efe2c8'), C('#d8bf98'), C('#34353c'), C('#d8bf98'), C('#efe2c8')])[k]; c = mix(cc, cc*.62, ss(.1, -.7, u)*.7); barb = noise(np.stack([(u*20+np.abs(w)*7), np.sign(w)*3+k, w*2], -1)); c = c*(.90+.16*barb[:, None])*(1-.45*ss(.006, 0, gap)[:, None]); c = mix(c, c*.7, ss(.10, .03, np.abs(w))*.8); col[m] = c; H[m] = .002*barb+.003*ss(0, .006, gap)
    m = sel('TailCurl'); col[m] = mix(C('#1d2126'), C('#2f4a4c'), fbm(P[m]*20)); ro[m] = .45
    m = sel('Foot_L', 'Foot_R'); p = P[m]*V(1, 1, 1); q = np.abs(p[:, 0])-FX; c = mix(C('#f07a12'), C('#ff9a2b'), ss(.0, .06, N[m][:, 2]*.06+p[:, 2]*.2)); an = np.degrees(np.arctan2(q, -(p[:, 1]-.012))); rr = np.hypot(q, p[:, 1]-.012); web = ss(4, 12, np.minimum(np.abs(np.abs(an)-32), np.abs(an)))*ss(.06, .10, rr)*(p[:, 2] < .06); c = mix(c, C('#e2620c'), web*.7)
    rg = .5+.5*np.sin(p[:, 2]*230+np.sin(q*60)); lg = p[:, 2] > .075; c = c*(1-.10*(rg*lg)[:, None]); c = mix(c, C('#7c3a10'), ss(.236, .262, rr)*(p[:, 1] < -.1)*.8); col[m] = c; H[m] = .0012*rg*lg+.0012*(1-web); ro[m] = .45
    m = sel('Collar'); p = P[m]; th = np.arctan2(p[:, 0], -(p[:, 1]+.045)); f1 = noise(np.stack([th*42, p[:, 2]*26, th*0], -1)); c = mix(C('#d9d3c6'), C('#fffdf6'), ss(.25, .8, f1)); col[m] = c; H[m] = .003*f1; ro[m] = .8
    m = sel('Eye_L', 'Eye_R'); p = P[m].copy(); sx = np.sign(p[:, 0]); p[:, 0] = np.abs(p[:, 0]); d = (p-EYE)/ER; d /= _len(d)[:, None]
    g = V(-.10, -1, .02); g /= np.linalg.norm(g); an = np.degrees(np.arccos(np.clip(d@g, -1, 1))); c = mix(C('#ffffff'), C('#cfd8e2'), ss(45, 80, an)); ir = mix(C('#c47a2c'), C('#5e3010'), ss(20, 37, an)); up_ = d[:, 2]; ir = mix(ir, C('#e9a44c'), ss(.05, -.45, up_)*ss(37, 25, an)*.8); c = mix(c, ir, ss(39, 37, an)); c = mix(c, C('#2a1509'), ss(33, 37, an)*ss(39.5, 38, an)*.8); c = mix(c, C('#0a0a0c'), ss(26.5, 24.5, an))
    for hv, r0 in ((V(-.36, -1, .34), 9.5), (V(.20, -1, -.28), 4.5)):
        hvv = np.stack([hv[0]*sx, np.full(len(sx), hv[1]), np.full(len(sx), hv[2])], -1); hvv /= _len(hvv)[:, None]; dd = d.copy(); a2 = np.degrees(np.arccos(np.clip((dd*hvv).sum(-1), -1, 1))); c = mix(c, C('#ffffff'), ss(r0+1, r0-1, a2))
    col[m] = c; ro[m] = .06
    m = sel('Lid_L', 'Lid_R'); p = P[m].copy(); p[:, 0] = np.abs(p[:, 0]); col[m] = mix(C('#2c353d'), C('#1f2a2e'), ss(.0, .06, p[:, 2]-EYE[2])); ro[m] = .5
    m = sel('Brow_L', 'Brow_R'); p = P[m]; f1 = noise(np.stack([p[:, 0]*160, p[:, 2]*50, p[:, 0]*0], -1)); col[m] = mix(C('#3b4754'), C('#5c6c7c'), f1); H[m] = .003*f1
    k = np.ones(n)*.62; k[sel('Eye_L', 'Eye_R')] = .45; k[sel('Collar')] = .55; aa = np.clip(ao, 0, 1); sh = mix(np.ones((n, 3)), mix(C('#4a2f3a'), np.ones(3), aa), k); return col*sh, H, ro, me
def load(fn):
    im = bpy.data.images.load(os.path.join(TEX, fn)); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)
def samp(im, u, v):
    h, w = im.shape[:2]; x = np.clip(u, 0, 1)*(w-1); y = np.clip(v, 0, 1)*(h-1); x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); x1 = np.minimum(x0+1, w-1); y1 = np.minimum(y0+1, h-1); fx = (x-x0)[:, None]; fy = (y-y0)[:, None]
    return (im[y0, x0]*(1-fx)+im[y0, x1]*fx)*(1-fy)+(im[y1, x0]*(1-fx)+im[y1, x1]*fx)*fy
def box_down(im, k):
    h, w = im.shape[0]//k*k, im.shape[1]//k*k; return im[:h, :w].reshape(h//k, k, w//k, k, 4).mean((1, 3))
def paint_gear(P, N, part, luv, ao):
    n = len(P); col = np.zeros((n, 3)); H = np.zeros(n); ro = np.full(n, .7); me = np.zeros(n)
    def sel(*ns): return np.isin(part, [PID[x] for x in ns])
    pat = box_down(load('patch.png'), 3); st = box_down(load('stencil.png'), 3)
    m = sel('Helmet'); p = P[m]; h = hcut(p); f = fbm(p*7); f2 = fbm(p*34, 2); c = mix(C('#5d6c34'), C('#7d8f45'), ss(.25, .8, f*.6+ss(0, .3, h)*.4)); c = c*(.94+.12*f2[:, None]); c = mix(c, C('#46532a'), ss(.10, .02, h)*.35); inn = (helo(p)+.004-.034*np.clip((.085-h)/.085, 0, 1.3)**2) < -.010; c[inn & (h > .012)] = C('#39351f')
    wear = ss(.70, .78, fbm(p*30+4, 3)); edge = ss(.022, .010, np.abs(h-.004))+ss(.012, .004, np.abs(h-.055)); c = mix(c, C('#c3c69a'), np.clip(edge, 0, 1)*wear*.75); sc_ = ss(.90, .94, noise(np.stack([p[:, 0]*90+p[:, 2]*40, p[:, 2]*14, p[:, 1]*14], -1))); c = mix(c, C('#a9b36c'), sc_*.22)
    # pochoirs : 5LE a l'arriere (au-dessus de la sangle), etoile blanche sur le dessus arriere
    az = np.arctan2(p[:, 0], p[:, 1]-HC[1]); s_ = az*.25; zz = (p[:, 2]-1.442)/.092; b = p[:, 1] > .05; u = .5-(-s_)/.185; txt = samp(st, 1-u, zz)[:, 3]*(np.abs(u-.5) < .5)*(np.abs(zz-.5) < .5)*b; txt *= .55+.45*ss(.30, .42, fbm(p*30+9, 2)); c = mix(c, C('#f3eed6'), txt*.92)
    col[m] = c; H[m] = .0010*f2-.0012*sc_; ro[m] = .52-.10*wear
    m = sel('Star', 'GogBridge', 'GogBuckle', 'PackBuckle_L', 'PackBuckle_R', 'GogRim_L', 'GogRim_R'); p = P[m]; f = fbm(p*30, 2); col[m] = mix(C('#f2a922'), C('#ffd55e'), ss(.2, .8, f*.5+.5*ss(-.3, .8, N[m][:, 2]))); ro[m] = .28+.12*f; me[m] = .85
    m = sel('GogCup_L', 'GogCup_R', 'GogStrap', 'Chin_L', 'Chin_R', 'PackStrap_L', 'PackStrap_R'); p = P[m]; f = fbm(p*24, 3); c = mix(C('#5a3018'), C('#8f5429'), f); lu = luv[m]; rb = lu[:, 2] > .5; ed = ss(.60, .66, np.abs(lu[:, 1]))*ss(.80, .74, np.abs(lu[:, 1]))*rb; da = ss(.30, .40, np.abs(((lu[:, 0]/.017) % 1)-.5)*2*.5+.18); c = mix(c, C('#e8c07a'), ed*da*.95); c = mix(c, c*.6, ss(.86, .97, np.abs(lu[:, 1]))*rb*.6); col[m] = c; H[m] = .001*f+.0016*ed*da; ro[m] = .58
    m = sel('GogLens_L', 'GogLens_R'); p = P[m].copy(); s = np.sign(p[:, 0]); x = np.abs(p[:, 0])-.115; z = p[:, 2]-1.43; g = ss(-.07, .07, z+.3*x); c = mix(C('#123a66'), C('#3f9fd8'), g); st_ = x*s*.8+z; c = mix(c, C('#cdeefc'), ss(.020, .016, np.abs(st_-.022))*.75); c = mix(c, C('#cdeefc'), ss(.007, .004, np.abs(st_+.012))*.6); col[m] = c; ro[m] = .08; me[m] = .25
    canv = lambda p: .5+.25*np.sin((p[:, 0]+p[:, 1])*900)+.25*np.sin(p[:, 2]*900)
    m = sel('Pack', 'PackFlap', 'PackPocket', 'Shoulder_L', 'Shoulder_R'); p = P[m]; q = p-PC; f = fbm(p*11); wv = canv(p); c = mix(C('#6b7336'), C('#8d9650'), f); isf = part[m] == PID['PackFlap']; c[isf] = mix(C('#757e3c'), C('#98a259'), f[isf]); c = c*(.95+.08*wv[:, None]); H[m] = .0006*wv
    e = -.010-.052*(1-np.clip(np.abs(q[:, 0])/.19, 0, 1)**2.5); de = q[:, 2]-e; da = (((q[:, 0]/.019) % 1) > .38); sti = isf*ss(.006, .0035, np.abs(de-.026))*da*(q[:, 1] > .02); c = mix(c, C('#e9dfae'), sti*.95); c = mix(c, C('#4d5527'), isf*ss(.012, .002, de)*.6)
    ispk = part[m] == PID['PackPocket']; dk = np.abs(p[:, 2]-(PC[2]-.040)); c = mix(c, C('#e9dfae'), ispk*ss(.005, .003, dk)*((((p[:, 1]+p[:, 0])/.018) % 1) > .4)*.9)
    rs = (part[m] == PID['Shoulder_L']) | (part[m] == PID['Shoulder_R']); lu = luv[m]; ed = ss(.62, .67, np.abs(lu[:, 1]))*ss(.80, .75, np.abs(lu[:, 1]))*rs*(((lu[:, 0]/.020) % 1) > .4); c = mix(c, C('#e9dfae'), ed*.9); wr = ss(.66, .76, fbm(p*20+2)); c = mix(c, C('#aeb572'), wr*.25); col[m] = c; ro[m] = .85; h_ = H[m]; h_ += .0015*sti+.0015*ed; H[m] = h_
    m = sel('Canteen'); p = P[m]; f = fbm(p*14); c = mix(C('#4c5a2c'), C('#6f8040'), f); q = p-PC; c = mix(c, C('#c9a24a'), ss(.0, .008, q[:, 2]-.002)); c = mix(c, C('#7a4522'), ss(.012, .009, np.abs(q[:, 1]-.015))*(q[:, 2] < .0)); col[m] = c; ro[m] = .5
    m = sel('Patch'); p = P[m]; u = 1-((p[:, 0]+.079)/.158); v = (p[:, 2]-.770+.062)/.124; col[m] = samp(pat, 1-u if False else u, v)[:, :3]; ro[m] = .7; H[m] = .0012*samp(pat, u, v)[:, 0]
    m = sel('Scarf', 'ScarfKnot', 'ScarfTail_A', 'ScarfTail_B'); p = P[m]; f = fbm(p*9); wv = .5+.5*np.sin((p[:, 0]*.7+p[:, 1]+p[:, 2]*1.2)*620)*np.sin((p[:, 0]-p[:, 1]*.6+p[:, 2])*620); c = mix(C('#b3161c'), C('#e2312f'), f); c = c*(.93+.12*wv[:, None]); ta = part[m] == PID['ScarfTail_A']; tb = part[m] == PID['ScarfTail_B']
    A0 = KN+V(.01, .02, -.005); da_ = V(.34, .90, -.16); da_ /= np.linalg.norm(da_); B0 = KN+V(.03, .005, -.02); db = V(.62, .68, -.40); db /= np.linalg.norm(db); L = np.where(ta, ((p-A0)@da_)/.58, np.where(tb, ((p-B0)@db)/.46, 0)); c = mix(c, C('#fff1d0'), ss(.80, .81, L)*ss(.86, .85, L)); c = mix(c, C('#ffc93c'), ss(.885, .895, L)*ss(.925, .915, L)); fo = .5+.5*np.sin(np.arctan2(p[:, 1]+.035, p[:, 0])*4+p[:, 2]*60); c = mix(c, c*.72, ss(.75, 1, fo)*(~ta & ~tb)*.5); col[m] = c; H[m] = .0010*wv; ro[m] = .85
    k = np.ones(n)*.65; k[me > .5] = .4; aa = np.clip(ao, 0, 1); sh = mix(np.ones((n, 3)), mix(C('#3a3038'), np.ones(3), aa), k); return col*sh, H, ro, me
def dilate(A, M, it):
    A = A.copy(); M = M.copy()
    for _ in range(it):
        s = np.zeros_like(A); w = np.zeros(M.shape)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)): r = np.roll(M, (dy, dx), (0, 1)); s += np.roll(A, (dy, dx), (0, 1))*r[..., None]; w += r
        new = (~M) & (w > 0); A[new] = s[new]/w[new][:, None]; M = M | new
    return A, M
def save(name, A, cs):
    im = bpy.data.images.new(name, A.shape[1], A.shape[0], alpha=False); im.colorspace_settings.name = cs; B = np.ones(A.shape[:2]+(4,), np.float32); B[..., :3] = np.clip(A, 0, 1); im.pixels.foreach_set(B.ravel()); im.filepath_raw = os.path.join(TEX, name+'.png'); im.file_format = 'PNG'; im.save(); return im
def material(g, imgs):
    m = bpy.data.materials.new('Brodiro_'+g); nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    def t(im): n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; return n
    nt.links.new(t(imgs[0]).outputs[0], b.inputs['Base Color']); nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = 1; nt.links.new(t(imgs[1]).outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t(imgs[2]).outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic']); return m
MATS = {}
for g, fn in (('body', paint_body), ('gear', paint_gear)):
    o = OB[g]; pos = bake(o, 'pos'); nrm = bake(o, 'nrm'); pt = bake(o, 'part'); lu = bake(o, 'luv'); ao = bake(o, 'ao'); M = pos[..., 3] > .5
    pid = np.rint(pt[..., 0][M]).astype(int); c, H, ro, me = fn(pos[..., :3][M].astype(float), nrm[..., :3][M].astype(float), pid, lu[..., :3][M].astype(float), ao[..., 0][M].astype(float))
    A = np.zeros((RES, RES, 7)); A[M] = np.concatenate([c, H[:, None], ro[:, None], me[:, None], ao[..., :1][M]], -1); A, M2 = dilate(A, M, 8); Pd, _ = dilate(pos[..., :3].astype(float), M, 2)
    c = A[..., :3]; bgc = c[M].mean(0); c[~M2] = bgc; h = A[..., 3]; ps = np.median(np.r_[_len(np.roll(Pd, -1, 1)-Pd)[M & np.roll(M, -1, 1)]]); dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))/(2*ps); dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))/(2*ps); nn = np.stack([-dx, -dy, np.ones_like(dx)], -1); nn /= _len(nn)[..., None]; nn[~M2] = (0, 0, 1)
    orm = np.stack([np.ones((RES, RES)), A[..., 4], A[..., 5]], -1); orm[~M2] = (1, .7, 0)
    imgs = [save(f'brodiro_{g}_color', c, 'sRGB'), save(f'brodiro_{g}_normal', nn*.5+.5, 'Non-Color'), save(f'brodiro_{g}_orm', orm, 'Non-Color')]; MATS[g] = material(g, imgs); o.data.materials.clear(); o.data.materials.append(MATS[g]); print(g, 'pixels', M.mean().round(3), 'pixel(mm)', round(ps*1000, 2), 'tris', sum(len(p.vertices)-2 for p in o.data.polygons), round(time.time()-T0, 1))
S['PID'] = __import__('json').dumps(PID)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'production', 'blender', 'brodiro_02_textured.blend'))
