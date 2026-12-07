import { appUrl } from './auth'
import { supabase } from './supabase'

export interface Member {
  profile_id: string
  role: 'owner' | 'coauthor'
  display_name: string | null
}

export const inviteUrl = (token: string) => `${appUrl()}einladung/${token}`

/** Mitreisende einer Reise mit Namen. */
export const loadMembers = async (tripId: string): Promise<Member[]> => {
  const { data, error } = await supabase.from('trip_members').select('profile_id, role').eq('trip_id', tripId)
  if (error) throw new Error(error.message)
  const ids = (data ?? []).map((m) => m.profile_id)
  const { data: profiles } = await supabase.from('profiles').select('id, display_name').in('id', ids)
  return (data ?? []).map((m) => ({
    profile_id: m.profile_id,
    role: m.role as Member['role'],
    display_name: profiles?.find((p) => p.id === m.profile_id)?.display_name ?? null,
  }))
}

/** Erzeugt einen Einladungslink (7 Tage gültig, einmal verwendbar). */
export const createInvite = async (tripId: string, userId: string): Promise<string> => {
  const { data, error } = await supabase
    .from('trip_invites')
    .insert({ trip_id: tripId, created_by: userId })
    .select('token')
    .single()
  if (error) throw new Error(error.message)
  return inviteUrl(data.token)
}

export const acceptInvite = async (token: string): Promise<string> => {
  const { data, error } = await supabase.rpc('accept_trip_invite', { p_token: token })
  if (error) throw new Error(error.message)
  return data as string
}

export const removeMember = async (tripId: string, profileId: string) => {
  const { error } = await supabase.from('trip_members').delete().eq('trip_id', tripId).eq('profile_id', profileId)
  if (error) throw new Error(error.message)
}

export const loadOwnName = async (userId: string) => {
  const { data } = await supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle()
  return data?.display_name ?? ''
}

export const saveOwnName = async (userId: string, name: string) => {
  const { error } = await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', userId)
  if (error) throw new Error(error.message)
}

// ---------------------------------------------------------------------------
// Profilfoto (privater Bucket «avatars», Ordner = eigene Profil-ID)
// ---------------------------------------------------------------------------

const AVATAR_BUCKET = 'avatars'
const AVATAR_EDGE = 256

/** Signierte URLs für Profilfotos (Pfad → URL); fehlende oder nicht lesbare werden ausgelassen. */
export const signAvatars = async (paths: (string | null | undefined)[]): Promise<Map<string, string>> => {
  const unique = [...new Set(paths.filter(Boolean) as string[])]
  const out = new Map<string, string>()
  if (!unique.length) return out
  const { data } = await supabase.storage.from(AVATAR_BUCKET).createSignedUrls(unique, 3600)
  data?.forEach((s) => s.path && s.signedUrl && out.set(s.path, s.signedUrl))
  return out
}

/** Eigenes Profilfoto als signierte URL (oder null). */
export const loadOwnAvatar = async (userId: string): Promise<string | null> => {
  const { data } = await supabase.from('profiles').select('avatar_path').eq('id', userId).maybeSingle()
  if (!data?.avatar_path) return null
  return (await signAvatars([data.avatar_path])).get(data.avatar_path) ?? null
}

/** Bild mittig quadratisch zuschneiden und auf 256 px verkleinern (JPEG, ohne EXIF). */
const squareAvatar = async (file: Blob): Promise<Blob> => {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = AVATAR_EDGE
  canvas.height = AVATAR_EDGE
  canvas
    .getContext('2d')!
    .drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, AVATAR_EDGE, AVATAR_EDGE)
  bitmap.close()
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Bild konnte nicht verarbeitet werden.'))), 'image/jpeg', 0.85),
  ).finally(() => {
    canvas.width = 0
    canvas.height = 0
  })
}

/** Neues Profilfoto hochladen, im Profil eintragen und das alte löschen. Liefert die signierte URL. */
export const saveOwnAvatar = async (userId: string, file: Blob): Promise<string> => {
  const blob = await squareAvatar(file)
  const path = `${userId}/${crypto.randomUUID()}.jpg`
  const up = await supabase.storage.from(AVATAR_BUCKET).upload(path, blob, { contentType: 'image/jpeg' })
  if (up.error) throw new Error(`Profilfoto konnte nicht hochgeladen werden: ${up.error.message}`)
  const { data: before } = await supabase.from('profiles').select('avatar_path').eq('id', userId).maybeSingle()
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId)
  if (error) {
    await supabase.storage.from(AVATAR_BUCKET).remove([path])
    throw new Error(error.message)
  }
  if (before?.avatar_path) await supabase.storage.from(AVATAR_BUCKET).remove([before.avatar_path])
  return (await signAvatars([path])).get(path) ?? URL.createObjectURL(blob)
}

/** Profilfoto entfernen (Datei und Eintrag). */
export const removeOwnAvatar = async (userId: string) => {
  const { data: before } = await supabase.from('profiles').select('avatar_path').eq('id', userId).maybeSingle()
  const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', userId)
  if (error) throw new Error(error.message)
  if (before?.avatar_path) await supabase.storage.from(AVATAR_BUCKET).remove([before.avatar_path])
}

/** Token aus einem Pfad wie /wayfolio/einladung/<token> */
export const inviteTokenFromPath = (pathname: string) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const m = pathname.slice(base.length).match(/^\/einladung\/([a-f0-9]{32,})\/?$/)
  return m?.[1] ?? null
}
