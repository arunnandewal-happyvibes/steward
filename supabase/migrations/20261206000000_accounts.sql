-- Steward accounts: profiles, one-time email verification, sign-in history.
-- Row-level security on every table: a user can read only their own rows (architecture.md 3.4, 3.7).
-- Nothing here holds society data; early access still uses sample data for the workspace.

-- ---------------------------------------------------------------- profiles

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  -- 'google' or 'email': how the account was first created.
  signed_up_with text not null,
  -- Set only by verify_email() after the user enters a code Steward emailed them. Never set by the client.
  email_verified_at timestamptz,
  terms_version text,
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

-- Users may change only their display name. Verification and terms go through the functions below.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

create policy "Users update their own name" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- A profile is created with every new account, from what the sign-in provider supplies.
create function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, signed_up_with)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    coalesce(new.raw_app_meta_data ->> 'provider', 'email')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- one-time email verification

-- Marks the caller's email as verified, but only if their current session was created by entering an
-- email code in the last 10 minutes. The check reads the signed session token, so it can't be faked
-- from the browser.
create function public.verify_email() returns timestamptz
  language plpgsql security definer set search_path = '' as $$
declare
  fresh_code boolean;
  verified timestamptz;
begin
  select exists (
    select 1
    from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as m
    where m ->> 'method' = 'otp'
      and (m ->> 'timestamp')::bigint >= extract(epoch from now())::bigint - 600
  ) into fresh_code;

  if not fresh_code then
    raise exception 'Enter the code sent to your email to verify it.' using errcode = '28000';
  end if;

  update public.profiles
     set email_verified_at = coalesce(email_verified_at, now())
   where id = auth.uid()
  returning email_verified_at into verified;

  return verified;
end;
$$;

revoke execute on function public.verify_email() from public, anon;
grant execute on function public.verify_email() to authenticated;

-- Records which version of the Terms and privacy notice the user agreed to, and when.
create function public.accept_terms(version text) returns void
  language sql security definer set search_path = '' as $$
  update public.profiles
     set terms_version = left(version, 32), terms_accepted_at = now()
   where id = auth.uid();
$$;

revoke execute on function public.accept_terms(text) from public, anon;
grant execute on function public.accept_terms(text) to authenticated;

-- ---------------------------------------------------------------- sign-in history

-- Written only by the record-sign-in edge function (service role), which adds the network-derived
-- fields. Users can read their own history on the Account page.
create table public.sign_in_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  method text,
  device_type text,
  os text,
  browser text,
  screen text,
  language text,
  time_zone text,
  installed_app boolean,
  country text,
  region text,
  city text,
  -- 'network' when looked up from the IP address, otherwise null.
  location_source text,
  -- First three parts of an IPv4 address (or first four of IPv6). The full address is not stored.
  ip_prefix text
);

create index sign_in_events_user_at on public.sign_in_events (user_id, at desc);

alter table public.sign_in_events enable row level security;

create policy "Users read their own sign-ins" on public.sign_in_events
  for select to authenticated using (user_id = (select auth.uid()));

revoke insert, update, delete on public.sign_in_events from anon, authenticated;
grant select on public.sign_in_events to authenticated;
