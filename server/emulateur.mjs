/**
 * Supabase en miniature, sur ce PC : vraie base PostgreSQL (PGlite), vraies migrations, vrais rôles et vraies règles d'accès, vraie fonction « jeu ».
 * Seule l'authentification est imitée. Sert aux tests et au développement (voir docs/ONLINE.md).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SECRET = 'sb_secret_emulateur_local';
const BASE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users (id uuid primary key, email text unique, password text);
grant usage on schema public, auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;`;

/** handle : fonction de server/api.ts. dir : dossier où garder la base (en mémoire si absent). */
export async function start({ port = 0, handle, origins = ['*'], dir } = {}) {
  const neuf = !dir || !fs.existsSync(dir);
  if (dir) fs.mkdirSync(path.dirname(dir), { recursive: true });
  const db = new PGlite(dir);
  if (neuf) {
    await db.exec(BASE);
    for (const f of fs.readdirSync(path.join(ROOT, 'supabase/migrations')).sort()) await db.exec(fs.readFileSync(path.join(ROOT, 'supabase/migrations', f), 'utf8'));
  }
  const access = new Map(), refresh = new Map(), log = [];
  let down = false, base = '';
  const session = id => {
    const a = 'emu.' + randomBytes(24).toString('hex'), r = randomBytes(12).toString('hex');
    access.set(a, id); refresh.set(r, id);
    return { access_token: a, refresh_token: r, token_type: 'bearer', expires_in: 3600, user: { id } };
  };
  const revoke = id => { for (const m of [access, refresh]) for (const [k, v] of m) if (v === id) m.delete(k); };
  /** Exécute une requête comme le ferait l'API de Supabase : sous le rôle du demandeur, jamais comme propriétaire de la base. */
  const as = (role, uid, sql, params = []) => db.transaction(async tx => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(uid ? { sub: uid, role } : { role })]);
    await tx.exec('set local role ' + role);
    return (await tx.query(sql, params)).rows;
  });
  const arg = (v, t) => v == null ? null : t.endsWith('[]') ? `{${v.join(',')}}` : t === 'jsonb' ? JSON.stringify(v) : String(v);

  const auth = async (q, url, b, admin) => {
    const id = access.get((q.headers.authorization ?? '').slice(7)), p = url.pathname.slice('/auth/v1/'.length);
    if (p === 'signup') { const n = randomUUID(); await db.query('insert into auth.users (id) values ($1)', [n]); return [200, session(n)]; }
    if (p === 'user') return id ? [200, { id }] : [403, { error_code: 'bad_jwt' }];
    if (p === 'token' && url.searchParams.get('grant_type') === 'refresh_token') {
      const u = refresh.get(b.refresh_token); if (!u) return [400, { error_code: 'refresh_token_not_found' }];
      refresh.delete(b.refresh_token); return [200, session(u)];
    }
    if (p === 'token') {
      const u = (await db.query('select id from auth.users where email = $1 and password = $2', [b.email, b.password])).rows[0];
      return u ? [200, session(u.id)] : [400, { error_code: 'invalid_credentials' }];
    }
    const m = /^admin\/users\/([0-9a-f-]{36})$/.exec(p);
    if (!m) return [404, {}];
    if (!admin) return [401, {}];
    revoke(m[1]);
    if (q.method === 'DELETE') await db.query('delete from auth.users where id = $1', [m[1]]);
    else await db.query('update auth.users set email = $2, password = $3 where id = $1', [m[1], b.email, b.password]);
    return [200, { id: m[1] }];
  };

  /** Accès direct à une table, comme pourrait le tenter un joueur depuis la console de son navigateur. */
  const table = async (q, role, uid, name, b) => {
    const k = Object.keys(b), v = k.map(x => b[x]);
    if (q.method === 'GET') return as(role, uid, `select * from public.${name}`);
    if (q.method === 'POST') return as(role, uid, `insert into public.${name} (${k}) values (${k.map((_, i) => '$' + (i + 1))})`, v);
    if (q.method === 'PATCH') return as(role, uid, `update public.${name} set ${k.map((x, i) => `${x} = $${i + 1}`)}`, v);
    return as(role, uid, `delete from public.${name}`);
  };
  const rpc = async (role, uid, name, b) => {
    const f = (await db.query("select proretset, prorettype::regtype::text as ret, proargnames as names, array(select format_type(t, null) from unnest(proargtypes) t) as types from pg_proc where proname = $1 and pronamespace = 'public'::regnamespace", [name])).rows[0];
    if (!f) return [404, { code: 'PGRST202' }];
    const k = Object.keys(b), type = n => f.types[f.names.indexOf(n)];
    const call = `public.${name}(${k.map((n, i) => `${n} => $${i + 1}::text::${type(n)}`)})`, v = k.map(n => arg(b[n], type(n)));
    const rows = await as(role, uid, f.proretset ? `select * from ${call}` : `select ${call} as v`, v);
    if (f.ret === 'void') return [204];
    return [200, f.proretset ? JSON.parse(JSON.stringify(rows, (_, x) => typeof x === 'bigint' ? Number(x) : x)) : rows[0].v];
  };

  const srv = http.createServer(async (q, r) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type', 'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS' };
    const send = (s, j) => { r.writeHead(s, { ...cors, 'content-type': 'application/json' }); r.end(s === 204 ? undefined : JSON.stringify(j)); };
    if (q.method === 'OPTIONS') return send(204);
    if (down) return send(503, { error: 'panne simulée' });
    const url = new URL(q.url, 'http://127.0.0.1'), chunks = [];
    for await (const c of q) chunks.push(c);
    const text = Buffer.concat(chunks).toString(); log.push({ path: url.pathname, body: text });
    try {
      if (url.pathname.startsWith('/functions/v1/jeu')) {
        const a = await handle(new Request('http://emu' + url.pathname, { method: q.method, headers: q.headers, body: text }), { url: base, secret: SECRET, origins });
        r.writeHead(a.status, { ...Object.fromEntries(a.headers), ...cors }); return r.end(await a.text());
      }
      const b = text ? JSON.parse(text) : {}, admin = q.headers.apikey === SECRET;
      if (url.pathname.startsWith('/auth/v1/')) return send(...await auth(q, url, b, admin));
      const uid = access.get((q.headers.authorization ?? '').slice(7)), role = admin && !uid ? 'service_role' : uid ? 'authenticated' : 'anon';
      const m = /^\/rest\/v1\/(rpc\/)?([a-z_]+)$/.exec(url.pathname);
      if (!m) return send(404, {});
      return m[1] ? send(...await rpc(role, uid, m[2], b)) : send(200, await table(q, role, uid, m[2], b));
    } catch (e) { send(e.code === '42501' ? 403 : e.code === '23505' ? 409 : 400, { code: e.code, message: e.message }); }
  });
  await new Promise(ok => srv.listen(port, '127.0.0.1', ok));
  base = `http://127.0.0.1:${srv.address().port}`;
  return { url: base, db, log, secret: SECRET, as, setDown: v => { down = v; }, close: async () => { srv.closeAllConnections(); await new Promise(ok => srv.close(ok)); await db.close(); } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { handle } = await import('../supabase/functions/jeu/api.js');
  const e = await start({ port: +(process.env.PORT ?? 54321), handle, dir: process.env.DIR ?? 'tmp/base-locale' });
  console.log('Serveur local prêt :', e.url, '(clé publique : n’importe quel texte)');
}
