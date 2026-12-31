-- Brodiro Run : profils, parties, classements.
-- Règle générale : le navigateur ne peut RIEN écrire. Il lit sa propre ligne (RLS) et le classement public (fonction « classement »).
-- Toutes les écritures passent par la fonction serveur « jeu », seule à posséder le rôle service_role.

create table public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 16),
  name_key text not null unique,                                    -- pseudo sans accents ni majuscules : évite les sosies
  level int not null default 1 check (level >= 1),
  xp int not null default 0 check (xp >= 0),
  coins int not null default 0 check (coins >= 0),                  -- Duck Coins
  games int not null default 0,
  total_dist bigint not null default 0,
  best_score int not null default 0,                                -- records officiels : uniquement des parties rejouées par le serveur
  best_score_at timestamptz,
  best_score_skin text,
  best_dist int not null default 0,
  best_dist_at timestamptz,
  best_dist_skin text,
  own_score int not null default 0,                                 -- records personnels affichés au joueur (anciens scores locaux et parties hors ligne compris)
  own_dist int not null default 0,
  skins text[] not null default '{classic}',
  skin text not null default 'classic',
  title text not null default 'Recrue maladroite',
  upgrades jsonb not null default '{}',
  achievements jsonb not null default '{}',
  daily jsonb not null default '{}',                                -- missions du jour
  weekly jsonb not null default '{}',                               -- missions de la semaine
  login jsonb not null default '{}',                                -- solde quotidien
  counts jsonb not null default '{}',                               -- compteurs des succès
  settings jsonb not null default '{}',
  history jsonb not null default '[]',                              -- meilleures parties du joueur
  tuto int not null default 0,
  lvl_claimed int not null default 1,
  imported boolean not null default false,                          -- une ancienne sauvegarde locale ne peut être reprise qu'une fois
  protected boolean not null default false,                         -- le joueur a choisi un mot de passe
  banned boolean not null default false,
  rev int not null default 1,                                       -- numéro de version, pour détecter deux appareils simultanés
  play_clock timestamptz not null default now() - interval '12 hours', -- temps de jeu déjà consommé : on ne peut pas jouer plus vite que l'horloge
  op_clock timestamptz not null default now() - interval '7 days',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index players_score on public.players (best_score desc, best_score_at) where best_score > 0 and not banned;
create index players_dist on public.players (best_dist desc, best_dist_at) where best_dist > 0 and not banned;

