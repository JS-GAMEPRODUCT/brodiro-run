// Fonction Edge Supabase (Deno). NON DÉPLOYÉE. Regrouper d'abord : npm run server:build → verify.js
import { createClient } from 'npm:@supabase/supabase-js@2';
import { verify, LIMITS } from './verify.js';
const RULES = 1, ORIGIN = Deno.env.get('GAME_ORIGIN') ?? '';           // adresse exacte du jeu ; vide = toute requête navigateur refusée
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });   // clé présente uniquement côté serveur
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const H = { 'access-control-allow-origin': ORIGIN, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'content-type': 'application/json', vary: 'origin' };
const out = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: H });
const clean = (n: unknown) => String(n ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  const url = new URL(req.url), path = url.pathname.replace(/^.*\/leaderboard/, '');
  try {
    if (req.method === 'GET' && path === '/board') {
      const type = url.searchParams.get('type') ?? 'score', me = url.searchParams.get('player') ?? ''; if (!['score', 'week', 'dist'].includes(type) || !UUID.test(me)) return out({ error: 'requête' }, 400);
      const { data, error } = await db.rpc('board', { p_type: type, p_player: me }); if (error) throw error;
      const rows = (data ?? []) as { rank: number; name: string; value: number; me: boolean }[]; return out({ top: rows.filter(r => r.rank <= 100), me: rows.find(r => r.me) ?? null });
    }
    if (req.method !== 'POST') return out({ error: 'introuvable' }, 404);
    const raw = await req.text(); if (raw.length > LIMITS.bytes) return out({ error: 'trop volumineux' }, 413); const b = JSON.parse(raw);
    if (!UUID.test(b.player ?? '')) return out({ error: 'joueur' }, 400); if (b.v !== RULES) return out({ error: 'version du jeu trop ancienne' }, 409);
    if (path === '/session') {
      const since = new Date(Date.now() - 3600e3).toISOString(); const { count } = await db.from('sessions').select('id', { count: 'exact', head: true }).eq('player_id', b.player).gte('created_at', since); if ((count ?? 0) > 200) return out({ error: 'trop de parties' }, 429);
      await db.from('players').upsert({ id: b.player, name: 'Recrue' }, { onConflict: 'id', ignoreDuplicates: true });
      const seed = crypto.getRandomValues(new Uint32Array(1))[0]; const { data, error } = await db.from('sessions').insert({ player_id: b.player, seed, rules: RULES }).select('id').single(); if (error) throw error; return out({ session: data.id, seed });
    }
    if (path === '/submit') {
      if (!UUID.test(b.session ?? '')) return out({ error: 'session' }, 400);
      // Prise atomique de la session : une seule requête peut réussir, même en cas d'envois simultanés.
      const { data: s } = await db.from('sessions').update({ used_at: new Date().toISOString() }).eq('id', b.session).eq('player_id', b.player).is('used_at', null).select('seed, created_at').maybeSingle(); if (!s) return out({ error: 'session inconnue ou déjà utilisée' }, 409);
      const v = verify(Number(s.seed), b, (Date.now() - Date.parse(s.created_at)) / 1000); if (!v.ok) return out({ error: v.why }, 422);
      const name = clean(b.name); if (name.length >= 2) await db.from('players').update({ name }).eq('id', b.player);
      const { error } = await db.from('runs').insert({ session_id: b.session, player_id: b.player, score: v.score, dist: v.dist, ticks: b.ticks }); if (error) throw error;
      const { data } = await db.rpc('board', { p_type: 'score', p_player: b.player }); return out({ rank: ((data ?? []) as { rank: number; me: boolean }[]).find(r => r.me)?.rank ?? 0 });
    }
    return out({ error: 'introuvable' }, 404);
  } catch (e) { console.error(e); return out({ error: 'serveur' }, 500); }
});
