-- Product telemetry: which pages people open and which cards and buttons they click, linked to their
-- account, so the founder can see what is used and what isn't. Disclosed on the Terms and privacy page.
-- Only admins can read it, through the functions below. Users can write only their own events.

-- ---------------------------------------------------------------- admins

-- Who may open the admin page. Managed only with SQL or the service role (see docs/setup), never from the app.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create function public.is_admin() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------- events

create table public.telemetry_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  -- 'page' for a page view, 'click' for a card, link or button.
  kind text not null check (kind in ('page', 'click')),
  -- The page pattern, for example /approvals/[id], so pages with different ids count together.
  route text not null check (char_length(route) <= 120),
  -- The exact address, for example /approvals/ap-otis.
  path text not null check (char_length(path) <= 200),
  -- For clicks: what was clicked, as the user saw it (its label), and where it led.
  label text check (char_length(label) <= 80),
  target text check (char_length(target) <= 200),
  -- A random id per browser tab, to group one visit.
  visit_id text check (char_length(visit_id) <= 40)
);

create index telemetry_events_at on public.telemetry_events (at desc);
create index telemetry_events_kind_route on public.telemetry_events (kind, route);
create index telemetry_events_user on public.telemetry_events (user_id);

alter table public.telemetry_events enable row level security;

create policy "Users add their own events" on public.telemetry_events
  for insert to authenticated with check (user_id = (select auth.uid()));

revoke select, update, delete on public.telemetry_events from anon, authenticated;
grant insert (kind, route, path, label, target, visit_id) on public.telemetry_events to authenticated;

-- ---------------------------------------------------------------- admin summaries

create function public.admin_guard() returns void
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
end;
$$;

-- Headline numbers for a period.
create function public.admin_overview(since timestamptz)
returns table (accounts bigint, verified bigint, active_users bigint, page_views bigint, clicks bigint, sign_ins bigint)
  language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return query select
    (select count(*) from public.profiles),
    (select count(*) from public.profiles where email_verified_at is not null),
    (select count(distinct user_id) from public.telemetry_events where at >= since),
    (select count(*) from public.telemetry_events where kind = 'page' and at >= since),
    (select count(*) from public.telemetry_events where kind = 'click' and at >= since),
    (select count(*) from public.sign_in_events where at >= since);
end;
$$;

-- Pages by views, with how many different people opened each.
create function public.admin_top_pages(since timestamptz)
returns table (route text, views bigint, users bigint, last_at timestamptz)
  language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return query
    select e.route, count(*), count(distinct e.user_id), max(e.at)
      from public.telemetry_events e
     where e.kind = 'page' and e.at >= since
     group by e.route
     order by count(*) desc;
end;
$$;

-- Cards, links and buttons by clicks, grouped by what was clicked and the page it was on.
create function public.admin_top_actions(since timestamptz)
returns table (route text, label text, clicks bigint, users bigint, last_at timestamptz)
  language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return query
    select e.route, e.label, count(*), count(distinct e.user_id), max(e.at)
      from public.telemetry_events e
     where e.kind = 'click' and e.at >= since and e.label is not null
     group by e.route, e.label
     order by count(*) desc
     limit 200;
end;
$$;

-- Who used one page or one action: user id, email, name, how often, and when last.
create function public.admin_feature_users(p_kind text, p_route text, p_label text, since timestamptz)
returns table (user_id uuid, email text, full_name text, uses bigint, first_at timestamptz, last_at timestamptz)
  language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return query
    select e.user_id, p.email, p.full_name, count(*), min(e.at), max(e.at)
      from public.telemetry_events e
      left join public.profiles p on p.id = e.user_id
     where e.kind = p_kind and e.route = p_route and e.at >= since
       and (p_label is null or e.label = p_label)
     group by e.user_id, p.email, p.full_name
     order by count(*) desc;
end;
$$;

revoke execute on function public.admin_guard(), public.admin_overview(timestamptz), public.admin_top_pages(timestamptz),
  public.admin_top_actions(timestamptz), public.admin_feature_users(text, text, text, timestamptz) from public, anon;
grant execute on function public.admin_overview(timestamptz), public.admin_top_pages(timestamptz),
  public.admin_top_actions(timestamptz), public.admin_feature_users(text, text, text, timestamptz) to authenticated;
