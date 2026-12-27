-- Trapagram: pictures taken in the game, with likes, comments and followers. Comes after server/accounts.sql and server/social.sql and uses their accounts, sessions and helpers. Can be run again at any time.
-- The phone calls nw_trap (reads) and nw_trap_do (changes) and nw_trap_post (a new picture). The pictures themselves are handed out by api/picture.js, which asks nw_trap_pic.
-- What keeps it decent: players see nothing of somebody they blocked, and the other way round; a post or comment that three players report is out of sight until a moderator (nw.mods) has looked at it;
-- rude words are starred out, links and phone numbers are refused, and there is a limit on everything somebody could flood.
create table if not exists nw.posts (id uuid primary key default gen_random_uuid(), account uuid not null references nw.accounts (id) on delete cascade, words text not null default '', place text not null default '', w integer not null, h integer not null, pic bytea not null, small bytea not null, hidden boolean not null default false, cleared boolean not null default false, at timestamptz not null default clock_timestamp());
create index if not exists posts_account on nw.posts (account, at desc);
create index if not exists posts_at on nw.posts (at desc);
-- a JPEG does not get smaller by packing it again
alter table nw.posts alter column pic set storage external; alter table nw.posts alter column small set storage external;
create table if not exists nw.likes (post uuid not null references nw.posts (id) on delete cascade, account uuid not null references nw.accounts (id) on delete cascade, at timestamptz not null default clock_timestamp(), primary key (post, account));
create index if not exists likes_account on nw.likes (account);
create table if not exists nw.comments (id uuid primary key default gen_random_uuid(), post uuid not null references nw.posts (id) on delete cascade, account uuid not null references nw.accounts (id) on delete cascade, words text not null, hidden boolean not null default false, cleared boolean not null default false, at timestamptz not null default clock_timestamp());
create index if not exists comments_post on nw.comments (post, at);
create index if not exists comments_account on nw.comments (account, at);
-- a follows b; a blocked b
create table if not exists nw.follows (a uuid not null references nw.accounts (id) on delete cascade, b uuid not null references nw.accounts (id) on delete cascade, at timestamptz not null default clock_timestamp(), primary key (a, b), check (a <> b));
create index if not exists follows_b on nw.follows (b);
create table if not exists nw.blocks (a uuid not null references nw.accounts (id) on delete cascade, b uuid not null references nw.accounts (id) on delete cascade, at timestamptz not null default clock_timestamp(), primary key (a, b), check (a <> b));
create index if not exists blocks_b on nw.blocks (b);
-- thing: the id of a post or of a comment
create table if not exists nw.reports (thing uuid not null, account uuid not null references nw.accounts (id) on delete cascade, at timestamptz not null default clock_timestamp(), primary key (thing, account));
create index if not exists reports_account on nw.reports (account);
-- until when somebody has read their news
create table if not exists nw.read_until (account uuid primary key references nw.accounts (id) on delete cascade, at timestamptz not null default clock_timestamp());
-- who may take down what others posted
create table if not exists nw.mods (account uuid primary key references nw.accounts (id) on delete cascade);
-- how many pictures somebody posted lately, kept even when they delete them
create table if not exists nw.posted (account uuid not null references nw.accounts (id) on delete cascade, at timestamptz not null default clock_timestamp());
create index if not exists posted_account on nw.posted (account, at);

alter table nw.posts enable row level security; alter table nw.likes enable row level security; alter table nw.comments enable row level security; alter table nw.follows enable row level security; alter table nw.blocks enable row level security;
alter table nw.reports enable row level security; alter table nw.read_until enable row level security; alter table nw.mods enable row level security; alter table nw.posted enable row level security;

-- what somebody typed, fit to be read: one line, no control characters, rude words starred out. nw.rude() is for names: it closes the gaps between words, so it would find something in "push it"
create or replace function nw.clean(p text) returns text language plpgsql immutable set search_path = '' as $$
declare s text := btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[[:cntrl:]]+', ' ', 'g'), '\s+', ' ', 'g')); m text;
begin
  for m in select distinct x[1] from regexp_matches(s, '(\m(?:\w*n[i1]gg\w*|f[a4]gg?[o0]t\w*|\w*fuck\w*|\w*sh[i1]t\w*|cunt\w*|\w*bitch\w*|rap(?:e|ed|es|ist|ing)|nazi\w*|hitler|porn\w*|penis|dick\w*|pussy|vagina|whore\w*|slut\w*|retard\w*|k[i1]ke\w*|pedo\w*|kys)\M)', 'gi') x loop s := replace(s, m, left(m, 1) || repeat('*', char_length(m) - 1)); end loop;
  return s;
