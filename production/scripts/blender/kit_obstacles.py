import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(5); PT = 2.5     # hauteur des plateformes
def obs_(n, **k): return A(n, kind='obstacle', **k)
# ---------- a contourner
a = obs_('crates_a'); a.box((-.50, .02, .5), (.96, .96, .96), 'white', .04, 'crateA', (0, 0, 3)); a.box((.50, -.03, .5), (.96, .96, .96), 'white', .04, 'crateB', (0, 0, -4)); a.box((-.05, .0, 1.47), (.96, .96, .96), 'white', .04, 'crateC', (0, 0, 9)); a.box((.48, .72, .36), (.62, .5, .7), 'white', .03, 'crateA'); a.box((-.42, .1, 2.08), (.5, .46, .26), 'olive', .03); a.box((-.42, -.13, 2.08), (.12, .03, .10), 'gold', .01)
a = obs_('crates_b'); a.box((0, 0, .62), (1.86, 1.2, 1.24), 'white', .05, 'crateB'); a.box((-.42, 0, 1.70), (.92, .92, .92), 'white', .04, 'crateA', (0, 0, -7)); a.box((.50, .05, 1.58), (.68, .68, .68), 'white', .04, 'crateC', (0, 0, 12)); a.cyl((.52, .05, 1.92), (.52, .05, 2.02), .16, 'gold', 12, bev=.02)
a = obs_('crates_c')
for z, n in ((.16, 1), (.16, -1)): a.box((n*.48, 0, .07), (.9, 1.1, .14), 'wood', .02, 'wood')
a.box((-.48, 0, .66), (.88, 1.0, 1.0), 'white', .04, 'crateC'); a.box((.48, 0, .66), (.88, 1.0, 1.0), 'white', .04, 'crateA'); a.box((0, 0, 1.62), (1.7, .95, .9), 'white', .05, 'crateB'); a.box((0, 0, 1.62), (.14, 1.0, .95), 'brown', .02); a.star((0, -.50, 1.62), .20, .06, 'gold')
def truck(name, cab, cabd, cargo, tex, tt='white'):
    a = obs_(name); a.box((0, 0, .52), (1.5, 6.2, .24), 'dark', .04)
    for y in (-2.25, 1.0, 2.2):
        for x in (-.82, .82): a.wheel((x, y, .46), .46, .34, hub=cab)
    a.box((0, -2.35, 1.12), (1.9, 1.5, 1.0), cab, .12, seg=2); a.box((0, -1.95, 1.92), (1.78, 1.0, .85), cab, .14, seg=2, taper=(.9, .86)); a.box((0, -2.41, 1.95), (1.44, .1, .52), 'glass', .03, r=(-9, 0, 0)); a.box((-.36, -2.47, 1.95), (.16, .05, .5), 'white', .01, r=(-9, 0, 24)); a.box((.905, -1.95, 1.95), (.06, .6, .42), 'glass', .02); a.box((-.905, -1.95, 1.95), (.06, .6, .42), 'glass', .02)
    a.box((0, -3.13, 1.05), (1.15, .1, .62), 'white', .03, sides={'-y': 'grille'}); a.box((0, -3.22, .58), (2.0, .2, .28), cabd, .07); a.star((0, -3.0, 1.52), .16, .06, 'gold')
    for x in (-.74, .74): a.cyl((x, -3.08, 1.12), (x, -3.22, 1.12), .17, 'steell', 14, bev=.02); a.cyl((x, -3.2, 1.12), (x, -3.24, 1.12), .13, 'yellow', 14); a.box((x, -2.35, .99), (.42, 1.1, .12), cabd, .05); a.box((x*1.30, -2.6, 1.9), (.10, .06, .30), 'dark', .02)
    a.box((0, 1.15, .74), (1.94, 3.9, .18), cabd, .04); a.prism(rrect(1.94, 1.72, .24, 3, 0, PT-.86), 3.8, cargo, (0, 1.15, 0), bev=.03, smooth=True, sidetex=tex, endtex='star' if tt == 'white' else None)
    for y in (-.3, .65, 1.6, 2.55): a.prism(rrect(2.0, 1.76, .25, 3, 0, PT-.87), .09, cabd, (0, y, 0), smooth=True)
    a.box((0, 3.08, .62), (1.9, .12, .22), 'yellow', .03, 'hazard'); return a
