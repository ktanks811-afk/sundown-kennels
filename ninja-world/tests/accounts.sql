-- psql -v ON_ERROR_STOP=1 -f tests/accounts.sql   on an empty database: applies server/accounts.sql twice, then checks it as a web visitor
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$; do $$ begin create role service_role; exception when duplicate_object then null; end $$;
create schema if not exists extensions; create extension if not exists pgcrypto schema extensions; grant usage on schema extensions to anon;
\ir ../server/accounts.sql
\ir ../server/accounts.sql
set role anon;
do $$
declare r jsonb; t text; t2 text; i int;
begin
  assert public.nw_signup('a', 'longenough', 'a@b.co') ->> 'error' = 'name'; assert public.nw_signup('bad name', 'longenough', 'a@b.co') ->> 'error' = 'name'; assert public.nw_signup(null, null, 'a@b.co') ->> 'error' = 'name';
  assert public.nw_signup('Kazuro', 'short', 'a@b.co') ->> 'error' = 'password'; assert public.nw_signup('Kazuro', repeat('x', 73), 'a@b.co') ->> 'error' = 'password';
  assert public.nw_signup('Kazuro', 'longenough', 'a@b.co', '{"other":1}') ->> 'error' = 'save'; assert public.nw_signup('Kazuro', 'longenough', 'a@b.co', '[]') ->> 'error' = 'save';
  assert public.nw_signup('Kazuro', 'longenough', 'a@b.co', jsonb_build_object('game', repeat('x', 200000))) ->> 'error' = 'save';
  r := public.nw_signup(' Kazuro ', 'longenough', 'a@b.co', '{"game":{"level":3}}'); t := r ->> 'token'; assert length(t) = 64 and r ->> 'name' = 'Kazuro' and r ->> 'rev' = '1', r::text;
  assert public.nw_signup('kAZURO', 'longenough', 'a@b.co') ->> 'error' = 'taken';
  assert public.nw_login('nobody', 'longenough') ->> 'error' = 'wrong'; assert public.nw_login('Kazuro', 'Longenough') ->> 'error' = 'wrong'; assert public.nw_login('Kazuro', null) ->> 'error' = 'wrong';
  r := public.nw_login('kazuro', 'longenough'); t2 := r ->> 'token'; assert t2 <> t and r #>> '{save,game,level}' = '3' and r ->> 'name' = 'Kazuro', r::text;
  assert public.nw_load(t2, 1) = '{"rev":1}'; assert public.nw_load(t2, 0) ? 'save'; assert public.nw_load('nope') ->> 'error' = 'session'; assert public.nw_load(null) ->> 'error' = 'session';
  assert public.nw_save(t, 1, '{"game":{"level":4}}') ->> 'rev' = '2';
  r := public.nw_save(t2, 1, '{"game":{"level":9}}'); assert r ->> 'error' = 'newer' and r #>> '{save,game,level}' = '4' and r ->> 'rev' = '2', r::text;
  assert public.nw_save(t2, null, '{}') ->> 'error' = 'newer'; assert public.nw_save(t2, 2, null) ->> 'error' = 'save'; assert public.nw_save('nope', 2, '{}') ->> 'error' = 'session';
  perform public.nw_logout(t); assert public.nw_load(t) ->> 'error' = 'session'; assert public.nw_load(t2, 2) ->> 'rev' = '2';
  foreach t in array array['', 'a', 'a@b', '@b.co', 'a b@c.co', 'a@b@c.co', 'a@b.co,c@d.co', 'x <a@b.co>', E'a@b.co\nbcc:x@y.zz', repeat('a', 250) || '@b.co'] loop assert public.nw_signup('Mail', 'longenough', t) ->> 'error' = 'mail', t; end loop; assert public.nw_signup('Mail', 'longenough', null) ->> 'error' = 'mail';
  begin perform public.nw_mail_code('Kazuro', ''); assert false, 'a visitor can read the code'; exception when insufficient_privilege then null; end;
  for i in 1..10 loop assert public.nw_login('Kazuro', 'guess' || i) ->> 'error' = 'wrong'; end loop; assert public.nw_login('Kazuro', 'longenough') ->> 'error' = 'wait';
  for i in 1..19 loop assert public.nw_signup('Many' || i, 'longenough', 'a@b.co') ? 'token'; end loop; assert public.nw_signup('Many20', 'longenough', 'a@b.co') ->> 'error' = 'wait';
  begin perform 1 from nw.accounts; assert false, 'tables are readable'; exception when insufficient_privilege then null; end;
  begin perform nw.open_session(gen_random_uuid()); assert false, 'helpers can be called'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin assert (select fails from nw.accounts where name = 'Kazuro') = 10; assert not exists (select 1 from nw.accounts where pass not like '$2a$10$%'); update nw.accounts set fails_since = now() - interval '16 minutes' where name = 'Kazuro'; assert public.nw_login('Kazuro', 'longenough') ? 'token';
  for i in 1..12 loop perform public.nw_login('Kazuro', 'longenough'); end loop; assert (select count(*) from nw.sessions s join nw.accounts a on a.id = s.account where a.name = 'Kazuro') = 10; end $$;