end $$;
create or replace function nw.leads_out(p text) returns boolean language sql immutable set search_path = '' as $$ select p ~* '(https?:|www\.|\m[a-z0-9-]+\.(com|net|org|gg|io|me|co|tv|app|ru|xyz|link|ly)\M|@[a-z0-9.-]+\.[a-z]{2,})' or regexp_replace(p, '[ ().+-]', '', 'g') ~ '[0-9]{8,}' $$;
create or replace function nw.mod(p uuid) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from nw.mods where account = p) $$;
create or replace function nw.apart(p uuid, q uuid) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from nw.blocks where (a = p and b = q) or (a = q and b = p)) $$;

-- one post as `me` gets to see it. face: the newest picture of its player, for the round portrait
create or replace function nw.face(p uuid) returns uuid language sql stable set search_path = '' as $$ select id from nw.posts where account = p and not hidden order by at desc limit 1 $$;
create or replace function nw.post(p nw.posts, me uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', x.name, 'shown', nw.shown(x.name), 'crew', nw.badge(x.id), 'face', nw.face(x.id), 'words', p.words, 'place', p.place, 'w', p.w, 'h', p.h, 'at', extract(epoch from p.at), 'mine', x.id = me, 'hidden', p.hidden, 'following', exists (select 1 from nw.follows where a = me and b = x.id),
    'likes', (select count(*) from nw.likes where post = p.id), 'liked', exists (select 1 from nw.likes where post = p.id and account = me), 'comments', (select count(*) from nw.comments c where c.post = p.id and not c.hidden and not nw.apart(me, c.account)))
  from nw.accounts x where x.id = p.account
$$;
create or replace function nw.may_see(p nw.posts, me uuid) returns boolean language sql stable set search_path = '' as $$ select p.account = me or nw.mod(me) or (not p.hidden and not nw.apart(me, p.account) and not exists (select 1 from nw.reports where thing = p.id and account = me)) $$;

create or replace function nw.talk(p uuid, me uuid) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', x.name, 'shown', nw.shown(x.name), 'crew', nw.badge(x.id), 'words', c.words, 'at', extract(epoch from c.at), 'mine', x.id = me) order by c.at), '[]')
  from (select * from nw.comments k where k.post = p and not k.hidden and not nw.apart(me, k.account) and not exists (select 1 from nw.reports where thing = k.id and account = me) order by k.at desc limit 200) c join nw.accounts x on x.id = c.account
$$;

-- what happened to me: likes, comments and new followers of the last 30 days
create or replace function nw.news(me uuid) returns table (kind text, account uuid, post uuid, words text, at timestamptz) language sql stable set search_path = '' as $$
  select * from (
    select 'like', l.account, l.post, '', l.at from nw.likes l join nw.posts p on p.id = l.post where p.account = me and l.account <> me
    union all select 'comment', c.account, c.post, c.words, c.at from nw.comments c join nw.posts p on p.id = c.post where p.account = me and c.account <> me and not c.hidden
    union all select 'follow', f.a, null, '', f.at from nw.follows f where f.b = me) n (kind, account, post, words, at)
  where n.at > now() - interval '30 days' and not nw.apart(me, n.account)
$$;
create or replace function nw.unread(me uuid) returns bigint language sql stable set search_path = '' as $$ select count(*) from nw.news(me) where at > coalesce((select at from nw.read_until where account = me), '-infinity') $$;

