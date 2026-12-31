# Animations de Brodiro : chaque fonction recoit t dans [0,1] et rend une Pose.
# axes: rx+ = penche en avant / membre vers l'arriere ; ry+ = penche a sa gauche ; rz+ = tourne vers sa gauche
def stand(P, z=0, sp=0):
    for s in 'LR': P.leg(s, 0, z, 0, sp)
    return P
def blink(t, *at): return max([0]+[1-min(1, abs(t-a)/.035) for a in at])
def runner(A, H, lean, bob, waddle, lift, flap, duty=.42, open_=0, kick=1.0):
    def f(t):
        P = Pose(); a = tau*t
        for s, ph in (('L', 0), ('R', .5)):
            p = (t+ph) % 1
            if p < duty: u = p/duty; y = lerp(-A, A*.95, u); z = 0.0; pit = keys(u, (0, -22), (.22, 0), (.6, 4), (1, 48*kick)); toe = keys(u, (0, 8), (.25, 0), (.6, -4), (1, -38)); z = .045*sm(.6, 1, u)
            else:
                u = (p-duty)/(1-duty); y = lerp(A*.95, -A, sm(-.08, 1.0, u)); z = .045*(1-u)+H*sin(pi*min(1, u*1.02))**.85; pit = keys(u, (0, 52*kick), (.35, 74*kick), (.75, -6), (1, -24)); toe = keys(u, (0, -30), (.4, 18), (1, 10))
            P.leg(s, y, max(z, 0), pit, .0, toe)
        b = sin(2*a+.5); P.mv('hips', .030*waddle/8*cos(a-.3), 0, bob*b-bob*.6); P.rot('hips', lean+2.5*sin(2*a+1.2), waddle*cos(a-.3), -9*cos(a)); P.sq('hips', 1+.035*b)
        P.rot('chest', lean*.25+2.5*sin(2*a+.2), -waddle*.55*cos(a-.3), 13*cos(a)); P.rot('neck', -lean*.45+3*sin(2*a-.6), -waddle*.3*cos(a-.3), -3*cos(a)); P.rot('head', -lean*.70+3.5*sin(2*a-1.2), 2.2*cos(a-.9), -2*cos(a)); P.rot('helmet', 2.0*sin(2*a-1.9), 1.2*cos(a-1.4))
        P.wings(lift+flap*sin(2*a+.8), 14, 10+flap*.7*sin(2*a-.2), 0, 20*cos(a)); P.rot('tail', -6+9*sin(2*a-1), 0, 14*cos(a-.6)); P.rot('belly', 5*sin(2*a-1.1), 0, 5*cos(a-.7)); P.rot('pack', 5*sin(2*a-1.3), 2.5*cos(a-.8)); P.face(lid=2, brow=.004, jaw=open_*(.6+.4*sin(2*a)))
        return P
    return f
clip('walk', 1.0, runner(.13, .07, 2, .018, 11, 12, 5, .56, kick=.55), True)
clip('run_slow', .60, runner(.21, .13, 7, .030, 10, 24, 11, .44, 2), True)
clip('run', .48, runner(.26, .17, 11, .036, 9, 34, 15, .40, 5), True)
clip('run_fast', .40, runner(.30, .20, 16, .038, 7.5, 46, 17, .37, 9), True)
clip('sprint', .34, runner(.34, .23, 24, .036, 6, 70, 16, .34, 16), True)
def idle(t):
    P = stand(Pose()); a = tau*t; P.mv('hips', .010*sin(a), 0, -.010+.008*sin(2*a)); P.rot('hips', 0, 1.8*sin(a), 2*sin(a)); P.sq('chest', 1+.016*sin(2*a)); P.rot('chest', 1.2*sin(2*a+.4), -1.2*sin(a)); P.rot('head', -2+1.8*sin(2*a+.9), 1.5*sin(a+.6), 5*sin(a)); P.wings(6+2.5*sin(2*a), 2, 3); P.rot('tail', 0, 0, keys(t, (0, 0), (.55, 0), (.60, 16), (.65, -16), (.70, 14), (.75, -10), (.80, 0))); P.face(lid=6+72*blink(t, .22, .78), brow=.003*sin(a)); P.rot('belly', 2*sin(2*a)); return P
