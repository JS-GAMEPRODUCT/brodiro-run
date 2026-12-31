var DT = 1 / 120;
var LANE_W = 2.2;
var RUN = {
	speedStart: 9,
	speedMax: 24,
	speedRamp: 2300,
	laneTimeSlow: .21,
	laneTimeFast: .16,
	jumpHeight: 1.72,
	jumpTime: .75,
	slideTime: .65,
	fastFall: 34,
	buffer: .2,
	stumbleTime: .6,
	stumbleMemory: 4.5,
	graceAfterHit: 1.4,
	standH: 1.3,
	slideH: .72,
	hitX: .98,
	grazeX: .62,
	stepUp: .62
};
var GRAVITY = 8 * RUN.jumpHeight / RUN.jumpTime ** 2;
var JUMP_V = GRAVITY * RUN.jumpTime / 2;
var SCORE = {
	perMeter: 1,
	coin: 5,
	nearMiss: 25,
	smash: 20,
	roof: 0,
	eventBonus: 250
};
var POWER = {
	magnet: {
		dur: 10,
		up: 1.5
	},
	helmet: {
		dur: 0,
		up: 0
	},
	double: {
		dur: 15,
		up: 2
	},
	jetpack: {
		dur: 7,
		up: .8
	},
	boots: {
		dur: 5,
		up: .7
	},
	score: {
		dur: 15,
		up: 2
	},
	shield: {
		dur: 8,
		up: 1
	}
};
var POWER_IDS = Object.keys(POWER);
var POWER_WEIGHTS = {
	magnet: 22,
	double: 17,
	score: 15,
	helmet: 16,
	boots: 12,
	shield: 9,
	jetpack: 9
};
var MAGNET_RANGE = 8.5;
var JET = {
	height: 7.6,
	speed: 1.35,
	clearBefore: 6,
	clearAfter: 34
};
var BOOTS_SPEED = 1.5;
var MODE = {
	dur: 6,
	up: .5,
	speed: 1.35,
	coin: .62,
	nearMiss: 7,
	perMeter: .022,
	smash: 0
};
var BIOMES = [
	"base",
	"rail",
	"forest",
	"desert",
	"snow",
	"port"
];
var biomeIndex = (s) => Math.max(0, Math.floor(s / 800)) % BIOMES.length;
var biomeAt = (s) => BIOMES[biomeIndex(s)];
var GEN = {
	look: 210,
	behind: 24,
	warmup: 46,
	easyUntil: 260,
	reactSlow: 1.12,
	reactFast: .7,
	coinStep: 1.7,
	powerEvery: [230, 330],
	eventFirst: 420,
	eventEvery: [380, 560],
	tunnel: 26
};
var baseSpeed = (s) => RUN.speedStart + (RUN.speedMax - RUN.speedStart) * (1 - Math.exp(-Math.max(0, s) / RUN.speedRamp));
var difficulty = (s) => 1 - Math.exp(-Math.max(0, s - 120) / 2400);
// src/core/rng.ts
/** Générateur pseudo-aléatoire déterministe (mulberry32) : même seed = même parcours. */
var Rng = class {
	s;
	constructor(seed) {
		this.s = seed >>> 0;
	}
	next() {
		let t = this.s = this.s + 0x6d2b79f5 >>> 0;
		t = Math.imul(t ^ t >>> 15, t | 1);
		t ^= t + Math.imul(t ^ t >>> 7, t | 61);
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	}
	range(a, b) {
		return a + (b - a) * this.next();
	}
	int(a, b) {
		return a + Math.floor(this.next() * (b - a + 1));
	}
	chance(p) {
		return this.next() < p;
	}
	pick(a) {
		return a[Math.floor(this.next() * a.length)];
	}
	weighted(w) {
		const e = Object.entries(w);
		let t = 0;
		for (const x of e) t += x[1];
		let r = this.next() * t;
		for (const x of e) {
			r -= x[1];
			if (r <= 0) return x[0];
		}
		return e[e.length - 1][0];
	}
};
// src/obstacles/defs.ts
var d = (kind, len, y0, y1, smash = true) => ({
	kind,
	len,
	y0,
	y1,
	smash
});
var OB = {
	crates_a: d("solid", 1.4, 0, 2.1),
	crates_b: d("solid", 1.2, 0, 2.1),
	crates_c: d("solid", 1, 0, 2),
	boulder: d("solid", 1.9, 0, 1.7),
	sandwall: d("solid", .9, 0, 1.85),
	tank: d("solid", 4, 0, 2.5),
	jeep: d("solid", 4.5, 0, 2.3),
	jeep_sand: d("solid", 4.5, 0, 2.3),
	truck_olive: d("plat", 6.4, 0, 2.5, false),
	truck_camo: d("plat", 6.4, 0, 2.5, false),
	truck_supply: d("plat", 6.4, 0, 2.5, false),
	container_red: d("plat", 6.2, 0, 2.5, false),
	container_blue: d("plat", 6.2, 0, 2.5, false),
	container_green: d("plat", 6.2, 0, 2.5, false),
	container_yellow: d("plat", 6.2, 0, 2.5, false),
	wagon: d("plat", 8, 0, 2.5, false),
	wagon_red: d("plat", 8, 0, 2.5, false),
	wagon_rusty: d("plat", 8, 0, 2.5, false),
	wagon_vip: d("plat", 8, 0, 2.5, false),
	loco: d("plat", 8.1, 0, 3, false),
	loco_rusty: d("plat", 8.1, 0, 3, false),
	loco_vip: d("plat", 8.1, 0, 3, false),
	ramp: d("ramp", 5, 0, 2.5, false),
	barrier_low: d("low", .5, 0, .84),
	crate_low: d("low", .7, 0, .74),
	tyres: d("low", .7, 0, .66),
	log: d("low", .7, 0, .8),
	sandbags_low: d("low", .6, 0, .68),
	hedgehog: d("low", .7, 0, .86),
	ditch: d("low", 1.7, 0, .12, false),
	mud: d("soft", 1.7, 0, .1, false),
	barrel_roll: d("low", .8, 0, .72),
	crate_drop: d("low", 1, 0, .92),
	duckling: d("soft", .5, 0, .5),
	barrier_high: d("high", .5, 1, 2.4),
	sign_hang: d("high", .3, 1, 2.6),
	pipes: d("high", .6, 1, 2.4),
	gate_half: d("high", .6, 1, 2.8),
	camo_net: d("high", 1.7, 1, 1.9),
	gate_auto: d("high", .3, .98, 1.32)
};
var BIOME_OB = {
	base: {
		solid: [
			"crates_a",
			"crates_b",
			"crates_c",
			"sandwall"
		],
		long: [
			"jeep",
			"tank",
			"truck_olive",
			"truck_supply"
		],
		low: [
			"barrier_low",
			"crate_low",
			"tyres",
			"sandbags_low",
			"hedgehog"
		],
		high: [
			"barrier_high",
			"sign_hang",
			"gate_half",
			"camo_net"
		],
		plat: [
			"container_red",
			"container_blue",
			"container_green"
		]
	},
	rail: {
		solid: [
			"crates_a",
			"crates_c",
			"crates_b"
		],
		long: [
			"wagon",
			"wagon_red",
			"loco"
		],
		low: [
			"barrier_low",
			"crate_low",
			"tyres"
		],
		high: [
			"sign_hang",
			"pipes",
			"barrier_high"
		],
		plat: [
			"wagon",
			"wagon_red",
			"wagon_rusty"
		]
	},
	forest: {
		solid: [
			"boulder",
			"crates_b",
			"sandwall"
		],
		long: [
			"truck_camo",
			"tank",
			"jeep"
		],
		low: [
			"log",
			"log",
			"sandbags_low",
			"ditch",
			"mud"
		],
		high: [
			"camo_net",
			"barrier_high",
			"gate_half"
		],
		plat: ["container_green", "truck_camo"]
	},
	desert: {
		solid: [
			"boulder",
			"sandwall",
			"crates_a"
		],
		long: [
			"jeep_sand",
			"tank",
			"truck_supply"
		],
		low: [
			"hedgehog",
			"sandbags_low",
			"tyres",
			"ditch"
		],
		high: [
			"camo_net",
			"barrier_high",
			"sign_hang"
		],
		plat: ["container_yellow", "container_red"]
	},
	snow: {
		solid: [
			"crates_a",
			"boulder",
			"crates_c"
		],
		long: [
			"truck_camo",
			"tank",
			"truck_olive"
		],
		low: [
			"log",
			"crate_low",
			"barrier_low",
			"hedgehog"
		],
		high: [
			"pipes",
			"barrier_high",
			"gate_half"
		],
		plat: ["container_blue", "container_red"]
	},
	port: {
		solid: [
			"crates_a",
			"crates_b",
			"crates_c"
		],
		long: [
			"truck_supply",
			"jeep",
			"truck_olive"
		],
		low: [
			"crate_low",
			"barrier_low",
			"tyres"
		],
		high: [
			"pipes",
			"sign_hang",
			"barrier_high"
		],
		plat: [
			"container_red",
			"container_blue",
			"container_yellow",
			"container_green"
		]
	}
};
// src/gameplay/body.ts
/** Commandes joueur, identiques pour le tactile, le clavier, les robots de test et les replays. */
var Act = {
	Left: 1,
	Right: 2,
	Up: 3,
	Down: 4,
	Special: 5
};
var laneX = (l) => l * LANE_W;
var obS = (o, p) => o.k === 0 ? o.s : o.s + o.k * Math.max(-o.D, Math.min(90, p - o.m));
var obX = (o, p) => {
	if (o.pb <= o.pa) return laneX(o.lane);
	const t = Math.max(0, Math.min(1, (p - o.pa) / (o.pb - o.pa)));
	return o.x0 + (laneX(o.lane) - o.x0) * t;
};
var obY = (o, p) => o.drop > 0 ? Math.max(0, (o.drop - p) * .62) : 0;
/** État cinématique du joueur ; petit et copiable, partagé par la partie réelle, le validateur et le pilote automatique. */
var Body = class {
	s = 0;
	x = 0;
	y = 0;
	vy = 0;
	lane = 0;
	fromX = 0;
	laneT = 1;
	prevLane = 0;
	sinceLane = 9;
	ground = 0;
	air = false;
	slide = 0;
	drop = false;
	stumble = 0;
	lastBump = -99;
	t = 0;
	buf = 0;
	bufT = 0;
	onOb = 0;
	fly = false;
	inv = false;
	ret = false;
	copy(o) {
		this.s = o.s;
		this.x = o.x;
		this.y = o.y;
		this.vy = o.vy;
		this.lane = o.lane;
		this.fromX = o.fromX;
		this.laneT = o.laneT;
		this.prevLane = o.prevLane;
		this.sinceLane = o.sinceLane;
		this.ground = o.ground;
		this.air = o.air;
		this.slide = o.slide;
		this.drop = o.drop;
		this.stumble = o.stumble;
		this.lastBump = o.lastBump;
		this.t = o.t;
		this.buf = o.buf;
		this.bufT = o.bufT;
		this.onOb = o.onOb;
		this.fly = o.fly;
		this.inv = o.inv;
		this.ret = o.ret;
		return this;
	}
	get height() {
		return this.slide > 0 ? RUN.slideH : RUN.standH;
	}
};
function startLane(b, dir, ev) {
	const n = b.lane + dir;
	if (n < -1 || n > 1) {
		ev.edge = dir;
		return;
	}
	b.prevLane = b.lane;
	b.lane = n;
	b.fromX = b.x;
	b.laneT = 0;
	b.sinceLane = 0;
	b.ret = false;
	ev.lane = dir;
}
/** Applique une commande ; renvoie false si elle doit être mémorisée. */
function tryAct(b, a, ev) {
	if (a === Act.Left || a === Act.Right) {
		if (b.laneT < .55) return false;
		startLane(b, a === Act.Left ? -1 : 1, ev);
		return true;
	}
	if (b.fly) return true;
	if (a === Act.Up) {
		if (b.air) return false;
		b.air = true;
		b.vy = JUMP_V;
		b.slide = 0;
		b.drop = false;
		ev.jump = true;
		return true;
	}
	if (a === Act.Down) {
		if (b.air) {
			b.drop = true;
			b.vy = -RUN.fastFall * .55;
			return true;
		}
		b.slide = RUN.slideTime;
		ev.slide = true;
		return true;
	}
	return true;
}
/** Avance d'un pas fixe. `v` = vitesse, `obs` = obstacles proches. Même code pour le jeu et pour la validation des parcours. */
function stepBody(b, act, v, obs, ev) {
	b.t += DT;
	b.sinceLane += DT;
	if (act && act !== Act.Special) {
		if (!tryAct(b, act, ev)) {
			b.buf = act;
			b.bufT = RUN.buffer;
		}
	} else if (b.buf) {
		b.bufT -= DT;
		if (b.bufT <= 0) b.buf = 0;
		else {
			const a = b.buf;
			b.buf = 0;
			if (!tryAct(b, a, ev)) b.buf = a;
		}
	}
	const s0 = b.s;
	b.s += v * DT;
	const p = b.s;
	if (b.laneT < 1) {
		const f = (v - RUN.speedStart) / (RUN.speedMax - RUN.speedStart);
		b.laneT = Math.min(1, b.laneT + DT / (RUN.laneTimeSlow + (RUN.laneTimeFast - RUN.laneTimeSlow) * Math.max(0, Math.min(1, f))));
		const u = b.laneT;
		b.x = b.fromX + (laneX(b.lane) - b.fromX) * (u * (2 - u));
	}
	if (b.slide > 0) b.slide -= DT;
	if (b.stumble > 0) b.stumble -= DT;
	let g = 0;
	b.onOb = 0;
	if (!b.fly) for (let i = 0; i < obs.length; i++) {
		const o = obs[i];
		if (o.gone || o.kind !== "plat" && o.kind !== "ramp") continue;
		const os = obS(o, p), h = o.len / 2 + .3;
		if (p < os - h || p > os + h) continue;
		if (Math.abs(b.x - obX(o, p)) > 1.12) continue;
		let top = o.y1;
		if (o.kind === "ramp") top = o.y1 * Math.max(0, Math.min(1, (p - (os - o.len / 2)) / o.len));
		if (b.y >= top - RUN.stepUp && top > g) {
			g = top;
			b.onOb = o.id;
		}
	}
	b.ground = g;
	if (!b.fly) {
		if (b.air) {
			b.vy -= GRAVITY * DT;
			if (b.drop) b.vy = Math.min(b.vy, -RUN.fastFall * .55);
			b.y += b.vy * DT;
			if (b.y <= g && b.vy <= 0) {
				ev.land = -b.vy;
				b.y = g;
				b.air = false;
				b.vy = 0;
				if (b.drop) {
					b.drop = false;
					b.slide = RUN.slideTime * .8;
					ev.roll = true;
				}
			}
		} else if (b.y > g + .08) {
			b.air = true;
			b.vy = 0;
		} else b.y = g;
	}
	if (b.fly) return null;
	for (let i = 0; i < obs.length; i++) {
		const o = obs[i];
		if (o.gone || o.id === b.onOb) continue;
		const os = obS(o, p), h = o.len / 2;
		const front = os - h;
		if (p + .3 < front || p - .25 > os + h) continue;
		const dx = Math.abs(b.x - obX(o, p));
		if (dx > RUN.hitX * o.hw) continue;
		const oy = obY(o, p);
		let y0 = o.y0 + oy, y1 = o.y1 + oy;
		if (o.kind === "ramp") {
			y1 = o.y1 * Math.max(0, Math.min(1, (p - front) / o.len));
			if (y1 < RUN.stepUp) continue;
		}
		if (b.y >= y1 - (o.kind === "plat" ? RUN.stepUp : .14)) continue;
		if (b.y + b.height <= y0 + .06) continue;
		if (o.kind === "soft") {
			if (b.stumble <= 0 && !o.missed) {
				o.missed = true;
				return {
					type: b.inv ? "smash" : "soft",
					ob: o
				};
			}
			continue;
		}
		if (b.inv) return {
			type: o.smash ? "smash" : "hop",
			ob: o
		};
		const wasFront = s0 + .3 < obS(o, s0) - h + v * DT * 2.5;
		const moving = b.laneT < 1;
		if ((!wasFront || dx > RUN.grazeX) && moving) {
			if (b.ret) continue;
			return {
				type: "side",
				ob: o
			};
		}
		return {
			type: "crash",
			ob: o
		};
	}
	return null;
}
/** Choc latéral : rebond vers la voie d'origine, ou simple accrochage si l'obstacle est dans la voie quittée. Renvoie vrai si c'est le second choc rapproché. */
function bumpBack(b, o) {
	if (Math.abs(laneX(b.lane) - obX(o, b.s)) < 1.1) {
		const back = b.prevLane;
		b.prevLane = b.lane;
		b.lane = back;
		b.fromX = b.x;
		b.laneT = 0;
	}
	b.ret = true;
	b.sinceLane = 9;
	b.stumble = RUN.stumbleTime;
	b.buf = 0;
	const again = b.t - b.lastBump < RUN.stumbleMemory;
	b.lastBump = b.t;
	return again;
}
// src/generation/generator.ts
/** Construit la piste par motifs autour d'une « voie sûre » : le chemin praticable est décidé d'abord, les obstacles ensuite. */
var Generator = class {
	rng;
	cur = GEN.warmup;
	lane = 0;
	id = 1;
	nextPow = 130;
	nextEvent;
	lastAct = ".";
	lastEvent = "";
	intro = 0;
	dense = 1;
	t = {
		obs: [],
		coins: [],
		pows: [],
		evs: [],
		rails: []
	};
	log = [];
	constructor(seed) {
		this.rng = new Rng(seed);
		this.nextEvent = GEN.eventFirst + this.rng.range(0, 120);
		this.coinLine(0, 14, 10);
	}
	put(type, lane, front, mv = {}) {
		const d = OB[type];
		const o = {
			id: this.id++,
			type,
			kind: d.kind,
			lane,
			s: front + d.len / 2,
			len: d.len,
			y0: d.y0,
			y1: d.y1,
			smash: d.smash,
			k: mv.k ?? 0,
			m: mv.m ?? 0,
			D: mv.D ?? 0,
			x0: mv.x0 ?? laneX(lane),
			pa: mv.pa ?? 0,
			pb: mv.pb ?? 0,
			drop: mv.drop ?? 0,
			flip: mv.flip ?? false,
			gone: false,
			missed: false,
			hw: mv.hw ?? 1
		};
		this.t.obs.push(o);
		return o;
	}
	coin(x, s, y = 0, mv = {}) {
		this.t.coins.push({
			id: this.id++,
			s,
			x,
			y: y + .72,
			k: mv.k ?? 0,
			m: mv.m ?? 0,
			D: mv.D ?? 0,
			taken: false
		});
	}
	coinLine(lane, s, n, y = 0, step = GEN.coinStep) {
		for (let i = 0; i < n; i++) this.coin(laneX(lane), s + i * step, y);
	}
	coinArc(lane, mid, y = 0) {
		const d = baseSpeed(mid) * RUN.jumpTime, n = Math.max(5, Math.min(9, Math.round(d / 1.7)));
		for (let i = 0; i < n; i++) {
			const u = (i + .5) / n;
			this.coin(laneX(lane), mid + (u - .5) * d, y + 4 * RUN.jumpHeight * u * (1 - u));
		}
	}
	/** Pièces d'un point à l'autre avec changement de voie progressif. */
	coinPath(l0, l1, s0, s1) {
		const n = Math.floor((s1 - s0) / GEN.coinStep);
		for (let i = 0; i <= n; i++) {
			const s = s0 + i * GEN.coinStep, u = n ? i / n : 0;
			const e = Math.max(0, Math.min(1, (u - .3) / .4));
			this.coin(laneX(l0) + (laneX(l1) - laneX(l0)) * e * e * (3 - 2 * e), s);
		}
	}
	pow(type, lane, s, y = 0, mv = {}) {
		this.t.pows.push({
			id: this.id++,
			type,
			s,
			x: laneX(lane),
			y: y + .85,
			k: mv.k ?? 0,
			m: mv.m ?? 0,
			D: mv.D ?? 0,
			taken: false
		});
	}
	get v() {
		return baseSpeed(this.cur);
	}
	get d() {
		return difficulty(this.cur);
	}
	get ob() {
		return BIOME_OB[biomeAt(this.cur)];
	}
	gap(extra = 0) {
		const base = GEN.reactSlow + (GEN.reactFast - GEN.reactSlow) * this.d;
		const min = this.lastAct === "L" ? .86 : this.lastAct === "H" ? .76 : .6;
		return this.v * Math.max(min, base * this.dense * this.rng.range(.96, 1.22)) + extra + 1;
	}
	model(c) {
		const o = this.ob;
		return c === "S" ? this.rng.pick(o.solid) : c === "T" ? this.rng.pick(o.long) : c === "L" ? this.rng.pick(o.low) : this.rng.pick(o.high);
	}
	shift(max = 1) {
		const o = [
			-1,
			0,
			1
		].filter((l) => Math.abs(l - this.lane) <= max && l !== this.lane);
		return this.rng.pick(o);
	}
	untilTunnel() {
		return (Math.floor(this.cur / 800) + 1) * 800 - GEN.tunnel - this.cur;
	}
	maybePow(s, lane) {
		if (s < this.nextPow) return false;
		this.nextPow = s + this.rng.range(GEN.powerEvery[0], GEN.powerEvery[1]);
		const w = { ...POWER_WEIGHTS };
		const e = this.nextEvent;
		if (800 - s % 800 < 330 || s % 800 < 40 || e - s < 330) w.jetpack = 0;
		this.pow(this.rng.chance(.14) ? "crate" : this.rng.weighted(w), lane, s);
		return true;
	}
	/** Une rangée : `safe` est la voie sûre et `act` ce qu'elle exige. */
	row(cells, safe, coins) {
		const s = this.cur;
		let len = 0;
		const act = cells[safe + 1];
		for (let l = -1; l <= 1; l++) {
			const c = cells[l + 1];
			if (c === ".") continue;
			const o = this.put(this.model(c), l, s);
			if (o.kind === "soft" || o.len < 2) len = Math.max(len, o.len);
			else len = Math.max(len, o.len);
		}
		if (coins && act === "L") this.coinArc(safe, s + .35);
		else if (coins && act === "H") this.coinLine(safe, s - GEN.coinStep * 1.5, 4, -.35);
		this.lastAct = act;
		this.lane = safe;
		return len;
	}
	/** Avance d'un intervalle, en posant pièces ou bonus sur le trajet vers la prochaine voie sûre. */
	lead(next, coins) {
		const s0 = this.cur, two = Math.abs(next - this.lane) > 1;
		const g = this.gap(two ? this.v * .24 : 0);
		const s1 = s0 + g;
		const from = this.lane;
		const a = s0 + (this.lastAct === "L" ? this.v * .42 : 1.2);
		if (!this.maybePow(s0 + g * .55, this.rng.chance(.75) ? next : from) && coins && s1 - a > 5) this.coinPath(from, next, a, s1 - 2.6);
		this.cur = s1;
	}
	rows(n) {
		for (let i = 0; i < n; i++) {
			const d = this.d, r = this.rng;
			const next = r.chance(.62) ? this.shift(r.chance(.18 + d * .25) ? 2 : 1) : this.lane;
			const coins = r.chance(.6);
			this.lead(next, coins);
			const cells = [
				".",
				".",
				"."
			];
			const others = [
				-1,
				0,
				1
			].filter((l) => l !== next);
			const hard = .25 + d * .6;
			for (const l of others) if (r.chance(.5 + d * .42)) cells[l + 1] = r.weighted({
				S: 5,
				T: 2.4,
				L: 2,
				H: 2
			});
			if (r.chance(hard)) cells[next + 1] = r.chance(.55) ? "L" : "H";
			else if (!cells.some((c) => c !== ".")) cells[others[0] + 1] = "S";
			this.cur += this.row(cells, next, coins);
			if (r.chance(.16 + d * .1)) {
				const risky = others.find((l) => cells[l + 1] === "S");
				if (risky !== void 0 && Math.abs(risky - next) === 1) this.coinLine(risky, this.cur - 13, 5);
			}
		}
	}
	slalom(n) {
		let dir = this.lane === 1 ? -1 : this.lane === -1 ? 1 : this.rng.chance(.5) ? 1 : -1;
		for (let i = 0; i < n; i++) {
			let nx = this.lane + dir;
			if (nx < -1 || nx > 1) {
				dir = -dir;
				nx = this.lane + dir;
			}
			this.lead(nx, true);
			const c = [
				"S",
				"S",
				"S"
			];
			if (this.rng.chance(.3)) c[this.rng.int(0, 2)] = "T";
			c[nx + 1] = ".";
			this.cur += this.row(c, nx, false);
		}
	}
	wall(kind) {
		this.lead(this.lane, true);
		this.cur += this.row([
			kind,
			kind,
			kind
		], this.lane, true);
	}
	combo() {
		const k = this.rng.chance(.5) ? ["L", "H"] : ["H", "L"];
		if (this.d > .5) k.push(this.rng.chance(.5) ? "L" : "H");
		k.forEach((x) => this.wall(x));
	}
	/** Conteneurs ou wagons avec rampe : chemin haut risqué et généreux, chemin bas toujours praticable. */
	roofs() {
		const r = this.rng;
		const a = this.lane === 0 ? r.chance(.5) ? -1 : 1 : r.chance(.6) ? 0 : this.lane;
		this.lead(this.lane, true);
		const ground = a === 0 ? this.lane !== 0 ? this.lane : r.pick([-1, 1]) : r.pick([0, -a]);
		const s0 = this.cur + 2;
		this.put("ramp", a, s0);
		let s = s0 + 5;
		const n = r.int(2, 3 + Math.round(this.d * 2));
		let set = this.ob.plat;
		let row = 0;
		if (r.chance(.5)) set = [r.pick(set)];
		const tops = [];
		for (let i = 0; i < n; i++) {
			const o = this.put(r.pick(set), a, s);
			tops.push([s, s + o.len]);
			s += o.len + .1;
			if (i < n - 1 && r.chance(.25 + this.d * .3)) s += baseSpeed(s) * .3;
		}
		this.coinLine(a, s0 + 5.5, 2, 2.5);
		for (const [x, y] of tops) this.coinLine(a, x + 1.2, Math.floor((y - x - 1.6) / 1.5) + 1, 2.5, 1.5);
		const end = s;
		const b = a === 0 ? -ground : 0;
		if (b !== ground && r.chance(.45 + this.d * .3) && n >= 3) {
			const bs = tops[1][0];
			let q = bs;
			while (q < end - 5) {
				const o = this.put(r.pick(set), b, q);
				q += o.len + .1;
			}
			this.coinLine(b, bs + 3, 5, 2.5);
			if (r.chance(.5)) this.pow("crate", b, q - 3, 2.5);
		}
		this.lane = ground;
		let g = s0 + 6;
		this.lastAct = ".";
		while (g < end - 4) {
			const c = r.weighted({
				L: 3,
				H: 3,
				".": 3 - this.d * 2
			});
			if (c !== ".") {
				this.put(this.model(c), ground, g);
				if (r.chance(.5)) c === "L" ? this.coinArc(ground, g + .3) : this.coinLine(ground, g - 2, 3, -.35);
				this.lastAct = c;
			} else this.coinLine(ground, g, 4);
			g += baseSpeed(g) * (1.15 - this.d * .15) + 3;
			row++;
			if (row > 9) break;
		}
		this.cur = Math.max(end, g - baseSpeed(g) * .5);
	}
	traffic() {
		const r = this.rng, n = r.int(2, 3 + Math.round(this.d * 2));
		for (let i = 0; i < n; i++) {
			const nx = r.chance(.6) ? this.shift(1) : this.lane;
			this.lead(nx, true);
			const m = this.cur;
			const ls = [
				-1,
				0,
				1
			].filter((l) => l !== nx);
			if (r.chance(.55 - this.d * .4)) ls.splice(r.int(0, 1), 1);
			for (const l of ls) {
				const t = r.pick(this.ob.long.filter((x) => !x.startsWith("wagon") && !x.startsWith("loco"))) ?? "jeep";
				this.put(t, l, m, {
					k: -.55,
					m,
					D: 48
				});
			}
			this.lane = nx;
			this.lastAct = ".";
			this.cur += 4;
		}
		this.cur += 9;
	}
	barrels() {
		const r = this.rng, n = r.int(2, 4);
		for (let i = 0; i < n; i++) {
			this.lead(this.lane, false);
			const m = this.cur, all = r.chance(.45);
			for (let l = -1; l <= 1; l++) if (all || l !== this.lane || r.chance(.4)) this.put("barrel_roll", l, m, {
				k: -.4,
				m,
				D: 60
			});
			this.coinArc(this.lane, m + .3);
			this.lastAct = "L";
			this.cur += 1;
		}
		this.cur += 5;
	}
	gates() {
		const n = this.rng.int(1, 2);
		for (let i = 0; i < n; i++) {
			this.lead(this.lane, true);
			for (let l = -1; l <= 1; l++) this.put("gate_auto", l, this.cur);
			this.coinLine(this.lane, this.cur - 2.4, 4, -.35);
			this.lastAct = "H";
			this.cur += .5;
		}
	}
	crossing() {
		this.lead(this.lane, false);
		this.duckRow(this.cur + 2);
		this.lastAct = "L";
		this.cur += 5;
	}
	duckRow(m) {
		const dir = this.rng.chance(.5) ? 1 : -1;
		for (let i = 0; i < 6; i++) this.put("duckling", -dir * (3.1 - i * .36), m, {
			x0: dir * (4.4 + i * .8),
			pa: m - 34,
			pb: m + 14,
			hw: .55
		});
		this.coinArc(this.lane, m + .3);
	}
	breather() {
		this.lead(this.lane, false);
		if (this.rng.chance(.5)) {
			for (let l = -1; l <= 1; l++) this.coinLine(l, this.cur, 6);
			this.cur += 11;
		} else {
			const l = this.shift(1);
			this.coinPath(this.lane, l, this.cur, this.cur + 16);
			this.coinPath(l, this.lane, this.cur + 17, this.cur + 33);
			this.cur += 34;
		}
		this.lastAct = ".";
	}
	/** Rangées limitées aux deux voies libres pendant qu'un train occupe la troisième. */
	beside(t, end) {
		const free = [
			-1,
			0,
			1
		].filter((l) => l !== t);
		let guard = 0;
		while (this.cur < end - 6 && guard++ < 24) {
			const next = this.rng.chance(.55) ? free.find((l) => l !== this.lane) : this.lane;
			const coins = this.rng.chance(.55);
			this.lead(next, coins);
			if (this.cur > end) break;
			const c = [
				".",
				".",
				"."
			];
			for (const l of free) c[l + 1] = l === next ? this.rng.chance(.2 + this.d * .35) ? this.rng.chance(.5) ? "L" : "H" : "." : "S";
			this.cur += this.row(c, next, coins);
		}
		this.cur = Math.max(this.cur, end);
		this.lastAct = "L";
	}
	sideTrack() {
		return this.lane === 1 ? -1 : this.lane === -1 ? 1 : this.rng.chance(.5) ? 1 : -1;
	}
	event(id) {
		const s0 = this.cur, r = this.rng;
		let lane = 0;
		this.lastEvent = id;
		if (id === "trainRust") {
			lane = this.sideTrack();
			const m = s0 + 34, k = -.8, D = 78;
			let f = m;
			const p = this.put("loco_rusty", lane, f, {
				k,
				m,
				D
			});
			f += p.len + .3;
			for (let i = 0; i < 4; i++) {
				this.put("wagon_rusty", lane, f, {
					k,
					m,
					D
				});
				f += 8.3;
			}
			this.t.rails.push({
				id: this.id++,
				lane,
				s0: s0 - 4,
				s1: f + D * .8 + 8
			});
			this.beside(lane, m + D * .8 + 44);
		} else if (id === "trainVip") {
			lane = this.sideTrack();
			const m = s0 + 52, mv = {
				k: .5,
				m,
				D: 84
			};
			let f = m;
			this.put("ramp", lane, f, mv);
			f += 5;
			for (let i = 0; i < 4; i++) {
				const w = this.put("wagon_vip", lane, f, {
					...mv,
					flip: true
				});
				for (let j = 0; j < 7; j++) this.coin(laneX(lane), f + .8 + j * 1.05, 2.5, mv);
				f += w.len + .15;
			}
			this.put("loco_vip", lane, f, {
				...mv,
				flip: true
			});
			this.pow("crate", lane, f + 5.5, 3, mv);
			f += 8.1;
			const end = m + (f - m) / .5;
			this.t.rails.push({
				id: this.id++,
				lane,
				s0: s0 - 2,
				s1: end + 60
			});
			this.beside(lane, end + this.v * .9);
		} else if (id === "drop") {
			const n = r.int(6, 9);
			for (let i = 0; i < n; i++) {
				const nx = r.chance(.6) ? this.shift(1) : this.lane;
				this.lead(nx, true);
				const ls = [
					-1,
					0,
					1
				].filter((l) => l !== nx);
				if (r.chance(.4 - this.d * .3)) ls.pop();
				if (r.chance(this.d * .5)) ls.push(nx);
				for (const l of ls) this.put("crate_drop", l, this.cur, { drop: this.cur - this.v * .8 });
				this.lane = nx;
				this.lastAct = ls.includes(nx) ? "L" : ".";
				this.cur += 1;
			}
			this.cur += 6;
		} else if (id === "alert") {
			this.dense = .86;
			const end = s0 + this.v * 13;
			while (this.cur < end) {
				const c = r.next();
				if (c < .55) this.rows(2);
				else if (c < .8) this.combo();
				else this.slalom(3);
			}
			this.dense = 1;
		} else if (id === "ducks") {
			const n = r.int(4, 6);
			for (let i = 0; i < n; i++) {
				this.lead(this.lane, false);
				this.duckRow(this.cur + 1);
				this.lastAct = "L";
				this.cur += 3;
			}
			this.cur += 6;
		} else {
			const n = this.d > .45 ? 2 : 1;
			for (let i = 0; i < n; i++) {
				const a = r.pick([
					-1,
					0,
					1
				]);
				const b = a === 0 ? r.pick([-1, 1]) : 0;
				const safe = [
					-1,
					0,
					1
				].find((l) => l !== a && l !== b);
				const m = this.cur + this.v * 2.4;
				lane = b;
				this.put("loco_rusty", b, m, {
					k: -1.1,
					m,
					D: 80,
					x0: laneX(a),
					pa: m - 62,
					pb: m - 36
				});
				this.coinPath(this.lane, safe, this.cur + this.v * .6, m + 6);
				this.lane = safe;
				this.cur = m + 12;
				this.lastAct = ".";
			}
			this.cur += this.v * .8 + (n > 1 ? 0 : 78);
		}
		this.t.evs.push({
			id,
			s0,
			s1: this.cur,
			lane,
			started: false,
			ended: false,
			hitsAtStart: 0
		});
		this.nextEvent = this.cur + r.range(GEN.eventEvery[0], GEN.eventEvery[1]);
		this.log.push(id);
	}
	tunnel() {
		const b = Math.ceil(this.cur / 800) * 800;
		const s0 = Math.max(this.cur + 3, b - GEN.tunnel - 6);
		if (b + GEN.tunnel - s0 > 8) this.coinPath(this.lane, 0, s0, b + 6);
		this.lane = 0;
		this.lastAct = ".";
		this.cur = b + GEN.tunnel - 6;
		this.log.push("tunnel");
	}
	next() {
		const v = this.v, room = this.untilTunnel(), r = this.rng;
		if (room < v * 1.7 + 12) return this.tunnel();
		if (this.cur < GEN.easyUntil) {
			const i = this.intro++;
			const nx = i % 2 ? this.lane : this.shift(1);
			this.lead(nx, true);
			this.cur += 2;
			const c = [
				".",
				".",
				"."
			];
			if (i % 3 === 0) c[r.pick([
				-1,
				0,
				1
			].filter((l) => l !== nx)) + 1] = "S";
			else if (i % 3 === 1) c[nx + 1] = "L";
			else c[nx + 1] = "H";
			if (i > 3) c[r.pick([
				-1,
				0,
				1
			].filter((l) => l !== nx)) + 1] = "S";
			this.cur += this.row(c, nx, true);
			this.cur += 2;
			return;
		}
		if (this.cur > this.nextEvent && room > 60) {
			const need = {
				trainRust: 175,
				trainVip: 215 + v,
				drop: v * 15,
				alert: v * 17,
				ducks: v * 12,
				runaway: v * 5 + 110
			};
			const ok = Object.fromEntries(Object.entries({
				trainRust: 3,
				trainVip: 3,
				drop: 2.5,
				alert: 2.2,
				ducks: 2,
				runaway: 2
			}).filter(([k]) => need[k] < room && k !== this.lastEvent));
			if (Object.keys(ok).length) return this.event(r.weighted(ok));
		}
		const d = this.d;
		const w = {
			rows: 5,
			slalom: 1.5 + d,
			wallL: 1.1,
			wallH: 1.1,
			combo: d * 2.2,
			roofs: 2.6,
			traffic: 1 + d * 1.6,
			barrels: .9,
			gates: .9,
			crossing: .6,
			breather: 1.1 - d * .6
		};
		const long = room > v * 7 + 40;
		if (!long) {
			w.roofs = 0;
			w.traffic = 0;
			w.barrels = 0;
			w.slalom = 0;
			w.combo = 0;
			w.breather = 0;
			w.rows = 3;
		}
		const k = r.weighted(w);
		this.log.push(k);
		if (k === "rows") this.rows(long ? r.int(2, 4) : 1);
		else if (k === "slalom") this.slalom(r.int(3, 5));
		else if (k === "wallL") this.wall("L");
		else if (k === "wallH") this.wall("H");
		else if (k === "combo") this.combo();
		else if (k === "roofs") this.roofs();
		else if (k === "traffic") this.traffic();
		else if (k === "barrels") this.barrels();
		else if (k === "gates") this.gates();
		else if (k === "crossing") this.crossing();
		else this.breather();
	}
	ensure(s) {
		let g = 0;
		while (this.cur < s && g++ < 400) this.next();
	}
};
// src/gameplay/sim.ts
/** Partie complète et déterministe : (seed, améliorations, journal des commandes) redonnent toujours le même score. */
var RunSim = class {
	cfg;
	gen;
	b = new Body();
	rng;
	tick = 0;
	time = 0;
	over = false;
	killer = null;
	score = 0;
	gauge = 0;
	modeT = 0;
	readySent = false;
	speed = RUN.speedStart;
	combo = 0;
	comboT = 0;
	power = {
		magnet: 0,
		helmet: 0,
		double: 0,
		jetpack: 0,
		boots: 0,
		score: 0,
		shield: 0
	};
	powerMax = {
		magnet: 1,
		helmet: 1,
		double: 1,
		jetpack: 1,
		boots: 1,
		score: 1,
		shield: 1
	};
	grace = 0;
	flyEnd = 0;
	flyFrom = 0;
	events = [];
	inputs = [];
	pending = [];
	near = [];
	hitDist = 0;
	lastOn = 0;
	stats = {
		dist: 0,
		coins: 0,
		jumps: 0,
		slides: 0,
		rolls: 0,
		near: 0,
		smash: 0,
		modes: 0,
		bumps: 0,
		powers: 0,
		roofTime: 0,
		cleanDist: 0,
		lanes: 0,
		pow: {
			magnet: 0,
			helmet: 0,
			double: 0,
			jetpack: 0,
			boots: 0,
			score: 0,
			shield: 0
		},
		events: {
			trainRust: 0,
			trainVip: 0,
			drop: 0,
			alert: 0,
			ducks: 0,
			runaway: 0
		}
	};
	constructor(cfg) {
		this.cfg = cfg;
		this.gen = new Generator(cfg.seed);
		this.rng = new Rng(cfg.seed ^ 5367070);
		this.gen.ensure(GEN.look);
	}
	get t() {
		return this.gen.t;
	}
	get dist() {
		return this.b.s;
	}
	get invincible() {
		return this.modeT > 0 || this.power.boots > 0 || this.power.shield > 0 || this.grace > 0;
	}
	get mult() {
		return (this.power.score > 0 ? 2 : 1) * (this.modeT > 0 ? 2 : 1);
	}
	input(a) {
		if (!this.over) this.pending.push(a);
	}
	lvl(p) {
		return this.cfg.up?.[p] ?? 0;
	}
	give(p, pow) {
		const dur = POWER[p].dur + POWER[p].up * this.lvl(p);
		this.stats.powers++;
		this.stats.pow[p]++;
		if (p === "helmet") this.power.helmet = 1;
		else {
			this.power[p] = dur;
			this.powerMax[p] = dur;
		}
		if (p === "jetpack") this.takeOff(dur);
		this.events.push({
			t: "pow",
			p,
			pow
		});
	}
	takeOff(dur) {
		const b = this.b, v = baseSpeed(b.s) * JET.speed;
		b.fly = true;
		b.air = false;
		b.slide = 0;
		b.vy = 0;
		this.flyFrom = b.s;
		this.flyEnd = b.s + v * dur;
		this.power.jetpack = dur;
		this.powerMax.jetpack = dur;
		let lane = b.lane;
		let s = b.s + v * 1.1;
		const r = this.rng, g = this.gen;
		while (s < this.flyEnd - v * .7) {
			const n = r.int(5, 9);
			g.coinLine(lane, s, n, JET.height - .5, 1.9);
			s += n * 1.9;
			const o = [
				-1,
				0,
				1
			].filter((l) => Math.abs(l - lane) === 1);
			const nl = r.pick(o);
			for (let i = 1; i < 4; i++) g.coin(laneX(lane) + (laneX(nl) - laneX(lane)) * i / 4, s + i * 1.6 - 1.6, JET.height - .5);
			s += 5;
			lane = nl;
		}
		g.ensure(this.flyEnd + JET.clearAfter + 60);
		for (const o of g.t.obs) {
			const os = obS(o, this.flyEnd);
			if (os + o.len / 2 > this.flyEnd - JET.clearBefore && os - o.len / 2 < this.flyEnd + JET.clearAfter) o.gone = true;
		}
		this.events.push({ t: "jetStart" });
	}
	addGauge(v) {
		if (this.modeT > 0) return;
		this.gauge = Math.min(100, this.gauge + v);
		if (this.gauge >= 100 && !this.readySent) {
			this.readySent = true;
			this.events.push({ t: "modeReady" });
		}
	}
	startMode() {
		if (this.gauge < 100 || this.modeT > 0 || this.b.fly) return;
		this.gauge = 0;
		this.readySent = false;
		this.modeT = MODE.dur + MODE.up * this.lvl("mode");
		this.stats.modes++;
		this.events.push({ t: "mode" });
	}
	/** Avance la partie d'un pas de 1/120 s. */
	step() {
		if (this.over) return;
		const b = this.b, st = this.stats, E = this.events;
		this.tick++;
		this.time += DT;
		let act = 0;
		if (this.pending.length) {
			act = this.pending.shift();
			this.inputs.push([this.tick, act]);
			if (act === Act.Special) {
				this.startMode();
				act = 0;
			}
		}
		let target = baseSpeed(b.s);
		if (b.fly) target *= JET.speed;
		else if (this.modeT > 0) target *= MODE.speed;
		else if (this.power.boots > 0) target *= BOOTS_SPEED;
		if (b.stumble > 0) target *= .82;
		this.speed += (target - this.speed) * Math.min(1, DT * 5);
		b.inv = this.invincible;
		const s0 = b.s, p0 = b.s, obs = this.t.obs;
		if (this.tick % 6 === 1) {
			this.near.length = 0;
			for (const o of obs) {
				const d = obS(o, p0) - p0;
				if (d < o.len / 2 + 8 && d > -o.len / 2 - 6) this.near.push(o);
			}
		}
		const ev = {};
		const hit = stepBody(b, act, this.speed, this.near, ev);
		if (ev.jump) {
			st.jumps++;
			E.push({ t: "jump" });
		}
		if (ev.slide) {
			st.slides++;
			E.push({ t: "slide" });
		}
		if (ev.land !== void 0) E.push({
			t: "land",
			v: ev.land
		});
		if (ev.roll) {
			st.rolls++;
			st.slides++;
			E.push({ t: "roll" });
		}
		if (ev.lane) {
			st.lanes++;
			E.push({
				t: "lane",
				d: ev.lane
			});
		}
		if (ev.edge) E.push({
			t: "edge",
			d: ev.edge
		});
		if (b.onOb && b.y > 2 && !this.lastOn) E.push({ t: "roof" });
		this.lastOn = b.onOb && b.y > 2 ? 1 : 0;
		if (b.y > 2 && !b.fly) st.roofTime += DT;
		if (b.fly) {
			b.y += (JET.height - b.y) * Math.min(1, DT * 3.2);
			if (b.s >= this.flyEnd) {
				b.fly = false;
				b.air = true;
				b.vy = -1;
				this.power.jetpack = 0;
				this.grace = Math.max(this.grace, 1.2);
				E.push({ t: "jetEnd" });
			} else this.power.jetpack = Math.max(.01, (this.flyEnd - b.s) / Math.max(1, this.flyEnd - this.flyFrom) * this.powerMax.jetpack);
		}
		if (hit) this.onHit(hit.type, hit.ob);
		const ds = b.s - s0;
		st.dist = b.s;
		this.score += ds * SCORE.perMeter * this.mult;
		this.addGauge(ds * MODE.perMeter);
		this.hitDist += ds;
		st.cleanDist = Math.max(st.cleanDist, this.hitDist);
		const mag = this.power.magnet > 0 || this.modeT > 0;
		const reach = mag ? MAGNET_RANGE : .75;
		for (const c of this.t.coins) {
			if (c.taken) continue;
			const d = (c.k ? c.s + c.k * Math.max(-c.D, Math.min(90, b.s - c.m)) : c.s) - b.s;
			if (d > reach || d < -1) continue;
			if (!mag && (Math.abs(c.x - b.x) > .95 || Math.abs(c.y - (b.y + (b.slide > 0 ? .35 : .72))) > 1)) continue;
			if (mag && Math.abs(c.y - b.y - .7) > 4.5) continue;
			c.taken = true;
			const n = this.power.double > 0 ? 2 : 1;
			st.coins += n;
			this.score += SCORE.coin * this.mult;
			this.addGauge(MODE.coin);
			E.push({
				t: "coin",
				c,
				mag: mag && d > .9,
				n
			});
		}
		for (const c of this.t.pows) {
			if (c.taken) continue;
			const cs = c.k ? c.s + c.k * Math.max(-c.D, Math.min(90, b.s - c.m)) : c.s;
			if (Math.abs(cs - b.s) > .9 || Math.abs(c.x - b.x) > 1 || Math.abs(c.y - b.y - .7) > 1.35) continue;
			c.taken = true;
			let p = c.type;
			if (c.type === "crate") p = this.rng.weighted({
				magnet: 3,
				double: 4,
				score: 4,
				helmet: 2,
				boots: 3,
				shield: 3
			});
			this.give(p, c);
		}
		if (!b.fly && b.sinceLane < .4) {
			for (const o of this.near) if (!o.missed && !o.gone && o.kind !== "soft" && o.kind !== "ramp") {
				const f = obS(o, b.s) - o.len / 2;
				if (f <= b.s && f > b.s - .35 && Math.abs(obX(o, b.s) - laneX(b.prevLane)) < .6 && b.prevLane !== b.lane && !b.ret) {
					o.missed = true;
					st.near++;
					this.combo = Math.min(9, this.combo + 1);
					this.comboT = 6;
					const n = SCORE.nearMiss * this.combo;
					this.score += n * this.mult;
					this.addGauge(MODE.nearMiss);
					E.push({
						t: "near",
						o,
						n
					});
				}
			}
		}
		if (this.comboT > 0) {
			this.comboT -= DT;
			if (this.comboT <= 0) this.combo = 0;
		}
		for (const p of POWER_IDS) if (p !== "helmet" && p !== "jetpack" && this.power[p] > 0) {
			this.power[p] -= DT;
			if (this.power[p] <= 0) {
				this.power[p] = 0;
				if (p === "boots" || p === "shield") this.grace = Math.max(this.grace, .8);
				E.push({
					t: "powEnd",
					p
				});
			}
		}
		if (this.modeT > 0) {
			this.modeT -= DT;
			if (this.modeT <= 0) {
				this.modeT = 0;
				this.grace = Math.max(this.grace, 1);
				E.push({ t: "modeEnd" });
			}
		}
		if (this.grace > 0) this.grace -= DT;
		for (const e of this.t.evs) if (!e.started && b.s >= e.s0 - 12) {
			e.started = true;
			e.hitsAtStart = st.bumps;
			E.push({
				t: "evStart",
				e
			});
		} else if (e.started && !e.ended && b.s >= e.s1) {
			e.ended = true;
			st.events[e.id]++;
			const bonus = e.id === "alert" ? 50 : e.hitsAtStart === st.bumps ? 20 : 0;
			st.coins += bonus;
			this.score += SCORE.eventBonus;
			E.push({
				t: "evEnd",
				e,
				bonus
			});
		}
		if (this.tick % 30 === 0) {
			this.gen.ensure(b.s + GEN.look);
			if (this.tick % 240 === 0) this.recycle();
		}
	}
	onHit(type, o) {
		const b = this.b, st = this.stats, E = this.events;
		if (type === "smash") {
			if (o.kind !== "soft") o.gone = true;
			st.smash++;
			this.score += SCORE.smash * this.mult;
			E.push({
				t: "smash",
				o,
				x: obX(o, b.s)
			});
			return;
		}
		if (type === "hop") {
			if (o.kind === "low") return;
			if (o.kind === "ramp") {
				b.y = Math.max(b.y, o.y1);
				return;
			}
			b.y = o.y1;
			b.vy = 4.5;
			b.air = true;
			b.drop = false;
			E.push({ t: "roof" });
			return;
		}
		this.hitDist = 0;
		if (type === "soft") {
			b.stumble = RUN.stumbleTime;
			st.bumps++;
			E.push({
				t: "soft",
				o
			});
			return;
		}
		if (type === "side") {
			st.bumps++;
			const again = bumpBack(b, o);
			E.push({
				t: "bump",
				o
			});
			if (!again) return;
		}
		if (this.power.helmet > 0) {
			this.power.helmet = 0;
			this.grace = RUN.graceAfterHit;
			b.stumble = RUN.stumbleTime;
			b.inv = true;
			if (o.smash) o.gone = true;
			else if (type !== "side") {
				b.y = o.y1;
				b.vy = 4;
				b.air = true;
			}
			E.push({
				t: "saved",
				by: "helmet",
				o
			});
			return;
		}
		this.over = true;
		this.killer = o;
		E.push({
			t: "crash",
			o
		});
	}
	recycle() {
		const cut = this.b.s - GEN.behind, t = this.t, p = this.b.s;
		t.obs = t.obs.filter((o) => obS(o, p) + o.len / 2 > cut || o.k > 0 && p < o.m + 95);
		t.coins = t.coins.filter((c) => !c.taken && (c.k ? c.s + 90 : c.s) > cut);
		t.pows = t.pows.filter((c) => !c.taken && (c.k ? c.s + 90 : c.s) > cut);
		t.evs = t.evs.filter((e) => !e.ended);
		t.rails = t.rails.filter((r) => r.s1 > cut - 10);
	}
	drain() {
		const e = this.events;
		this.events = [];
		return e;
	}
};
/** Rejoue un journal de commandes : base de la vérification des scores côté serveur. */
function replay(cfg, inputs, ticks) {
	const s = new RunSim(cfg);
	let i = 0;
	while (s.tick < ticks && !s.over) {
		while (i < inputs.length && inputs[i][0] === s.tick + 1) s.pending.push(inputs[i++][1]);
		s.step();
		s.events.length = 0;
	}
	return s;
}
// server/verify.ts
var UPS = [
	"magnet",
	"helmet",
	"double",
	"jetpack",
	"boots",
	"score",
	"shield",
	"mode"
];
var LIMITS = {
	ticks: 324e3,
	perSecond: 12,
	bytes: 2e5
};
function verify(seed, c, elapsedSeconds) {
	if (!Number.isInteger(c.ticks) || c.ticks < 60 || c.ticks > LIMITS.ticks) return {
		ok: false,
		why: "durée"
	};
	if (c.ticks / 120 > elapsedSeconds + 5) return {
		ok: false,
		why: "partie plus longue que le temps écoulé"
	};
	if (!Array.isArray(c.inputs) || c.inputs.length > c.ticks / 120 * LIMITS.perSecond + 20) return {
		ok: false,
		why: "trop de commandes"
	};
	let last = 0;
	for (const i of c.inputs) {
		if (!Array.isArray(i) || i.length !== 2 || !Number.isInteger(i[0]) || !Number.isInteger(i[1]) || i[0] < last || i[0] > c.ticks || i[1] < 1 || i[1] > 5) return {
			ok: false,
			why: "journal invalide"
		};
		last = i[0];
	}
	const up = {};
	for (const k of UPS) {
		const v = c.up?.[k] ?? 0;
		if (!Number.isInteger(v) || v < 0 || v > 5) return {
			ok: false,
			why: "améliorations"
		};
		up[k] = v;
	}
	const s = replay({
		seed,
		up
	}, c.inputs, c.ticks);
	if (s.tick !== c.ticks || !s.over) return {
		ok: false,
		why: "la partie rejouée ne se termine pas au même instant"
	};
	if (Math.abs(Math.floor(s.score) - Math.floor(c.score)) > 1) return {
		ok: false,
		why: "score différent"
	};
	return {
		ok: true,
		score: Math.floor(s.score),
		dist: Math.floor(s.dist)
	};
}
export { LIMITS, verify };
