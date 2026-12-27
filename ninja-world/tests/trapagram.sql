-- psql -v ON_ERROR_STOP=1 -f tests/trapagram.sql   on an empty database: applies accounts.sql, social.sql and trapagram.sql (twice), then checks posts, likes, comments, followers, blocking, reports and moderators as a web visitor
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$; do $$ begin create role service_role; exception when duplicate_object then null; end $$;
create schema if not exists extensions; create extension if not exists pgcrypto schema extensions; grant usage on schema extensions to anon;
\ir ../server/accounts.sql
\ir ../server/social.sql
\ir ../server/trapagram.sql
\ir ../server/trapagram.sql
insert into nw.keys values (nw.hash('test-key')) on conflict do nothing;
do $$ begin
  assert nw.clean(E'  push  it\n class hit this hits grape trapeze ') = 'push it class hit this hits grape trapeze', nw.clean('push it class hit'); assert nw.clean('what the Fuck man') = 'what the F*** man', nw.clean('what the Fuck man');
  assert nw.leads_out('go to evil.com now') and nw.leads_out('call 555-123 4567 8') and nw.leads_out('https://x') and not nw.leads_out('Won 3.5 to 2. Then level 300! ok...no');
end $$;
set role anon;
do $$
declare t text[]; r jsonb; i int; jpg text := encode('\xffd8ffe000104a46'::bytea, 'base64'); a text; b text; c text;
begin
  for i in 1..6 loop t[i] := public.nw_signup('Pic' || i, 'longenough', 'a@b.co') ->> 'token'; end loop;
  begin perform 1 from nw.posts; assert false, 'the tables are open'; exception when insufficient_privilege then null; end;
  assert public.nw_trap('x', 'all') ->> 'error' = 'session' and public.nw_trap_post('x', jpg, jpg, 800, 800) ->> 'error' = 'session';
  assert public.nw_trap_post(t[1], encode('<svg>', 'base64'), jpg, 800, 800) ->> 'error' = 'picture' and public.nw_trap_post(t[1], '%%%', jpg, 800, 800) ->> 'error' = 'picture' and public.nw_trap_post(t[1], jpg, jpg, 9, 800) ->> 'error' = 'picture';
  assert public.nw_trap_post(t[1], jpg, jpg, 800, 800, 'see evil.com') ->> 'error' = 'link' and public.nw_trap_post(t[1], jpg, jpg, 800, 800, repeat('a', 201)) ->> 'error' = 'long';
  r := public.nw_trap_post(t[1], jpg, jpg, 864, 1080, 'My first shit', 'Emberleaf'); a := r #>> '{post,id}'; assert r #>> '{post,words}' = 'My first s***' and (r #>> '{post,mine}')::boolean, r::text;
  assert decode(public.nw_trap_pic(a::uuid) ->> 'pic', 'base64') = decode(jpg, 'base64') and public.nw_trap_pic(gen_random_uuid()) ->> 'pic' is null;
  -- feed, following, news
  assert jsonb_array_length(public.nw_trap(t[2], 'all') -> 'l') = 1 and public.nw_trap(t[2], 'feed') -> 'l' = '[]';
  assert public.nw_trap_do(t[2], 'follow', p_name => 'pic1') = '{}' and public.nw_trap_do(t[2], 'follow', p_name => 'pic2') ->> 'error' = 'self'; assert jsonb_array_length(public.nw_trap(t[2], 'feed') -> 'l') = 1;
  perform public.nw_trap_do(t[2], 'like', a::uuid); r := public.nw_trap_do(t[2], 'like', a::uuid); assert (r #>> '{post,likes}')::int = 1 and (r #>> '{post,liked}')::boolean; r := public.nw_trap_do(t[2], 'comment', a::uuid, p_words => ' hard   pic '); assert r #>> '{talk,0,words}' = 'hard pic' and (r #>> '{post,comments}')::int = 1, r::text; c := r #>> '{talk,0,id}';
  assert public.nw_trap_do(t[2], 'comment', a::uuid, p_words => '  ') ->> 'error' = 'empty'; assert (public.nw_trap(t[1], 'count') ->> 'new')::int = 3; r := public.nw_trap(t[1], 'news'); assert jsonb_array_length(r -> 'l') = 3 and (r #>> '{l,0,new}')::boolean and not (r ->> 'mod')::boolean and r -> 'reported' = '[]', r::text; assert (public.nw_trap(t[1], 'count') ->> 'new')::int = 0;
  r := public.nw_trap(t[2], 'player', p_name => 'Pic1'); assert (r #>> '{who,followers}')::int = 1 and (r #>> '{who,following}')::boolean and (r #>> '{who,face}') = a, r::text; assert (public.nw_trap(t[1], 'player') #>> '{who,mine}')::boolean;
  -- only the owner of a comment, or of the post it is under, may delete it
  assert public.nw_trap_do(t[3], 'delete', c::uuid) ->> 'error' = 'what' and public.nw_trap_do(t[3], 'delete', a::uuid) ->> 'error' = 'what' and public.nw_trap_do(t[3], 'keep', a::uuid) ->> 'error' = 'what'; assert public.nw_trap_do(t[1], 'delete', c::uuid) = '{}' and public.nw_trap(t[1], 'post', p_id => a::uuid) -> 'talk' = '[]';
  -- blocking works both ways and ends the following
  assert public.nw_trap_do(t[1], 'block', p_name => 'Pic2') = '{}'; assert public.nw_trap(t[2], 'all') -> 'l' = '[]' and public.nw_trap(t[2], 'post', p_id => a::uuid) ->> 'error' = 'gone' and public.nw_trap_do(t[2], 'like', a::uuid) ->> 'error' = 'gone' and public.nw_trap(t[2], 'player', p_name => 'Pic1') ->> 'error' = 'nobody' and public.nw_trap_do(t[2], 'follow', p_name => 'Pic1') ->> 'error' = 'nobody';
  assert (public.nw_trap(t[1], 'player', p_name => 'Pic2') #>> '{who,blocked}')::boolean; perform public.nw_trap_do(t[1], 'unblock', p_name => 'Pic2'); assert jsonb_array_length(public.nw_trap(t[2], 'all') -> 'l') = 1 and public.nw_trap(t[2], 'feed') -> 'l' = '[]';
  -- whoever reports does not see it again; the third report hides it from everybody but its owner
  assert public.nw_trap_do(t[1], 'report', a::uuid) ->> 'error' = 'self'; perform public.nw_trap_do(t[2], 'report', a::uuid); perform public.nw_trap_do(t[2], 'report', a::uuid); assert public.nw_trap(t[2], 'all') -> 'l' = '[]' and jsonb_array_length(public.nw_trap(t[6], 'all') -> 'l') = 1;
  perform public.nw_trap_do(t[3], 'report', a::uuid); perform public.nw_trap_do(t[4], 'report', a::uuid); assert public.nw_trap(t[6], 'all') -> 'l' = '[]' and public.nw_trap(t[6], 'post', p_id => a::uuid) ->> 'error' = 'gone' and (public.nw_trap(t[1], 'player') #>> '{l,0,hidden}')::boolean;
  -- pages, and twenty a day
  for i in 1..19 loop r := public.nw_trap_post(t[1], jpg, jpg, 800, 800, 'n' || i); assert r ? 'post', r::text; end loop; assert public.nw_trap_post(t[1], jpg, jpg, 800, 800) ->> 'error' = 'day';
  perform public.nw_trap_do(t[5], 'follow', p_name => 'Pic1'); r := public.nw_trap(t[5], 'feed'); assert jsonb_array_length(r -> 'l') = 8 and r #>> '{l,0,words}' = 'n19'; r := public.nw_trap(t[5], 'feed', p_before => (r #>> '{l,7,at}')::float8); assert r #>> '{l,0,words}' = 'n11', r::text;
  for i in 1..20 loop perform public.nw_trap_do(t[5], 'comment', (r #>> '{l,0,id}')::uuid, p_words => 'go'); end loop; assert public.nw_trap_do(t[5], 'comment', (r #>> '{l,0,id}')::uuid, p_words => 'go') ->> 'error' = 'slow';
end $$;
reset role; insert into nw.mods select id from nw.accounts where name = 'Pic6'; set role anon;
do $$
declare t text := public.nw_login('Pic6', 'longenough') ->> 'token'; r jsonb := public.nw_trap(t, 'news'); a uuid := (r #>> '{reported,0,id}')::uuid;
begin
  assert (r ->> 'mod')::boolean and jsonb_array_length(r -> 'reported') = 1 and (r #>> '{reported,0,reports}')::int = 3, r::text; assert public.nw_trap_do(t, 'keep', a) = '{}' and public.nw_trap(t, 'news') -> 'reported' = '[]'; assert not (public.nw_trap(t, 'post', p_id => a) #>> '{post,hidden}')::boolean;
  assert public.nw_trap_do(t, 'delete', a) = '{}' and public.nw_trap(t, 'post', p_id => a) ->> 'error' = 'gone';
end $$;
reset role; select 'trapagram.sql ok';