truck('truck_olive', 'olive', 'olived', 'khaki', 'canvas'); truck('truck_camo', 'olivel', 'olived', 'white', 'camo'); truck('truck_supply', 'teal', 'navyd', 'cream', 'canvas')
a = obs_('tank')
for x in (-.70, .70):
    a.prism([(-1.75, .38), (-1.45, .06), (1.45, .06), (1.75, .38), (1.60, .78), (-1.60, .78)], .50, 'rubber', (x, 0, 0), (0, 0, 90), bev=.05)
    for y in (-1.2, -.6, 0, .6, 1.2): a.cyl((x-.27, y, .36), (x+.27, y, .36), .25, 'olived', 14, bev=.03); a.cyl((x-.29, y, .36), (x+.29, y, .36), .09, 'steel', 8)
    a.box((x, 0, .84), (.58, 3.4, .10), 'olive', .03)
a.box((0, 0, .82), (1.5, 3.1, .56), 'olive', .12, seg=2, taper=(.9, .88)); a.cyl((0, .15, 1.08), (0, .15, 1.62), .78, 'olivel', 18, r2=.62, bev=.10); a.box((0, .75, 1.32), (.95, .55, .42), 'olived', .08); a.cyl((0, -.45, 1.34), (0, -2.05, 1.42), .115, 'olived', 12); a.cyl((0, -1.95, 1.415), (0, -2.35, 1.435), .165, 'dark', 12, bev=.03); a.cyl((.22, .30, 1.60), (.22, .30, 1.74), .26, 'olived', 14, bev=.03); a.tube([(-.35, .5, 1.6), (-.38, .62, 2.3), (-.45, .8, 2.7)], .018, 'dark', 6); a.ball((-.45, .8, 2.72), .05, 'red', 1); a.star((0, -1.44, .92), .22, .07, 'gold', (-28, 0, 0))
for x in (-.5, .5): a.cyl((x, -1.42, .92), (x, -1.60, .92), .11, 'steell', 12); a.cyl((x, -1.6, .92), (x, -1.62, .92), .085, 'yellow', 12)
def jeep(name, c, d, top):
    a = obs_(name)
    for x in (-.78, .78):
        for y in (-1.15, 1.15): a.wheel((x, y, .40), .40, .32, hub=c)
        a.box((x, -1.15, .84), (.42, 1.0, .12), d, .05); a.box((x, 1.15, .84), (.42, .95, .12), d, .05); a.cyl((x*.72, -1.86, .84), (x*.72, -1.95, .84), .15, 'steell', 14, bev=.02); a.cyl((x*.72, -1.95, .84), (x*.72, -1.97, .84), .115, 'yellow', 14); a.box((x*1.12, -.45, 1.35), (.1, .05, .18), 'dark', .02)
    a.box((0, .1, .68), (1.5, 3.4, .46), c, .08, seg=2); a.box((0, -1.2, 1.0), (1.34, 1.35, .34), c, .10, seg=2); a.box((0, -1.88, .84), (.72, .06, .36), 'white', .02, sides={'-y': 'grille'}); a.box((0, -2.02, .50), (1.7, .16, .2), 'dark', .05); a.box((0, -.52, 1.42), (1.42, .07, .58), d, .03, r=(-14, 0, 0)); a.box((0, -.555, 1.42), (1.24, .07, .42), 'glass', .01, r=(-14, 0, 0))
    for x in (-.36, .36): a.box((x, .28, 1.02), (.5, .5, .16), 'brown', .05); a.box((x, .55, 1.30), (.5, .14, .5), 'brown', .05)
    a.tube([(-.68, .95, .9), (-.68, .95, 1.78), (.68, .95, 1.78), (.68, .95, .9)], .045, 'dark', 8); a.wheel((0, 1.92, .95), .36, .22, hub=c, ax='y'); a.star((0, -1.2, 1.175), .20, .02, 'white', (90, 0, 0)); a.tube([(.62, 1.6, .9), (.66, 1.75, 1.9), (.72, 2.1, 2.5)], .015, 'dark', 5); a.quad([(.70, 1.95, 2.18), (.72, 2.55, 2.20), (.76, 2.55, 2.55), (.74, 2.02, 2.50)], 'white', 'red5', True)
    if top: a.box((0, .5, 1.86), (1.46, 1.75, .10), top, .05); a.box((0, 1.33, 1.45), (1.4, .06, .7), top, .02)
