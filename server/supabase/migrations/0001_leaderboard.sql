-- Classement Brodiro Run. À exécuter seulement après création d'un projet Supabase par le propriétaire du jeu.
-- Le client n'accède jamais aux tables : RLS activée sans aucune règle, tout passe par la fonction « leaderboard ».
create table if not exists players (
  id uuid primary key,
  name text not null check (char_length(name) between 2 and 16),
  created_at timestamptz not null default now(),
  banned boolean not null default false
);
create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  seed bigint not null,
  rules int not null,
  created_at timestamptz not null default now(),
  used_at timestamptz                                   -- usage unique : protège des envois en double
);
create table if not exists runs (
  id bigint generated always as identity primary key,
  session_id uuid not null unique references sessions(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  score int not null check (score >= 0),
  dist int not null check (dist >= 0),
  ticks int not null,
  week date not null default (date_trunc('week', now() at time zone 'utc'))::date,
  created_at timestamptz not null default now()
);
create index if not exists runs_score on runs (score desc);
create index if not exists runs_dist on runs (dist desc);
create index if not exists runs_week on runs (week, score desc);
create index if not exists runs_player on runs (player_id);
create index if not exists sessions_player on sessions (player_id, created_at desc);
alter table players enable row level security;
alter table sessions enable row level security;
alter table runs enable row level security;

-- Meilleur résultat par joueur, rangs, 100 premiers et position personnelle.
create or replace function board(p_type text, p_player uuid) returns table (rank bigint, name text, value int, me boolean)
language sql stable security definer set search_path = public as $$
  with best as (
    select r.player_id, max(case when p_type = 'dist' then r.dist else r.score end) as value
    from runs r join players p on p.id = r.player_id and not p.banned
    where p_type <> 'week' or r.week = (date_trunc('week', now() at time zone 'utc'))::date
    group by r.player_id
  ), ranked as (select rank() over (order by b.value desc) as rank, p.name, b.value, b.player_id = p_player as me from best b join players p on p.id = b.player_id)
  select * from ranked where rank <= 100 or me order by rank limit 101;
$$;
revoke all on function board(text, uuid) from public, anon, authenticated;
grant execute on function board(text, uuid) to service_role;