clip('idle', 2.6, idle, True)
def look(t):
    P = stand(Pose()); z = keys(t, (0, 0), (.14, 48), (.36, 48), (.52, -52), (.80, -52), (1, 0)); P.rot('head', keys(t, (0, 0), (.14, -5), (.33, 6), (.52, -5), (.8, 2), (1, 0)), 0, z*.75); P.rot('neck', 0, 0, z*.25); P.rot('chest', 2, 0, z*.22); P.rot('hips', 0, 0, z*.10); P.wings(9, 2, 4); P.face(lid=4+72*blink(t, .10, .44, .47, .9), brow=.012*sm(.14, .2, t)*(1-sm(.9, 1, t)), lx=z*.32); return P
clip('idle_look', 3.4, look)
def helmetfix(t):
    P = stand(Pose()); k = sm(.08, .24, t)*(1-sm(.74, .92, t)); w = sin(t*tau*5)*k*sm(.24, .3, t); P.rot('wing.R', -52*k, 128*k, 18*k); P.rot('wingtip.R', 0, 24*k, 0); P.rot('wing.L', 0, -8); P.rot('head', 9*k, -9*k+3*w, 0); P.rot('helmet', 5*w-9*sm(.5, .6, t)*(1-sm(.8, .95, t)), 10*w, 7*w); P.rot('chest', 2*k, -5*k); P.mv('hips', -.012*k, 0, -.012*k); P.rot('hips', 0, 3*k); P.face(lid=4+72*blink(t, .5)+26*k*(1-blink(t, .5)), brow=-.006*k, ly=-10*k, jaw=5*k); return P
clip('idle_helmet', 2.6, helmetfix)
def flapw(t):
    P = Pose(); k = sm(.06, .16, t)*(1-sm(.80, .94, t)); f = sin(t*tau*7)*k; h = .05*k*(.5+.5*f)
    for s in 'LR': P.leg(s, 0, h*1.4, 26*k, .02*k, 0)
    P.mv('hips', 0, 0, h*1.4-.01); P.rot('hips', -7*k); P.sq('hips', 1+.05*k*f); P.wings(78*k+46*f, 4, 22*k-34*f); P.rot('head', -8*k, 0, 0); P.rot('tail', -14*k, 0, 22*f); P.face(lid=8*(1-k)+30*k, jaw=18*k*(.6+.4*f), brow=.010*k); return P
clip('idle_flap', 2.0, flapw)
def turnaround(t):
    P = Pose(); z = keys(t, (0, 0), (.22, 150), (.60, 150), (.84, 360), (1, 360)); st = abs(sin(t*tau*4))*(1 if t < .22 or .60 < t < .84 else 0)
    for i, s in enumerate('LR'): P.leg(s, 0, .06*st*((int(t*8)+i) % 2), 10*st)
    P.rot('root', 0, 0, z); P.mv('hips', 0, 0, -.015+.02*st); k = sm(.24, .32, t)*(1-sm(.56, .62, t)); P.rot('head', -4*k, 0, 38*k); P.rot('chest', 0, 0, 12*k); P.rot('tail', -10*k, 0, 22*k*sin(t*tau*9)); P.wings(12+22*st, 4, 6); P.face(lid=5+72*blink(t, .40), brow=.008*k, lx=12*k, jaw=4*k); return P
clip('idle_turn', 3.0, turnaround)
def silly(t):
    # se dandine, eternue, casque qui saute, regard gene
    P = Pose(); a = sm(.05, .32, t)*(1-sm(.36, .40, t)); b = sm(.36, .40, t)*(1-sm(.46, .60, t)); c = sm(.60, .68, t)*(1-sm(.90, 1, t)); stand(P); P.rot('chest', -12*a+30*b); P.rot('hips', -4*a+12*b); P.rot('neck', -10*a+16*b); P.rot('head', -20*a+24*b, 0, 26*c); P.mv('hips', 0, .02*a-.02*b, .012*a-.05*b); P.rot('helmet', -26*b, 0, 0); P.mv('helmet', 0, .02*b, .10*b); P.wings(14*a+64*b+6, 10*b, 16*b); P.face(lid=66*max(a, b)+20*c, jaw=8*a+34*b+5*c, brow=.012*a-.006*b+.010*c, lx=-26*c); P.rot('tail', 22*b, 0, 10*sin(t*tau*8)*b); return P