jeep('jeep', 'olive', 'olived', None); jeep('jeep_sand', 'khaki', 'tan', 'canvas' in PAL and 'cream' or 'cream')
def container(name, c, d):
    a = obs_(name); L = 6.0; a.box((0, 0, PT/2+.03), (1.96, L, PT-.06), c, .03, sides={'+x': 'cont', '-x': 'cont', '-y': 'corr', '+y': 'corr', '+z': 'corr'})
    for x in (-.97, .97):
        for y in (-L/2, L/2): a.box((x, y, PT/2), (.13, .13, PT), d, .03)
        for z in (.07, PT-.07): a.box((x, 0, z), (.12, L, .13), d, .03)
    for y in (-L/2, L/2):
        for z in (.07, PT-.07): a.box((0, y, z), (1.9, .12, .13), d, .03)
    for x in (-.55, -.2, .2, .55): a.cyl((x, -L/2-.06, .15), (x, -L/2-.06, PT-.15), .028, 'steell', 6)
    a.box((-.2, -L/2-.09, 1.15), (.26, .05, .07), 'steeld', .01); a.box((.2, -L/2-.09, 1.15), (.26, .05, .07), 'steeld', .01); a.box((0, -L/2-.02, 1.95), (.5, .05, .36), 'white', .01, sides={'-y': 'duckwarn'})
container('container_red', 'red', 'redd'); container('container_blue', 'blue', 'navy'); container('container_green', 'olive', 'olived'); container('container_yellow', 'yellow', 'goldd')
a = obs_('boulder'); a.ball((0, 0, .75), 1.0, 'rock', 3, (.98, .95, .95), .13, seed=3); a.ball((.55, -.5, .28), .45, 'rockd', 2, noise=.12, seed=8); a.ball((-.62, -.45, .22), .34, 'rock', 2, noise=.12, seed=9); a.ball((-.15, .1, 1.60), .42, 'grass', 2, (1.2, 1.1, .32), .1, seed=4); a.ball((.35, -.1, 1.52), .28, 'leafl', 2, (1.2, 1.1, .35), .1, seed=6)
def bags(a, rows, w, y0=0, col='tan', dz=.23):
    for j, n in enumerate(rows):
        for i in range(n): x = (i-(n-1)/2)*(w/max(rows)); a.ball((x, y0+random.uniform(-.03, .03), .13+j*dz), .5, col, 2, (w/max(rows)*1.08, .46, .30), .05, var=.10, seed=i*7+j*13)
a = obs_('sandwall'); bags(a, [4, 3, 4, 3, 4, 3, 4, 3], 2.0, 0); bags(a, [4, 3, 4], 2.0, -.36); a.box((0, .25, 1.0), (1.8, .12, 1.8), 'wood', .02, 'wood'); a.box((0, -.30, 1.35), (.78, .05, .52), 'white', .02, sides={'-y': 'stop'})
# ---------- a sauter (bandes jaunes/noires, H <= .9)
a = obs_('barrier_low'); a.box((0, 0, .62), (2.0, .16, .34), 'white', .03, sides={'-y': 'hazard', '+y': 'hazard'}); a.box((0, 0, .28), (1.8, .10, .16), 'white', .02, sides={'-y': 'hazard', '+y': 'hazard'})
for x in (-.78, .78): a.box((x, 0, .42), (.13, .22, .84), 'steeld', .03); a.box((x, 0, .05), (.22, .8, .10), 'dark', .03); a.cyl((x, 0, .84), (x, 0, .92), .10, 'dark', 10); a.ball((x, 0, .97), .10, 'orange', 2)
a = obs_('crate_low'); a.box((-.50, 0, .38), (.90, .8, .74), 'white', .04, 'crateA', (0, 0, 2)); a.box((.50, .03, .36), (.86, .76, .70), 'white', .04, 'crateB', (0, 0, -4)); a.box((0, -.40, .76), (1.9, .06, .10), 'white', .01, 'hazard')
a = obs_('tyres')
for i, x in enumerate((-.68, 0, .68)):
    for j in range(3): a.tube([(x+.02*j+math.cos(t)*.24, math.sin(t)*.24, .13+j*.24) for t in np.linspace(0, math.tau, 13)[:-1]], .125, ['rubber', 'white', 'rubber'][j] if i != 1 else ['red', 'rubber', 'red'][j], 8, closed=True)
