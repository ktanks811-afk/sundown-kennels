-- psql -v ON_ERROR_STOP=1 -f tests/social.sql   on an empty database: applies server/accounts.sql, then server/social.sql twice, and checks friends, crews and the leaderboard as a web visitor
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$; do $$ begin create role service_role; exception when duplicate_object then null; end $$;
create schema if not exists extensions; create extension if not exists pgcrypto schema extensions; grant usage on schema extensions to anon;
\ir ../server/accounts.sql
\ir ../server/social.sql
\ir ../server/social.sql
insert into nw.keys values (nw.hash('test-key')) on conflict do nothing;
set role anon;
do $$
declare t text[]; r jsonb; i int; id uuid[]; k text := 'test-key';
begin
  for i in 1..5 loop t[i] := public.nw_signup('Pal' || i, 'longenough', 'a@b.co') ->> 'token'; id[i] := (public.nw_play(k, t[i]) ->> 'id')::uuid; end loop;
  -- friends
  assert public.nw_social('x') ->> 'error' = 'session'; assert public.nw_friend(t[1], 'ask', 'nobody') ->> 'error' = 'nobody'; assert public.nw_friend(t[1], 'ask', 'pal1') ->> 'error' = 'self';
  r := public.nw_friend(t[1], 'ask', 'pal2'); assert r -> 'sent' = '["Pal2"]' and r -> 'friends' = '[]', r::text; assert public.nw_social(t[2]) #>> '{asks,0,name}' = 'Pal1';
  r := public.nw_friend(t[2], 'yes', 'Pal1'); assert r #>> '{friends,0,name}' = 'Pal1' and r -> 'asks' = '[]', r::text; assert public.nw_play(k, t[1]) -> 'friends' ->> 0 = id[2]::text;
  -- both ask: friends at once
  perform public.nw_friend(t[1], 'ask', 'Pal3'); r := public.nw_friend(t[3], 'ask', 'Pal1'); assert r #>> '{friends,0,name}' = 'Pal1', r::text;
  -- said no: asking again stays unseen, dropping the ask does not help, but the other one may ask
  perform public.nw_friend(t[1], 'ask', 'Pal4'); perform public.nw_friend(t[4], 'no', 'Pal1'); perform public.nw_friend(t[1], 'drop', 'Pal4'); perform public.nw_friend(t[1], 'ask', 'Pal4'); assert public.nw_social(t[4]) -> 'asks' = '[]'; assert public.nw_friend(t[1], 'yes', 'Pal4') -> 'friends' -> 2 is null;
  assert public.nw_friend(t[4], 'ask', 'Pal1') #>> '{friends,0,name}' = 'Pal1'; perform public.nw_friend(t[4], 'drop', 'Pal1'); assert jsonb_array_length(public.nw_social(t[1]) -> 'friends') = 2;
  assert public.nw_friend(t[5], 'yes', 'Pal1') -> 'friends' = '[]', 'nobody becomes a friend by saying yes to nothing';
  -- crews
  assert public.nw_crew(t[1], 'make', 'X', 'AB', '#ff0000', '#00ff00') ->> 'error' = 'name'; assert public.nw_crew(t[1], 'make', 'Night Wolves', 'A', '#ff0000', '#00ff00') ->> 'error' = 'tag'; assert public.nw_crew(t[1], 'make', 'Sh it', 'AB', '#ff0000', '#00ff00') ->> 'error' = 'rude';
  assert public.nw_crew(t[1], 'make', 'Night Wolves', 'AB', 'red;}', '#00ff00') ->> 'error' = 'colour'; assert public.nw_crew(t[1], 'invite', 'Pal2') ->> 'error' = 'none';
  r := public.nw_crew(t[1], 'make', ' Night  Wolves ', 'nw', '#ff0000', '#00ff00'); assert r #>> '{crew,name}' = 'Night Wolves' and r #>> '{crew,tag}' = 'NW' and r #>> '{crew,mine}' = 'true', r::text;
  assert public.nw_crew(t[1], 'make', 'Second', 'SE', '#ff0000', '#00ff00') ->> 'error' = 'has'; assert public.nw_crew(t[2], 'make', 'night wolves', 'ZZ', '#ff0000', '#00ff00') ->> 'error' = 'taken'; assert public.nw_crew(t[2], 'make', 'Others', 'Nw', '#ff0000', '#00ff00') ->> 'error' = 'tagtaken';
  assert public.nw_crew(t[2], 'join', null, 'NW') ->> 'error' = 'gone', 'only with an invitation'; perform public.nw_crew(t[1], 'invite', 'Pal2'); perform public.nw_crew(t[1], 'invite', 'Pal3'); assert public.nw_social(t[2]) #>> '{invites,0,tag}' = 'NW';
  r := public.nw_crew(t[2], 'join', null, 'nw'); assert jsonb_array_length(r #> '{crew,members}') = 2 and r #>> '{crew,mine}' = 'false' and r -> 'invites' = '[]', r::text; perform public.nw_crew(t[3], 'join', null, 'NW'); assert public.nw_play(k, t[3]) #>> '{crew,tag}' = 'NW';
  assert public.nw_crew(t[2], 'paint', null, null, '#112233', '#445566') ->> 'error' = 'leader'; assert public.nw_crew(t[1], 'paint', null, null, '#112233', '#445566') #>> '{crew,c1}' = '#112233';
  -- for good, unless they betray it: then everybody sees it, and the gang is handed on
  assert public.nw_crew(t[1], 'leave') ->> 'error' = 'what'; assert public.nw_play(k, t[1]) ->> 'traitor' = 'false'; r := public.nw_crew(t[1], 'betray'); assert r -> 'crew' = 'null' and r ->> 'traitor' = 'true', r::text; assert public.nw_play(k, t[1]) ->> 'traitor' = 'true' and public.nw_social(t[2]) #>> '{friends,0,traitor}' = 'true';
  assert public.nw_social(t[2]) #>> '{crew,mine}' = 'true', 'the crew is handed on'; perform public.nw_crew(t[2], 'betray'); perform public.nw_crew(t[3], 'betray'); assert public.nw_crew(t[3], 'make', 'Night Wolves', 'NW', '#ff0000', '#00ff00') ? 'crew';
  -- demon waves: only for somebody in a gang, and only the best run
  assert public.nw_run('wrong', id[3], 5, 9) ->> 'error' = 'key'; assert public.nw_run(k, id[4], 7, 30) ->> 'stored' = 'false'; assert public.nw_run(k, id[3], 7, 30) ->> 'stored' = 'true'; perform public.nw_run(k, id[3], 7, 20); perform public.nw_run(k, id[3], 6, 90);
  assert public.nw_board() #>> '{waves,l,0,n}' = '7' and public.nw_board() #>> '{waves,l,0,m}' = '30' and jsonb_array_length(public.nw_board() #> '{waves,l}') = 1, public.nw_board()::text; assert public.nw_run(k, id[3], 0, 0) ->> 'stored' = 'false';
  -- the leaderboard: only the game server writes, and the same two count three times a day
  assert public.nw_play('wrong', t[1]) ->> 'error' = 'key'; assert public.nw_result('wrong', id[1], id[2]) ->> 'error' = 'key'; assert public.nw_result(null, id[1], id[2]) ->> 'error' = 'key'; assert public.nw_soul('', id[1]) ->> 'error' = 'key'; assert public.nw_mark('wrong', id[1], id[2]) ->> 'error' = 'key';
  assert public.nw_result(k, id[1], id[1]) ->> 'error' = 'same';
  for i in 1..3 loop r := public.nw_result(k, id[1], id[2]); assert r ->> 'wins' = i::text and r ->> 'streak' = i::text and r ->> 'rank' = '1', r::text; end loop; assert public.nw_result(k, id[1], id[2]) ->> 'counted' = 'false';
  perform public.nw_soul(k, (r ->> 'duel')::uuid); perform public.nw_soul(k, (r ->> 'duel')::uuid);
  r := public.nw_result(k, id[2], id[1]); assert r ->> 'rank' = '2'; perform public.nw_result(k, id[1], id[3]);
  r := public.nw_board(t[2]); assert r #>> '{wins,l,0,name}' = 'Pal1' and r #>> '{wins,l,0,n}' = '4' and r #>> '{best,l,0,n}' = '3' and r #>> '{souls,l,0,n}' = '1' and r #>> '{wins,me,k}' = '2' and r #>> '{wins,l,1,me}' = 'true', r::text;
  assert public.nw_board() #> '{wins,me}' = 'null' and public.nw_board() #>> '{wins,l,0,me}' = 'false';
  for i in 2..4 loop perform public.nw_mark(k, id[1], id[i]); if i = 3 then assert public.nw_board() #>> '{wins,l,0,name}' = 'Pal1'; end if; end loop; assert public.nw_board() #>> '{wins,l,0,name}' = 'Pal2', 'a cheater is off the board';
  begin perform 1 from nw.scores; assert false, 'tables are readable'; exception when insufficient_privilege then null; end; begin perform nw.social(id[1]); assert false, 'helpers can be called'; exception when insufficient_privilege then null; end;
end $$;
reset role;
\echo social.sql: all passed
