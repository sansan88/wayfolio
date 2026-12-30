-- Stufe einer Reise (Backpacker / Camper / Glamping) und der Schalter «öffentlich».
-- Die Stufe vergibt nur der Betrieb (SQL / Service Role), nie die App selbst. Öffentlich kann eine Reise nur in der
-- Stufe Glamping werden – und nur, wenn die Besitzerin oder der Besitzer den Schalter ausdrücklich setzt.
alter table public.trips
  add column if not exists plan text not null default 'backpacker',
  add column if not exists is_public boolean not null default false;

alter table public.trips
  drop constraint if exists trips_plan_check,
  drop constraint if exists trips_public_needs_glamping;
alter table public.trips
  add constraint trips_plan_check check (plan in ('backpacker', 'camper', 'glamping')),
  add constraint trips_public_needs_glamping check (not is_public or plan = 'glamping');

comment on column public.trips.plan is 'Stufe: backpacker (gratis), camper, glamping. Nur vom Betrieb änderbar.';
comment on column public.trips.is_public is 'Reise öffentlich (nur Glamping, nur durch Owner). Öffentliche Seiten sind noch nicht gebaut.';

create or replace function private.protect_trip_plan()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- nur Aufrufe aus der App (angemeldet/anonym) einschränken; SQL-Editor und Service Role dürfen alles
  if coalesce((select auth.role()), '') in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.plan := 'backpacker';
      new.is_public := false;
    else
      if new.plan is distinct from old.plan then
        raise exception 'Die Stufe einer Reise lässt sich nicht selbst ändern.' using errcode = '42501';
      end if;
      if new.is_public is distinct from old.is_public and old.owner_id is distinct from (select auth.uid()) then
        raise exception 'Nur die Besitzerin oder der Besitzer kann die Reise öffentlich machen.' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trips_protect_plan on public.trips;
create trigger trips_protect_plan
  before insert or update on public.trips
  for each row execute function private.protect_trip_plan();