a = obs_('log'); a.cyl((-1.0, 0, .40), (1.0, 0, .40), .38, 'trunk', 14, bev=.05, var=.0); a.cyl((-1.01, 0, .40), (1.01, 0, .40), .30, 'woodl', 14); a.cyl((-1.02, 0, .40), (1.02, 0, .40), .17, 'wood', 12); a.cyl((.35, -.1, .7), (.45, -.25, .95), .10, 'trunk', 8, r2=.07); a.ball((-.4, -.05, .76), .30, 'grass', 2, (1.3, .8, .3), .1, seed=2); a.box((0, -.40, .40), (.5, .02, .30), 'white', .005, sides={'-y': 'hazard'})
for x in (-.75, .75): a.ball((x, -.3, .10), .2, 'rock', 1, seed=int(x*9))
a = obs_('sandbags_low'); bags(a, [4, 3, 4], 2.05); a.box((0, -.27, .42), (.9, .05, .22), 'white', .02, sides={'-y': 'hazard'})
a = obs_('hedgehog')
for r in ((45, 0, 0), (-45, 0, 0), (0, 52, 0)): a.box((0, 0, .46), (.16, .16, 1.15) if r[1] == 0 else (.16, .16, 1.9), 'rustd', .03, r=r)
a.tube([(-.95+i*.0475, .28*math.sin(i*.9), .42+.28*math.cos(i*.9)) for i in range(41)], .016, 'steell', 4); a.box((0, -.32, .46), (.7, .04, .22), 'white', .01, sides={'-y': 'hazard'})
a = obs_('mud', ground=False, ao=0, grad=0); a.cyl((0, 0, .0), (0, 0, .035), 1.0, 'brown', 20, r2=.94); a.cyl((0, 0, .03), (0, 0, .045), .82, '#8a5c3a', 18, r2=.78)
for x, y, r in ((.3, -.3, .12), (-.35, .2, .16), (.1, .4, .08)): a.ball((x, y, .05), r, '#a87850', 2, (1, 1, .5))
a = obs_('ditch', ground=False, ao=0, grad=0); a.box((0, 0, .02), (2.1, 1.7, .04), 'woodd', .015); a.box((0, 0, .045), (1.86, 1.42, .02), 'black', 0); a.box((0, -.90, .10), (2.1, .14, .20), 'white', .03, sides={'-y': 'hazard', '+z': 'hazard'}); a.box((0, .90, .10), (2.1, .14, .20), 'white', .03, sides={'+z': 'hazard'})
# ---------- glisser dessous (rouge/blanc, vide sous 1.02 m)
a = obs_('barrier_high')
for x in (-1.0, 1.0): a.box((x, 0, 1.15), (.16, .2, 2.3), 'steell', .03); a.box((x, 0, .08), (.34, .6, .16), 'dark', .04); a.ball((x, 0, 2.40), .12, 'red', 2)
a.box((0, 0, 1.28), (2.0, .14, .42), 'white', .03, sides={'-y': 'hazred', '+y': 'hazred'}); a.box((0, 0, 1.92), (2.0, .12, .60), 'white', .03, sides={'-y': 'arrow' if False else 'hazred', '+y': 'hazred'}); a.box((0, -.08, 1.92), (.60, .05, .60), 'white', .02, sides={'-y': 'stop'})
a = obs_('sign_hang')
for x in (-1.0, 1.0): a.cyl((x, 0, 0), (x, 0, 2.75), .085, 'woodd', 10); a.box((x, 0, .06), (.3, .3, .12), 'concreted', .03)
a.box((0, 0, 2.62), (2.3, .16, .16), 'woodd', .03, 'wood'); a.box((0, 0, 1.68), (1.86, .14, 1.16), 'white', .04, sides={'-y': 'signB', '+y': 'signB'}); a.box((0, 0, 1.12), (1.90, .16, .12), 'white', .02, sides={'-y': 'hazred', '+y': 'hazred'})
for x in (-.7, .7): a.cyl((x, 0, 2.2), (x, 0, 2.6), .025, 'steeld', 6)
a = obs_('pipes')
for x in (-1.02, 1.02): a.box((x, 0, .8), (.22, .5, 1.6), 'concrete', .04); a.box((x, 0, 2.05), (.16, .3, .9), 'steeld', .03)
for z, c, r in ((1.34, 'orange', .25), (1.86, 'steell', .22), (2.28, 'olive', .17)): a.cyl((-1.1, 0, z), (1.1, 0, z), r, c, 14); [a.cyl((x-.05, 0, z), (x+.05, 0, z), r+.045, 'steeld', 14, bev=.01) for x in (-.55, .55)]
a.box((0, -.27, 1.18), (.9, .03, .16), 'white', .01, sides={'-y': 'hazred'}); a.cyl((0, -.22, 1.34), (0, -.36, 1.34), .06, 'steeld', 8); a.tube([(math.cos(t)*.16, -.36, 1.34+math.sin(t)*.16) for t in np.linspace(0, math.tau, 13)[:-1]], .03, 'red', 6, closed=True)
a = obs_('gate_half')
for x in (-1.02, 1.02): a.box((x, 0, 1.45), (.24, .5, 2.9), 'concrete', .04, 'brick')
a.box((0, 0, 2.78), (2.3, .56, .32), 'olive', .05); a.box((0, 0, 1.86), (1.84, .12, 1.56), 'steell', .02, sides={'-y': 'corr', '+y': 'corr'}); a.box((0, 0, 1.14), (1.86, .18, .20), 'white', .03, sides={'-y': 'hazred', '+y': 'hazred'}); a.cyl((0, -.30, 2.78), (0, -.40, 2.78), .12, 'red', 12); a.ball((0, -.42, 2.78), .10, 'orange', 2)
a = obs_('camo_net')
for x in (-1.02, 1.02):
    for y in (-.7, .7): a.cyl((x, y, 0), (x, y, 1.75), .06, 'woodd', 8)
