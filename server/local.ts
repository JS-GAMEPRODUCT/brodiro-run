/** Serveur de classement LOCAL (mémoire + fichier), pour tester le circuit complet sans aucun compte. Lancer : npm run server:local */
import http from 'node:http'; import fs from 'node:fs'; import { randomUUID, randomInt } from 'node:crypto'; import { verify, LIMITS } from './verify';
const PORT = +(process.env.PORT ?? 8787), FILE = process.env.FILE ?? 'tmp/classement.json';
interface S { id: string; player: string; seed: number; t: number; used: boolean } interface R { player: string; score: number; dist: number; week: number }
const D: { players: Record<string, string>; sessions: Record<string, S>; runs: R[] } = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { players: {}, sessions: {}, runs: [] };
const week = () => Math.floor((Date.now() / 864e5 + 3) / 7), save = () => fs.writeFileSync(FILE, JSON.stringify(D));
const board = (type: string, me: string) => { const best = new Map<string, number>(); for (const r of D.runs) { if (type === 'week' && r.week !== week()) continue; const v = type === 'dist' ? r.dist : r.score; if (v > (best.get(r.player) ?? -1)) best.set(r.player, v); } const l = [...best].sort((a, b) => b[1] - a[1]).map(([p, value], i) => ({ rank: i + 1, name: D.players[p] ?? 'Recrue', value, me: p === me })); return { top: l.slice(0, 100), me: l.find(e => e.me) ?? null }; };
http.createServer((req, res) => {
  const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'content-type': 'application/json' }; const out = (d: unknown, c = 200) => { res.writeHead(c, H); res.end(JSON.stringify(d)); };
  if (req.method === 'OPTIONS') { res.writeHead(204, H); res.end(); return; } const u = new URL(req.url!, 'http://x'); if (req.method === 'GET' && u.pathname === '/board') return out(board(u.searchParams.get('type') ?? 'score', u.searchParams.get('player') ?? ''));
  let raw = ''; req.on('data', c => { raw += c; if (raw.length > LIMITS.bytes) req.destroy(); }); req.on('end', () => {
    try {
      const b = JSON.parse(raw); if (u.pathname === '/session') { const s: S = { id: randomUUID(), player: b.player, seed: randomInt(2 ** 32), t: Date.now(), used: false }; D.sessions[s.id] = s; D.players[b.player] ??= 'Recrue'; save(); return out({ session: s.id, seed: s.seed }); }
      if (u.pathname === '/submit') { const s = D.sessions[b.session]; if (!s || s.used || s.player !== b.player) return out({ error: 'session inconnue ou déjà utilisée' }, 409); s.used = true; const v = verify(s.seed, b, (Date.now() - s.t) / 1000); if (!v.ok) { save(); return out({ error: v.why }, 422); } D.players[b.player] = String(b.name || 'Recrue').slice(0, 16); D.runs.push({ player: b.player, score: v.score, dist: v.dist, week: week() }); save(); return out({ rank: board('score', b.player).me?.rank ?? 0 }); }
      out({ error: 'introuvable' }, 404);
    } catch (e) { out({ error: String(e) }, 400); }
  });
}).listen(PORT, '127.0.0.1', () => console.log('classement local http://127.0.0.1:' + PORT));