clip('idle_silly', 3.0, silly)
def shift(m):
    def f(t):
        P = runner(.24, .15, 11, .02, 4, 40, 12, .40, 4)(t*.5+(.0 if m > 0 else .5)); k = sin(pi*min(1, t*1.05))**.8; P.rot('hips', 0, 24*m*k, 20*m*k); P.rot('chest', 0, -8*m*k, 8*m*k); P.rot('head', 0, -14*m*k, 6*m*k); P.rot('wing.L', 0, -34*k*(1 if m < 0 else .4)); P.rot('wing.R', 0, 34*k*(1 if m > 0 else .4)); P.mv('hips', 0, 0, -.03*k); P.rot('tail', 0, 0, -26*m*k); return P
    return f
clip('shift_left', .30, shift(1)); clip('shift_right', .30, shift(-1))
def takeoff(t):
    P = Pose(); k = sin(pi*min(1, t*1.4)) if t < .72 else 0; e = sm(.45, 1, t)
    for s, d in (('L', -.05), ('R', .07)): P.leg(s, d, .16*e, 8+44*e, .01, -20*e)
    P.mv('hips', 0, 0, -.12*k+.05*e); P.sq('hips', 1-.14*k+.10*e); P.rot('hips', 12*k-6*e); P.rot('head', -8*k-4*e); P.wings(26+30*k+70*e, 24*k-8*e, 10-30*e); P.face(brow=.006*e, jaw=16*e, lid=16*k); return P
clip('jump_start', .16, takeoff)
def rise(t):
    P = Pose(); f = sin(t*tau*2); g = sin(t*tau)
    P.leg('L', -.07, .20+.01*f, 34, .02, 10); P.leg('R', .10, .15-.01*f, 62, .02, 16); P.rot('hips', -8+1.5*g); P.sq('hips', 1.07); P.mv('hips', 0, 0, .05); P.rot('chest', -4); P.rot('head', -4+2*g); P.wings(78+38*f, -6, 20-30*cos(t*tau*2)); P.rot('tail', 18+4*g, 0, 6*f); P.rot('pack', 9+3*f); P.rot('helmet', -4); P.face(jaw=18, brow=.010, lid=0); return P
clip('jump_rise', .32, rise, True)
def hang(t):
    P = Pose(); a = tau*t; f = sin(2*a)
    for s, m in (('L', 1), ('R', -1)): P.leg(s, .02+.09*m*sin(a), .20+.04*m*cos(a), 40+22*m*sin(a), .03, 10)
    P.rot('hips', 2, 3*sin(a)); P.sq('hips', 1.0); P.mv('hips', 0, 0, .05); P.rot('head', 2, 2*sin(a+1), 4*sin(a)); P.wings(88+26*f, 0, 10-26*cos(2*a)); P.rot('tail', 4+6*f, 0, 10*sin(a)); P.rot('pack', 4*f); P.mv('helmet', 0, 0, .016); P.rot('helmet', 4*f); P.face(jaw=12, brow=.014, lid=-4); return P
clip('jump_hang', .50, hang, True)
def fall(t):
    P = Pose(); a = tau*t; f = sin(2*a)
    for s, m in (('L', 1), ('R', -1)): P.leg(s, -.05+.05*m*sin(a), .05, -20+8*m*sin(a), .035, 12)
    P.rot('hips', 8); P.sq('hips', 1.05); P.mv('hips', 0, 0, .05); P.rot('chest', 3); P.rot('head', 12); P.wings(112+16*f, -4, 28-20*cos(2*a)); P.rot('tail', -18+5*f); P.rot('pack', -12+3*f); P.mv('pack', 0, 0, .02); P.mv('helmet', 0, 0, .030); P.rot('helmet', -7+3*f); P.face(jaw=10, brow=.014, lid=-6, ly=16); return P
