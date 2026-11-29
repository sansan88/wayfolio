-- Automatische Routenbilder (Kartenbild als letztes Bild eines Beitrags) entfernen – Entscheid PO 2026-11-29.
-- Die Erzeugung wurde am 2026-11-28 ausgebaut; hier verschwinden auch die bestehenden Bilder aus den Beiträgen.
-- Sicherung der Zeilen in backup.route_images_20261129 (Schema nicht über die API erreichbar).
-- Die Dateien im Bucket «media» bleiben liegen und lassen sich mit der Sicherung wiederherstellen.
create schema if not exists backup;
revoke all on schema backup from public, anon, authenticated;

create table if not exists backup.route_images_20261129 as
select
  m.id as media_id,
  to_jsonb(m) as media,
  (select coalesce(jsonb_agg(to_jsonb(b)), '[]'::jsonb) from public.post_blocks b where b.media_id = m.id) as post_blocks,
  now() as saved_at
from public.media m
where m.variants ->> 'route' = 'true';

-- zuerst die Bausteine (der Fremdschlüssel würde sie sonst nur auf NULL setzen), dann die Medien
delete from public.post_blocks b
using public.media m
where b.media_id = m.id and m.variants ->> 'route' = 'true';

delete from public.media m
where m.variants ->> 'route' = 'true';
