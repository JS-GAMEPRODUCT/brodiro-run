import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(11)
# Convention : facade vers -Y (tournee vers la route au moment du placement)
def hangar(n, c, d, W=12, D=14, H=6.2):
    a = A(n); R = W/2; pr = arc(R, 0, 180, 18, 0, 0, 1, H/R); inn = arc(R-.45, 180, 0, 18, 0, 0, 1, (H-.45)/(R-.45))
    a.prism(pr, D, c, (0, 0, 0), smooth=True, sidecol=c, endtex=None)
    for y in np.linspace(-D/2+.4, D/2-.4, 7): a.prism(pr+arc(R+.16, 180, 0, 18, 0, 0, 1, (H+.16)/(R+.16)), .30, d, (0, y, 0), smooth=True)
    a.box((0, -D/2-.06, 2.05), (7.4, .14, 4.1), 'white', .02, sides={'-y': 'hangdoor'}); a.box((0, -D/2-.10, 4.22), (8.0, .24, .26), d, .04); a.prism(arc(R-.7, 25, 155, 10, 0, 0, 1, (H-.7)/(R-.7)), .12, 'steell', (0, -D/2-.03, 0)); a.box((0, -D/2-.14, 5.05), (2.7, .10, .95), 'white', .03, sides={'-y': 'sign'})
    for x in (-4.6, 4.6): a.box((x, -D/2-.10, 1.5), (.95, .10, .95), 'white', .02, sides={'-y': 'win'}); a.cyl((x, -D/2-.1, 3.15), (x, -D/2-.45, 3.0), .16, 'yellow', 10, r2=.24)
    for y in (-3, 2.5): a.cyl((0, y, H-.05), (0, y, H+.55), .38, 'steeld', 12, bev=.04); a.cyl((0, y, H+.5), (0, y, H+.72), .52, 'steell', 12, bev=.06)
hangar('hangar_a', 'olive', 'olived'); hangar('hangar_b', 'steell', 'steeld', 10, 12, 5.4)
def house(a, w, d, h, c, roof, rh=1.5, ov=.45):
    a.box((0, 0, h/2+.15), (w, d, h), c, .06, sub=1); a.box((0, 0, .15), (w+.3, d+.3, .30), 'concrete', .06); a.prism([(-d/2-ov, 0), (d/2+ov, 0), (d/2+ov, .16), (0, rh), (-d/2-ov, .16)], w+2*ov, roof, (0, 0, h+.12), (0, 0, 90), bev=.04)
    a.box((0, 0, h+.12+rh+.0), (w+2*ov+.1, .34, .16), 'dark', .05)
a = A('barracks'); house(a, 11, 5, 2.7, 'cream', 'olived')
for x in (-4.3, -2.6, 2.6, 4.3): a.box((x, -2.56, 1.75), (1.0, .12, 1.0), 'white', .03, sides={'-y': 'win'}); a.box((x, -2.62, 1.16), (1.2, .24, .12), 'woodd', .03); a.ball((x, -2.68, 1.30), .16, 'red', 1, (3, .8, .7))
a.box((0, -2.56, 1.2), (1.2, .12, 2.0), 'white', .03, sides={'-y': 'door'}); a.prism([(-1.0, 0), (1.0, 0), (0, .6)], 1.2, 'red', (0, -3.0, 2.45)); a.box((0, -3.0, .14), (1.8, 1.0, .28), 'concrete', .05); a.box((0, -2.60, 2.92), (.01, .01, .01), 'white', 0)
for x in (-3, 3): a.cyl((x, 1.2, 3.3), (x, 1.2, 4.7), .22, 'brown', 10, bev=.03)
a = A('barracks_b'); house(a, 8, 5, 2.6, 'olivel', 'redd', 1.7)
for x in (-2.8, 2.8): a.box((x, -2.56, 1.7), (1.1, .12, 1.0), 'white', .03, sides={'-y': 'win'})
a.box((0, -2.56, 1.2), (1.2, .12, 2.0), 'white', .03, sides={'-y': 'door'}); a.box((-1.35, -2.57, 1.7), (.75, .06, 1.0), 'white', .01, sides={'-y': 'poster'}); a.box((0, -2.75, 2.62), (2.2, .5, .12), 'redd', .04)
a = A('hq'); a.box((0, 0, 2.6), (11, 7, 5.2), 'cream', .08, sub=2); a.box((0, 0, .25), (11.4, 7.4, .5), 'concrete', .06); a.box((0, 0, 5.3), (11.5, 7.5, .40), 'olived', .08); a.box((0, .4, 6.4), (5, 4.4, 2.0), 'cream', .08); a.box((0, .4, 7.5), (5.5, 4.9, .32), 'olived', .08)
for z in (1.7, 3.9):
    for x in (-4.3, -2.6, 2.6, 4.3): a.box((x, -3.56, z), (1.05, .14, 1.15), 'white', .03, sides={'-y': 'win'})
for x in (-1.5, 0, 1.5): a.box((x, -1.86, 6.4), (.9, .1, .9), 'white', .03, sides={'-y': 'win'})
a.box((0, -3.6, 1.5), (1.7, .16, 2.5), 'white', .03, sides={'-y': 'door'}); a.box((0, -4.3, 3.0), (3.6, 1.8, .22), 'olived', .06); [a.cyl((x, -5.0, 0), (x, -5.0, 2.95), .16, 'white', 12) for x in (-1.5, 1.5)]; a.box((0, -4.3, .12), (3.8, 2.2, .24), 'concrete', .06); a.box((0, -3.66, 4.2), (3.2, .14, 1.5), 'white', .04, sides={'-y': 'flag'})
a.cyl((0, .4, 7.6), (0, .4, 9.6), .07, 'steell', 8); a.tube([(1.6, .4, 7.6), (1.6, .4, 9.0), (1.2, .4, 9.4)], .04, 'steeld', 6); a.star((0, -1.92, 7.42), .5, .12, 'gold')
for x in (-4.6, 4.6): a.cyl((x, 1.5, 5.4), (x, 1.5, 6.1), .5, 'steell', 14, bev=.08)
a = A('tower')
for x in (-1.1, 1.1):
    for y in (-1.1, 1.1): a.cyl((x*1.25, y*1.25, 0), (x, y, 5.2), .13, 'woodd', 8)
for z0, z1 in ((.4, 2.5), (2.5, 4.7)):
    for s in (-1, 1): a.cyl((-1.25, s*1.25, z0), (1.15, s*1.18, z1), .07, 'wood', 6); a.cyl((s*1.25, 1.25, z0), (s*1.18, -1.15, z1), .07, 'wood', 6); a.cyl((-1.2, s*1.22, z1), (1.2, s*1.22, z1), .08, 'woodd', 6)
