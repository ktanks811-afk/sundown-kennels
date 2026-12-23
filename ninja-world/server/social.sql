-- Friends, gangs (called crews in the code, because a gang there is a group of AI fighters) and the world leaderboard for Trap Alchemy. Comes after server/accounts.sql and uses its accounts and sessions. Can be run again at any time.
-- The game on the phone calls nw_social, nw_friend, nw_crew and nw_board. Only the game server (api/online.js) may call nw_play, nw_result, nw_soul, nw_run and nw_mark:
-- it proves itself with a long random key, and only the fingerprint of that key is stored here (nw.keys).
-- What counts for the leaderboard is what the game server saw: fights between two players with accounts. A phone cannot report a win.
create table if not exists nw.keys (hash bytea primary key);

-- a asked b. state: asked, ok, or no (b said no: asking again changes nothing, until b asks)
create table if not exists nw.friends (a uuid not null references nw.accounts (id) on delete cascade, b uuid not null references nw.accounts (id) on delete cascade, state text not null default 'asked', at timestamptz not null default now(), primary key (a, b), check (a <> b));
create index if not exists friends_b on nw.friends (b);

create table if not exists nw.crews (id uuid primary key default gen_random_uuid(), name text not null, tag text not null, c1 text not null, c2 text not null, leader uuid not null references nw.accounts (id) on delete cascade, at timestamptz not null default now());
create unique index if not exists crews_name on nw.crews (lower(name));
create unique index if not exists crews_tag on nw.crews (upper(tag));
create index if not exists crews_leader on nw.crews (leader);
create table if not exists nw.members (account uuid primary key references nw.accounts (id) on delete cascade, crew uuid not null references nw.crews (id) on delete cascade, at timestamptz not null default now());
create index if not exists members_crew on nw.members (crew);
create table if not exists nw.invites (crew uuid not null references nw.crews (id) on delete cascade, account uuid not null references nw.accounts (id) on delete cascade, at timestamptz not null default now(), primary key (crew, account));
create index if not exists invites_account on nw.invites (account);

create table if not exists nw.scores (account uuid primary key references nw.accounts (id) on delete cascade, wins integer not null default 0, losses integer not null default 0, streak integer not null default 0, best integer not null default 0, souls integer not null default 0, waves integer not null default 0, kills integer not null default 0, at timestamptz not null default now());
create index if not exists scores_wins on nw.scores (wins desc);
create index if not exists scores_best on nw.scores (best desc);
create index if not exists scores_souls on nw.scores (souls desc);
create index if not exists scores_waves on nw.scores (waves desc);
-- whoever left a gang. Joining is for good, so this is the only way out, and everybody can see it for a week
create table if not exists nw.traitors (account uuid primary key references nw.accounts (id) on delete cascade, crew text not null, times integer not null default 1, at timestamptz not null default now());
create table if not exists nw.duels (id uuid primary key default gen_random_uuid(), winner uuid not null references nw.accounts (id) on delete cascade, loser uuid not null references nw.accounts (id) on delete cascade, soul boolean not null default false, at timestamptz not null default now());
create index if not exists duels_pair on nw.duels (winner, loser, at);
create index if not exists duels_loser on nw.duels (loser);
create index if not exists duels_at on nw.duels (at);
-- somebody whose phone would not take damage, and who they fought
create table if not exists nw.marks (account uuid not null references nw.accounts (id) on delete cascade, foe uuid not null references nw.accounts (id) on delete cascade, at timestamptz not null default now(), primary key (account, foe));
create index if not exists marks_foe on nw.marks (foe);

alter table nw.keys enable row level security; alter table nw.friends enable row level security; alter table nw.crews enable row level security; alter table nw.members enable row level security;
alter table nw.invites enable row level security; alter table nw.scores enable row level security; alter table nw.duels enable row level security; alter table nw.marks enable row level security; alter table nw.traitors enable row level security;

