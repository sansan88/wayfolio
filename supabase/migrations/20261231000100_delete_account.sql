-- Konto löschen: in einem Schritt, ohne Mitreisenden ihre Reise wegzunehmen.
--
-- * Reisen ohne Mitreisende werden gelöscht.
-- * Eigene Reisen mit Mitreisenden gehen an die Person, die am längsten dabei ist.
-- * Eigene Beiträge in gemeinsamen Reisen: löschen oder ohne Namen behalten (Wahl der Person).
-- * Dateien lassen sich nicht per SQL löschen: Sie kommen auf eine Liste, die die Edge Function «delete-account» abarbeitet.

-- Verfasser:in darf fehlen («behalten ohne Namen»); bisher blockierte die Verknüpfung das Löschen eines Kontos
alter table public.posts alter column author_id drop not null;
alter table public.posts drop constraint posts_author_id_fkey;
alter table public.posts add constraint posts_author_id_fkey foreign key (author_id) references public.profiles (id) on delete set null;

alter table public.checkins alter column author_id drop not null;
alter table public.checkins drop constraint checkins_author_id_fkey;
alter table public.checkins add constraint checkins_author_id_fkey foreign key (author_id) references public.profiles (id) on delete set null;

alter table public.media alter column uploaded_by drop not null;
alter table public.media drop constraint media_uploaded_by_fkey;
alter table public.media add constraint media_uploaded_by_fkey foreign key (uploaded_by) references public.profiles (id) on delete set null;

-- Dateien, die noch aus dem Speicher zu entfernen sind
create table public.storage_deletions (
  bucket text not null,
  path text not null,
  created_at timestamptz not null default now(),
  primary key (bucket, path)
);
alter table public.storage_deletions enable row level security;
revoke all on public.storage_deletions from anon, authenticated;
grant select, insert, delete on public.storage_deletions to service_role;

-- Wer übernimmt eine Reise? Die Person, die am längsten mitreist
create or replace function private.trip_successor(p_trip uuid, p_user uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.profile_id from public.trip_members m
   where m.trip_id = p_trip and m.profile_id <> p_user
   order by m.created_at, m.profile_id
   limit 1;
$$;
revoke execute on function private.trip_successor(uuid, uuid) from public, anon, authenticated;

-- Vorschau für den Dialog: was passiert mit meinen Reisen?
create or replace function public.account_deletion_preview()
returns table (trip_id uuid, title text, outcome text, successor_name text, own_posts bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id,
         t.title,
         case when t.owner_id <> (select auth.uid()) then 'left' when s.id is null then 'deleted' else 'handed_over' end,
         case when t.owner_id = (select auth.uid()) then p.display_name end,
         (select count(*) from public.posts po where po.trip_id = t.id and po.author_id = (select auth.uid()) and po.published_at is not null)
    from public.trips t
    cross join lateral (select private.trip_successor(t.id, (select auth.uid())) as id) s
    left join public.profiles p on p.id = s.id
   where t.owner_id = (select auth.uid())
      or exists (select 1 from public.trip_members m where m.trip_id = t.id and m.profile_id = (select auth.uid()))
   order by t.created_at;
$$;
revoke execute on function public.account_deletion_preview() from public, anon;
grant execute on function public.account_deletion_preview() to authenticated;

-- Löscht das Konto. Nur für die Edge Function (Service Role), die die Anmeldung geprüft hat.
create or replace function public.delete_account(p_user uuid, p_keep_posts boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_trip uuid;
  v_next uuid;
  v_solo uuid[] := '{}';
begin
  select lower(email) into v_email from auth.users where id = p_user for update;
  if not found then
    raise exception 'Dieses Konto gibt es nicht (mehr).' using errcode = 'P0002';
  end if;

  -- eigene Reisen übergeben oder zum Löschen vormerken
  for v_trip in select id from public.trips where owner_id = p_user for update loop
    v_next := private.trip_successor(v_trip, p_user);
    if v_next is null then
      v_solo := v_solo || v_trip;
    else
      update public.trips set owner_id = v_next where id = v_trip;
      delete from public.trip_members where trip_id = v_trip and profile_id = p_user;
      update public.trip_members set role = 'owner' where trip_id = v_trip and profile_id = v_next;
    end if;
  end loop;

  -- Reisen ohne Mitreisende: der ganze Ordner, auch Reste früher gelöschter Beiträge
  insert into public.storage_deletions (bucket, path)
  select o.bucket_id, o.name from storage.objects o
   where o.bucket_id = 'media' and split_part(o.name, '/', 1) = any (v_solo::text[])
  on conflict do nothing;
  delete from backup.posts_kind_title_20261125 b using public.posts p where p.id = b.id and p.trip_id = any (v_solo);
  delete from backup.route_images_20261129 b where b.media ->> 'trip_id' = any (v_solo::text[]);
  delete from public.trips where id = any (v_solo);

  if not p_keep_posts then
    -- eigene Fotos und Beiträge in den verbleibenden (gemeinsamen) Reisen
    insert into public.storage_deletions (bucket, path)
    select 'media', x.path
      from public.media m
      cross join lateral (
        select m.storage_path as path
        union
        select v.value #>> '{}' from jsonb_each(coalesce(m.variants, '{}'::jsonb)) v where jsonb_typeof(v.value) = 'string'
      ) x
     where m.uploaded_by = p_user and x.path like m.trip_id::text || '/%'
    on conflict do nothing;
    delete from backup.posts_kind_title_20261125 b using public.posts p where p.id = b.id and p.author_id = p_user;
    delete from public.post_blocks b using public.media m where m.id = b.media_id and m.uploaded_by = p_user;
    delete from public.posts where author_id = p_user;
    delete from public.media where uploaded_by = p_user;
    -- ein Ort, an dem auch Beiträge anderer hängen, bleibt (ohne Namen)
    delete from public.checkins c
     where c.author_id = p_user and not exists (select 1 from public.posts p where p.checkin_id = c.id);
  end if;

  -- Profilfoto und Einträge, die nur über die E-Mail-Adresse verknüpft sind
  insert into public.storage_deletions (bucket, path)
  select o.bucket_id, o.name from storage.objects o
   where o.bucket_id = 'avatars' and split_part(o.name, '/', 1) = p_user::text
  on conflict do nothing;
  if v_email is not null then
    delete from public.waitlist where lower(email) = v_email;
    delete from public.subscription_intents where lower(email) = v_email;
    update public.followers set email = null where lower(email) = v_email;
  end if;

  -- entfernt Profil, Mitgliedschaften, Einladungen, Abos, Antworten, KI-Nutzung und die Anmeldung
  delete from auth.users where id = p_user;
end;
$$;
revoke execute on function public.delete_account(uuid, boolean) from public, anon, authenticated;
grant execute on function public.delete_account(uuid, boolean) to service_role;

-- Übrig gebliebene Dateien täglich nachholen (nur wenn es welche gibt)
select cron.schedule(
  'storage-deletions',
  '37 2 * * *',
  $cron$
    select net.http_post(
      url := 'https://fmafhdivuooqfixoozmi.supabase.co/functions/v1/delete-account',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-newsletter-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'newsletter_cron_secret')
      ),
      body := '{"cleanup": true}'::jsonb,
      timeout_milliseconds := 60000
    )
    where exists (select 1 from public.storage_deletions);
  $cron$
);