a.prism([(-1.15, 1.62), (-.6, 1.86), (0, 1.96), (.6, 1.86), (1.15, 1.62), (1.12, 1.52), (.6, 1.74), (0, 1.84), (-.6, 1.74), (-1.12, 1.52)], 1.8, 'white', sidetex='net', endtex='net'); a.box((0, -.86, 1.34), (2.1, .06, .62), 'white', .02, sides={'-y': 'net'}); a.box((0, -.90, 1.12), (2.1, .06, .16), 'white', .02, sides={'-y': 'hazred'})
# ---------- rampes et mobiles
a = obs_('ramp'); L = 5.0; a.prism([(-L/2, 0), (L/2, 0), (L/2, PT), (L/2-.15, PT), (-L/2, .08)], 1.9, 'olive', (0, 0, 0), (0, 0, 90), bev=.02)
an = math.degrees(math.atan2(PT, L-.15)); a.box((0, 0, PT/2+.06), (1.7, math.hypot(PT, L-.2), .05), 'steell', .01, 'plate', (an, 0, 0))
for x in (-.90, .90): a.box((x, 0, PT/2+.10), (.14, math.hypot(PT, L-.2), .16), 'white', .03, r=(an, 0, 0), sides={'+z': 'hazard', '+x': 'hazard', '-x': 'hazard'})
for i in (0, 1): a.at((0, -1.0+i*1.7, .60+i*.85), (an, 0, 0)).prism([(-.55, -.28), (0, .22), (.55, -.28), (.55, .02), (0, .52), (-.55, .02)], .05, 'yellow', (0, 0, .09), (-90, 0, 0)); a.reset()
a = obs_('barrel_roll', ground=False); a.cyl((-.62, 0, .42), (.62, 0, .42), .40, 'red', 16, bev=.03); [a.cyl((x-.03, 0, .42), (x+.03, 0, .42), .43, 'redd', 16) for x in (-.35, .35)]; a.cyl((-.10, 0, .42), (.10, 0, .42), .405, 'yellow', 16); a.cyl((.62, 0, .55), (.64, 0, .55), .08, 'dark', 8)
a = obs_('gate_auto')      # bras pivotant : origine sur le pivot
a.box((-1.05, 0, .55), (.36, .5, 1.1), 'yellow', .06); a.box((-1.05, -.26, .75), (.22, .03, .3), 'dark', .01); a.ball((-1.05, 0, 1.20), .12, 'red', 2)
a = obs_('gate_arm', ground=False, ao=.3); a.box((1.05, 0, 0), (2.1, .12, .20), 'white', .03, sides={'-y': 'hazred', '+y': 'hazred'}); a.box((-.22, 0, 0), (.36, .22, .34), 'dark', .04); a.box((1.4, 0, -.12), (.4, .06, .24), 'white', .02, sides={'-y': 'stop'})
a = obs_('crate_drop', ground=False); a.box((0, 0, .5), (1.05, 1.05, 1.0), 'white', .05, 'crateB'); a.box((0, 0, .5), (.14, 1.10, 1.05), 'brown', .02); a.box((0, 0, .5), (1.10, .14, 1.05), 'brown', .02); a.cyl((0, 0, 1.0), (0, 0, 1.1), .1, 'gold', 10)
a = obs_('chute', ground=False, ao=.5)
for i in range(10):
    c = ['orange', 'cream'][i % 2]; P = []
    for j in range(5): t = math.radians(8+82*j/4); P.append([(math.cos(math.tau*(i+k)/10)*1.35*math.sin(t), math.sin(math.tau*(i+k)/10)*1.35*math.sin(t), 2.7+.95*math.cos(t)) for k in (0, 1)])
    for j in range(4): a.quad([P[j+1][0], P[j+1][1], P[j][1], P[j][0]], c, two=True)
    a.tube([P[4][0], (0, 0, 1.05)], .012, 'cream', 3)
