-- psql -v ON_ERROR_STOP=1 -f tests/accounts.sql   on an empty database: applies server/accounts.sql twice, then checks it as a web visitor
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema if not exists extensions; create extension if not exists pgcrypto schema extensions; grant usage on schema extensions to anon;
\ir ../server/accounts.sql
\ir ../server/accounts.sql
set role anon;
do $$
declare r jsonb; t text; t2 text; i int;
begin
  assert public.nw_signup('a', 'longenough') ->> 'error' = 'name'; assert public.nw_signup('bad name', 'longenough') ->> 'error' = 'name'; assert public.nw_signup(null, null) ->> 'error' = 'name';
  assert public.nw_signup('Kazuro', 'short') ->> 'error' = 'password'; assert public.nw_signup('Kazuro', repeat('x', 73)) ->> 'error' = 'password';
  assert public.nw_signup('Kazuro', 'longenough', '{"other":1}') ->> 'error' = 'save'; assert public.nw_signup('Kazuro', 'longenough', '[]') ->> 'error' = 'save';
  assert public.nw_signup('Kazuro', 'longenough', jsonb_build_object('game', repeat('x', 200000))) ->> 'error' = 'save';
  r := public.nw_signup(' Kazuro ', 'longenough', '{"game":{"level":3}}'); t := r ->> 'token'; assert length(t) = 64 and r ->> 'name' = 'Kazuro' and r ->> 'rev' = '1', r::text;
  assert public.nw_signup('kAZURO', 'longenough') ->> 'error' = 'taken';
  assert public.nw_login('nobody', 'longenough') ->> 'error' = 'wrong'; assert public.nw_login('Kazuro', 'Longenough') ->> 'error' = 'wrong'; assert public.nw_login('Kazuro', null) ->> 'error' = 'wrong';
  r := public.nw_login('kazuro', 'longenough'); t2 := r ->> 'token'; assert t2 <> t and r #>> '{save,game,level}' = '3' and r ->> 'name' = 'Kazuro', r::text;
  assert public.nw_load(t2, 1) = '{"rev":1}'; assert public.nw_load(t2, 0) ? 'save'; assert public.nw_load('nope') ->> 'error' = 'session'; assert public.nw_load(null) ->> 'error' = 'session';
  assert public.nw_save(t, 1, '{"game":{"level":4}}') ->> 'rev' = '2';
  r := public.nw_save(t2, 1, '{"game":{"level":9}}'); assert r ->> 'error' = 'newer' and r #>> '{save,game,level}' = '4' and r ->> 'rev' = '2', r::text;
  assert public.nw_save(t2, null, '{}') ->> 'error' = 'newer'; assert public.nw_save(t2, 2, null) ->> 'error' = 'save'; assert public.nw_save('nope', 2, '{}') ->> 'error' = 'session';
  perform public.nw_logout(t); assert public.nw_load(t) ->> 'error' = 'session'; assert public.nw_load(t2, 2) ->> 'rev' = '2';
  r := public.nw_signup('Reset', 'first pass'); t := r ->> 'code'; assert t ~ '^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$', t; assert public.nw_reset('Reset', 'AAAA-AAAA-AAAA', 'second pass') ->> 'error' = 'code'; assert public.nw_reset('Reset', null, 'second pass') ->> 'error' = 'code'; assert public.nw_reset('nobody', t, 'second pass') ->> 'error' = 'code'; assert public.nw_reset('Reset', t, 'x') ->> 'error' = 'password';
  t2 := r ->> 'token'; r := public.nw_reset('reset', lower(replace(t, '-', ' ')), 'second pass'); assert r ? 'token' and r ->> 'code' <> t, r::text; assert public.nw_load(t2) ->> 'error' = 'session'; assert public.nw_login('Reset', 'first pass') ->> 'error' = 'wrong'; assert public.nw_login('Reset', 'second pass') ? 'token'; assert public.nw_reset('Reset', t, 'third pass') ->> 'error' = 'code';
  assert public.nw_code('Reset', 'nope nope') ->> 'error' = 'wrong'; t := r ->> 'code'; t2 := public.nw_code('Reset', 'second pass') ->> 'code'; assert public.nw_reset('Reset', t, 'third pass') ->> 'error' = 'code'; assert public.nw_reset('Reset', t2, 'third pass') ? 'token';
  for i in 1..10 loop assert public.nw_login('Kazuro', 'guess' || i) ->> 'error' = 'wrong'; end loop; assert public.nw_login('Kazuro', 'longenough') ->> 'error' = 'wait';
  for i in 1..18 loop assert public.nw_signup('Many' || i, 'longenough') ? 'token'; end loop; assert public.nw_signup('Many20', 'longenough') ->> 'error' = 'wait';
  begin perform 1 from nw.accounts; assert false, 'tables are readable'; exception when insufficient_privilege then null; end;
  begin perform nw.open_session(gen_random_uuid()); assert false, 'helpers can be called'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin assert (select fails from nw.accounts where name = 'Kazuro') = 10; assert not exists (select 1 from nw.accounts where pass not like '$2a$10$%'); update nw.accounts set fails_since = now() - interval '16 minutes' where name = 'Kazuro'; assert public.nw_login('Kazuro', 'longenough') ? 'token';
  for i in 1..12 loop perform public.nw_login('Kazuro', 'longenough'); end loop; assert (select count(*) from nw.sessions s join nw.accounts a on a.id = s.account where a.name = 'Kazuro') = 10; end $$;
\echo accounts ok