-- p_what: feed (me and whom I follow), all, player (p_name), post (p_id, with its comments), news, count. p_before: the `at` of the last one already there
create or replace function public.nw_trap(p_token text, p_what text, p_name text default null, p_id uuid default null, p_before double precision default null) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := nw.who(p_token); o uuid; v_before timestamptz := coalesce(to_timestamp(p_before), 'infinity'); r jsonb; v_from timestamptz; p nw.posts;
begin
  if me is null then return '{"error":"session"}'; end if;
  if p_what = 'count' then return jsonb_build_object('new', nw.unread(me));
  elsif p_what in ('feed', 'all') then
    select coalesce(jsonb_agg(nw.post(q, me) order by q.at desc), '[]') into r from (select x.* from nw.posts x where x.at < v_before and (p_what = 'all' or x.account = me or exists (select 1 from nw.follows where a = me and b = x.account)) and nw.may_see(x, me) and not x.hidden order by x.at desc limit case p_what when 'all' then 24 else 8 end) q;
    return jsonb_build_object('l', r, 'new', nw.unread(me));
  elsif p_what = 'post' then
    select * into p from nw.posts where id = p_id; if p.id is null or not nw.may_see(p, me) then return '{"error":"gone"}'; end if;
    return jsonb_build_object('post', nw.post(p, me), 'talk', nw.talk(p.id, me));
  elsif p_what = 'player' then
    o := case when p_name is null then me else nw.find(p_name) end; if o is null or (nw.apart(me, o) and not exists (select 1 from nw.blocks where a = me and b = o)) then return '{"error":"nobody"}'; end if;
    select coalesce(jsonb_agg(nw.post(q, me) order by q.at desc), '[]') into r from (select x.* from nw.posts x where x.account = o and x.at < v_before and nw.may_see(x, me) order by x.at desc limit 24) q;
    return jsonb_build_object('l', r, 'who', (select jsonb_build_object('name', x.name, 'shown', nw.shown(x.name), 'crew', nw.badge(o), 'traitor', nw.traitor(o), 'face', nw.face(o), 'mine', o = me, 'following', exists (select 1 from nw.follows where a = me and b = o), 'blocked', exists (select 1 from nw.blocks where a = me and b = o),
      'posts', (select count(*) from nw.posts where account = o and not hidden), 'followers', (select count(*) from nw.follows where b = o), 'follows', (select count(*) from nw.follows where a = o), 'wins', coalesce((select wins from nw.scores where account = o), 0)) from nw.accounts x where x.id = o));
  elsif p_what = 'news' then
    select at into v_from from nw.read_until where account = me; insert into nw.read_until (account) values (me) on conflict (account) do update set at = clock_timestamp();
    select coalesce(jsonb_agg(jsonb_build_object('kind', n.kind, 'name', x.name, 'shown', nw.shown(x.name), 'crew', nw.badge(x.id), 'face', nw.face(x.id), 'post', n.post, 'words', n.words, 'at', extract(epoch from n.at), 'new', n.at > coalesce(v_from, '-infinity'), 'following', exists (select 1 from nw.follows where a = me and b = x.id)) order by n.at desc), '[]') into r from (select * from nw.news(me) order by at desc limit 60) n join nw.accounts x on x.id = n.account;
    -- a moderator also gets what others reported
    return jsonb_build_object('l', r, 'mod', nw.mod(me), 'reported', case when nw.mod(me) then coalesce((select jsonb_agg(q.j order by q.n desc) from (
      select count(*) n, nw.post(x, me) || jsonb_build_object('reports', count(*)) j from nw.posts x join nw.reports g on g.thing = x.id where not x.cleared group by x.id
      union all select count(*), jsonb_build_object('comment', c.id, 'id', c.post, 'name', a.name, 'shown', nw.shown(a.name), 'words', c.words, 'reports', count(*)) from nw.comments c join nw.accounts a on a.id = c.account join nw.reports g on g.thing = c.id where not c.cleared group by c.id, a.id) q), '[]') else '[]' end);
  end if;
  return '{"error":"what"}';
end $$;