create or replace function nw.rude(p text) returns boolean language sql immutable set search_path = '' as $$ select regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]', '', 'g') ~ 'n[i1]gg|f[a4]gg?[o0]t|fuck|shit|cunt|bitch|rape|nazi|hitler|porn|penis|vagina|whore|slut|retard|k[i1]ke|pedo' $$;
-- a name as other people get to see it
create or replace function nw.shown(p text) returns text language sql immutable set search_path = '' as $$ select case when nw.rude(p) then 'Ninja' else p end $$;
create or replace function nw.who(p_token text) returns uuid language sql stable set search_path = '' as $$ select account from nw.sessions where token = nw.hash(p_token) $$;
create or replace function nw.find(p_name text) returns uuid language sql stable set search_path = '' as $$ select id from nw.accounts where lower(name) = lower(btrim(p_name)) $$;
create or replace function nw.is_game(p_key text) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from nw.keys where hash = nw.hash(p_key)) $$;
-- three different opponents whose blows did not count: off the leaderboard for two weeks
create or replace function nw.hidden(p uuid) returns boolean language sql stable set search_path = '' as $$ select count(*) >= 3 from nw.marks where account = p and at > now() - interval '14 days' $$;
create or replace function nw.badge(p uuid) returns jsonb language sql stable set search_path = '' as $$ select jsonb_build_object('tag', c.tag, 'c1', c.c1, 'c2', c.c2) from nw.members m join nw.crews c on c.id = m.crew where m.account = p $$;

create or replace function nw.traitor(p uuid) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from nw.traitors where account = p and at > now() - interval '7 days') $$;

-- everything the friends and gang screens show for one player
create or replace function nw.social(p uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'name', (select name from nw.accounts where id = p), 'traitor', nw.traitor(p),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'shown', nw.shown(x.name), 'crew', nw.badge(x.id), 'traitor', nw.traitor(x.id)) order by lower(x.name)) from nw.friends f join nw.accounts x on x.id = case when f.a = p then f.b else f.a end where f.state = 'ok' and p in (f.a, f.b)), '[]'),
    'asks', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'shown', nw.shown(x.name), 'crew', nw.badge(x.id), 'traitor', nw.traitor(x.id)) order by f.at desc) from nw.friends f join nw.accounts x on x.id = f.a where f.b = p and f.state = 'asked'), '[]'),
    'sent', coalesce((select jsonb_agg(x.name order by f.at desc) from nw.friends f join nw.accounts x on x.id = f.b where f.a = p and f.state <> 'ok'), '[]'),
    'crew', (select jsonb_build_object('name', c.name, 'tag', c.tag, 'c1', c.c1, 'c2', c.c2, 'mine', c.leader = p, 'members', (select jsonb_agg(jsonb_build_object('name', x.name, 'shown', nw.shown(x.name), 'lead', x.id = c.leader, 'wins', coalesce(s.wins, 0)) order by x.id = c.leader desc, coalesce(s.wins, 0) desc, lower(x.name)) from nw.members n join nw.accounts x on x.id = n.account left join nw.scores s on s.account = x.id where n.crew = c.id)) from nw.members m join nw.crews c on c.id = m.crew where m.account = p),
    'invites', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'tag', c.tag, 'c1', c.c1, 'c2', c.c2) order by i.at desc) from nw.invites i join nw.crews c on c.id = i.crew where i.account = p), '[]'))
$$;