clip('jump_fall', .40, fall, True)
def land(t):
    P = Pose(); k = keys(t, (0, .2), (.22, 1), (.60, -.25), (1, 0)); y = lerp(0, 0, t)
    P.leg('L', -.10+.10*t, 0, 0, .03); P.leg('R', .06-.06*t, 0, 0, .03); P.mv('hips', 0, 0, -.13*k); P.sq('hips', 1-.17*k); P.rot('hips', 12*k); P.rot('chest', 5*k); P.rot('head', 8*k); P.wings(34+44*k, 20*k, 20*k); P.mv('helmet', 0, 0, -.012*k); P.rot('pack', 14*k); P.rot('belly', 14*k); P.rot('tail', 20*k); P.face(lid=30*max(0, k), brow=-.005*k); return P
clip('land', .24, land)
def slidep(P, t, k, wob=1):
    a = tau*t; P.rot('hips', 76*k, 4*sin(a)*k*wob, 3*sin(a+1)*k*wob); P.mv('hips', 0, -.10*k, (-.075+.008*sin(2*a))*k); P.rot('chest', -6*k); P.rot('neck', -22*k); P.rot('head', -44*k+3*sin(2*a)*k, 4*sin(a)*k); P.wings(34*k+6*sin(2*a)*k, 46*k, 12*k); P.rot('tail', -26*k+8*sin(4*a)*k, 0, 12*sin(2*a)*k)
    for s, m in (('L', 1), ('R', -1)):
        f = m*sin(2*a)*k*wob; P.rot(f'thigh.{s}', 8*k+20*f, -10*m*k); P.rot(f'shin.{s}', 14*k+10*f); P.rot(f'foot.{s}', 50*k+14*f); P.rot(f'toe.{s}', 10*k)
    P.face(lid=16*k, brow=.004*k, jaw=20*k+5*sin(2*a)*k); P.rot('helmet', -5*k); return P
def slide_in(t):
    P = Pose(); k = sm(0, .85, t); return slidep(P, 0, k)
clip('slide_in', .14, slide_in); clip('slide', .50, lambda t: slidep(Pose(), t, 1), True)
def slide_out(t): P = Pose(); k = 1-sm(0, 1, t); slidep(P, 0, k); P.mv('hips', 0, 0, .05*sin(pi*t)); return P
clip('slide_out', .18, slide_out)
def roll(t):
    P = Pose(); k = sin(pi*min(1, max(0, t)))**.5; an = 360*sm(-.05, 1.05, t); r = math.radians(an); c = .44; P.rot('root', an); P.mv('root', 0, sin(r)*c, c-cos(r)*c-.07*k); P.rot('hips', 20*k); P.rot('chest', 26*k); P.rot('neck', 22*k); P.rot('head', 24*k); P.mv('hips', 0, 0, 0); P.wings(4+20*k, -34*k, -10*k); P.rot('tail', 50*k)
    for s, m in (('L', 1), ('R', -1)): P.rot(f'thigh.{s}', -74*k, 0); P.rot(f'shin.{s}', 78*k); P.rot(f'foot.{s}', 20*k)
    P.face(lid=60*k); return P
clip('roll', .52, roll)
def stumble(t):
    P = runner(.24, .16, 11, .03, 8, 40, 10, .40, 10)(t*2 % 1); k = keys(t, (0, 0), (.14, 1), (.45, .7), (1, 0)); w = sin(t*tau*4)*k; P.rot('hips', 24*k, 9*w, 7*w); P.rot('head', 14*k, -10*w); P.wings(74*k+34*w, 0, 18*k); P.mv('helmet', 0, -.03*k, .05*k); P.rot('helmet', 24*k, 12*w); P.face(jaw=28*k, brow=.016*k, lid=-6*k); P.rot('pack', 16*k); return P
clip('stumble', .60, stumble)
def fly(t):
    P = Pose(); a = tau*t; P.rot('hips', 54+3*sin(a), 4*sin(a), 0); P.mv('hips', 0, 0, .10+.02*sin(2*a)); P.rot('chest', -8); P.rot('neck', -14); P.rot('head', -30+3*sin(2*a+1)); P.wings(74+9*sin(2*a), 30, 10+10*sin(2*a-.8)); P.rot('tail', -12+6*sin(2*a), 0, 8*sin(a))
    for s, m in (('L', 1), ('R', -1)): f = m*sin(2*a); P.rot(f'thigh.{s}', 6+14*f, -6*m); P.rot(f'shin.{s}', 16+8*f); P.rot(f'foot.{s}', 48+10*f)
    P.face(jaw=22, brow=.012, lid=2); return P
