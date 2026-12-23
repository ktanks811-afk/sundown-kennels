-- Player accounts for Trap Alchemy: a name, a password, a secret code that resets the password, and one save. Migration "nw_accounts" in the shared Supabase project.
-- The tables sit in their own schema that the web cannot reach. The game only calls the seven public functions at the end.
-- Refusals come back as {"error": "..."} and not as exceptions, because an exception would also undo the count of wrong passwords.
create schema if not exists nw;
revoke all on schema nw from public;

create table if not exists nw.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pass text not null,
  code bytea not null,
  save jsonb,
  rev integer not null default 0,
  fails integer not null default 0,
  fails_since timestamptz not null default now(),
  created_at timestamptz not null default now(),
  saved_at timestamptz
);
create unique index if not exists accounts_name on nw.accounts (lower(name));

create table if not exists nw.sessions (
  token bytea primary key,
  account uuid not null references nw.accounts (id) on delete cascade,
  seen_at timestamptz not null default now()
);
create index if not exists sessions_account on nw.sessions (account);

-- how many accounts one address has made lately
create table if not exists nw.signups (address text not null, at timestamptz not null default now());
create index if not exists signups_address on nw.signups (address, at);

alter table nw.accounts enable row level security;
alter table nw.sessions enable row level security;
alter table nw.signups enable row level security;

create or replace function nw.hash(p_token text) returns bytea language sql immutable set search_path = '' as $$ select extensions.digest(p_token, 'sha256') $$;

create or replace function nw.open_session(p_account uuid) returns text language plpgsql set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into nw.sessions (token, account) values (nw.hash(t), p_account);
  -- a player keeps the ten devices used last
  delete from nw.sessions s where s.account = p_account and s.token not in (select token from nw.sessions where account = p_account order by seen_at desc, token limit 10);
  return t;
end $$;

-- a new secret code: twelve signs without the ones that look alike, some 58 bits. Only its fingerprint is kept
create or replace function nw.fresh_code() returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', get_byte(b, i) % 31 + 1, 1) || case when i in (3, 7) then '-' else '' end, '' order by i) from (select extensions.gen_random_bytes(12) b offset 0) x, generate_series(0, 11) i
$$;
create or replace function nw.code_hash(p_code text) returns bytea language sql immutable set search_path = '' as $$ select extensions.digest(regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g'), 'sha256') $$;
create or replace function nw.pass_ok(p_pass text) returns boolean language sql immutable set search_path = '' as $$ select p_pass is not null and char_length(p_pass) >= 6 and octet_length(p_pass) <= 72 $$;
-- the address the request came from: the first one that the visitor cannot make up
create or replace function nw.address() returns text language sql stable set search_path = '' as $$
  select coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), '') from (select nullif(current_setting('request.headers', true), '')::json h) x
$$;

create or replace function nw.save_ok(p_save jsonb) returns boolean language sql immutable set search_path = '' as $$
  select p_save is null or (jsonb_typeof(p_save) = 'object' and octet_length(p_save::text) <= 200000 and p_save - array['outfit', 'world', 'game'] = '{}'::jsonb)
$$;

