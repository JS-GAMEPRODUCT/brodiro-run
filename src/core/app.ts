import * as THREE from 'three';
import { AudioSys } from '../audio/audio';
import { LANE_W } from '../config/balance';
import { LOADING, POWERS } from '../config/texts';
import { QUALITY, guessQuality, type QualityId } from '../config/quality';
import { Input } from '../controls/input';
import { Debug } from '../debug/panel';
import { Act, obS } from '../gameplay/body';
import type { SimEvent } from '../gameplay/sim';
import { playIntro } from '../ui/logo';
import { Cloud, type Board, type Notice } from '../network/cloud';
import { RULES_VERSION, applyOp, packLog, type Act as ProfileAct } from '../progression/ops';
import { refresh, type Ach } from '../progression/progress';
import { Store, cleanName, type Profile } from '../save/profile';
import { IC, img } from '../ui/icons';
import { UI, nf } from '../ui/ui';
import { loadAssets } from './assets';
import { Engine } from './engine';
import { Game } from './game';

const Q = new URLSearchParams(location.search); const V = new THREE.Vector3();
/** Point d'entrée : relie moteur, partie, interface, son et sauvegarde. */
export class App {
  store = new Store(); cloud: Cloud; ui: UI; audio: AudioSys; e!: Engine; g!: Game; dbg!: Debug; input!: Input; private cd = 0; private frame = 0; private lowT = 0; private coinN = 0; private coinT = 0; private spinV = .5; private drag = false; private quack = 6; private lastUp: Record<string, number> = {}; private started = 0; auto = Q.has('auto'); private stale = false; onStale?: () => void;
  /** Pilote automatique, parcours imposé ou départ avancé : la course ne compte ni pour la progression en ligne ni pour le classement. */
  private trial = this.auto || Q.has('seed') || Q.has('start');
  constructor() { this.cloud = new Cloud(this.store, () => this.synced(), n => this.told(n)); this.audio = new AudioSys(this.store.p.settings); refresh(this.store.p, this.cloud.now()); this.ui = new UI(this.store, this.cloud, { act: (a, v, el) => this.act(a, v, el), input: (n, v) => { (this.store.p.settings as unknown as Record<string, number>)[n] = +v; this.audio.apply(this.store.p.settings); this.store.soon(); if (n === 'sfx') this.audio.play('coin', { gap: .15 }); if (n === 'ui') this.audio.play('click', { bus: 'ui', gap: .15 }); } }); }
  async boot() {
    const L = document.getElementById('load')!, bar = L.querySelector('i') as HTMLElement, tip = L.querySelector('p')!; const intro = Q.has('nofocus') ? Promise.resolve() : playIntro(L.querySelector('img')!); tip.textContent = LOADING[Math.floor(Math.random() * LOADING.length)]; let a; try { a = await loadAssets(f => { bar.style.transform = `scaleX(${(f * .9).toFixed(3)})`; }); } catch (e) { tip.innerHTML = 'La base ne répond pas. Vérifie ta connexion.<br><button class="btn y" style="margin-top:.8em" onclick="location.reload()">Réessayer</button>'; throw e; }
    const s = this.store.p.settings, q = (Q.get('q') as QualityId) || (s.quality === 'auto' ? guessQuality() : s.quality); const e = this.e = new Engine(document.getElementById('c') as HTMLCanvasElement, q); if (Q.has('dpr')) { e.autoRes = false; e.dpr = +Q.get('dpr')!; e.resize(); } const g = this.g = new Game(e, a); g.setSkin(this.store.p.skin); g.rig.reduce = s.reduce || matchMedia('(prefers-reduced-motion:reduce)').matches; if (Q.has('start')) g.startAt = +Q.get('start')!; this.dbg = new Debug(this.ui.root, e, g, a); if (Q.has('debug')) this.dbg.toggle(true);
    bar.style.transform = 'scaleX(.95)'; await new Promise(r => setTimeout(r, 30)); g.update(.016); const un = g.world.warm(); await e.r.compileAsync(e.scene, e.cam); e.render(); un(); bar.style.transform = 'scaleX(1)'; await intro;
    this.bind(); e.start(); L.classList.add('off'); setTimeout(() => L.remove(), 600); this.home(true); void this.audio.prepare(); if (this.store.status === 'restored') this.ui.toast(IC.check, 'Sauvegarde réparée', 'La copie de secours a pris le relais.'); if (this.store.status === 'memory') this.ui.toast(IC.warn, 'Sauvegarde impossible', 'La navigation privée bloque l’enregistrement.'); this.cloud.soon(); if (this.auto) this.play(); (window as unknown as { __ready: boolean }).__ready = true;
  }
  private bind() {
    const { g, e, ui } = this; this.input = new Input(e.canvas); this.input.onAct = a => { g.act(a); }; this.input.onPause = () => { if (ui.cur === 'hud') this.pause(); else if (ui.cur === 'pause') this.resume(); else if (ui.cur !== 'over' && ui.cur !== 'menu' && ui.cur !== 'name') this.act('back', '', e.canvas); };
    this.input.onKey = c => { if (c === 'F3') { this.dbg.toggle(); return; } if (c !== 'Enter' && c !== 'Space') return; if (ui.cur === 'menu') this.play(); else if (ui.cur === 'over') this.play(); else if (ui.cur === 'pause') this.resume(); }; addEventListener('keydown', k => { if (k.key === 'F3') k.preventDefault(); if (k.key === 'Enter' && ui.cur === 'name') this.act('nameok', '', e.canvas); if (k.key === 'Enter' && ui.cur === 'account') this.act('accok', '', e.canvas); });
    ui.onLayout = () => { g.rig.free = ui.band(); }; e.onSize = ui.onLayout; g.onEvent = ev => this.on(ev); g.onOver = () => this.over(); g.onStep = () => this.audio.play('step', { v: .2, rate: .9 + Math.random() * .25 }); g.onBiome = (_, n) => { ui.biome(n); };
    const hide = () => { if (ui.cur === 'hud' && !this.auto) this.pause(); this.store.save(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); }); addEventListener('pagehide', hide); addEventListener('blur', () => { if (!Q.has('nofocus')) hide(); });
    e.onLost = () => { if (ui.cur === 'hud') this.pause(); ui.toast(IC.warn, 'Affichage interrompu', 'Le téléphone a repris la main, on se remet en place.'); }; e.onRestored = () => { g.bro.setEnv(e.env, e.q.normalMap); }; const tick = e.tick!; e.tick = dt => { this.update(dt); tick(dt); this.after(); };
    let lx = 0; e.canvas.addEventListener('pointerdown', ev => { lx = ev.clientX; this.drag = ui.cur === 'shop'; if (ui.cur === 'menu') { this.audio.play(Math.random() < .5 ? 'quack' : 'quack2'); g.bro.scene(['squawk', 'idle_flap', 'idle_silly'][Math.floor(Math.random() * 3)], .12, true); } }); e.canvas.addEventListener('pointermove', ev => { if (this.drag && g.spin !== null) { g.spin += (ev.clientX - lx) * .012; this.spinV = (ev.clientX - lx) * .5; lx = ev.clientX; } }); addEventListener('pointerup', () => { this.drag = false; });
  }
  home(first = false) { if (this.stale && this.reload()) return; refresh(this.store.p, this.cloud.now()); this.g.toMenu(); this.g.spin = null; this.input.enabled = false; this.ui.back = 'menu'; this.ui.show(first && !this.store.p.name && !this.auto ? 'name' : 'menu'); void this.audio.music('menu'); }
  play() { const seat = this.trial ? undefined : this.cloud.seat(); const seed = Q.has('seed') ? +Q.get('seed')! : seat?.seed ?? (crypto.getRandomValues(new Uint32Array(1))[0] >>> 0); this.sid = seat?.id ?? ''; this.lastUp = { ...this.store.p.up }; this.g.spin = null; this.g.setSkin(this.store.p.skin); this.g.start({ seed, up: this.lastUp }, this.auto); this.ui.resetHud(); this.ui.show('hud'); this.input.enabled = true; this.audio.lower(1); void this.audio.music('run'); this.audio.play('go', { v: .7 }); this.started = performance.now(); this.coinN = 0; }
  private sid = '';
  pause() { if (this.g.state !== 'run' && this.g.state !== 'countdown') return; this.g.pause(); this.cd = 0; this.ui.count(''); this.input.enabled = false; this.ui.back = 'pause'; this.ui.show('pause'); this.audio.lower(.35); }
  resume() { this.g.state = 'countdown'; this.cd = 2.1; this.ui.show('hud'); this.audio.lower(1); this.input.enabled = true; }
  private over() {
    const s = this.g.sim, run: ProfileAct = { t: 'run', v: RULES_VERSION, seed: s.cfg.seed, ticks: s.tick, log: packLog(s.inputs), up: this.lastUp, session: this.sid || undefined, score: s.score }; const p: Profile = this.cloud.on && this.trial ? structuredClone(this.store.p) : this.store.p;
    const r = applyOp(p, run, this.cloud.now(), s).run!; this.store.save(); if (!this.trial) { this.cloud.push(run, s); if (this.cloud.on && !this.sid) this.ui.toast(IC.wifi, 'Course hors ligne', 'Elle compte pour ta progression, pas pour le classement.'); } this.input.enabled = false; this.ui.over(r, s.killer?.type ?? ''); if (r.record) { this.audio.play('record'); this.g.celebrate(); this.vib([60, 60, 60, 60, 160]); } else { this.audio.play('defeat', { v: .8 }); if (r.ach.length || r.done.length) setTimeout(() => this.audio.play('mission', { v: .8 }), 900); } void this.audio.music('menu'); for (const a of r.ach) this.ui.toast(IC.medal, a.name, `Succès débloqué : +${a.coins} pièces`);
  }
  /** Applique une action au profil tout de suite, puis la transmet au serveur. */
  private do(a: ProfileAct) { const r = applyOp(this.store.p, a, this.cloud.now()); if (r.ok) { this.cloud.push(a); this.medals(r.ach); this.store.save(); } return r; }
  private medals(l: Ach[]) { for (const a of l) this.ui.toast(IC.medal, a.name, `Succès débloqué : +${a.coins} pièces`); }
  /** Le profil du serveur vient d'arriver, ou l'état de la connexion a changé. */
  private synced() { const { ui, store } = this; if (!ui) return; if (ui.cur === 'menu' || ui.cur === 'missions' || ui.cur === 'ach' || ui.cur === 'shop') { refresh(store.p, this.cloud.now()); ui.render(); if (ui.cur === 'menu' && this.g) this.g.setSkin(store.p.skin); } else if (ui.cur === 'settings') ui.netline(); }
  /** Une nouvelle version est prête : elle s'installe au menu, jamais pendant une course. */
  updated() { this.stale = true; if (this.ui.cur !== 'menu') return; this.ui.toast(IC.check, 'Nouvelle version', 'Le jeu se met à jour.'); setTimeout(() => { if (this.ui.cur === 'menu') this.reload(); }, 1200); }
  private reload() { try { const k = 'brodiro-maj', t = +(sessionStorage.getItem(k) ?? 0); if (Date.now() - t < 60000) return false; sessionStorage.setItem(k, String(Date.now())); } catch { /* sans stockage */ } this.store.save(); location.reload(); return true; }
  private told(n: Notice) {
    const { ui } = this; if (n.t === 'update') { if (this.onStale) this.onStale(); else this.stale = true; return; } if (n.t === 'record') { ui.toast(IC.trophy, `${n.rank === 1 ? '1er' : n.rank + 'e'} du classement 5LE`, `${nf(n.score)} points, record officiel`); if (ui.cur === 'board') void ui.loadBoard(); return; }
    if (n.t === 'login') ui.toast(IC.lock, 'Profil déconnecté', 'Ouvre Paramètres, puis « Récupérer un profil ».'); if (n.t === 'refused' && n.why === 'import') ui.toast(IC.warn, 'Code déjà utilisé', 'Un profil ne peut reprendre qu’une seule sauvegarde.'); else if (n.t === 'refused') ui.toast(IC.warn, 'Course non retenue', n.why === 'version' ? 'Le jeu a été mis à jour entre-temps.' : 'Le serveur n’a pas pu la vérifier.'); if (n.t === 'name') ui.toast(IC.duck, n.why ? 'Pseudo refusé' : 'Pseudo déjà pris', `Tu joues sous le nom « ${n.name} ».`);
  }
  private vib(p: number | number[]) { if (this.store.p.settings.vibrate) navigator.vibrate?.(p); }
  private on(ev: SimEvent) {
    const a = this.audio, ui = this.ui; switch (ev.t) {
      case 'jump': a.play('jump', { v: .55, rate: .95 + Math.random() * .1 }); break; case 'slide': case 'roll': a.play('slide', { v: .5 }); break; case 'land': if (ev.v > 4) a.play('land', { v: Math.min(.8, ev.v / 16) }); break; case 'lane': a.play('lane', { v: .22, pan: ev.d * .4 }); break;
      case 'coin': { const n = performance.now(); this.coinN = n - this.coinT < 420 ? Math.min(12, this.coinN + 1) : 0; this.coinT = n; a.play('coin', { v: .26, rate: 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 12, 14, 14, 16, 16][this.coinN] / 24), gap: .045 }); ui.coinHit(); break; }
      case 'pow': a.play('pow', { v: .7 }); if (ev.p === 'jetpack') a.play('jet', { v: .7 }); if (ev.p === 'boots') a.play('engine', { v: .6 }); ui.pop(POWERS[ev.p].n, 'k'); this.vib(18); break; case 'powEnd': case 'jetEnd': a.play('powEnd', { v: .5 }); break;
      case 'near': a.play('near', { v: .4 }); ui.pop(`+${ev.n}  ${ev.n > 100 ? 'INSOLENT !' : ev.n > 50 ? 'QUELLE CLASSE !' : 'À UNE PLUME !'}`); break; case 'bump': case 'soft': a.play(ev.t === 'soft' ? 'duckling' : 'bump', { v: .8 }); this.vib(35); break; case 'saved': a.play('bump'); a.play('smash', { v: .6 }); ui.pop(ev.by === 'helmet' ? 'CASQUE PERDU !' : 'BLOQUÉ !', 'k'); ui.flash('#fff', .5); this.vib(50); break;
      case 'smash': a.play(ev.o.kind === 'soft' ? 'duckling' : 'smash', { v: .7, rate: .9 + Math.random() * .2 }); this.vib(20); break; case 'crash': a.play('crash'); ui.flash('#fff', .6); ui.vig(''); this.vib([80, 40, 120]); void a.music(''); break;
      case 'modeReady': a.play('ready', { v: .75 }); break; case 'mode': a.play('mode'); ui.flash('#ffc21f', .7); ui.pop('COIN COIIIIN !', 'k'); a.setRate(1.12); this.vib([30, 30, 90]); break; case 'modeEnd': a.play('powEnd', { v: .6 }); a.setRate(1); break;
      case 'evStart': ui.banner(ev.e.id); if (/train|runaway/.test(ev.e.id)) a.play('whistle', { v: .5 }); if (ev.e.id === 'alert') { a.play('siren', { v: .4 }); } if (ev.e.id === 'ducks') a.play('duckling'); if (ev.e.id !== 'trainVip') void a.music('event'); break; case 'evEnd': void a.music('run'); if (ev.bonus) { ui.pop(`+${ev.bonus} pièces`, 'k'); a.play('mission', { v: .6 }); } break;
    }
  }
  private update(dt: number) {
    if (this.g.state === 'countdown') { const b = Math.ceil(this.cd / .7); this.cd -= dt; const n = Math.ceil(this.cd / .7); if (b !== n || !this.ui.root.querySelector('#cnt b')) { if (n > 0) { this.ui.count(String(n)); this.audio.play('count', { v: .6 }); } } if (this.cd <= 0) { this.ui.count(''); this.audio.play('go', { v: .6 }); this.g.resume(); } }
    if (this.ui.cur === 'shop' && this.g.spin !== null) { this.g.spin += (this.drag ? 0 : this.spinV) * dt; this.spinV += (.55 * Math.sign(this.spinV || 1) - this.spinV) * Math.min(1, dt * 1.5); }
    if (this.g.state === 'menu' && this.ui.cur === 'menu') { this.quack -= dt; if (this.quack < 0) { this.quack = 9 + Math.random() * 12; this.audio.play('quack', { v: .35 }); } }
    if (this.e.autoRes && this.store.p.settings.quality === 'auto' && !Q.has('q') && this.g.state === 'run') { const mn = this.e.q.dprMin * .82; if (this.e.fps < 44 && this.e.dpr <= mn) { this.lowT += dt; if (this.lowT > 4) { this.lowT = 0; const n: QualityId | null = this.e.q.id === 'high' ? 'medium' : this.e.q.id === 'medium' ? 'low' : null; if (n) this.g.setQuality(n); } } else this.lowT = 0; } this.dbg.update(dt);
  }
  private after() {
    const { g, ui } = this, s = g.sim; if (ui.cur !== 'hud') return; this.frame++; ui.hud(s, this.frame); if (this.frame % 4) return; ui.vig(s.modeT > 0 ? 'on' : g.world.alarm > .3 ? 'al' : ''); const w: { lane: number; x: number; y: number }[] = []; for (const o of s.t.obs) if (o.k < -.7 && !o.gone && !o.type.startsWith('wagon')) { const d = obS(o, g.ps) - g.ps; if (d > 20 && d < 120 && g.ps > o.m - o.D) { V.set(o.lane * LANE_W, 1.5, g.world.z(g.ps + 14)).project(this.e.cam); if (V.z < 1) w.push({ lane: o.lane, x: (V.x * .5 + .5) * innerWidth, y: (-V.y * .5 + .5) * innerHeight }); } } ui.lanes(w);
    let k: 'lr' | 'up' | 'dn' | 'sp' | '' = ''; if (this.store.p.tuto < 2 && !this.auto) { if (s.gauge >= 100 && this.store.p.tuto < 3) k = 'sp'; if (g.ps < 330 && s.power.jetpack <= 0) { let best = 99; for (const o of s.t.obs) { const d = o.s - o.len / 2 - g.ps; if (o.k === 0 && o.lane === s.b.lane && d > .5 && d < s.speed * 1.35 && d < best) { best = d; k = o.kind === 'low' || o.kind === 'soft' ? 'up' : o.kind === 'high' ? 'dn' : o.kind === 'ramp' ? '' : 'lr'; } } } } ui.tut(k);
  }
  act(a: string, v: string, el: HTMLElement) {
    const { ui, store, g, audio } = this, p = store.p; const snd = (n = 'click') => audio.play(n, { bus: 'ui', v: .5 }); const open = (s: 'shop' | 'missions' | 'board' | 'ach' | 'settings' | 'name' | 'account') => { ui.back = ui.cur === 'pause' ? 'pause' : 'menu'; ui.show(s); };
    switch (a) {
      case 'play': case 'replay': case 'restart': snd(); this.play(); break; case 'pause': snd(); this.pause(); break; case 'resume': snd(); this.resume(); break; case 'menu': snd('back'); this.home(); break; case 'special': g.act(Act.Special); break;
      case 'skins': case 'shop': snd(); ui.tab = a === 'shop' ? 'up' : 'skins'; ui.sel = p.skin; g.spin = .35; this.spinV = .55; g.rig.set('shop'); open('shop'); break; case 'tab': snd(); ui.tab = v; ui.render(); break; case 'sel': snd(); ui.sel = v; g.setSkin(v); g.bro.scene(Math.random() < .5 ? 'victory' : 'idle_flap', .15, true); g.fx.pick(g.px, .9, 0, 0, g.skin.trail); ui.render(); break;
      case 'buy': if (!p.skins.includes(v) && this.do({ t: 'skin', v }).ok) { snd('buy'); g.setSkin(v); g.bro.scene('record_dance', .2); g.fx.confetti(g.px, 2.6, .6, 60); ui.render(); ui.toast(IC.duck, 'Nouvelle tenue !', g.skin.name); } else snd('deny'); break; case 'equip': if (this.do({ t: 'equip', v }).ok) { snd(); g.setSkin(v); ui.render(); } break; case 'up': if (this.do({ t: 'up', v, n: p.up[v] ?? 0 }).ok) { snd('buy'); ui.render(); } else snd('deny'); break;
      case 'missions': case 'ach': case 'settings': snd(); open(a); break; case 'board': snd(); ui.week = 0; open('board'); void ui.loadBoard(); break; case 'bt': snd(); ui.bt = v as Board; ui.week = 0; void ui.loadBoard(); break; case 'wk': snd(); ui.week = Math.max(0, Math.min(51, ui.week + +v)); void ui.loadBoard(); break; case 'name': snd(); open('name'); break;
      case 'nameok': { const n = cleanName((document.getElementById('nm') as HTMLInputElement).value) || (document.getElementById('nm') as HTMLInputElement).placeholder; (document.activeElement as HTMLElement)?.blur(); snd(); if (n !== p.name) this.do({ t: 'name', v: n }); ui.show('menu'); break; }
      case 'claim': { const w = v[0] === 'w', l = w ? p.weekly : p.daily, m = l.list[+v.slice(1)], n = m && !m.claimed && this.do({ t: 'claim', w, key: l.key, m: m.id }).ok ? m.reward : 0; ui.render(); if (n) { snd('buy'); ui.toast(img('coin', 'co'), `+${n} pièces`); } break; } case 'daily': { const n = p.login.claimed ? 0 : this.do({ t: 'daily', key: p.login.key }).coins; ui.render(); if (n) { snd('buy'); ui.toast(IC.gift, `+${n} pièces`, `Jour ${((p.login.streak - 1) % 7) + 1} de présence`); } break; } case 'title': if (this.do({ t: 'title', v }).ok) { snd(); ui.render(); } break;
      case 'back': snd('back'); if (ui.cur === 'shop') { g.spin = null; g.setSkin(p.skin); g.rig.set('menu'); g.bro.scene('idle', .2); } ui.show(ui.cur === 'account' ? 'settings' : ui.back === 'pause' ? 'pause' : 'menu'); break;
      case 'account': snd(); ui.acc = v as 'protect' | 'recover'; ui.show('account'); break; case 'accok': void this.account(); break;
      case 'qual': { p.settings.quality = v as 'auto'; const q = v === 'auto' ? guessQuality() : v as QualityId; g.setQuality(q in QUALITY ? q : 'medium'); snd(); store.save(); ui.render(); break; } case 'tog': { const s = p.settings as unknown as Record<string, boolean>; s[v] = !s[v]; g.rig.reduce = p.settings.reduce; snd(); store.save(); ui.render(); break; }
      case 'export': { const c = store.export(); (document.getElementById('code') as HTMLTextAreaElement).value = c; navigator.clipboard?.writeText(c).then(() => ui.toast(IC.check, 'Code copié', 'Colle-le dans une note, à l’abri.')).catch(() => ui.toast(IC.check, 'Code affiché', 'Sélectionne-le pour le copier.')); snd(); break; }
      case 'import': { const c = (document.getElementById('code') as HTMLTextAreaElement).value; if (c.trim() && this.restore(c)) { refresh(store.p, this.cloud.now()); audio.apply(store.p.settings); g.setSkin(store.p.skin); snd('buy'); ui.render(); ui.toast(IC.check, 'Sauvegarde restaurée', `${nf(store.p.coins)} pièces retrouvées`); } else { snd('deny'); ui.toast(IC.warn, 'Code invalide', 'Colle le code complet dans le cadre.'); } break; }
      case 'wipe': if (el.dataset.ok) { const done = () => { refresh(store.p, this.cloud.now()); g.setSkin('classic'); store.save(); snd(); ui.toast(IC.check, 'Sauvegarde effacée'); }; if (!this.cloud.on) { store.reset(); done(); ui.render(); break; } (el as HTMLButtonElement).disabled = true; this.cloud.remove().then(() => { done(); ui.back = 'menu'; if (g.state !== 'menu') this.home(); ui.show('name'); }).catch(() => { ui.render(); ui.toast(IC.wifi, 'Rien n’a été effacé', 'Une connexion est nécessaire pour supprimer ton profil.'); }); } else { el.dataset.ok = '1'; el.textContent = 'Tout effacer ? Touche encore'; snd('deny'); setTimeout(() => { if (el.isConnected) { delete el.dataset.ok; el.textContent = 'Effacer'; } }, 3500); } break;
    }
  }
  /** Code de sauvegarde. En ligne, il s'ajoute au profil (une seule fois par profil, montants plafonnés par le serveur) sans créer de record officiel. */
  private restore(code: string) { if (!this.cloud.on) return this.store.import(code); const o = Store.decode(code); if (!o) return false; const a: ProfileAct = { t: 'import', p: o }; if (o.id === this.store.p.id) return false; return this.do(a).ok; }
  private async account() {
    const { ui, cloud } = this, v = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value ?? ''; const pass = v('pw'), name = v('nm2'); if (ui.busy) return; if (pass.length < 8) { this.audio.play('deny', { bus: 'ui', v: .5 }); ui.accMsg('Il faut 8 caractères minimum.'); return; }
    (document.activeElement as HTMLElement)?.blur(); ui.busy = true; ui.accMsg('Un instant…');
    try { if (ui.acc === 'protect') await cloud.protect(pass); else await cloud.recover(name, pass); this.audio.play('buy', { bus: 'ui', v: .5 }); this.audio.apply(this.store.p.settings); this.g.setSkin(this.store.p.skin); ui.busy = false; ui.show('settings'); ui.toast(IC.check, ui.acc === 'protect' ? 'Profil protégé' : 'Profil retrouvé', ui.acc === 'protect' ? 'Note bien ton mot de passe : personne ne peut te le renvoyer.' : `Bon retour, ${this.store.p.name} !`); } catch (e) { ui.busy = false; this.audio.play('deny', { bus: 'ui', v: .5 }); ui.accMsg((e as Error).message); }
  }
  get playTime() { return performance.now() - this.started; }
}