a.box((0, 0, 5.3), (3.3, 3.3, .24), 'woodd', .04, 'wood')
for s in (-1, 1): a.box((0, s*1.52, 5.85), (3.2, .14, .95), 'white', .04, sides={'-y': 'wood', '+y': 'wood'}); a.box((s*1.52, 0, 5.85), (.14, 3.2, .95), 'woodl', .04, 'wood')
for x in (-1.4, 1.4):
    for y in (-1.4, 1.4): a.cyl((x, y, 5.4), (x, y, 7.4), .09, 'woodd', 8)
a.cyl((0, 0, 7.35), (0, 0, 8.7), 2.55, 'olived', 4, r2=.12, smooth=False); a.box((0, -1.62, 5.9), (1.5, .05, .75), 'white', .02, sides={'-y': 'star'}); a.cyl((.8, -1.5, 6.75), (.8, -2.05, 6.6), .24, 'dark', 12, r2=.32); a.cyl((.8, -2.05, 6.6), (.8, -2.09, 6.59), .27, 'yellow', 12); a.cyl((-1.75, -.3, 0), (-1.55, -.3, 5.4), .04, 'wood', 6); a.cyl((-1.75, .3, 0), (-1.55, .3, 5.4), .04, 'wood', 6); [a.cyl((-1.74+.03*i, -.3, .5+i*.55), (-1.74+.03*i, .3, .5+i*.55), .035, 'wood', 6) for i in range(9)]
a = A('warehouse'); a.box((0, 0, 2.3), (9, 9, 4.6), 'white', .05, sides={'-y': ('brick', 'tan'), '+y': ('brick', 'tan'), '+x': ('brick', 'tan'), '-x': ('brick', 'tan')}); a.prism([(-4.9, 0), (4.9, 0), (4.9, .2), (0, 2.0), (-4.9, .2)], 9.7, 'steeld', (0, 0, 4.55), bev=.04); a.box((-1.4, -4.55, 1.9), (4.2, .16, 3.8), 'white', .03, sides={'-y': 'hangdoor'}); a.box((2.9, -4.55, 1.3), (1.3, .14, 2.3), 'white', .03, sides={'-y': 'door'}); a.box((0, -4.58, 4.0), (3.0, .1, .01), 'white', 0); a.box((2.9, -4.58, 3.5), (1.4, .1, .9), 'white', .03, sides={'-y': 'win'}); a.cyl((2.5, 1, 5.5), (2.5, 1, 7.2), .45, 'brown', 12, bev=.06); a.box((0, -4.95, 5.35), (1.3, .1, 1.3), 'white', .03, sides={'-y': 'star'})
def tent(n, c, d, tex):
    a = A(n); a.prism([(-2.3, 0), (-2.15, .75), (0, 2.75), (2.15, .75), (2.3, 0)], 5.0, c, bev=.05, sidetex=tex); a.prism([(-.75, .02), (0, 2.1), (.75, .02)], .06, 'dark', (0, -2.51, 0)); a.quad([(-.75, -2.56, .02), (-1.35, -2.95, .02), (-.45, -2.75, 1.4), (0, -2.56, 2.1)], d, None, True); a.quad([(.75, -2.56, .02), (1.35, -2.95, .02), (.45, -2.75, 1.4), (0, -2.56, 2.1)][::-1], d, None, True); a.cyl((0, -2.7, 2.72), (0, 2.7, 2.72), .09, 'woodd', 8)
    for x in (-1, 1):
        for y in (-2.2, 2.2): a.cyl((x*2.15, y, .8), (x*3.3, y*1.12, .03), .02, 'cream', 4); a.cyl((x*3.3, y*1.12, 0), (x*3.25, y*1.12, .3), .05, 'wood', 6)
tent('tent_olive', 'olive', 'olivel', 'canvas'); tent('tent_camo', 'white', 'olived', 'camo')
a = A('checkpoint'); a.box((0, 0, 1.35), (2.2, 2.2, 2.7), 'cream', .06); a.box((0, 0, .12), (2.6, 2.6, .24), 'concrete', .05); a.box((0, 0, 2.8), (2.9, 2.9, .24), 'red', .08); a.box((0, 0, .62), (2.26, 2.26, .5), 'white', .02, sides={k: 'hazred' for k in ('-y', '+x', '-x')}); [a.box(c, d, 'white', .03, sides=s) for c, d, s in (((0, -1.12, 1.85), (1.4, .08, 1.0), {'-y': 'win'}), ((1.12, 0, 1.85), (.08, 1.4, 1.0), {'+x': 'win'}), ((-1.12, 0, 1.85), (.08, 1.4, 1.0), {'-x': 'win'}))]; a.box((0, -1.35, 3.12), (1.5, .12, .5), 'white', .03, sides={'-y': 'stop'}); a.ball((.9, -.9, 3.05), .16, 'orange', 2)
a = A('radar'); a.box((0, 0, .5), (3.2, 3.2, 1.0), 'concrete', .08); a.box((0, 0, 1.6), (2.0, 2.0, 1.4), 'olive', .08); a.cyl((0, 0, 2.2), (0, 0, 3.4), .35, 'steeld', 12, r2=.24); pr = [(math.sin(t)*1.9, 1-math.cos(t)) for t in np.linspace(0, 1.15, 7)]
Mx = Matrix.Translation((0, -.25, 4.1))@Euler((math.radians(62), 0, 0)).to_matrix().to_4x4(); a.M = Mx
for i in range(6):
    r0, z0 = pr[i]; r1, z1 = pr[i+1]
    for k in range(18):
        t0, t1 = math.tau*k/18, math.tau*(k+1)/18; q = [(math.cos(t0)*r0*1.15, math.sin(t0)*r0*1.15, z0*1.1), (math.cos(t0)*r1*1.15, math.sin(t0)*r1*1.15, z1*1.1), (math.cos(t1)*r1*1.15, math.sin(t1)*r1*1.15, z1*1.1), (math.cos(t1)*r0*1.15, math.sin(t1)*r0*1.15, z0*1.1)]
        if i == 0: q = q[:3]; a._fin([a.bm.faces.new([a.bm.verts.new(a.M@Vector(p)) for p in q])], 'white'); a._fin([a.bm.faces.new([a.bm.verts.new(a.M@Vector(p)) for p in q])], 'steell')
        else: a.quad(q[::-1], 'white' if k % 6 else 'red'); a.quad([(x, y, z-.05) for x, y, z in q], 'steell')