clip('fly', .80, fly, True)
def rage(t):
    P = runner(.36, .24, 26, .040, 7, 96, 26, .34, 30)(t); P.rot('chest', -8); P.rot('head', -6); P.face(lid=26, brow=-.014, frown=-15); return P
clip('brodiro_mode', .30, rage, True)
def squawk(t):
    P = stand(Pose()); k = sm(0, .12, t)*(1-sm(.75, 1, t)); c = sm(0, .10, t)*(1-sm(.16, .26, t)); P.rot('chest', 10*c-20*k); P.rot('head', 10*c-26*k, 3*sin(t*tau*11)*k); P.sq('hips', 1-.10*c+.07*k); P.wings(100*k, -10*k, 24*k+6*sin(t*tau*11)*k); P.face(jaw=42*k, brow=-.012*k, frown=-14*k, lid=22*k); P.rot('tail', 20*k, 0, 14*sin(t*tau*9)*k); return P
clip('squawk', .80, squawk)
# --- chocs et defaites ----------------------------------------------------------------
def seated(P, k, sp=0):
    P.mv('hips', 0, .06*k, -.175*k); P.rot('hips', -14*k)
    for s, m in (('L', 1), ('R', -1)): P.rot(f'thigh.{s}', -66*k, -16*m*k); P.rot(f'shin.{s}', -6*k); P.rot(f'foot.{s}', 32*k+sp*m)
    return P
def hit(t):
    # choc frontal : ecrasement, recul, atterrit assis
    P = Pose(); sq_ = keys(t, (0, 1), (.10, .72), (.24, 1.06), (.5, 1), (1, 1)); air = sin(pi*min(1, max(0, (t-.10)/.52))); k = sm(.18, .60, t); bo = sin(pi*min(1, max(0, (t-.62)/.20)))*.05
    seated(P, k); P.mv('root', 0, keys(t, (0, 0), (.1, -.04), (.62, .80), (1, .92)), .42*air+bo); P.sq('hips', sq_); P.rot('hips', keys(t, (0, 10), (.10, -6), (.35, -34), (.62, 0), (1, 0))); P.rot('head', keys(t, (0, 0), (.1, -18), (.3, 26), (.62, 22), (.8, -8), (1, 0))); P.wings(keys(t, (0, 40), (.12, 100), (.55, 110), (.8, 30), (1, 14)), -20*air, 20*air); P.mv('helmet', 0, 0, .12*air); P.rot('helmet', -26*air, 0, 18*air); P.rot('pack', 14*air); P.face(jaw=34*(1-sm(.6, 1, t)), brow=.018, lid=lerp(-6, 30, sm(.6, 1, t))); return P
clip('hit', .95, hit)
def dizzy(t):
    P = seated(Pose(), 1); a = tau*t; P.mv('root', 0, .92, 0); P.rot('chest', 4+4*sin(a), 5*cos(a)); P.rot('head', 9*sin(a), 12*cos(a), 9*sin(a+.5)); P.rot('helmet', 5*sin(a-1), 7*cos(a-1)); P.wings(14+3*sin(a), 0, 4); P.face(lid=30+8*sin(a), brow=.010, jaw=9, lx=24*cos(a), ly=18*sin(a)); P.rot('tail', 30); return P
clip('def_dizzy', 1.6, dizzy, True)
def beak(t):
    # tombe sur le bec, derriere en l'air, pattes qui tremblent, casque qui roule
    P = Pose(); k = sm(.04, .22, t); bn = sin(pi*min(1, max(0, (t-.22)/.12)))*.05; tw = sin(t*tau*12)*sm(.40, .45, t)*(1-sm(.62, .68, t)); P.rot('hips', 104*k); P.mv('hips', 0, -.24*k, -.02*k+bn+.12*sin(pi*min(1, t/.22))); P.rot('chest', 4*k); P.rot('neck', -10*k); P.rot('head', -24*k); P.wings(20+76*k+9*tw, 18*k, 20*k)
    for s, m in (('L', 1), ('R', -1)): P.rot(f'thigh.{s}', -6*k+16*tw*m, -12*m*k); P.rot(f'shin.{s}', 30*k+12*tw*m); P.rot(f'foot.{s}', 34*k+16*tw)
    P.rot('tail', -30*k+16*tw); r = sm(.20, .62, t); P.mv('helmet', .10*r, 0, .0); P.face(lid=70*k, jaw=6*k); return P
