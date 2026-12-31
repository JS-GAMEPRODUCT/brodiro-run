/** Sauvegarde locale versionnée : validation, migration, copie de secours et code d'export. */
import type { QualityId } from '../config/quality';
export interface Mission { id: string; goal: number; prog: number; reward: number; claimed: boolean }
export interface Settings { master: number; music: number; sfx: number; ui: number; quality: 'auto' | QualityId; reduce: boolean; vibrate: boolean }
export interface RunRow { score: number; dist: number; coins: number; skin: string; at: number }
export interface Profile {
  v: number; id: string; name: string; xp: number; coins: number; best: number; bestDist: number; games: number; dist: number; skins: string[]; skin: string; up: Record<string, number>; daily: { key: string; list: Mission[] }; weekly: { key: string; list: Mission[] }; ach: Record<string, number>; count: Record<string, number>; login: { key: string; streak: number; claimed: boolean }; settings: Settings; board: RunRow[]; title: string; tuto: number; lvlClaimed: number; created: number;
}
export const VERSION = 3; const KEY = 'brodiro-run', BAK = 'brodiro-run-bak';
/** Identifiant UUID v4 ; crypto.randomUUID est absent hors HTTPS (essais sur le réseau local). */
const uid = () => { const a = crypto.getRandomValues(new Uint8Array(16)); a[6] = a[6] & 15 | 64; a[8] = a[8] & 63 | 128; const h = [...a].map(x => x.toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };
export const fresh = (): Profile => ({ v: VERSION, id: uid(), name: '', xp: 0, coins: 0, best: 0, bestDist: 0, games: 0, dist: 0, skins: ['classic'], skin: 'classic', up: {}, daily: { key: '', list: [] }, weekly: { key: '', list: [] }, ach: {}, count: {}, login: { key: '', streak: 0, claimed: true }, settings: { master: .8, music: .6, sfx: .9, ui: .8, quality: 'auto', reduce: false, vibrate: true }, board: [], title: 'Recrue maladroite', tuto: 0, lvlClaimed: 1, created: Date.now() });
const num = (v: unknown, d: number, max = 1e12) => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, max) : d; const str = (v: unknown, d: string, n = 40) => typeof v === 'string' ? v.slice(0, n) : d; const rec = (v: unknown, max = 1e12) => { const o: Record<string, number> = {}; if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (/^[\w:-]{1,32}$/.test(k)) o[k] = num(x, 0, max); return o; };
/** Pseudo : lettres (toutes langues), chiffres, espaces et . _ - ! ? ’ ; 14 caractères au plus. */
export const cleanName = (s: string) => [...s.normalize('NFC').replace(/['`´]/g, '’').replace(/[^\p{L}\p{N} ._\-!?’]/gu, '').replace(/ +/g, ' ').trim()].slice(0, 14).join('').trim();
const missions = (v: unknown): Mission[] => Array.isArray(v) ? v.slice(0, 6).filter(m => m && typeof m.id === 'string').map(m => ({ id: str(m.id, ''), goal: num(m.goal, 1), prog: num(m.prog, 0), reward: num(m.reward, 0, 20000), claimed: !!m.claimed })) : [];
/** Accepte n'importe quel objet et renvoie un profil valide ; les champs inconnus sont ignorés. */
export function sanitize(raw: unknown): Profile {
  const d = fresh(); if (!raw || typeof raw !== 'object') return d; let r = raw as Record<string, any>; r = migrate(r); const s = r.settings ?? {}; const skins = Array.isArray(r.skins) ? [...new Set(['classic', ...r.skins.filter((x: unknown) => typeof x === 'string').map((x: string) => x.slice(0, 20))])] : d.skins; const up = rec(r.up, 5);
  return { v: VERSION, id: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(r.id) ? r.id : d.id, name: cleanName(str(r.name, '')), xp: num(r.xp, 0), coins: Math.floor(num(r.coins, 0, 1e9)), best: num(r.best, 0), bestDist: num(r.bestDist, 0), games: num(r.games, 0), dist: num(r.dist, 0), skins, skin: skins.includes(r.skin) ? r.skin : 'classic', up, daily: { key: str(r.daily?.key, ''), list: missions(r.daily?.list) }, weekly: { key: str(r.weekly?.key, ''), list: missions(r.weekly?.list) }, ach: rec(r.ach, 1e15), count: rec(r.count), login: { key: str(r.login?.key, ''), streak: num(r.login?.streak, 0, 1e5), claimed: r.login?.claimed !== false }, settings: { master: num(s.master, .8, 1), music: num(s.music, .6, 1), sfx: num(s.sfx, .9, 1), ui: num(s.ui, .8, 1), quality: ['auto', 'low', 'medium', 'high'].includes(s.quality) ? s.quality : 'auto', reduce: !!s.reduce, vibrate: s.vibrate !== false }, board: Array.isArray(r.board) ? r.board.slice(0, 20).map((b: any) => ({ score: num(b?.score, 0), dist: num(b?.dist, 0), coins: num(b?.coins, 0), skin: str(b?.skin, 'classic', 20), at: num(b?.at, 0, 1e15) })) : [], title: str(r.title, d.title), tuto: num(r.tuto, 0, 9), lvlClaimed: num(r.lvlClaimed, 1, 999), created: num(r.created, Date.now(), 1e15) };
}
function migrate(r: Record<string, any>) { const o = { ...r }; if ((o.v ?? 1) < 2 && o.pieces !== undefined) { o.coins = o.pieces; delete o.pieces; } if ((o.v ?? 1) < 3 && Array.isArray(o.scores)) { o.board = o.scores; delete o.scores; } o.v = VERSION; return o; }
const sum = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const pack = (p: Profile) => { const s = JSON.stringify(p); return `${sum(s)}|${s}`; }; const unpack = (t: string | null) => { if (!t) return null; const i = t.indexOf('|'); if (i < 0) return null; const s = t.slice(i + 1); if (sum(s) !== t.slice(0, i)) return null; try { return JSON.parse(s) as unknown; } catch { return null; } };
export class Store {
  p: Profile; status: 'new' | 'ok' | 'restored' | 'reset' | 'memory' = 'ok'; private t = 0;
  constructor(private ls: Pick<Storage, 'getItem' | 'setItem'> | null = safeStorage()) { if (!this.ls) { this.p = fresh(); this.status = 'memory'; return; } const main = this.ls.getItem(KEY), a = unpack(main), b = a ? null : unpack(this.ls.getItem(BAK)); this.status = a ? 'ok' : b ? 'restored' : main ? 'reset' : 'new'; this.p = sanitize(a ?? b); if (this.status === 'restored') this.save(); }
  save() { this.t = 0; if (!this.ls) return false; try { const old = this.ls.getItem(KEY); if (old && unpack(old)) this.ls.setItem(BAK, old); this.ls.setItem(KEY, pack(this.p)); return true; } catch { return false; } }
  soon() { if (this.t) return; this.t = setTimeout(() => this.save(), 400) as unknown as number; }
  export() { return btoa(unescape(encodeURIComponent(pack(this.p)))); }
  static decode(code: string) { try { const r = unpack(decodeURIComponent(escape(atob(code.trim())))); return r ? sanitize(r) : null; } catch { return null; } }
  import(code: string) { const p = Store.decode(code); if (!p) return false; this.p = p; this.save(); return true; }
  reset() { const n = this.p.name, s = this.p.settings; this.p = fresh(); this.p.name = n; this.p.settings = s; this.save(); }
}
function safeStorage() { try { const k = '__b'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch { return null; } }