a.cyl((0, 0, 0), (0, 0, 1.7), .05, 'red', 6); a.ball((0, 0, 1.75), .16, 'red', 2); a.reset()
a = A('antenna'); a.box((0, 0, .2), (1.6, 1.6, .4), 'concrete', .05)
for x, y in ((-.5, -.5), (.5, -.5), (0, .6)): a.cyl((x, y, .3), (x*.25, y*.25, 11), .06, 'red', 6)
for i in range(9): k = 1-.75*i/9; z = 1+i*1.1; P = [(-.5*k, -.5*k), (.5*k, -.5*k), (0, .6*k)]; [a.cyl((*P[j], z), (*P[(j+1) % 3], z+(.8 if j % 2 else 0)), .03, 'white' if i % 2 else 'red', 5) for j in range(3)]
a.cyl((0, 0, 11), (0, 0, 13), .05, 'steell', 6); a.ball((0, 0, 13.05), .16, 'red', 2); a.cyl((.2, -.2, 8.2), (.45, -.6, 8.3), .5, 'white', 14, r2=.6)
a = A('bunker'); a.ball((0, .3, 0), 3.2, 'concrete', 3, (1.15, .95, .72), .03, cut=0, seed=3); a.box((0, -2.3, .85), (4.6, 1.5, 1.7), 'concrete', .18, seg=2); a.box((0, -3.0, 1.12), (2.9, .2, .36), 'black', .03); a.box((0, -2.95, 1.42), (3.3, .5, .16), 'concreted', .04)
for p in ((-1.8, .3, 1.75), (1.4, .9, 1.8), (.2, 1.6, 1.75)): a.ball(p, .9, 'grass', 2, (1.3, 1.1, .35), .1)
bagp = [(-2.7+i*.56, -3.4+.12*math.sin(i), .16) for i in range(11)]; [a.ball(p, .33, 'tan', 1, (1, .75, .55), .04, var=.08) for p in bagp]; [a.ball((p[0]+.28, p[1], .44), .33, 'tan', 1, (1, .75, .55), .04, var=.08) for p in bagp[:-1]]
a = A('lighthouse'); a.ball((0, 0, -.6), 4.2, 'rock', 3, (1.2, 1.1, .55), .12, flat=True, seed=5)
for i in range(5): r0, r1 = 1.9-.16*i, 1.9-.16*(i+1); a.cyl((0, 0, 1.2+i*2), (0, 0, 3.2+i*2), r0, 'red' if i % 2 == 0 else 'white', 18, r2=r1)
a.cyl((0, 0, 11.2), (0, 0, 11.5), 1.7, 'dark', 18, bev=.06); a.cyl((0, 0, 11.5), (0, 0, 13.0), .85, 'yellow', 12); [a.cyl((math.cos(t)*1.5, math.sin(t)*1.5, 11.5), (math.cos(t)*1.5, math.sin(t)*1.5, 12.2), .04, 'white', 5) for t in np.linspace(0, math.tau, 13)[:-1]]; a.tube([(math.cos(t)*1.5, math.sin(t)*1.5, 12.2) for t in np.linspace(0, math.tau, 19)[:-1]], .05, 'white', 5, closed=True); a.cyl((0, 0, 13.0), (0, 0, 14.3), 1.25, 'red', 16, r2=.08); a.ball((0, 0, 14.4), .2, 'gold', 2); a.box((0, -1.85, 2.1), (.9, .3, 1.7), 'white', .03, sides={'-y': 'door'})
a = A('watertank'); [a.cyl((x*1.15, y*1.15, 0), (x*.95, y*.95, 4.2), .12, 'steeld', 8) for x in (-1, 1) for y in (-1, 1)]; [a.cyl((-1.1, s*1.1, 1.0), (1.0, s*1.0, 3.4), .05, 'steeld', 6) for s in (-1, 1)]; a.cyl((0, 0, 4.1), (0, 0, 4.35), 1.9, 'woodd', 18, bev=.04); a.cyl((0, 0, 4.3), (0, 0, 6.6), 1.65, 'woodl', 18, tex='wood'); [a.cyl((0, 0, z), (0, 0, z+.12), 1.70, 'steeld', 18) for z in (4.6, 5.4, 6.2)]; a.cyl((0, 0, 6.6), (0, 0, 7.7), 1.95, 'red', 18, r2=.08); a.box((0, -1.72, 5.45), (1.5, .1, .95), 'white', .03, sides={'-y': 'flag'})
a = A('fence', grad=.05); [a.cyl((x, 0, 0), (x, 0, 2.1), .06, 'steeld', 8) for x in (-3, 0, 3)]; [a.cyl((-3, 0, z), (3, 0, z), .03, 'steell', 5) for z in (.25, 1.95)]
for i in range(14): x = -3+i*.44; a.cyl((x, 0, .25), (min(3, x+.9), 0, 1.95), .012, 'steell', 3, smooth=False); a.cyl((x+.9 if x+.9 <= 3 else 3, 0, .25), (x, 0, 1.95), .012, 'steell', 3, smooth=False)
a.tube([(-3+i*.12, .16*math.sin(i*1.05), 2.25+.16*math.cos(i*1.05)) for i in range(51)], .014, 'steell', 3); a.box((-1.5, -.05, 1.35), (.8, .04, .55), 'white', .01, sides={'-y': 'duckwarn'})
a = A('fence_wood'); [a.box((x, 0, .6), (.18, .18, 1.2), 'woodd', .03) for x in (-2, 0, 2)]; [a.box((0, -.08, z), (4.2, .08, .2), 'wood', .02, 'wood', r=(0, random.uniform(-1, 1), 0)) for z in (.45, .9)]
a = A('sandbags'); [[a.ball(((i-(n-1)/2)*.62, random.uniform(-.04, .04), .14+j*.24), .4, 'tan', 2, (1, .72, .42), .04, var=.10, seed=i*5+j) for i in range(n)] for j, n in enumerate((6, 5, 4))]
a = A('barrels'); [(a.cyl((x, y, .0), (x, y, .95), .33, c, 14, bev=.03), a.cyl((x, y, .28), (x, y, .34), .35, 'dark', 14), a.cyl((x, y, .62), (x, y, .68), .35, 'dark', 14)) for x, y, c in ((-.4, 0, 'red'), (.35, .1, 'olive'), (0, .65, 'blue'))]; a.cyl((.6, -.65, .33), (1.4, -.45, .33), .32, 'yellow', 14, bev=.03)
a = A('pallet_stack'); [a.box((0, 0, .08+i*.17), (1.3, 1.2, .12), 'wood', .015, 'wood', (0, 0, random.uniform(-6, 6)), var=.08) for i in range(5)]
a = A('cratepile'); a.box((0, 0, .55), (1.1, 1.1, 1.1), 'white', .04, 'crateA', (0, 0, 8)); a.box((1.2, .2, .5), (1.0, 1.0, 1.0), 'white', .04, 'crateB', (0, 0, -10)); a.box((.5, .1, 1.55), (.95, .95, .95), 'white', .04, 'crateC', (0, 0, 20)); a.box((-.9, -.5, .3), (.7, .5, .6), 'olive', .03); a.box((-.9, -.76, .36), (.16, .04, .14), 'gold', .01)
a = A('tyrepile'); [a.tube([(x+math.cos(t)*.32, y+math.sin(t)*.32, z) for t in np.linspace(0, math.tau, 13)[:-1]], .16, 'rubber', 8, closed=True) for x, y, z in ((0, 0, .16), (0, .04, .46), (.05, 0, .76), (.85, .2, .16), (.82, .2, .46))]
a = A('floodlight'); a.box((0, 0, .15), (.9, .9, .3), 'concrete', .04); a.cyl((0, 0, .2), (0, 0, 6.2), .12, 'steeld', 10, r2=.08); a.box((0, 0, 6.3), (2.0, .16, .16), 'steeld', .03); [(a.box((x, -.15, 6.55), (.62, .34, .5), 'dark', .06, r=(-22, 0, 0)), a.box((x, -.33, 6.50), (.50, .05, .38), 'yellow', .02, r=(-22, 0, 0))) for x in (-.68, 0, .68)]
a = A('lamp'); a.cyl((0, 0, 0), (0, 0, .35), .16, 'dark', 10, bev=.03); a.tube([(0, 0, .3), (0, 0, 3.6), (0, -.25, 4.1), (0, -.8, 4.25)], .06, 'dark', 8); a.cyl((0, -.95, 4.12), (0, -.95, 4.32), .34, 'olived', 14, r2=.12); a.ball((0, -.95, 4.10), .20, 'yellow', 2, (1, 1, .6)); a.quad([(-.02, 0, 2.3), (-.02, .95, 2.3), (-.02, .95, 3.3), (-.02, 0, 3.3)], 'white', 'flag', True)
a = A('signpost'); a.cyl((0, 0, 0), (0, 0, 2.7), .08, 'woodd', 8); [a.prism([(-.75, -.17), (.6, -.17), (.82, 0), (.6, .17), (-.75, .17)] if s > 0 else [(.75, -.17), (-.6, -.17), (-.82, 0), (-.6, .17), (.75, .17)], .08, c, (.1*s, -.08, z), (0, 0, 6*s)) for s, z, c in ((1, 2.35, 'yellow'), (-1, 1.92, 'olivel'), (1, 1.5, 'red'))]
a = A('billboard'); [a.box((x, 0, 1.3), (.2, .2, 2.6), 'woodd', .03) for x in (-1.6, 1.6)]; a.box((0, 0, 3.3), (4.6, .22, 2.3), 'white', .05, sides={'-y': 'sign'}); [a.cyl((x, -.1, 4.5), (x, -.7, 4.75), .05, 'dark', 6) for x in (-1.2, 1.2)]
a = A('poster_board'); [a.box((x, 0, .8), (.12, .12, 1.6), 'woodd', .02) for x in (-.8, .8)]; a.box((0, 0, 1.75), (1.9, .12, 1.7), 'wood', .03); a.box((0, -.08, 1.75), (1.1, .03, 1.5), 'white', .005, sides={'-y': 'poster'})
a = A('target_range'); [a.box((x, 0, .7), (.1, .1, 1.4), 'woodd', .02) for x in (-.35, .35)]; a.box((0, -.06, 1.4), (1.3, .1, 1.3), 'white', .03, sides={'-y': 'target'})
# portique au-dessus de la route (origine au centre de la route)
def gantry(n, tex, c, d, top=5.4):
    a = A(n); [a.box((x, 0, top/2), (.7, .9, top), c, .08, sub=1) or a.box((x, 0, .35), (1.1, 1.3, .7), 'concrete', .08) or a.box((x, -.46, 1.4), (.72, .05, .8), 'white', .01, sides={'-y': 'hazard'}) for x in (-5.0, 5.0)]; a.box((0, 0, top), (11.2, .8, .7), d, .10); a.box((0, -.44, top+.15), (5.2, .16, 2.0), 'white', .06, sides={'-y': tex}); [a.ball((x, -.1, top+.55), .24, 'red', 2) for x in (-5.0, 5.0)]; [a.cyl((x, -.3, top-.35), (x, -.45, top-.62), .16, 'dark', 10, r2=.22) for x in (-3.4, 3.4)]
