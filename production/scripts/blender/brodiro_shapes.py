"""Formes de Brodiro (metres, face vers -Y, pieds a z=0)."""
from sdflib import *

def spline(ts, vs, n=400, s=.05):
    """table lissee -> interpolation rapide"""
    x = np.linspace(-.2, 1.2, n); y = np.interp(x, ts, vs); w = int(s*n/1.4)*2+1
    k = np.hanning(w+2)[1:-1]; k /= k.sum(); y = np.convolve(np.pad(y, w//2, mode='edge'), k, 'valid')
    return lambda t: np.interp(t, x, y)

# ---------------------------------------------------------------- corps
belly = ell((0, -.040, .505), (.340, .318, .285))
chest = ell((0, -.055, .72), (.255, .235, .235))
rump = ell((0, .15, .44), (.255, .23, .215))
thigh = MIRX(ell((.125, .02, .30), (.115, .125, .115)))
tailb = cap((0, .28, .44), (0, .40, .475), .135, .07)
neck = cap((0, -.03, .86), (0, -.03, 1.08), .15, .16)
torso = U(U(belly, chest, k=.16), rump, tailb, k=.12)
torso = U(U(torso, thigh, k=.06), neck, k=.10)

# ---------------------------------------------------------------- tete
cran = ell((0, -.010, 1.20), (.288, .280, .262))
cheek = MIRX(ell((.128, -.120, 1.085), (.138, .145, .118)))
nape = ell((0, .08, 1.06), (.19, .19, .15))
snout = ell((0, -.20, 1.10), (.135, .11, .10))
EYE = V(.118, -.222, 1.196); ER = .101
sock = MIRX(sph(EYE+V(.006, -.02, 0), ER*1.03))
browr = MIRX(cap((.055, -.235, 1.300), (.185, -.165, 1.300), .030, .028))
head = U(U(cran, cheek, nape, k=.09), snout, k=.08)
head = U(head, browr, k=.04)
head = SUB(head, sock, k=.022)
tufts = U(cap((0, .225, 1.085), (0, .335, 1.055), .055, .010), cap((.085, .205, 1.075), (.135, .300, 1.035), .050, .009), cap((-.085, .205, 1.075), (-.135, .300, 1.035), .050, .009), k=.02)
head = U(head, tufts, k=.03)

# ---------------------------------------------------------------- bec
BY0, BL = -.205, .425
bw = spline([0, .18, .42, .62, .80, 1], [.150, .128, .114, .134, .150, .138])
bh = spline([0, .2, .45, .7, 1], [.125, .092, .058, .042, .036])
bz = spline([0, .3, .6, .8, 1], [1.075, 1.058, 1.036, 1.034, 1.058])
def _bill(P, kw=1.0, up=1.0, dn=.018, dz=0.0, end=1.0, smile=.062):
    t = (BY0-P[:, 1])/BL; tt = np.clip(t, 0, 1); x = np.abs(P[:, 0])
    e = np.clip((tt-.70)/(.30*end), 0, 1); cp = np.sqrt(np.maximum(1-e**2.4, 1e-4))
    w = bw(tt)*kw*np.maximum(cp, .02); xr = np.clip(x/w, 0, 1.6)
    zc = bz(tt)+dz+smile*(1-tt)**1.5*xr**2 - .010*np.sin(np.pi*tt)*xr**2
    z = P[:, 2]-zc; hu = bh(tt)*up*(.35+.65*cp); hd = dn
    h = np.where(z > 0, hu, hd)
    q = (np.abs(x/w)**2.3+np.abs(z/h)**2.0)**(1/2.1)
    d = (q-1)*np.minimum(w, .045)*.75
    d = np.maximum(d, (P[:, 1]-(BY0+.02)))
    d = np.maximum(d, (BY0-BL*(.70+.30*end))-P[:, 1])
    return d
nostr = MIRX(ell((.047, -.365, 1.113), (.012, .024, .02), rot(20, 0, 14)))
nail = ell((0, -.602, 1.060), (.060, .036, .0175))
billU = U(lambda P: _bill(P), nail, k=.02)
billU = SUB(billU, nostr, k=.012)
def billL(P): return _bill(P, kw=.90, up=.10, dn=.030, dz=-.021, end=.80, smile=.062)
tongue = ell((0, -.40, 1.020), (.062, .13, .013))

# ---------------------------------------------------------------- aile gauche (x>0)
WS = V(.235, .0, .775)
def frame(d, w):
    d = d/np.linalg.norm(d); w = w-(w@d)*d; w = w/np.linalg.norm(w); n = np.cross(d, w); return np.stack([d, w, n], -1)   # colonnes u,w,n
WR = frame(V(.62, .10, -.78), V(0, 1, .05))   # n ~ vers l'exterieur ou l'interieur
if WR[:, 2][0] < 0: WR[:, 2] *= -1
def _wing(P):
    q = (P-WS)@WR; q = q.copy(); q[:, 2] += .9*np.maximum(q[:, 0]-.05, 0)**2+1.2*q[:, 1]**2
    def fe(u0, w0, n0, ang, L, W, T):
        a = math.radians(ang); R = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
        c = np.array([u0, w0, n0])+R@np.array([L*.5, 0, 0]); return ell(c, (L*.5, W, T), R)
    arm = ell((.085, .005, .0), (.15, .108, .052))
    prim = [fe(.10, -.045+.030*i, -.006-.005*i, -10+13*i, .33-.022*i, .046, .017) for i in range(5)]
    sec = [fe(.07, -.05+.034*i, .014-.004*i, -8+12*i, .215-.012*i, .045, .017) for i in range(4)]
    cov = [fe(.02, -.05+.04*i, .030-.004*i, -8+10*i, .150, .045, .020) for i in range(3)]
    return U(U(arm, *cov, k=.022), U(*sec, k=.006), U(*prim, k=.006), k=.010)(q)
wing = _wing
# ---------------------------------------------------------------- queue
TFE = []
for i, a in enumerate((-58, -30, 0, 30, 58)):
    L = .265-.022*abs(i-2); d = rot(0, 0, a)@V(0, .82, .56); d /= np.linalg.norm(d)
    w = np.cross(d, V(0, 0, 1)); w /= np.linalg.norm(w); n = np.cross(w, d)
    TFE.append((V(0, .345, .455)+d*L*.52+V(0, 0, .014*(2-abs(i-2))), (.066, L*.62, .026), np.stack([w, d, n], -1)))
tail = U(*[ell(*t) for t in TFE], k=.012)
_cr = [V(0, .435+.045*math.sin(a), .535+.048-.048*math.cos(a)) for a in np.linspace(-.5, 4.0, 12)]
curl = U(*[cap(_cr[i], _cr[i+1], .027-.0015*i, .027-.0015*(i+1)) for i in range(11)], k=.01)
# ---------------------------------------------------------------- pattes
FX = .128
leg = cap((FX-.006, .02, .32), (FX, .012, .045), .052, .046)
def _foot(P):
    q = P-V(FX, .012, 0); th = np.degrees(np.arctan2(q[:, 0]-.0, -q[:, 1])); r = np.sqrt(q[:, 0]**2+q[:, 1]**2)
    toes = [cap((0, 0, .045), (math.sin(math.radians(a))*L, -math.cos(math.radians(a))*L, .026), .040, .027) for a, L in ((-32, .225), (0, .270), (32, .225))]
    toes.append(cap((0, 0, .04), (0, .085, .024), .030, .018))
    ed = .215+.022*np.abs(np.cos(np.radians(th*180/31)))-.0
    web = np.maximum(np.maximum(np.abs(q[:, 2]-.022)-.010, r-ed), (np.abs(th)-31)*np.pi/180*r)
    d = U(*toes, k=.02)(q); h = np.maximum(.03-np.abs(d-web), 0)/.03
    return np.maximum(np.minimum(d, web)-h*h*.03*.25, .004-P[:, 2])
foot = U(leg, _foot, k=.03)
# ---------------------------------------------------------------- collerette blanche
_c = []
for i in range(26):
    a = 2*math.pi*(i+.5)/26; R1 = .188; L = (.092, .070, .082)[i % 3]
    p0 = V(math.cos(a)*R1, -.045+math.sin(a)*R1*.96, .888); p1 = V(math.cos(a)*(R1+.062), -.045+math.sin(a)*(R1+.055)*.96, .888-L)
    p1 = project(OFF(torso, .006), p1[None], 6, .05)[0]; pm = project(OFF(torso, .012), ((p0+p1)/2)[None], 6, .05)[0]; _c += [cap(p0, pm, .036, .030), cap(pm, p1, .030, .007)]
collar = U(tor((0, -.045, .890), .178, .044, sy=.97), *_c, k=.012)
# ---------------------------------------------------------------- echarpe
def _scarf(P):
    a = np.arctan2(P[:, 1]+.035, P[:, 0]); Q = P.copy(); Q[:, 2] += .010*np.sin(3*a+.6)
    r = .010*np.sin(4*a+Q[:, 2]*60)
    return U(tor((0, -.035, .972), .180, .050), tor((0, -.045, .938), .190, .044, rot(5, 4, 0)), k=.012)(Q)-r*.8
scarf = _scarf
KN = V(.115, .135, .945)
knot = U(ell(KN, (.060, .052, .055)), ell(KN+V(.02, .02, -.02), (.045, .04, .05)), k=.02)
# ---------------------------------------------------------------- casque
HC = V(0, .012, 1.300); HR = V(.330, .350, .300)
HN = V(0, .275, 1); HN = HN/np.linalg.norm(HN); HP = V(0, 0, 1.262)
helo = ell(HC, HR); hcut = plane(HP, HN)
def _helmet(P):
    h = hcut(P); fl = .034*np.clip((.085-h)/.085, 0, 1.3)**2
    o = helo(P)-fl; i = helo(P)-fl+.020
    d = np.maximum(np.maximum(o, -i), -h)
    rim = np.sqrt(np.maximum(np.abs(o+.006), 0)**2+(h-.004)**2)-.017
    ridge = np.sqrt((o)**2+(h-.055)**2)-.0045
    k = .012; H = np.maximum(k-np.abs(d-rim), 0)/k; d = np.minimum(d, rim)-H*H*k*.25
    H = np.maximum(k-np.abs(d-ridge), 0)/k; return np.minimum(d, ridge)-H*H*k*.25
helmet = _helmet
# ---------------------------------------------------------------- sac
PC = V(0, .272, .715)
packm = U(box(PC, (.180, .098, .165), .062), ell(PC+V(0, .035, -.03), (.165, .095, .13)), k=.03)
def _flap(P):
    q = P-PC; o = packm(P)-.017; i = packm(P)-.001
    edge = -.010-.052*(1-np.clip(np.abs(q[:, 0])/.19, 0, 1)**2.5)
    d = np.maximum(np.maximum(o, -i), edge-q[:, 2]); d = np.maximum(d, -.055-q[:, 1])
    lip = np.sqrt((packm(P)-.010)**2+(q[:, 2]-edge)**2)-.010; lip = np.maximum(lip, -.03-q[:, 1])
    k = .01; H = np.maximum(k-np.abs(d-lip), 0)/k; return np.minimum(d, lip)-H*H*k*.25
flap = _flap
pocket = U(box(PC+V(.205, .01, -.065), (.042, .068, .075), .030), SUB(box(PC+V(.208, .012, -.020), (.048, .074, .034), .022), plane(PC+V(0, 0, -.05), (0, 0, 1)), .005), k=.004)
canteen = U(cyl(PC+V(-.222, .015, -.06), .066, .036, .022, rot(0, 90, 0)), cyl(PC+V(-.222, .015, .015), .020, .020, .005), k=.01)
PACKALL = U(packm, flap)
