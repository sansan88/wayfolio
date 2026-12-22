-- Newsletter: «Bei jedem Beitrag» (instant) wird «Täglich» (daily). Versand einmal täglich um 00:00 UTC.
-- «Wöchentlich» bleibt: frühestens 7 Tage nach dem letzten Versand (mit etwas Spielraum, weil der Lauf täglich ist).
alter table public.trip_subscriptions drop constraint if exists trip_subscriptions_frequency_check;
update public.trip_subscriptions set frequency = 'daily' where frequency = 'instant';
alter table public.trip_subscriptions
  add constraint trip_subscriptions_frequency_check check (frequency in ('daily', 'weekly'));

create or replace function public.newsletter_due(p_limit integer default 50, p_quiet_minutes integer default 60)
returns table(id uuid, email text, name text, trip_id uuid, trip_title text, token text, frequency text,
              unsubscribe_token text, post_ids uuid[])
language sql
stable security definer
set search_path to ''
as $function$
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
     and (s.frequency = 'daily' or coalesce(s.last_sent_at, s.created_at) <= now() - interval '6 days 12 hours')
   order by coalesce(s.last_sent_at, s.created_at)
   limit p_limit;
$function$;

create or replace function public.subscribe_trip(p_token text, p_frequency text default 'weekly')
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_link public.share_links%rowtype;
  v_id uuid;
  v_frequency text := case when p_frequency = 'instant' then 'daily' else p_frequency end; -- alte App-Versionen
begin
  if auth.uid() is null then
    raise exception 'Bitte zuerst anmelden.' using errcode = '28000';
  end if;
  if v_frequency not in ('daily', 'weekly') then
    raise exception 'Häufigkeit ungültig.' using errcode = '22023';
  end if;
  select * into v_link from public.share_links
   where token = p_token and role = 'follower' and revoked_at is null
     and (expires_at is null or expires_at > now());
  if not found then
    raise exception 'Der Link ist nicht mehr gültig.' using errcode = '42501';
  end if;
  insert into public.trip_subscriptions (user_id, trip_id, share_link_id, frequency, status)
  values (auth.uid(), v_link.trip_id, v_link.id, v_frequency, 'active')
  on conflict (user_id, trip_id) do update
    set frequency = excluded.frequency, status = 'active', share_link_id = excluded.share_link_id
  returning id into v_id;
  return v_id;
end;
$function$;

-- einmal täglich um Mitternacht UTC (Newsletter und Erinnerungen «Bist du noch da?»)
select cron.alter_job((select jobid from cron.job where jobname = 'newsletter'), schedule := '0 0 * * *');