do $$
declare r jsonb; t text; t2 text; bad text; i int;
begin
  delete from nw.signups; t2 := public.nw_signup('Reset', 'first pass', ' a.b+c@mail.example ') ->> 'token'; assert public.nw_reset('Reset', null, 'second pass') ->> 'error' = 'code', 'no code yet';
  assert public.nw_mail_code('nobody', '1.1.1.1') = '{}'; r := public.nw_mail_code('reset', '1.1.1.1'); t := r ->> 'code'; assert t ~ '^[0-9]{6}$' and r ->> 'mail' = 'a.b+c@mail.example' and r ->> 'name' = 'Reset', r::text; bad := lpad(((t::int + 1) % 1000000)::text, 6, '0');
  assert public.nw_reset('Reset', t, 'x') ->> 'error' = 'password'; assert public.nw_reset('nobody', t, 'second pass') ->> 'error' = 'code'; for i in 1..4 loop assert public.nw_reset('Reset', bad, 'second pass') ->> 'error' = 'code'; end loop;
  r := public.nw_reset('reset', ' ' || left(t, 3) || ' ' || right(t, 3), 'second pass'); assert r ? 'token', r::text; assert public.nw_load(t2) ->> 'error' = 'session'; assert public.nw_login('Reset', 'first pass') ->> 'error' = 'wrong'; assert public.nw_login('Reset', 'second pass') ? 'token'; assert public.nw_reset('Reset', t, 'third pass') ->> 'error' = 'code', 'works once';
  t := public.nw_mail_code('Reset', '1.1.1.1') ->> 'code'; bad := lpad(((t::int + 1) % 1000000)::text, 6, '0'); for i in 1..5 loop perform public.nw_reset('Reset', bad, 'third pass'); end loop; assert public.nw_reset('Reset', t, 'third pass') ->> 'error' = 'code', 'five tries';
  t := public.nw_mail_code('Reset', '1.1.1.1') ->> 'code'; update nw.accounts set reset_until = now() - interval '1 second' where name = 'Reset'; assert public.nw_reset('Reset', t, 'third pass') ->> 'error' = 'code', 'too late'; assert public.nw_mail_code('Reset', '2.2.2.2') ->> 'error' = 'later', 'three an hour';
  delete from nw.mails; t := public.nw_mail_code('Reset', '1.1.1.1') ->> 'code'; assert public.nw_mail('Reset', 'nope nope', 'new@mail.example') ->> 'error' = 'wrong'; assert public.nw_mail('Reset', 'second pass', 'nope') ->> 'error' = 'mail'; assert public.nw_mail('Reset', 'second pass', 'new@mail.example') = '{}'; assert public.nw_reset('Reset', t, 'third pass') ->> 'error' = 'code', 'code to the old address'; assert public.nw_mail_code('Reset', '1.1.1.1') ->> 'mail' = 'new@mail.example';
  insert into nw.mails (account, address) select id, '9.9.9.9' from nw.accounts, generate_series(1, 10) where name = 'Kazuro'; assert public.nw_mail_code('Reset', '9.9.9.9') ->> 'error' = 'later', 'ten an hour from one address'; insert into nw.mails (account, address) select id, 'x' from nw.accounts, generate_series(1, 280) where name = 'Kazuro'; assert public.nw_mail_code('Reset', '3.3.3.3') ->> 'error' = 'later', 'the day is full';
  update nw.mails set at = now() - interval '25 hours'; assert public.nw_mail_code('Reset', '9.9.9.9') ? 'code'; assert (select count(*) from nw.mails) = 1; assert not exists (select 1 from nw.accounts where reset is not null and length(reset) <> 32);
end $$;
\echo accounts ok
