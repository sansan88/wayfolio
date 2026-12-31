// Little Footnotes – Follower-API
// Follower haben kein Konto. Jede Anfrage enthält den Secret Link (token) und ein
// zufälliges Geräte-Token aus dem Browser. Die Funktion prüft den Link und arbeitet
// mit der Service-Rolle, gibt aber nur Inhalte der Reise dieses Links heraus.
import { createClient } from 'npm:@supabase/supabase-js@2'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const EMOJIS = ['❤️', '😍', '😂', '😮', '🙏', '🎉']
const FREQUENCIES = ['instant', 'weekly', 'monthly']

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const sha256 = async (text: string) => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

interface Link {
  id: string
  trip_id: string
  post_id?: string | null
}

const getLink = async (token: unknown, role: 'follower' | 'gallery' | 'post' = 'follower'): Promise<Link> => {
  if (typeof token !== 'string' || token.length < 32) throw new HttpError(404, 'Link ungültig')
  const { data } = await supabase
    .from('share_links')
    .select('id, trip_id, post_id, expires_at, revoked_at')
    .eq('token', token)
    .eq('role', role)
    .maybeSingle()
  if (!data || data.revoked_at || (data.expires_at && Date.parse(data.expires_at) < Date.now()))
    throw new HttpError(404, 'Dieser Link ist nicht mehr gültig.')
  return data
}

const findFollower = async (link: Link, device: unknown) => {
  if (typeof device !== 'string' || device.length < 20) return null
  const { data } = await supabase
    .from('followers')
    .select('id, display_name, email, blocked_at')
    .eq('device_token_hash', await sha256(`${link.id}:${device}`))
    .maybeSingle()
  return data
}

const requireFollower = async (link: Link, device: unknown) => {
  const f = await findFollower(link, device)
  if (!f) throw new HttpError(401, 'Bitte zuerst einen Namen angeben.')
  if (f.blocked_at) throw new HttpError(403, 'Dieser Zugang wurde gesperrt.')
  return f
}

/** Beitrag muss zur Reise des Links gehören und für Follower sichtbar sein. */
const requirePost = async (link: Link, postId: unknown) => {
  const { data } = await supabase
    .from('posts')
    .select('id, replies_enabled')
    .eq('id', String(postId))
    .eq('trip_id', link.trip_id)
    .eq('visibility', 'followers')
    .not('published_at', 'is', null)
    .maybeSingle()
  if (!data) throw new HttpError(404, 'Beitrag nicht gefunden.')
  return data
}

/** Standort-Verzögerung: Orte jünger als dieser Zeitpunkt sehen Follower noch nicht. */
const locationCutoff = async (tripId: string) => {
  const { data } = await supabase.from('trips').select('location_delay_minutes').eq('id', tripId).single()
  return Date.now() - (data?.location_delay_minutes ?? 0) * 60_000
}