-- p_do: like, unlike, comment (p_id a post, p_words), delete (p_id a post or comment of mine, a comment under my post, or anything for a moderator), follow, unfollow, block, unblock (p_name), report (p_id), keep (a moderator: it is fine)
create or replace function public.nw_trap_do(p_token text, p_do text, p_id uuid default null, p_name text default null, p_words text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := nw.who(p_token); o uuid; p nw.posts; c nw.comments; v_words text; n bigint;
begin
  if me is null then return '{"error":"session"}'; end if;
  if p_do in ('follow', 'unfollow', 'block', 'unblock') then
    o := nw.find(p_name); if o is null then return '{"error":"nobody"}'; end if; if o = me then return '{"error":"self"}'; end if;
    if p_do = 'follow' then
      if nw.apart(me, o) then return '{"error":"nobody"}'; end if; if (select count(*) from nw.follows where a = me) >= 1000 then return '{"error":"many"}'; end if;
      insert into nw.follows (a, b) values (me, o) on conflict do nothing;
    elsif p_do = 'unfollow' then delete from nw.follows where a = me and b = o;
    elsif p_do = 'block' then insert into nw.blocks (a, b) values (me, o) on conflict do nothing; delete from nw.follows where (a = me and b = o) or (a = o and b = me);
    else delete from nw.blocks where a = me and b = o; end if;
    return '{}';
  end if;
  select * into p from nw.posts where id = p_id; if p.id is null then select * into c from nw.comments where id = p_id; if c.id is not null then select * into p from nw.posts where id = c.post; end if; end if;
  if p.id is null or not nw.may_see(p, me) then return '{"error":"gone"}'; end if;
  if p_do = 'delete' then
    if c.id is not null then if not (c.account = me or p.account = me or nw.mod(me)) then return '{"error":"what"}'; end if; delete from nw.comments where id = c.id;
    else if not (p.account = me or nw.mod(me)) then return '{"error":"what"}'; end if; delete from nw.reports where thing in (select id from nw.comments where post = p.id); delete from nw.posts where id = p.id; end if;
    delete from nw.reports where thing = p_id; return '{}';
  elsif p_do = 'keep' then
    if not nw.mod(me) then return '{"error":"what"}'; end if; update nw.posts set hidden = false, cleared = true where id = p_id; update nw.comments set hidden = false, cleared = true where id = p_id; delete from nw.reports where thing = p_id; return '{}';
  elsif p_do = 'report' then
    if coalesce(c.account, p.account) = me then return '{"error":"self"}'; end if; if (select count(*) from nw.reports where account = me and at > now() - interval '1 day') >= 30 then return '{"error":"many"}'; end if;
    insert into nw.reports (thing, account) values (p_id, me) on conflict do nothing; select count(*) into n from nw.reports where thing = p_id;
    if n >= 3 then update nw.posts set hidden = true where id = p_id and not cleared; update nw.comments set hidden = true where id = p_id and not cleared; end if; return '{}';
  end if;
  if c.id is not null then return '{"error":"what"}'; end if;
  if p_do = 'like' then insert into nw.likes (post, account) values (p.id, me) on conflict do nothing;
  elsif p_do = 'unlike' then delete from nw.likes where post = p.id and account = me;
  elsif p_do = 'comment' then
    v_words := nw.clean(p_words); if v_words = '' then return '{"error":"empty"}'; end if; if char_length(v_words) > 140 then return '{"error":"long"}'; end if; if nw.leads_out(v_words) then return '{"error":"link"}'; end if;
    perform 1 from nw.accounts where id = me for update; if (select count(*) from nw.comments where account = me and at > now() - interval '10 minutes') >= 20 then return '{"error":"slow"}'; end if;
    insert into nw.comments (post, account, words) values (p.id, me, v_words);
  else return '{"error":"what"}'; end if;
  return jsonb_build_object('post', nw.post(p, me), 'talk', nw.talk(p.id, me));
end $$;

-- p_pic and p_small: JPEG pictures in base64
create or replace function public.nw_trap_post(p_token text, p_pic text, p_small text, p_w integer, p_h integer, p_words text default '', p_place text default '') returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := nw.who(p_token); v_words text := nw.clean(p_words); v_place text := nw.clean(p_place); a bytea; b bytea; p nw.posts;
begin
  if me is null then return '{"error":"session"}'; end if;
  if p_pic is null or p_small is null or char_length(p_pic) > 700000 or char_length(p_small) > 60000 or p_w is null or p_h is null or p_w not between 200 and 2000 or p_h not between 200 and 2000 then return '{"error":"picture"}'; end if;
  begin a := decode(p_pic, 'base64'); b := decode(p_small, 'base64'); exception when others then return '{"error":"picture"}'; end;
  if substring(a from 1 for 3) <> '\xffd8ff'::bytea or substring(b from 1 for 3) <> '\xffd8ff'::bytea then return '{"error":"picture"}'; end if;
  if char_length(v_words) > 200 or char_length(v_place) > 40 then return '{"error":"long"}'; end if; if nw.leads_out(v_words) or nw.leads_out(v_place) then return '{"error":"link"}'; end if;
  perform 1 from nw.accounts where id = me for update; delete from nw.posted where at < now() - interval '1 day';
  if (select count(*) from nw.posted where account = me) >= 20 then return '{"error":"day"}'; end if;
  if (select count(*) from nw.posts where account = me) >= 100 then return '{"error":"full"}'; end if;
  -- the database is shared and holds 500 MB in all: the pictures get 200
  if (select coalesce(sum(octet_length(pic) + octet_length(small)), 0) from nw.posts) > 200000000 then return '{"error":"space"}'; end if;
  insert into nw.posts (account, words, place, w, h, pic, small) values (me, v_words, v_place, p_w, p_h, a, b) returning * into p; insert into nw.posted (account) values (me);
  return jsonb_build_object('post', nw.post(p, me));
end $$;

create or replace function public.nw_trap_pic(p_id uuid, p_small boolean default false) returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('pic', (select encode(case when p_small then small else pic end, 'base64') from nw.posts where id = p_id)) $$;

revoke all on all functions in schema nw from public;
revoke all on function public.nw_trap(text, text, text, uuid, double precision), public.nw_trap_do(text, text, uuid, text, text), public.nw_trap_post(text, text, text, integer, integer, text, text), public.nw_trap_pic(uuid, boolean) from public, anon, authenticated;
grant execute on function public.nw_trap(text, text, text, uuid, double precision), public.nw_trap_do(text, text, uuid, text, text), public.nw_trap_post(text, text, text, integer, integer, text, text), public.nw_trap_pic(uuid, boolean) to anon, authenticated;
