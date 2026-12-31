-- Abo-Wunsch auf dem Server merken: Wer auf der geteilten Reiseseite «Abonnieren» tippt, bekommt einen Anmeldelink.
-- Bisher lag der Wunsch nur im Browser – wer den Link in einem anderen Browser öffnete, hatte ein Konto, aber kein Abo.
-- Jetzt legt die follower-api den Wunsch hier ab; nach der ersten Anmeldung mit bestätigter Adresse löst ihn
-- claim_subscriptions() ein. Kein Zugriff aus der App auf die Tabelle selbst.
create table if not exists public.subscription_intents (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email)),
  trip_id uuid not null references public.trips (id) on delete cascade,
  share_link_id uuid not null references public.share_links (id) on delete cascade,
  frequency text not null default 'weekly' check (frequency in ('daily', 'weekly')),
  created_at timestamptz not null default now(),
  unique (email, trip_id)
);

alter table public.subscription_intents enable row level security;
revoke all on public.subscription_intents from anon, authenticated;

create or replace function public.claim_subscriptions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_count integer := 0;
begin
  -- nur mit bestätigter Adresse: sonst könnte jemand ein Abo für eine fremde Adresse auslösen
  select lower(u.email::text) into v_email from auth.users u
   where u.id = (select auth.uid()) and u.email_confirmed_at is not null;
  if v_email is null then
    return 0;
  end if;
  with fresh as (
    insert into public.trip_subscriptions (user_id, trip_id, share_link_id, frequency, status)
    select (select auth.uid()), i.trip_id, i.share_link_id, i.frequency, 'active'
      from public.subscription_intents i
      join public.share_links l on l.id = i.share_link_id
     where i.email = v_email
       and i.created_at > now() - interval '14 days'
       and l.role = 'follower' and l.revoked_at is null
       and (l.expires_at is null or l.expires_at > now())
    on conflict (user_id, trip_id) do nothing
    returning 1
  )
  select count(*) into v_count from fresh;
  delete from public.subscription_intents i where i.email = v_email;
  return v_count;
end;
$$;

revoke execute on function public.claim_subscriptions() from public, anon;
grant execute on function public.claim_subscriptions() to authenticated;
