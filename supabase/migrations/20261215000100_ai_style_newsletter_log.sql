-- 1) Eigener Schreibstil für Claude im Profil
-- 2) Newsletter: Versandprotokoll (jeder Beitrag höchstens einmal pro Abo), Ruhezeit nach dem
--    letzten Bearbeiten, Cron nur noch alle zwei Stunden.

-- ---------------------------------------------------------------------------
-- 1) Schreibstil
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists ai_style text check (ai_style is null or char_length(ai_style) <= 2000);

comment on column public.profiles.ai_style is
  'Eigene Stilvorgaben für «Mit Claude schreiben». null = Standard aus der Edge Function ai-draft.';

grant select (ai_style), update (ai_style) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 2) Versandprotokoll
-- ---------------------------------------------------------------------------
create table if not exists public.newsletter_sent (
  subscription_id uuid not null references public.trip_subscriptions (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (subscription_id, post_id)
);
create index if not exists newsletter_sent_post_idx on public.newsletter_sent (post_id);

comment on table public.newsletter_sent is
  'Welcher Beitrag an welches Abo ging. Nur die Edge Function newsletter (service_role) schreibt und liest.';

-- Nur service_role: RLS an, bewusst ohne Policy
alter table public.newsletter_sent enable row level security;
revoke all on public.newsletter_sent from anon, authenticated;

-- Bisher Verschicktes eintragen, damit nichts ein zweites Mal rausgeht
insert into public.newsletter_sent (subscription_id, post_id, sent_at)
select s.id, po.id, s.last_sent_at
  from public.trip_subscriptions s
  join public.posts po on po.trip_id = s.trip_id
 where s.last_sent_at is not null
   and po.published_at is not null
   and po.published_at <= s.last_sent_at
   and po.created_at <= s.last_sent_at
on conflict do nothing;

-- Fällige Abos samt den Beiträgen, die in die Mail gehören.
-- Ein Beitrag ist reif, wenn er seit p_quiet_minutes nicht mehr geändert wurde
-- (posts.updated_at wird bei jedem Bearbeiten gesetzt), die Standort-Verzögerung
-- der Reise vorbei ist und er an dieses Abo noch nie verschickt wurde.
drop function if exists public.newsletter_due(integer);

create function public.newsletter_due(p_limit integer default 50, p_quiet_minutes integer default 60)
returns table (
  id uuid,
  email text,
  name text,
  trip_id uuid,
  trip_title text,
  token text,
  frequency text,
  unsubscribe_token text,
  post_ids uuid[]
)
language sql
stable
security definer
set search_path to ''
as $$
  select s.id, u.email::text, coalesce(nullif(p.display_name, ''), split_part(u.email::text, '@', 1)),
         s.trip_id, t.title, l.token, s.frequency, s.unsubscribe_token, ripe.post_ids
    from public.trip_subscriptions s
    join auth.users u on u.id = s.user_id and u.email_confirmed_at is not null
    join public.trips t on t.id = s.trip_id
    left join public.profiles p on p.id = s.user_id
    left join public.share_links l on l.id = s.share_link_id and l.revoked_at is null
    cross join lateral (
      select array_agg(x.id order by x.published_at) as post_ids
        from (
          select po.id, po.published_at
            from public.posts po
           where po.trip_id = s.trip_id
             and po.visibility = 'followers'
             and po.published_at is not null
             and (po.published_at > s.created_at or po.created_at > s.created_at)
             and po.published_at <= now() - make_interval(mins => t.location_delay_minutes)
             and po.updated_at <= now() - make_interval(mins => greatest(p_quiet_minutes, 0))
             and not exists (
               select 1 from public.newsletter_sent ns where ns.subscription_id = s.id and ns.post_id = po.id
             )
           order by po.published_at
           limit 20
        ) x
    ) ripe
   where s.status = 'active'
     and ripe.post_ids is not null
     and (s.frequency = 'instant' or coalesce(s.last_sent_at, s.created_at) <= now() - interval '7 days')
   order by coalesce(s.last_sent_at, s.created_at)
   limit p_limit;
$$;

revoke execute on function public.newsletter_due(integer, integer) from public, anon, authenticated;
grant execute on function public.newsletter_due(integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- Cron: alle zwei Stunden statt alle 15 Minuten
-- ---------------------------------------------------------------------------
select cron.unschedule('newsletter') where exists (select 1 from cron.job where jobname = 'newsletter');
select cron.schedule(
  'newsletter',
  '7 */2 * * *',
  $cron$
    select net.http_post(
      url := 'https://fmafhdivuooqfixoozmi.supabase.co/functions/v1/newsletter',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-newsletter-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'newsletter_cron_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 60000
    );
  $cron$
);