create or replace function public.nw_social(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := nw.who(p_token);
begin
  if me is null then return '{"error":"session"}'; end if; return nw.social(me);
end $$;

-- p_do: ask, yes, no, drop
create or replace function public.nw_friend(p_token text, p_do text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := nw.who(p_token); o uuid := nw.find(p_name); f nw.friends;
begin
  if me is null then return '{"error":"session"}'; end if;
  if o is null then return '{"error":"nobody"}'; end if;
  if o = me then return '{"error":"self"}'; end if;
  -- one after the other, so two phones that ask each other at once do not make two rows
  perform 1 from nw.accounts where id in (me, o) order by id for update;
  select * into f from nw.friends where (a = me and b = o) or (a = o and b = me);
  if p_do = 'drop' then delete from nw.friends where (a = me and b = o and state <> 'no') or (a = o and b = me);
  elsif p_do = 'no' then update nw.friends set state = 'no' where a = o and b = me and state = 'asked';
  elsif p_do in ('ask', 'yes') then
    if f.state = 'ok' or f.a = me then return nw.social(me); end if;
    if (select count(*) from nw.friends where state = 'ok' and me in (a, b)) >= 100 then return '{"error":"full"}'; end if;
    if f.a = o then
      if (select count(*) from nw.friends where state = 'ok' and o in (a, b)) >= 100 then return '{"error":"theirs"}'; end if;
      update nw.friends set state = 'ok', at = now() where a = o and b = me;
    elsif p_do = 'ask' then
      if (select count(*) from nw.friends where a = me and state <> 'ok') >= 50 then return '{"error":"many"}'; end if;
      insert into nw.friends (a, b) values (me, o);
    end if;
  else return '{"error":"what"}'; end if;
  return nw.social(me);
end $$;

-- p_do: make (name, tag, two colours), paint (two colours), invite (a player), join or refuse (a crew's tag), betray: the only way out
create or replace function public.nw_crew(p_token text, p_do text, p_name text default null, p_tag text default null, p_c1 text default null, p_c2 text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := nw.who(p_token); mine nw.crews; c nw.crews; o uuid; v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'); v_tag text := upper(btrim(coalesce(p_tag, '')));
begin
  if me is null then return '{"error":"session"}'; end if;
  select x.* into mine from nw.crews x join nw.members m on m.crew = x.id where m.account = me for update of x;
  if p_do in ('make', 'paint') and (coalesce(p_c1, '') !~ '^#[0-9a-f]{6}$' or coalesce(p_c2, '') !~ '^#[0-9a-f]{6}$') then return '{"error":"colour"}'; end if;
  if p_do = 'make' then
    if mine.id is not null then return '{"error":"has"}'; end if;
    if v_name !~ '^[A-Za-z0-9][A-Za-z0-9 _''-]{1,18}[A-Za-z0-9]$' then return '{"error":"name"}'; end if;
    if v_tag !~ '^[A-Z0-9]{2,4}$' then return '{"error":"tag"}'; end if;
    if nw.rude(v_name) or nw.rude(v_tag) then return '{"error":"rude"}'; end if;
    if exists (select 1 from nw.crews where lower(name) = lower(v_name)) then return '{"error":"taken"}'; end if;
    if exists (select 1 from nw.crews where upper(tag) = v_tag) then return '{"error":"tagtaken"}'; end if;
    begin
      insert into nw.crews (name, tag, c1, c2, leader) values (v_name, v_tag, p_c1, p_c2, me) returning * into c;
      insert into nw.members (account, crew) values (me, c.id);
    exception when unique_violation then return '{"error":"taken"}'; end;
    delete from nw.invites where account = me;
  elsif p_do in ('join', 'refuse') then
    select x.* into c from nw.crews x join nw.invites i on i.crew = x.id where i.account = me and upper(x.tag) = v_tag for update of x;
    if c.id is null then return '{"error":"gone"}'; end if;
    if p_do = 'refuse' then delete from nw.invites where account = me and crew = c.id;
    else
      if mine.id is not null then return '{"error":"has"}'; end if;
      if (select count(*) from nw.members where crew = c.id) >= 30 then return '{"error":"crewfull"}'; end if;
      insert into nw.members (account, crew) values (me, c.id) on conflict do nothing; delete from nw.invites where account = me;
    end if;
  else
    if mine.id is null then return '{"error":"none"}'; end if;
    if p_do = 'betray' then
      delete from nw.members where account = me;
      insert into nw.traitors (account, crew) values (me, mine.name) on conflict (account) do update set crew = excluded.crew, times = nw.traitors.times + 1, at = now();
      -- the crew goes to whoever has been in it longest, or ends with its last member
      if mine.leader = me then
        select account into o from nw.members where crew = mine.id order by at, account limit 1;
        if o is null then delete from nw.crews where id = mine.id; else update nw.crews set leader = o where id = mine.id; end if;
      end if;
    elsif p_do = 'invite' then
      o := nw.find(p_name); if o is null then return '{"error":"nobody"}'; end if;
      if exists (select 1 from nw.members where account = o) then return '{"error":"theyhave"}'; end if;
      if (select count(*) from nw.invites where crew = mine.id) >= 60 then return '{"error":"many"}'; end if;
      insert into nw.invites (crew, account) values (mine.id, o) on conflict do nothing;
    elsif mine.leader <> me then return '{"error":"leader"}';
    elsif p_do = 'paint' then update nw.crews set c1 = p_c1, c2 = p_c2 where id = mine.id;
    else return '{"error":"what"}'; end if;
  end if;
  return nw.social(me);
end $$;

-- the best fifty in each of the four, and where the player who asks stands
create or replace function nw.top(p_what text, me uuid) returns jsonb language sql stable set search_path = '' as $$
  with s as (select account, case p_what when 'wins' then wins when 'best' then best when 'waves' then waves else souls end n, case p_what when 'waves' then kills else 0 end m from nw.scores), r as (select account, n, m, rank() over (order by n desc, m desc) k from s where n > 0 and not nw.hidden(account))
  select jsonb_build_object('l', coalesce((select jsonb_agg(jsonb_build_object('k', q.k, 'n', q.n, 'm', q.m, 'name', nw.shown(x.name), 'crew', nw.badge(x.id), 'me', x.id is not distinct from me) order by q.k, lower(x.name)) from (select * from r order by k, account limit 50) q join nw.accounts x on x.id = q.account), '[]'), 'me', (select jsonb_build_object('k', k, 'n', n, 'm', m) from r where account = me))
$$;
create or replace function public.nw_board(p_token text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := nw.who(p_token);
begin
  return jsonb_build_object('wins', nw.top('wins', me), 'best', nw.top('best', me), 'souls', nw.top('souls', me), 'waves', nw.top('waves', me));
end $$;

-- ---------- for the game server
create or replace function public.nw_play(p_key text, p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := nw.who(p_token);
begin
  if not nw.is_game(p_key) then return '{"error":"key"}'; end if; if me is null then return '{"error":"session"}'; end if;
  return jsonb_build_object('id', me, 'name', (select name from nw.accounts where id = me), 'crew', nw.badge(me), 'traitor', nw.traitor(me), 'friends', coalesce((select jsonb_agg(case when a = me then b else a end) from nw.friends where state = 'ok' and me in (a, b)), '[]'));
end $$;

-- a duel is over. The same two count three times a day for each of them, so nobody climbs by beating one friend over and over
create or replace function public.nw_result(p_key text, p_winner uuid, p_loser uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid; s nw.scores;
begin
  if not nw.is_game(p_key) then return '{"error":"key"}'; end if; if p_winner is null or p_loser is null or p_winner = p_loser then return '{"error":"same"}'; end if;
  perform 1 from nw.accounts where id in (p_winner, p_loser) order by id for update;
  delete from nw.duels where at < now() - interval '2 days';
  if (select count(*) from nw.duels where winner = p_winner and loser = p_loser and at > now() - interval '1 day') >= 3 then return '{"counted":false}'; end if;
  insert into nw.duels (winner, loser) values (p_winner, p_loser) returning id into v_id;
  insert into nw.scores (account, losses) values (p_loser, 1) on conflict (account) do update set losses = nw.scores.losses + 1, streak = 0, at = now();
  insert into nw.scores (account, wins, streak, best) values (p_winner, 1, 1, 1) on conflict (account) do update set wins = nw.scores.wins + 1, streak = nw.scores.streak + 1, best = greatest(nw.scores.best, nw.scores.streak + 1), at = now() returning * into s;
  return jsonb_build_object('counted', true, 'duel', v_id, 'wins', s.wins, 'streak', s.streak, 'rank', (select 1 + count(*) from nw.scores where wins > s.wins));
end $$;

create or replace function public.nw_soul(p_key text, p_duel uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare w uuid;
begin
  if not nw.is_game(p_key) then return '{"error":"key"}'; end if;
  update nw.duels set soul = true where id = p_duel and not soul returning winner into w; if w is not null then update nw.scores set souls = souls + 1 where account = w; end if; return '{}';
end $$;

-- a run against the waves of demons: the best one stays, by waves and then by kills. It counts for somebody who is in a gang
create or replace function public.nw_run(p_key text, p_account uuid, p_waves integer, p_kills integer) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not nw.is_game(p_key) then return '{"error":"key"}'; end if; if p_waves is null or p_kills is null or p_waves not between 1 and 999 or p_kills not between 0 and 99999 then return '{"stored":false}'; end if;
  if not exists (select 1 from nw.members where account = p_account) then return '{"stored":false}'; end if;
  insert into nw.scores (account, waves, kills) values (p_account, p_waves, p_kills) on conflict (account) do update set waves = excluded.waves, kills = excluded.kills, at = now() where (excluded.waves, excluded.kills) > (nw.scores.waves, nw.scores.kills);
  return '{"stored":true}';
end $$;

create or replace function public.nw_mark(p_key text, p_account uuid, p_foe uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not nw.is_game(p_key) then return '{"error":"key"}'; end if; if p_account = p_foe then return '{}'; end if;
  insert into nw.marks (account, foe) values (p_account, p_foe) on conflict (account, foe) do update set at = now(); return '{}';
end $$;

revoke all on all functions in schema nw from public;
revoke all on function public.nw_social(text), public.nw_friend(text, text, text), public.nw_crew(text, text, text, text, text, text), public.nw_board(text), public.nw_play(text, text), public.nw_result(text, uuid, uuid), public.nw_soul(text, uuid), public.nw_run(text, uuid, integer, integer), public.nw_mark(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.nw_social(text), public.nw_friend(text, text, text), public.nw_crew(text, text, text, text, text, text), public.nw_board(text), public.nw_play(text, text), public.nw_result(text, uuid, uuid), public.nw_soul(text, uuid), public.nw_run(text, uuid, integer, integer), public.nw_mark(text, uuid, uuid) to anon, authenticated;