/** Ganze Reise – oder mit onlyPost genau einen Beitrag (Beitrags-Link, ohne Route und Rest der Reise). */
const feed = async (link: Link, device: unknown, onlyPost?: string) => {
  const follower = await findFollower(link, device)
  const cutoff = await locationCutoff(link.trip_id)
  const [{ data: trip }, { data: posts, error }, { data: route }] = await Promise.all([
    supabase.from('trips').select('title, description, starts_on').eq('id', link.trip_id).single(),
    supabase
      .from('posts')
      .select(
        `id, kind, title, published_at, story_expires_at, replies_enabled,
         author:profiles(display_name, avatar_path),
         checkin:checkins(id, place_name),
         post_blocks!post_blocks_post_id_fkey(position, kind, text_content, url, media(storage_path, variants)),
         reactions(emoji, follower_id),
         replies(id, body, visibility, hidden_at, created_at, follower_id, author_profile_id, follower:followers(display_name))`,
      )
      .eq('trip_id', link.trip_id)
      .eq('visibility', 'followers')
      .not('published_at', 'is', null)
      .match(onlyPost ? { id: onlyPost } : {})
      .order('published_at', { ascending: false })
      .limit(100),
    onlyPost ? Promise.resolve({ data: [] }) : supabase.rpc('trip_checkins', { p_trip_id: link.trip_id }),
  ])
  if (error) throw new HttpError(500, error.message)

  // Innerhalb der Standort-Verzögerung: Routenbilder weglassen; Beiträge, die nur aus dem Routenbild bestehen, ganz
  // deno-lint-ignore no-explicit-any
  const isRoute = (b: any) => !!b.media?.variants?.route
  // deno-lint-ignore no-explicit-any
  const rows = ((posts ?? []) as any[])
    .map((p) => (Date.parse(p.published_at) <= cutoff ? p : { ...p, post_blocks: p.post_blocks.filter((b: unknown) => !isRoute(b)) }))
    .filter((p) => p.post_blocks.length > 0 || p.title)
  const paths = rows.flatMap((p) =>
    p.post_blocks
      .flatMap((b: { media: { storage_path: string; variants: { thumb?: string; feed?: string; poster?: string } | null } | null }) => [
        b.media?.storage_path,
        b.media?.variants?.thumb,
        b.media?.variants?.feed,
        b.media?.variants?.poster,
      ])
      .filter(Boolean),
  )
  const urls = new Map<string, string>()
  if (paths.length) {
    const { data: signed } = await supabase.storage.from('media').createSignedUrls(paths, 3600)
    signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl))
  }
  // Profilfotos der Personen, die geschrieben haben (privater Bucket «avatars»)
  const avatarPaths = [...new Set(rows.map((p) => p.author?.avatar_path).filter(Boolean))] as string[]
  const avatars = new Map<string, string>()
  if (avatarPaths.length) {
    const { data: signed } = await supabase.storage.from('avatars').createSignedUrls(avatarPaths, 3600)
    signed?.forEach((s) => s.path && s.signedUrl && avatars.set(s.path, s.signedUrl))
  }
  const me = follower?.id ?? null

  const out = rows.map((p) => {
    const reactions: Record<string, number> = {}
    p.reactions.forEach((r: { emoji: string }) => (reactions[r.emoji] = (reactions[r.emoji] ?? 0) + 1))
    return {
      id: p.id,
      kind: p.kind,
      title: p.title,
      published_at: p.published_at,
      story_expires_at: p.story_expires_at,
      // Ortsname erst nach Ablauf der Verzögerung
      place_name: Date.parse(p.published_at) <= cutoff ? (p.checkin?.place_name ?? null) : null,
      // Verknüpfung zum Routenpunkt (Karte) ebenfalls erst nach der Verzögerung
      checkin_id: Date.parse(p.published_at) <= cutoff ? (p.checkin?.id ?? null) : null,
      replies_enabled: p.replies_enabled,
      // wer geschrieben hat: Name und Profilfoto (Vorname reicht, keine E-Mail)
      author_name: p.author?.display_name ?? null,
      author_avatar: p.author?.avatar_path ? (avatars.get(p.author.avatar_path) ?? null) : null,
      blocks: [...p.post_blocks]
        .sort((a, b) => a.position - b.position)
        .map((b) => ({
          position: b.position,
          kind: b.kind,
          text: b.text_content,
          url: b.url,
          mediaUrl: b.media ? (urls.get(b.media.storage_path) ?? null) : null,
          thumbUrl: b.media ? (urls.get(b.media.variants?.thumb ?? '') ?? urls.get(b.media.storage_path) ?? null) : null,
          // Foto in Feed-Grösse, Standbild und Format eines Videos – damit die Ansicht wenig Daten lädt
          viewUrl: urls.get(b.media?.variants?.feed ?? '') ?? null,
          posterUrl: urls.get(b.media?.variants?.poster ?? '') ?? null,
          ratio: b.media?.variants?.w && b.media?.variants?.h ? b.media.variants.w / b.media.variants.h : null,
          route: !!b.media?.variants?.route,
        })),
      reactions,
      my_reactions: me ? p.reactions.filter((r: { follower_id: string }) => r.follower_id === me).map((r: { emoji: string }) => r.emoji) : [],
      // öffentliche Antworten + eigene private Antworten
      replies: p.replies
        .filter((r: { hidden_at: string | null; visibility: string; follower_id: string | null }) =>
          !r.hidden_at && (r.visibility === 'public' || (me && r.follower_id === me)))
        .sort((a: { created_at: string }, b: { created_at: string }) => a.created_at.localeCompare(b.created_at))
        .map((r: { id: string; body: string; visibility: string; created_at: string; author_profile_id: string | null; follower: { display_name: string } | null }) => ({
          id: r.id,
          body: r.body,
          author: r.follower?.display_name ?? 'Reisende',
          from_traveler: !!r.author_profile_id,
          is_private: r.visibility === 'private',
          created_at: r.created_at,
        })),
    }
  })

  let subscription = null
  if (follower) {
    const { data } = await supabase
      .from('follower_subscriptions')
      .select('frequency, status')
      .eq('follower_id', follower.id)
      .eq('trip_id', link.trip_id)
      .eq('channel', 'email')
      .maybeSingle()
    subscription = data ? { ...data, email: follower.email } : null
  }

  return {
    trip,
    follower: follower ? { display_name: follower.display_name } : null,
    subscription,
    posts: out,
    route: ((route ?? []) as { recorded_at: string }[]).filter((r) => Date.parse(r.recorded_at) <= cutoff),
  }
}