clip('def_beak', 2.6, beak)
def pretend(t):
    # se releve, s'epoussette, regarde ailleurs comme si de rien n'etait
    k = 1-sm(.04, .20, t); P = seated(Pose(), k); P.mv('root', 0, .92, 0)
    if k < .02: stand(P)
    d = sm(.22, .27, t)*(1-sm(.44, .50, t)); w = sin(t*tau*9)*d; l = sm(.52, .60, t)*(1-sm(.93, 1, t)); P.rot('wing.L', -46*d, -6-10*d, -40*d+14*w); P.rot('wing.R', -46*d, 6+10*d, 40*d+14*w); P.rot('chest', 14*d); P.rot('head', 22*d-12*l, 5*l, 58*l+6*sin(t*tau*4)*l); P.wings(4+4*l, 26*l, 0); P.face(lid=6+72*blink(t, .20, .70, .74), brow=.014*l, lx=22*l, jaw=9*l*(.5+.5*sin(t*tau*7))); P.rot('hips', 0, 4*l*sin(t*tau*3)); return P
clip('def_pretend', 3.4, pretend)
def stare(t):
    # assis, tourne la tete vers le joueur (camera derriere) et secoue la tete, decu
    P = seated(Pose(), 1); P.mv('root', 0, .92, 0); k = sm(.10, .30, t); sh = sin(t*tau*4.5)*sm(.50, .55, t)*(1-sm(.80, .86, t)); P.rot('root', 0, 0, 128*k); P.rot('head', 4, 0, 34*k+15*sh); P.rot('chest', 2+3*sin(t*tau*2), 0, 10*k); P.wings(12+18*sm(.40, .46, t)*(1-sm(.9, 1, t)), -8, 6); P.face(lid=30+72*blink(t, .42)*.6, brow=.002, frown=8, lx=8*k, jaw=5*sm(.5, .55, t)); return P
clip('def_stare', 3.0, stare)
def victory(t):
    P = Pose(); a = tau*t*2; h = abs(sin(a)); hh = .20*h
    for s in 'LR': P.leg(s, 0, hh, 24*h, .01, -10*h)
    P.mv('hips', 0, 0, hh-.05*(1-h)); P.sq('hips', .92+.13*h); P.wings(96+34*sin(a*2), -8, 24); P.rot('head', -12*h, 0, 7*sin(a)); P.rot('hips', -4, 5*sin(a)); P.mv('helmet', 0, 0, .03*h); P.rot('tail', 10*h, 0, 14*sin(a*2)); P.face(jaw=30*h+5, brow=.012, lid=10+22*h); return P
clip('victory', 1.3, victory, True)
def dance(t):
    P = Pose(); a = tau*t; sd = sin(2*a); st = abs(sin(4*a)); P.leg('L', -.03, .09*max(0, sin(4*a))*(sd < 0), 14*(sd < 0)); P.leg('R', -.03, .09*max(0, sin(4*a))*(sd >= 0), 14*(sd >= 0)); P.mv('hips', .07*sd, 0, -.03+.03*st); P.rot('hips', 0, -15*sd, 12*sd); P.rot('chest', 4*st, 16*sd, -10*sd); P.rot('head', -7+9*st, 9*sd, 10*sd); P.rot('wing.L', -22, -(58+48*sd)); P.rot('wing.R', -22, 58-48*sd); P.rot('wingtip.L', 0, -24*st); P.rot('wingtip.R', 0, 24*st); P.rot('tail', 10*st, 0, 28*sd); P.rot('root', 0, 0, 360*sm(.70, .95, t)); P.face(lid=30, brow=.012*st, jaw=14+14*st); P.rot('helmet', 4*st, 5*sd); return P
clip('record_dance', 2.4, dance, True)