gantry('gantry', 'sign', 'olive', 'olived'); gantry('gantry_flag', 'flag', 'steell', 'steeld')
a = A('bridge_over'); [a.box((x, 0, 2.5), (1.6, 5, 5), 'white', .08, sides={'-y': ('brick', 'tan'), '+x': ('brick', 'tan'), '-x': ('brick', 'tan')}) for x in (-5.6, 5.6)]; a.box((0, 0, 5.4), (22, 5, .9), 'concrete', .08); [a.box((0, y, 6.2), (22, .3, .9), 'concreted', .06) for y in (-2.3, 2.3)]; a.box((0, -2.52, 5.4), (9, .08, .55), 'white', .02, sides={'-y': 'hazard'})
a = A('plane'); a.cyl((0, -3.2, 1.7), (0, 1.6, 1.8), .72, 'olive', 16, r2=.62, bev=.05); a.cyl((0, 1.6, 1.8), (0, 5.2, 2.2), .62, 'olive', 16, r2=.18); a.cyl((0, -3.7, 1.7), (0, -3.15, 1.7), .52, 'red', 16, r2=.74); a.ball((0, -3.75, 1.7), .22, 'gold', 2); [a.box((x*.75, -3.68, 1.7+x*.0), (1.4, .06, .20), 'dark', .02, r=(0, 24*x, 0)) for x in (-1, 1)]; a.box((0, -.9, 1.55), (10.5, 1.7, .20), 'olived', .09); a.box((0, 4.8, 2.2), (3.6, .9, .14), 'olived', .06); a.prism([(4.3, 2.2), (5.5, 2.3), (5.6, 3.7), (5.0, 3.7)], .14, 'red', (0, 0, 0), (0, 0, 90)); a.ball((0, -.5, 2.35), .62, 'glass', 2, (.8, 1.5, .75)); [a.star((x, -.9, 1.665), .55, .02, 'white', (90, 0, 0)) for x in (-3.6, 3.6)]; [(a.wheel((x, -1.6, .4), .4, .24), a.cyl((x, -1.6, .4), (x*.9, -1.4, 1.5), .07, 'steeld', 8)) for x in (-1.3, 1.3)]; a.wheel((0, 4.9, .2), .2, .12)
a = A('heli'); a.ball((0, -.6, 1.7), 1.15, 'olive', 3, (.85, 1.25, .92)); a.ball((0, -1.35, 1.75), .88, 'glass', 2, (.92, 1.05, .86)); a.cyl((0, .5, 1.9), (0, 4.6, 2.3), .36, 'olive', 12, r2=.14); a.prism([(4.2, 2.1), (4.9, 2.3), (5.0, 3.4), (4.6, 3.4)], .10, 'red', (0, 0, 0), (0, 0, 90)); a.cyl((0, -.4, 2.7), (0, -.4, 3.2), .12, 'dark', 8); [a.box((math.cos(t)*2.2, -.4+math.sin(t)*2.2, 3.2), (4.2, .24, .05), 'dark', .01, r=(0, 0, math.degrees(t))) for t in (0.4, 0.4+math.pi/2, .4+math.pi, .4+1.5*math.pi)]; [(a.tube([(x, -1.8, .35), (x, -1.5, .12), (x, 1.0, .12), (x, 1.25, .3)], .07, 'dark', 6), a.cyl((x, -.9, .12), (x*.7, -.8, 1.0), .05, 'dark', 6), a.cyl((x, .5, .12), (x*.7, .4, 1.0), .05, 'dark', 6)) for x in (-.95, .95)]; a.star((.98, -.1, 1.7), .3, .04, 'white', (0, 0, 90)); a.star((-.98, -.1, 1.7), .3, .04, 'white', (0, 0, 90))
# ---------- vegetation
def pine(n, h, w, cs, lay=4, snow=False, seed=0):
    a = A(n, grad=.28); a.cyl((0, 0, 0), (0, 0, h*.3), w*.13, 'trunk', 8, r2=w*.10); rd = random.Random(seed)
    for i in range(lay):
        t = i/lay; z = h*(.16+.66*t); r = w*(.5-.36*t)*(1+rd.uniform(-.05, .05)); hh = h*.36*(1-.25*t); n_ = 11; b2 = bmesh.new(); ap = b2.verts.new((rd.uniform(-.03, .03), rd.uniform(-.03, .03), z+hh)); ph = rd.uniform(0, 6)
        rg = [b2.verts.new((math.cos(ph+math.tau*k/(2*n_))*r*(1 if k % 2 == 0 else .80), math.sin(ph+math.tau*k/(2*n_))*r*(1 if k % 2 == 0 else .80), z-(.0 if k % 2 else hh*.10)+rd.uniform(-.02, .02)*h)) for k in range(2*n_)]; md = [b2.verts.new((v.co.x*.5, v.co.y*.5, z+hh*.52)) for v in rg]; bt = b2.verts.new((0, 0, z+hh*.10))
        for k in range(2*n_): j = (k+1) % (2*n_); b2.faces.new((rg[k], rg[j], md[j], md[k])); b2.faces.new((md[k], md[j], ap)); b2.faces.new((rg[j], rg[k], bt))
        nf = a._merge(b2); a._fin(nf, cs[i % len(cs)], None, smooth=True)
        if snow:
            for f in nf:
                for l in f.loops:
                    if l.vert.co.z > z+hh*.3: l[a.col] = (*lin(hexc(PAL['snow'])), 1)