/** Galerie-Link: alle Fotos und Videos mit Ansichts- und Download-URL. */
const gallery = async (link: Link) => {
  const cutoff = await locationCutoff(link.trip_id)
  const [{ data: trip }, { data: media }, { data: route }] = await Promise.all([
    supabase.from('trips').select('title').eq('id', link.trip_id).single(),
    supabase
      .from('media')
      .select('id, kind, storage_path, taken_at, taken_place, created_at, variants')
      .eq('trip_id', link.trip_id)
      .in('kind', ['photo', 'video'])
      .order('taken_at', { ascending: false }),
    supabase.rpc('trip_checkins', { p_trip_id: link.trip_id }),
  ])
  // Routenbilder gehören nicht in die Fotogalerie
  const rows = (media ?? []).filter((m) => !(m.variants as { route?: boolean } | null)?.route)
  const paths = rows.map((m) => m.storage_path)
  const thumbOf = (m: { variants: unknown }) => (m.variants as { thumb?: string } | null)?.thumb
  const posterOf = (m: { variants: unknown }) => (m.variants as { poster?: string } | null)?.poster
  const thumbs = rows.flatMap((m) => [thumbOf(m), posterOf(m)]).filter(Boolean) as string[]
  // nur Ansicht, keine Download-Links für die Community
  const [view, thumbView] = paths.length
    ? await Promise.all([
        supabase.storage.from('media').createSignedUrls(paths, 3600),
        thumbs.length ? supabase.storage.from('media').createSignedUrls(thumbs, 3600) : Promise.resolve({ data: [] }),
      ])
    : [{ data: [] }, { data: [] }]
  const urlOf = (list: { path: string | null; signedUrl: string | null }[] | null, p: string) =>
    list?.find((s) => s.path === p)?.signedUrl ?? ''
  return {
    trip,
    items: rows
      .map((m) => ({
        id: m.id,
        kind: m.kind,
        url: urlOf(view.data, m.storage_path),
        thumb_url: thumbOf(m) ? urlOf(thumbView.data, thumbOf(m)!) : undefined,
        poster_url: posterOf(m) ? urlOf(thumbView.data, posterOf(m)!) : undefined,
        taken_at: m.taken_at ?? m.created_at,
        // Fotoort gilt wie ein Standort: erst nach der Verzögerung sichtbar
        place: Date.parse(m.taken_at ?? m.created_at) <= cutoff ? m.taken_place : null,
      }))
      .filter((i) => i.url),
    points: ((route ?? []) as { place_name: string | null; recorded_at: string }[])
      .filter((r) => Date.parse(r.recorded_at) <= cutoff)
      .map((r) => ({ place_name: r.place_name, recorded_at: r.recorded_at })),
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Nur POST' }, 405)

  try {
    const body = await req.json()
    // Beitrags-Link: genau ein Beitrag, keine Route, keine Fotos der Reise
    if (body.action === 'post') {
      const link = await getLink(body.token, 'post')
      const data = await feed(link, body.device, link.post_id!)
      if (!data.posts.length) throw new HttpError(404, 'Dieser Beitrag ist nicht mehr verfügbar.')
      return json({ trip: { title: data.trip?.title ?? '' }, post: data.posts[0] })
    }
    // Fotos gehören zum Reise-Link; alte separate Galerie-Links funktionieren weiter
    if (body.action === 'gallery')
      return json(await gallery(await getLink(body.token).catch(() => getLink(body.token, 'gallery'))))
    const link = await getLink(body.token)

    switch (body.action) {
      case 'feed':
        return json(await feed(link, body.device))

      case 'join': {
        const name = String(body.name ?? '').trim().slice(0, 40)
        if (!name || typeof body.device !== 'string' || body.device.length < 20) throw new HttpError(400, 'Name fehlt.')
        const hash = await sha256(`${link.id}:${body.device}`)
        const { error } = await supabase
          .from('followers')
          .upsert({ share_link_id: link.id, display_name: name, device_token_hash: hash }, { onConflict: 'device_token_hash' })
        if (error) throw new HttpError(500, error.message)
        return json({ ok: true })
      }

      case 'react': {
        const f = await requireFollower(link, body.device)
        await requirePost(link, body.post_id)
        if (!EMOJIS.includes(body.emoji)) throw new HttpError(400, 'Unbekanntes Emoji.')
        const { data: existing } = await supabase
          .from('reactions')
          .select('id')
          .eq('post_id', body.post_id)
          .eq('follower_id', f.id)
          .eq('emoji', body.emoji)
          .maybeSingle()
        if (existing) await supabase.from('reactions').delete().eq('id', existing.id)
        else await supabase.from('reactions').insert({ post_id: body.post_id, follower_id: f.id, emoji: body.emoji })
        return json({ ok: true })
      }

      case 'reply': {
        const f = await requireFollower(link, body.device)
        const post = await requirePost(link, body.post_id)
        if (!post.replies_enabled) throw new HttpError(403, 'Antworten sind hier ausgeschaltet.')
        const text = String(body.body ?? '').trim()
        if (!text || text.length > 500) throw new HttpError(400, 'Antwort muss 1–500 Zeichen lang sein.')
        const { error } = await supabase.from('replies').insert({
          post_id: body.post_id,
          follower_id: f.id,
          body: text,
          visibility: body.private ? 'private' : 'public',
        })
        if (error) throw new HttpError(500, error.message)
        return json({ ok: true })
      }

      case 'subscribe': {
        const f = await requireFollower(link, body.device)
        const email = String(body.email ?? '').trim().toLowerCase()
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'E-Mail-Adresse ungültig.')
        if (!FREQUENCIES.includes(body.frequency)) throw new HttpError(400, 'Frequenz ungültig.')
        await supabase.from('followers').update({ email }).eq('id', f.id)
        const { error } = await supabase.from('follower_subscriptions').upsert(
          { follower_id: f.id, trip_id: link.trip_id, channel: 'email', frequency: body.frequency, status: 'pending' },
          { onConflict: 'follower_id,trip_id,channel' },
        )
        if (error) throw new HttpError(500, error.message)
        // Double-Opt-in-Mail folgt, sobald ein Mailversand (z.B. Resend) eingerichtet ist.
        return json({ ok: true, status: 'pending' })
      }

      // Newsletter-Wunsch vormerken (Konto folgt per Anmeldelink); eingelöst wird er von claim_subscriptions()
      case 'subscribe_intent': {
        const email = String(body.email ?? '').trim().toLowerCase()
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'E-Mail-Adresse ungültig.')
        const frequency = body.frequency === 'daily' ? 'daily' : 'weekly'
        // nicht eingelöste Wünsche nach 14 Tagen entfernen
        await supabase.from('subscription_intents').delete().lt('created_at', new Date(Date.now() - 14 * 864e5).toISOString())
        const { error } = await supabase.from('subscription_intents').upsert(
          { email, trip_id: link.trip_id, share_link_id: link.id, frequency, created_at: new Date().toISOString() },
          { onConflict: 'email,trip_id' },
        )
        if (error) throw new HttpError(500, error.message)
        return json({ ok: true })
      }

      case 'unsubscribe': {
        const f = await requireFollower(link, body.device)
        await supabase
          .from('follower_subscriptions')
          .update({ status: 'unsubscribed' })
          .eq('follower_id', f.id)
          .eq('trip_id', link.trip_id)
        return json({ ok: true })
      }

      default:
        throw new HttpError(400, 'Unbekannte Aktion.')
    }
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status)
    console.error(e)
    return json({ error: 'Interner Fehler' }, 500)
  }
})