create or replace function public.nw_signup(p_name text, p_pass text, p_save jsonb default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_name text := btrim(p_name); v_id uuid; v_from text := nw.address(); v_code text := nw.fresh_code();
begin
  if v_name is null or v_name !~ '^[A-Za-z0-9_]{3,16}$' then return '{"error":"name"}'; end if;
  if not nw.pass_ok(p_pass) then return '{"error":"password"}'; end if;
  if not nw.save_ok(p_save) then return '{"error":"save"}'; end if;
  if exists (select 1 from nw.accounts where lower(name) = lower(v_name)) then return '{"error":"taken"}'; end if;
  delete from nw.signups where at < now() - interval '1 day';
  if (select count(*) from nw.signups where address = v_from and at > now() - interval '1 hour') >= 20 then return '{"error":"wait"}'; end if;
  begin
    insert into nw.accounts (name, pass, code, save, rev, saved_at) values (v_name, extensions.crypt(p_pass, extensions.gen_salt('bf', 10)), nw.code_hash(v_code), p_save, 1, now()) returning id into v_id;
  exception when unique_violation then return '{"error":"taken"}'; end;
  insert into nw.signups (address) values (v_from);
  return jsonb_build_object('token', nw.open_session(v_id), 'name', v_name, 'rev', 1, 'code', v_code);
end $$;

create or replace function public.nw_login(p_name text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a nw.accounts;
begin
  select * into a from nw.accounts where lower(name) = lower(btrim(p_name)) for update;
  if not found then return '{"error":"wrong"}'; end if;
  if a.fails_since < now() - interval '15 minutes' then a.fails := 0; a.fails_since := now(); end if;
  if a.fails >= 10 then return '{"error":"wait"}'; end if;
  if p_pass is null or octet_length(p_pass) > 72 or extensions.crypt(p_pass, a.pass) <> a.pass then
    update nw.accounts set fails = a.fails + 1, fails_since = a.fails_since where id = a.id;
    return '{"error":"wrong"}';
  end if;
  update nw.accounts set fails = 0 where id = a.id;
  return jsonb_build_object('token', nw.open_session(a.id), 'name', a.name, 'rev', a.rev, 'save', a.save);
end $$;

-- a new password for whoever has the secret code. Every phone has to log in again, and the code is used up: a new one comes back
create or replace function public.nw_reset(p_name text, p_code text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a nw.accounts; v_code text := nw.fresh_code();
begin
  if not nw.pass_ok(p_pass) then return '{"error":"password"}'; end if;
  select * into a from nw.accounts where lower(name) = lower(btrim(p_name)) for update;
  if not found or a.code <> nw.code_hash(p_code) then return '{"error":"code"}'; end if;
  update nw.accounts set pass = extensions.crypt(p_pass, extensions.gen_salt('bf', 10)), code = nw.code_hash(v_code), fails = 0 where id = a.id;
  delete from nw.sessions where account = a.id;
  return jsonb_build_object('token', nw.open_session(a.id), 'name', a.name, 'rev', a.rev, 'save', a.save, 'code', v_code);
end $$;

-- a new secret code for a player who lost theirs and still knows the password. The old code stops working
create or replace function public.nw_code(p_name text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.nw_login(p_name, p_pass); v_code text := nw.fresh_code();
begin
  if r ? 'error' then return r; end if;
  delete from nw.sessions where token = nw.hash(r ->> 'token');
  update nw.accounts set code = nw.code_hash(v_code) where lower(name) = lower(btrim(p_name)); return jsonb_build_object('code', v_code);
end $$;

-- the save, or only its number when the device already has that one
create or replace function public.nw_load(p_token text, p_rev integer default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a nw.accounts;
begin
  update nw.sessions set seen_at = now() where token = nw.hash(p_token);
  select x.* into a from nw.accounts x join nw.sessions s on s.account = x.id where s.token = nw.hash(p_token);
  if not found then return '{"error":"session"}'; end if;
  if a.rev = p_rev then return jsonb_build_object('rev', a.rev); end if;
  return jsonb_build_object('rev', a.rev, 'save', a.save);
end $$;

-- p_rev is the save this one was built on. If another device saved in between, nothing is written and that save comes back
create or replace function public.nw_save(p_token text, p_rev integer, p_save jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a nw.accounts;
begin
  select x.* into a from nw.accounts x join nw.sessions s on s.account = x.id where s.token = nw.hash(p_token) for update of x;
  if not found then return '{"error":"session"}'; end if;
  if p_save is null or not nw.save_ok(p_save) then return '{"error":"save"}'; end if;
  if a.rev is distinct from p_rev then return jsonb_build_object('error', 'newer', 'rev', a.rev, 'save', a.save); end if;
  update nw.accounts set save = p_save, rev = a.rev + 1, saved_at = now() where id = a.id;
  return jsonb_build_object('rev', a.rev + 1);
end $$;

create or replace function public.nw_logout(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  delete from nw.sessions where token = nw.hash(p_token); return '{}';
end $$;

revoke all on all functions in schema nw from public;
revoke all on function public.nw_signup(text, text, jsonb), public.nw_login(text, text), public.nw_load(text, integer), public.nw_save(text, integer, jsonb), public.nw_logout(text), public.nw_reset(text, text, text), public.nw_code(text, text) from public;
grant execute on function public.nw_signup(text, text, jsonb), public.nw_login(text, text), public.nw_load(text, integer), public.nw_save(text, integer, jsonb), public.nw_logout(text), public.nw_reset(text, text, text), public.nw_code(text, text) to anon, authenticated;