# ---------- trains (jouables : toit a PT)
def wagon(name, c, d, tex, stexe=None, vip=False, rust=False):
    a = obs_(name); L = 7.6; a.box((0, 0, .50), (1.6, L, .24), 'dark', .04)
    for y in (-2.6, 2.6):
        a.box((0, y, .40), (1.3, 1.6, .24), 'steeld', .05)
        for dy in (-.48, .48): [a.cyl((x-.06, y+dy, .34), (x+.06, y+dy, .34), .32, 'rustd' if rust else 'steeld', 14, bev=.02) for x in (-.72, .72)]
    a.box((0, 0, PT/2+.34), (2.0, L-.2, PT-.80), c, .07, seg=2, sides={'+x': tex, '-x': tex}); a.box((0, 0, PT-.03), (2.06, L-.1, .14), d, .05, 'plate' if not rust else 'rust'); a.box((0, 0, .72), (2.06, L-.12, .16), d, .04)
    for y in (-L/2+.02, L/2-.02): a.box((0, y, .55), (.3, .3, .16), 'steeld', .03); a.box((0, y*.985, 1.55), (.8, .10, 1.5), d, .03)
    if vip:
        for y in (-2.6, -1.3, 0, 1.3, 2.6): a.box((0, y, 1.72), (2.05, .72, .62), 'gold', .05); a.box((0, y, 1.72), (2.08, .58, .48), 'sky', .03)
        a.box((0, 0, 1.18), (2.05, L-.24, .10), 'gold', .02); a.box((0, 0, 2.20), (2.05, L-.24, .08), 'gold', .02); a.box((0, -L/2+.08, 1.75), (1.3, .06, .5), 'white', .02, sides={'-y': 'vip'})
    else:
        a.box((0, 0, 1.45), (2.07, 1.5, 1.45), d, .04, sides={'+x': 'crateB' if not rust else 'rust', '-x': 'crateB' if not rust else 'rust'}); a.box((0, -L/2+.08, 1.85), (1.4, .06, .5), 'white', .02, sides={'-y': 'rusty' if rust else 'duckwarn'})
        for y in (-3.1, -1.7, 1.7, 3.1): a.box((0, y, 1.45), (2.05, .10, 1.62), d, .03)