create table public.sessions (                                      -- une partie autorisée : parcours tiré par le serveur, usage unique
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  device uuid not null,
  seed bigint not null,
  rules int not null,
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index sessions_player on public.sessions (player_id, device) where used_at is null;

create table public.runs (                                          -- historique des parties vérifiées
  id uuid primary key,                                              -- identifiant unique : une partie envoyée deux fois ne compte qu'une fois
  player_id uuid not null references public.players (id) on delete cascade,
  session_id uuid unique references public.sessions (id) on delete set null,
  ranked boolean not null,
  score int not null check (score >= 0),
  dist int not null check (dist >= 0),
  coins int not null check (coins >= 0),
  ticks int not null check (ticks > 0),
  seed bigint not null,
  skin text not null,
  week date not null,
  created_at timestamptz not null default now()
);
create index runs_player on public.runs (player_id, created_at desc);

create table public.weekly_scores (                                 -- une ligne par joueur et par semaine : l'historique n'est jamais effacé
  week date not null,                                               -- lundi, heure de Paris
  player_id uuid not null references public.players (id) on delete cascade,
  score int not null,
  score_at timestamptz not null default now(),
  skin text not null,
  primary key (week, player_id)
);
create index weekly_rank on public.weekly_scores (week, score desc, score_at);

create table public.rejects (                                       -- parties refusées, pour repérer une triche ou un bogue
  id bigint generated always as identity primary key,
  player_id uuid not null references public.players (id) on delete cascade,
  why text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);
create table public.quotas (key text not null, bucket bigint not null, n int not null default 1, primary key (key, bucket));

-- Accès --------------------------------------------------------------------------------------------------------------------------------
alter table public.players enable row level security;
alter table public.sessions enable row level security;
alter table public.runs enable row level security;
alter table public.weekly_scores enable row level security;
alter table public.rejects enable row level security;
alter table public.quotas enable row level security;
revoke all on public.players, public.sessions, public.runs, public.weekly_scores, public.rejects, public.quotas from anon, authenticated;
grant select on public.players, public.runs to authenticated;
create policy "chacun lit son profil" on public.players for select to authenticated using (id = (select auth.uid()));
create policy "chacun lit ses parties" on public.runs for select to authenticated using (player_id = (select auth.uid()));
-- sessions, weekly_scores, rejects, quotas : aucune règle, donc aucun accès depuis un navigateur.

-- Outils -------------------------------------------------------------------------------------------------------------------------------
create function public.bd_semaine() returns date language sql stable set search_path = '' as $$ select date_trunc('week', now() at time zone 'Europe/Paris')::date $$;

create function public.bd_cle(p_name text) returns text language sql immutable set search_path = '' as $$
  select case when char_length(k) >= 2 then k else lower(btrim(p_name)) end from (select lower(regexp_replace(normalize(p_name, NFD), '[^a-zA-Z0-9]', '', 'g')) as k) x $$;

-- Renvoie le pseudo demandé, ou le même suivi d'un numéro s'il est déjà pris.
create function public.bd_nom_libre(p_id uuid, p_name text) returns text language plpgsql stable set search_path = '' as $$
declare i int := 1; c text := p_name;
begin
  while exists (select 1 from public.players where name_key = public.bd_cle(c) and id <> p_id) loop
    i := i + 1; if i > 60 then i := 1000 + floor(random() * 8999)::int; end if;
    c := btrim(left(p_name, 13 - char_length(i::text))) || ' ' || i;
  end loop;
  return c;
end $$;

create function public.bd_quota(p_key text, p_max int, p_seconds int) returns boolean language plpgsql security definer set search_path = '' as $$
declare v int; b bigint := floor(extract(epoch from now()) / p_seconds)::bigint;
begin
  insert into public.quotas as q (key, bucket) values (p_key || ':' || p_seconds, b) on conflict (key, bucket) do update set n = q.n + 1 returning n into v;
  if random() < 0.02 then delete from public.quotas where bucket < floor(extract(epoch from now()) / nullif(split_part(key, ':', array_length(string_to_array(key, ':'), 1))::int, 0))::bigint - 1; end if;
  return v <= p_max;
end $$;

-- Lecture groupée avant calcul.
create function public.bd_charger(p_id uuid, p_runs uuid[], p_sessions uuid[]) returns jsonb language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object(
    'quota', public.bd_quota('sync:' || p_id, 40, 60), 'now', now(),
    'player', (select to_jsonb(p) from public.players p where p.id = p_id),
    'done', coalesce((select jsonb_agg(r.id) from public.runs r where r.id = any (p_runs)), '[]'),
    'sessions', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'seed', s.seed, 'rules', s.rules, 'at', s.created_at)) from public.sessions s
      where s.id = any (p_sessions) and s.player_id = p_id and s.used_at is null and s.created_at > now() - interval '7 days'), '[]')) $$;