pine('pine_a', 6.4, 3.4, ['pined', 'pine', 'pine', 'pinel'], 4, seed=1); pine('pine_b', 8.2, 3.6, ['pined', 'pined', 'pine', 'pine', 'pinel'], 5, seed=2); pine('pine_c', 4.2, 2.7, ['pine', 'pinel', 'pinel'], 3, seed=3); pine('pine_snow', 6.6, 3.5, ['pined', 'pine', 'pine', 'pine'], 4, True, 4); pine('pine_snow_b', 4.6, 2.9, ['pine', 'pine', 'pine'], 3, True, 5)
def tree(n, h, cs, bl, seed):
    a = A(n, grad=.25); rd = random.Random(seed); a.tube([(0, 0, 0), (.05, 0, h*.22), (-.05, .05, h*.5)], h*.045, 'trunk', 8, rf=lambda t: 1.35-.6*t); [a.cyl((0, 0, h*.36), (math.cos(t)*h*.17, math.sin(t)*h*.17, h*.56), h*.022, 'trunk', 6) for t in (.5, 2.6, 4.6)]
    for i, (x, y, z, r) in enumerate(bl): a.ball((x*h, y*h, z*h), r*h, cs[i % len(cs)], 2, (1, 1, .86), .09, seed=seed*10+i)
tree('tree_a', 5.6, ['leaf', 'leafl', 'leafd', 'leaf'], [(0, 0, .72, .25), (.17, -.06, .60, .17), (-.18, .02, .62, .18), (.02, .16, .60, .17), (0, -.13, .84, .14)], 1); tree('tree_b', 4.4, ['leafl', 'leaf', '#c6cf4f'], [(0, 0, .68, .29), (.20, .05, .58, .18), (-.16, -.12, .60, .19), (.02, .05, .88, .17)], 2); tree('tree_autumn', 5.0, ['orange', '#e8a83a', '#d9632f'], [(0, 0, .72, .26), (.17, -.06, .60, .18), (-.18, .02, .62, .19), (.03, .1, .86, .14)], 3)
def bush(n, cs, seed, fl=None):
    a = A(n, grad=.3); rd = random.Random(seed); [a.ball((x, y, z), r, cs[i % len(cs)], 2, (1, 1, .85), .10, seed=seed+i) for i, (x, y, z, r) in enumerate([(0, 0, .42, .55), (.5, .1, .32, .40), (-.48, -.05, .34, .42), (.1, -.35, .28, .36)])]
    if fl: [a.ball((math.cos(t)*rr, -.35+math.sin(t)*.2, .55+.25*math.sin(t*3)), .065, fl, 1) for t, rr in ((.2, .6), (1.2, .3), (2.2, .4), (3.3, .75), (4.2, .5), (5.2, .5), (5.9, .2))]