def loco(name, c, d, acc, front, rust=False, vip=False):
    a = obs_(name); L = 7.6; a.box((0, 0, .52), (1.7, L, .26), 'dark', .05)
    for y in (-2.5, -1.5, -.5, .5): [a.cyl((x-.07, y, .44), (x+.07, y, .44), .42, acc if vip else ('rustd' if rust else 'red'), 16, bev=.02) or a.cyl((x-.09, y, .44), (x+.09, y, .44), .14, 'steell', 8) for x in (-.80, .80)]
    for x in (-.93, .93): a.box((x, -1.0, .44), (.06, 2.4, .12), 'steell', .02); a.wheel((x*.86, 2.6, .36), .36, .12, 'steeld', acc)
    a.cyl((0, -3.45, 1.45), (0, 1.2, 1.45), .80, c, 20, bev=.05, tex='rust' if rust else None); a.cyl((0, -3.62, 1.45), (0, -3.42, 1.45), .84, d, 20, bev=.05); a.cyl((0, -3.72, 1.45), (0, -3.6, 1.45), .62, 'dark', 18, bev=.03); a.box((0, -3.74, 1.45), (.9, .06, .34), 'white', .02, sides={'-y': front})
    for y in (-2.4, -1.2, 0): a.cyl((0, y-.06, 1.45), (0, y+.06, 1.45), .835, acc, 20)
    a.cyl((0, -2.85, 2.1), (0, -2.85, 2.95), .22, d, 14, r2=.30, bev=.02); a.cyl((0, -2.85, 2.88), (0, -2.85, 3.02), .36, acc, 14, bev=.03); a.ball((0, -1.7, 2.24), .30, acc, 2, (1, 1, .9)); a.cyl((0, -.6, 2.2), (0, -.6, 2.5), .13, acc, 12, bev=.03)
    a.box((0, 2.4, 1.70), (2.04, 2.4, 2.1), c, .08, seg=2, sides={'+x': 'rust', '-x': 'rust'} if rust else None); a.box((0, 2.35, 2.80), (2.26, 2.8, .16), d, .07); a.box((0, 2.3, 2.05), (2.08, 1.1, .72), 'glass' if not rust else 'dark', .04); a.box((0, 1.17, 2.15), (1.5, .06, .6), 'glass' if not rust else 'dark', .03)
    a.prism([(-1.0, .10), (1.0, .10), (.85, .72), (-.85, .72)], .12, acc if not rust else 'rustd', (0, -3.95, 0), (22, 0, 0), bev=.03)
    for x in (-.55, 0, .55): a.box((x, -4.02, .40), (.10, .10, .60), d, .02, r=(22, 0, 0))
    a.cyl((0, -3.5, 2.32), (0, -3.78, 2.32), .24, d, 14, bev=.02); a.cyl((0, -3.78, 2.32), (0, -3.81, 2.32), .19, 'yellow' if not rust else 'brown', 14)
    if vip: a.star((0, -3.80, 1.84), .22, .06, 'gold'); a.box((0, 2.4, 1.05), (2.08, 2.42, .10), 'gold', .02); a.quad([(-1.03, 1.5, .95), (-1.03, 3.4, .95), (-1.03, 3.4, 1.55), (-1.03, 1.5, 1.55)][::-1], 'white', 'vip'); a.quad([(1.03, 1.5, .95), (1.03, 3.4, .95), (1.03, 3.4, 1.55), (1.03, 1.5, 1.55)], 'white', 'vip')
    if rust: a.box((.4, 2.2, 2.92), (.9, .7, .05), 'wood', .01, 'wood', (0, 4, 20)); a.tube([(-1.05, 1.4, 1.2), (-1.25, 1.2, .8), (-1.1, 1.0, .3)], .04, 'rustd', 6)
wagon('wagon', 'olive', 'olived', 'corr'); wagon('wagon_red', 'red', 'redd', 'corr'); loco('loco', 'olive', 'olived', 'gold', 'flag'); wagon('wagon_rusty', 'rust', 'rustd', 'rust', rust=True); loco('loco_rusty', 'rust', 'rustd', 'orange', 'rusty', rust=True); wagon('wagon_vip', 'navy', 'navyd', None, vip=True); loco('loco_vip', 'navy', 'navyd', 'gold', 'vip', vip=True)
# caneton (invasion) : tres leger
a = obs_('duckling', ground=False); a.ball((0, .02, .20), .17, '#ffd84a', 2, (1, 1.15, .95)); a.ball((0, -.09, .42), .125, '#ffe066', 2); a.ball((0, -.22, .40), .06, 'orange', 1, (1, 1.2, .45)); a.ball((0, .20, .27), .06, '#ffd84a', 1, (1, 1.3, .8))
for x in (-1, 1): a.ball((x*.055, -.19, .455), .022, 'black', 1); a.ball((x*.16, .03, .22), .08, '#f5c22e', 1, (.45, 1.2, .8)); a.cyl((x*.07, .02, 0), (x*.07, .02, .08), .02, 'orange', 5); a.box((x*.07, -.03, .01), (.08, .13, .02), 'orange', .005)
a.ball((0, -.08, .50), .135, 'olive', 2, (1.05, 1.08, .75), cut=0)
main('obstacles')