-- Écriture en une seule transaction : profil, parties, records, sessions. Si le profil a changé entre-temps, rien n'est écrit et « conflict » est renvoyé.
create function public.bd_enregistrer(p_id uuid, p_rev int, p_row jsonb, p_runs jsonb, p_rejects jsonb, p_device uuid, p_keep uuid[], p_want int, p_rules int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; n text; w date := public.bd_semaine(); v_rev int; v_left int;
begin
  n := public.bd_nom_libre(p_id, p_row ->> 'name');
  if p_rev = 0 then
    insert into public.players (id, name, name_key) values (p_id, n, public.bd_cle(n)) on conflict (id) do nothing;
    if not found then return '{"conflict": true}'; end if; v_rev := 1;
  else
    select rev into v_rev from public.players where id = p_id for update;
    if v_rev is distinct from p_rev then return '{"conflict": true}'; end if;
  end if;
  update public.players p set name = n, name_key = public.bd_cle(n), level = x.level, xp = x.xp, coins = x.coins, games = x.games, total_dist = x.total_dist, own_score = x.own_score, own_dist = x.own_dist,
    skins = x.skins, skin = x.skin, title = x.title, upgrades = x.upgrades, achievements = x.achievements, daily = x.daily, weekly = x.weekly, login = x.login, counts = x.counts, settings = x.settings,
    history = x.history, tuto = x.tuto, lvl_claimed = x.lvl_claimed, imported = x.imported, play_clock = x.play_clock, op_clock = x.op_clock, rev = v_rev + 1, last_seen_at = now()
  from jsonb_populate_record(null::public.players, p_row) x where p.id = p_id;
  for r in select * from jsonb_array_elements(p_runs) loop
    if r ->> 'session' is not null then
      update public.sessions set used_at = now() where id = (r ->> 'session')::uuid and player_id = p_id and used_at is null;
      if not found then raise exception 'session déjà utilisée'; end if;
    end if;
    insert into public.runs (id, player_id, session_id, ranked, score, dist, coins, ticks, seed, skin, week)
      values ((r ->> 'id')::uuid, p_id, (r ->> 'session')::uuid, (r ->> 'ranked')::boolean, (r ->> 'score')::int, (r ->> 'dist')::int, (r ->> 'coins')::int, (r ->> 'ticks')::int, (r ->> 'seed')::bigint, r ->> 'skin', w);
    if (r ->> 'ranked')::boolean then
      update public.players set best_score = (r ->> 'score')::int, best_score_at = now(), best_score_skin = r ->> 'skin' where id = p_id and best_score < (r ->> 'score')::int;
      update public.players set best_dist = (r ->> 'dist')::int, best_dist_at = now(), best_dist_skin = r ->> 'skin' where id = p_id and best_dist < (r ->> 'dist')::int;
      insert into public.weekly_scores as k (week, player_id, score, skin) values (w, p_id, (r ->> 'score')::int, r ->> 'skin')
        on conflict (week, player_id) do update set score = excluded.score, score_at = now(), skin = excluded.skin where k.score < excluded.score;
    end if;
  end loop;
  insert into public.rejects (player_id, why, detail) select p_id, x ->> 'why', x -> 'detail' from jsonb_array_elements(p_rejects) x;
  -- Réserve de parties de cet appareil : les parcours abandonnés sont annulés, puis la réserve est complétée.
  delete from public.sessions where player_id = p_id and used_at is null and ((device = p_device and id <> all (p_keep)) or created_at < now() - interval '7 days');
  select count(*) into v_left from public.sessions where player_id = p_id and device = p_device and used_at is null;
  if v_left < p_want and public.bd_quota('partie:' || p_id, 240, 3600) then
    insert into public.sessions (player_id, device, seed, rules) select p_id, p_device, ('x' || substr(md5(gen_random_uuid()::text), 1, 8))::bit(32)::bigint, p_rules from generate_series(1, p_want - v_left);
  end if;
  return (select jsonb_build_object('score', m.best_score, 'dist', m.best_dist, 'protected', m.protected) from public.players m where m.id = p_id) || jsonb_build_object('rev', v_rev + 1, 'name', n,
    'rank', (select 1 + count(*) from public.players o, public.players m where m.id = p_id and not o.banned and o.id <> m.id and (o.best_score, m.best_score_at) > (m.best_score, coalesce(o.best_score_at, 'infinity'))),
    'sessions', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'seed', s.seed, 'at', s.created_at)) from public.sessions s where s.player_id = p_id and s.device = p_device and s.used_at is null), '[]'));
end $$;

create function public.bd_joueur_par_nom(p_name text) returns uuid language sql stable security definer set search_path = '' as $$ select id from public.players where name_key = public.bd_cle(p_name) and protected $$;
create function public.bd_protege(p_id uuid) returns void language sql security definer set search_path = '' as $$ update public.players set protected = true where id = p_id $$;

-- Classement public : 100 premiers, plus la ligne du joueur connecté. p_type : score, week ou dist. p_week : un lundi passé pour consulter l'historique.
create function public.classement(p_type text default 'score', p_week date default null)
returns table (rang bigint, nom text, niveau int, tenue text, valeur int, moi boolean, total bigint) language sql stable security definer set search_path = '' as $$
  with v as (
    select p.id, p.name, p.level, coalesce(p.best_score_skin, p.skin) as skin, p.best_score as n, p.best_score_at as at from public.players p where p_type = 'score' and p.best_score > 0 and not p.banned
    union all select p.id, p.name, p.level, coalesce(p.best_dist_skin, p.skin), p.best_dist, p.best_dist_at from public.players p where p_type = 'dist' and p.best_dist > 0 and not p.banned
    union all select p.id, p.name, p.level, k.skin, k.score, k.score_at from public.weekly_scores k join public.players p on p.id = k.player_id where p_type = 'week' and k.week = coalesce(p_week, public.bd_semaine()) and not p.banned
  ), r as (select row_number() over (order by v.n desc, v.at, v.id) as rang, v.*, count(*) over () as total from v)
  select r.rang, r.name, r.level, r.skin, r.n, r.id = (select auth.uid()), r.total from r where r.rang <= 100 or r.id = (select auth.uid()) order by r.rang $$;

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.classement(text, date) to authenticated;
grant execute on function public.bd_charger(uuid, uuid[], uuid[]), public.bd_enregistrer(uuid, int, jsonb, jsonb, jsonb, uuid, uuid[], int, int), public.bd_quota(text, int, int), public.bd_joueur_par_nom(text), public.bd_protege(uuid) to service_role;

-- Contrôle de bonne santé : appelé deux fois par semaine par GitHub Actions, il signale une panne et compte comme une activité du projet gratuit.
create function public.etat() returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('ok', true, 'joueurs', (select count(*) from public.players)) $$;
revoke all on function public.etat() from public;
grant execute on function public.etat() to anon, authenticated;