bush('bush_a', ['leafd', 'leaf', 'leaf'], 3); bush('bush_b', ['leaf', 'leafl', 'leafl'], 9, 'red'); bush('bush_snow', ['snow', 'snowd', 'snow'], 14)
def grass(n, col, tip, k, h, seed):
    a = A(n, ao=0, grad=.0, ground=False); rd = random.Random(seed); c0, c1 = lin(hexc(PAL.get(col, col))), lin(hexc(PAL.get(tip, tip)))
    for i in range(k):
        t = rd.uniform(0, 6.28); r = rd.uniform(0, .32); x, y = math.cos(t)*r, math.sin(t)*r; l = h*rd.uniform(.6, 1.1); w = .05; d = rd.uniform(0, 3.14); ox, oy = math.cos(t)*l*.35, math.sin(t)*l*.35; vs = [a.bm.verts.new(p) for p in ((x-math.cos(d)*w, y-math.sin(d)*w, 0), (x+math.cos(d)*w, y+math.sin(d)*w, 0), (x+ox, y+oy, l))]
        for q in (vs, None):
            f = a.bm.faces.new(q or [a.bm.verts.new(v.co) for v in vs[::-1]]); f.smooth = False
            for lo in f.loops: lo[a.col] = (*(c1 if lo.vert.co.z > .01 else c0), 1)
            a._uv(f, None)
    return a
grass('grass', 'leafd', 'leafl', 11, .5, 1); grass('grass_dry', 'goldd', 'sand', 10, .55, 2); a = grass('flowers', 'leafd', 'leaf', 8, .34, 3); [(a.ball((x, y, z), .075, c, 1, (1, 1, .6)), a.ball((x, y-.01, z+.04), .035, 'yellow', 1)) for x, y, z, c in ((.15, 0, .38, 'white'), (-.12, .1, .44, 'pink'), (0, -.18, .34, 'red'), (-.25, -.1, .36, 'white'))]
def rock(n, r, c, seed, moss=None, sz=.75):
    a = A(n); a.ball((0, 0, r*.35), r, c, 2, (1.1, .95, sz), .17, flat=True, seed=seed); a.ball((r*.95, -r*.3, r*.15), r*.45, c, 2, (1, 1, .8), .17, flat=True, seed=seed+1)
    if moss: a.ball((-.1*r, 0, r*.98*sz+r*.12), r*.55, moss, 2, (1.2, 1.1, .3), .1, seed=seed+2)
rock('rock_a', .8, 'rock', 21, 'grass'); rock('rock_b', 1.4, 'rockd', 22, 'leaf'); rock('rock_sand', 1.2, 'ruin', 23); rock('rock_snow', 1.2, 'rock', 24, 'snow'); rock('cliff', 3.6, 'rock', 25, 'grass', 1.25)
# ---------- lointains
def mount(n, W, H, cs, snow, seed):
    a = A(n, ao=0, grad=.0, ground=False); rd = random.Random(seed); N, Mm = 26, 9; pk = [(rd.uniform(-.7, .7)*W/2, rd.uniform(.5, 1)*H, rd.uniform(.14, .26)*W) for _ in range(5)]+[(0, H, .24*W)]; hgt = lambda x, y: max(p[1]*max(0, 1-math.hypot(x-p[0], y*1.6)/p[2]/1.35)**1.15 for p in pk); V_ = []
    for j in range(Mm):
        for i in range(N): x = -W/2+W*i/(N-1)+rd.uniform(-.3, .3)*W/N; y = -W*.16+W*.32*j/(Mm-1); z = hgt(x, y)*(1+rd.uniform(-.12, .12)); V_.append(a.bm.verts.new((x, y, z)))
    c0, c1, c2 = [lin(hexc(c)) for c in cs]
    for j in range(Mm-1):
        for i in range(N-1):
            for t in ((0, 1, N+1), (0, N+1, N)):
                f = a.bm.faces.new([V_[j*N+i+k] for k in t]); f.smooth = False; f.normal_update(); z = sum(v.co.z for v in f.verts)/3/H; sl = f.normal.z; c = c0 if z < .28 else (c1 if (z < snow or sl < .42) else lin(hexc('#f6faff'))); k = .80+.35*max(0, f.normal.x*.4-f.normal.y*.5+f.normal.z*.5); 
                for l in f.loops: l[a.col] = (*[min(1, x*k) for x in c], 1)
                a._uv(f, None)
mount('mountain_a', 150, 46, ('#5f9a63', '#8d93a8', '#ffffff'), .62, 3); mount('mountain_b', 120, 32, ('#6aa65c', '#7f9a78', '#ffffff'), 2, 4); mount('mountain_sand', 140, 26, ('#e0b777', '#d29a5c', '#ffffff'), 2, 5); mount('mountain_snow', 150, 48, ('#cfe0f0', '#9fb3cc', '#ffffff'), .30, 6)
a = A('island', ground=False); a.ball((0, 0, 0), 9, 'sand', 3, (1.3, 1, .10), .04, seed=2); a.ball((0, 1, .3), 6.5, 'leaf', 3, (1.2, 1, .26), .1, seed=3); [a.ball((x, 1+y, 1.7), 1.6, 'pine', 2, (1, 1, .9), .1) for x, y in ((-3, 0), (-1, 1), (1.6, .3), (3.5, 1))]
for n, bl in (('cloud_a', [(0, 0, 0, 3), (3, .3, -.4, 2.3), (-3, .2, -.5, 2.4), (1.4, -.2, 1.3, 2.1), (-1.3, 0, 1.1, 1.9), (5, 0, -.9, 1.4), (-5, 0, -.9, 1.5)]), ('cloud_b', [(0, 0, 0, 2.2), (2.2, 0, -.3, 1.7), (-2.1, 0, -.4, 1.6), (.6, 0, .9, 1.5)])):
    a = A(n, ao=0, grad=.10, ground=False); [a.ball((x, y, z), r, 'white', 2, (1.05, .8, .72), .03, seed=i, cut=-.32) for i, (x, y, z, r) in enumerate(bl)]
