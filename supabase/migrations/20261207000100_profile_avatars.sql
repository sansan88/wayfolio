-- Profilfoto für Reisende: erscheint am Beitrag neben dem Namen (auch für Follower über die follower-api).
alter table public.profiles add column if not exists avatar_path text;
comment on column public.profiles.avatar_path is 'Pfad im privaten Bucket «avatars» (<profil-id>/<datei>.jpg), null = kein Foto';

-- nur diese Spalten dürfen Angemeldete an ihrem eigenen Profil ändern
grant update (display_name, locale, ai_enabled_at, avatar_path) on public.profiles to authenticated;

-- privater Bucket, nur kleine Bilder (im Browser auf 256 px zugeschnitten)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- erster Ordner = eigene Profil-ID
create policy "avatars: eigene hochladen" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars: eigene ersetzen" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars: eigene löschen" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- lesen: das eigene und das von Mitreisenden (wie «profiles: Mitreisende lesen»)
create policy "avatars: selbst und Mitreisende lesen" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (
        select 1
        from public.trip_members mine
        join public.trip_members other on other.trip_id = mine.trip_id
        where mine.profile_id = (select auth.uid())
          and other.profile_id::text = (storage.foldername(name))[1]
      )
    )
  );