a = A('bird', ao=0, ground=False); a.ball((0, 0, 0), .16, 'white', 1, (.8, 2, .8)); a.prism([(-.0, 0), (.45, .22), (.95, .05), (.45, .10)], .22, 'white', (0, 0, 0)); a.prism([(0, 0), (-.45, .10), (-.95, .05), (-.45, .22)], .22, 'white', (0, 0, 0))
a = A('ship', ground=False); a.prism([(-9, 3.0), (-7.5, 0), (7.5, 0), (9.5, 3.4), (6, 2.6), (-6, 2.6)], 3.6, 'steeld', bev=.12); a.prism([(-9.05, .9), (-8.2, 0), (7.7, 0), (8.2, .9)], 3.7, 'red'); a.box((-1, 0, 3.7), (6, 2.6, 2.2), 'steell', .1); a.box((-1.2, 0, 5.4), (3.6, 2.2, 1.4), 'white', .1); a.box((-1.2, -1.12, 5.6), (3.2, .06, .5), 'glass', .02); a.cyl((-2.6, 0, 6), (-2.6, 0, 8.2), .5, 'red', 12, r2=.42); a.cyl((.6, 0, 6), (.6, 0, 9.4), .08, 'dark', 6); a.cyl((4.6, 0, 2.6), (4.6, 0, 3.5), .8, 'steell', 12, bev=.08); a.cyl((4.6, 0, 3.3), (7.4, 0, 3.9), .14, 'steeld', 8); a.box((-5, 0, 3.2), (2.4, 2, 1.1), 'olive', .06)
# ---------- gare
a = A('rails', ao=.7, grad=0); L = 8
for i in range(10): a.box((0, -L/2+.4+i*.8, .06), (1.9, .34, .12), 'woodd', .02, var=.12)
for x in (-.62, .62): a.box((x, 0, .17), (.09, L, .12), 'steell', .015); a.box((x, 0, .11), (.2, L, .04), 'rustd', 0)
a = A('station'); a.box((0, 0, .45), (16, 5, .9), 'concrete', .08); a.box((0, -2.44, .90), (16, .30, .05), 'yellow', .01); a.box((0, .9, 2.6), (12, 2.8, 3.4), 'white', .06, sides={k: ('brick', '#e0a070') for k in ('-y', '+y', '+x', '-x')}); [a.box((x, -.56, 2.5), (1.2, .14, 1.4), 'white', .03, sides={'-y': 'win'}) for x in (-4.6, -2.6, 2.6, 4.6)]; a.box((0, -.56, 2.1), (1.5, .14, 2.3), 'white', .03, sides={'-y': 'door'}); a.prism([(-3.2, 0), (2.9, 0), (2.9, .2), (.4, 1.5), (-3.2, .25)], 15, 'redd', (0, 0, 4.25), (0, 0, 90), bev=.05); [a.cyl((x, -2.0, .9), (x, -2.0, 4.3), .10, 'olived', 10) for x in (-6.5, -2.2, 2.2, 6.5)]; a.box((0, -2.3, 3.95), (3.4, .12, .8), 'white', .03, sides={'-y': 'sign'}); a.cyl((0, -.7, 5.0), (0, -.55, 5.0), .5, 'white', 16); a.box((0, -.73, 5.12), (.06, .04, .3), 'dark', 0); a.box((.1, -.73, 5.0), (.26, .04, .06), 'dark', 0); [a.box((x, -1.3, 1.15), (1.6, .5, .12), 'wood', .03, 'wood') for x in (-4, 4)]
a = A('signal'); a.box((0, 0, .1), (.5, .5, .2), 'concrete', .03); a.cyl((0, 0, .1), (0, 0, 3.4), .07, 'dark', 8); a.box((0, -.02, 3.5), (.42, .26, 1.1), 'dark', .06); [a.cyl((0, -.14, z), (0, -.20, z), .13, c, 12) for z, c in ((3.82, 'red'), (3.5, 'yellow'), (3.18, 'leaf'))]; [a.box((0, -.05, 2.5), (1.2, .06, .22), 'white', .02, r=(0, s*45, 0), sides={'-y': 'hazred'}) for s in (-1, 1)]
a = A('tunnel'); o = arc(5.6, 0, 180, 16, 0, 1.6, 1, .84); i_ = arc(4.9, 180, 0, 16, 0, 1.6, 1, .82); pr = [(8.5, 0), (8.5, 8.4), (-8.5, 8.4), (-8.5, 0), (-4.9, 0)]+i_+[(4.9, 0)]; a.prism(pr, 1.4, 'white', (0, 0, 0), endtex=None); a.bm.faces.ensure_lookup_table()
for f in a.bm.faces:
    for l in f.loops: l[a.col] = (*lin(hexc('#cbb89a')), 1)
a.prism([(5.6, 0)]+o+[(-5.6, 0), (-4.9, 0)]+i_+[(4.9, 0)], .3, 'concreted', (0, -.8, 0), smooth=False); a.box((0, -.8, 7.5), (5, .2, 1.3), 'white', .04, sides={'-y': 'duckwarn' if False else 'flag'}); a.box((0, 0, 8.55), (17.6, 1.8, .4), 'concrete', .08); [a.ball((x, .6, 8.8), 1.6, 'leaf', 2, (1.4, 1, .6), .1) for x in (-6.5, -2.2, 3, 7)]
a = A('tunnel_ring', ground=False, ao=.6); a.prism([(5.5, 0)]+arc(5.5, 0, 180, 12, 0, 1.6, 1, .84)+[(-5.5, 0), (-4.9, 0)]+arc(4.9, 180, 0, 12, 0, 1.6, 1, .82)+[(4.9, 0)], 8, '#8b8074', smooth=False); [a.box((x, 0, 3.6), (.2, .8, .2), 'yellow', .04) for x in (-4.7, 4.7)]; a.prism([(5.0, 0)]+arc(5.0, 0, 180, 12, 0, 1.6, 1, .84)+[(-5.0, 0), (-4.7, 0)]+arc(4.7, 180, 0, 12, 0, 1.6, 1, .82)+[(4.7, 0)], .5, 'steeld')
# ---------- foret / desert / neige / port
a = A('woodbridge', ao=.7); [a.box((0, -3.75+i*.5, .02), (8.0, .44, .12), 'wood', .02, 'wood', var=.10) for i in range(16)]; [(a.box((x, 0, .95), (.14, 8, .14), 'woodd', .03), [a.box((x, y, .5), (.18, .18, 1.1), 'woodd', .03) for y in (-3, -1, 1, 3)]) for x in (-3.95, 3.95)]
a = A('stump'); a.cyl((0, 0, 0), (0, 0, .5), .42, 'trunk', 12, r2=.34); a.cyl((0, 0, .5), (0, 0, .52), .30, 'woodl', 12); a.ball((.35, -.1, .12), .2, 'leaf', 1); [a.cyl((x, -.3, .0), (x, -.3, .2), .04, 'cream', 6) or a.ball((x, -.3, .22), .11, 'red', 2, (1, 1, .6)) for x in (-.2, .05)]
a = A('campfire'); [a.ball((math.cos(t)*.5, math.sin(t)*.5, .1), .16, 'rock', 1) for t in np.linspace(0, 6.28, 9)[:-1]]; [a.cyl((math.cos(t)*.4, math.sin(t)*.4, .1), (0, 0, .5), .06, 'trunk', 6) for t in (0, 1.6, 3.1, 4.7)]; a.cyl((0, 0, .12), (0, 0, .95), .24, 'orange', 7, r2=.0); a.cyl((.05, -.03, .12), (.05, -.03, .7), .15, 'yellow', 6, r2=.0)
def cactus(n, h, arms, seed):
    a = A(n, grad=.2); a.cyl((0, 0, 0), (0, 0, h), h*.12, 'cactus', 10); a.ball((0, 0, h), h*.12, 'cactus', 2); [(a.tube([(0, 0, z), (s*h*.24, 0, z), (s*h*.27, 0, z+.08*h), (s*h*.27, 0, z+h*.28)], h*.075, 'cactus', 8), a.ball((s*h*.27, 0, z+h*.28), h*.075, 'cactus', 1)) for s, z in arms]; a.ball((0, -.05, h*1.12), h*.05, 'pink', 1)
cactus('cactus_a', 3.0, [(1, 1.2), (-1, 1.6)], 1); cactus('cactus_b', 1.8, [(1, .8)], 2)
a = A('ruins'); [(a.cyl((x, 0, 0), (x, 0, h), .42, 'ruin', 12, r2=.36), a.box((x, 0, .12), (1.1, 1.1, .24), 'ruin', .05), a.box((x, 0, h+.1), (1.0, 1.0, .22), 'ruin', .05) if h > 3 else None) for x, h in ((-2.4, 4.0), (0, 4.0), (2.4, 2.1))]; a.box((-1.2, 0, 4.45), (3.8, 1.0, .5), 'ruin', .07); a.cyl((3.6, -1.4, .36), (5.2, -.8, .36), .36, 'ruin', 12)
a = A('dune', ao=0, grad=.12, ground=False); a.ball((0, 0, 0), 6, '#efcb86', 3, (1.5, 1, .30), .06, seed=6); a = A('snowbank', ao=0, grad=.10, ground=False); a.ball((0, 0, 0), 4, 'snow', 3, (1.5, 1, .28), .07, seed=7); a.ball((3, .4, 0), 2.6, 'snow', 2, (1.3, 1, .35), .05, seed=8)
a = A('palm', grad=.2); a.tube([(0, 0, 0), (.15, 0, 1.6), (.5, 0, 3.2), (1.0, 0, 4.6)], .19, 'trunk', 8, rf=lambda t: 1.25-.55*t)
for i in range(8):
    t = math.tau*i/8+.2; dx, dy = math.cos(t), math.sin(t); P = [Vector((1+dx*r, dy*r, 4.65+.55*math.sin(r*1.25)-.32*r*r*.55)) for r in np.linspace(0, 2.3, 6)]; sd = Vector((-dy, dx, 0))
    for j in range(5): w0, w1 = [.42*math.sin(math.pi*min(1, (q+.35)/5.6)) for q in (j, j+1)]; [a.quad([P[j]+sd*w0*s-Vector((0, 0, .14*w0*2)), P[j+1]+sd*w1*s-Vector((0, 0, .14*w1*2)), P[j+1], P[j]][::s], 'leaf' if i % 2 else 'leafd', None, True) for s in (1, -1)]
[a.ball((1+math.cos(t)*.2, math.sin(t)*.2, 4.45), .15, 'brown', 1) for t in (0, 2, 4)]
a = A('icerock'); [a.cyl((x, y, -.1), (x+dx, y, h), r, 'ice', 6, r2=r*.25, smooth=False) for x, y, h, r, dx in ((0, 0, 2.6, .7, .2), (.8, .2, 1.6, .5, .5), (-.8, -.1, 1.9, .5, -.4))]
a = A('igloo'); a.ball((0, 0, 0), 2.4, 'snow', 3, (1, 1, .85), 0, cut=0); a.cyl((0, -1.8, .7), (0, -2.9, .7), .95, 'snowd', 14, bev=.08); a.cyl((0, -2.88, .62), (0, -2.93, .62), .68, 'navyd', 14); a.cyl((.8, .6, 1.7), (.8, .6, 2.6), .16, 'dark', 8)
a = A('snowman'); [a.ball((0, 0, z), r, 'snow', 2) for z, r in ((.45, .5), (1.1, .36), (1.6, .27))]; a.cyl((0, -.25, 1.58), (0, -.62, 1.55), .06, 'orange', 8, r2=.01); [a.ball((x, -.24, 1.68), .035, 'black', 1) for x in (-.09, .09)]; a.ball((0, 0, 1.68), .31, 'olive', 2, (1.05, 1.05, .8), cut=0); a.tube([(math.cos(t)*.29, math.sin(t)*.29, 1.36) for t in np.linspace(0, 6.28, 13)[:-1]], .07, 'red', 6, closed=True)
a = A('crane'); [a.box((x, y, 4), (.4, .4, 8), 'yellow', .05) for x in (-2, 2) for y in (-1.6, 1.6)]; [a.box((0, y, z), (4.2, .3, .3), 'yellow', .04) for y in (-1.6, 1.6) for z in (3, 6)]; a.box((0, 0, 8.2), (5, 4, .5), 'orange', .06); a.box((0, -4.5, 9.0), (1.0, 16, .7), 'yellow', .06, sides={'+x': 'hazard', '-x': 'hazard'}); a.box((0, 2.2, 9.2), (2.2, 2.4, 1.6), 'steell', .08); a.box((0, .9, 9.3), (1.6, .1, .8), 'glass', .02); [a.cyl((x, -9, 8.7), (x, -9, 4.2), .04, 'dark', 4) for x in (-.3, .3)]; a.box((0, -9, 3.0), (2.0, 4.6, 2.2), 'blue', .04, sides={'+x': 'cont', '-x': 'cont', '-y': 'corr'})
a = A('contstack')
for i, (x, z, c, r) in enumerate(((0, 0, 'red', 0), (2.3, 0, 'blue', 0), (0, 2.45, 'yellow', 4), (2.2, 2.45, 'teal', -3), (1.1, 4.9, 'olive', 2))): a.box((x-1.1, 0, z+1.2), (2.05, 6, 2.38), c, .05, sides={'+x': 'cont', '-x': 'cont', '-y': 'corr', '+y': 'corr', '+z': 'corr'}, r=(0, 0, r))
a = A('bollard'); a.cyl((0, 0, 0), (0, 0, .55), .22, 'dark', 12, bev=.03); a.cyl((0, 0, .52), (0, 0, .75), .34, 'yellow', 12, bev=.06)
a = A('buoy', ground=False); a.cyl((0, 0, -.2), (0, 0, .7), .8, 'red', 14, bev=.1); a.cyl((0, 0, .6), (0, 0, 2.2), .45, 'white', 10, r2=.12); a.ball((0, 0, 2.35), .2, 'yellow', 2)
main('scenery')
