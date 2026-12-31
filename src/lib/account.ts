import { deleteDraft, listDrafts } from './localDrafts'
import { clearMediaCache } from './mediaCache'
import { isOnline } from './offline'
import { forgetQueued } from './outbox'
import { supabase } from './supabase'

/** Was beim Löschen des Kontos mit einer Reise passiert (RPC `account_deletion_preview`). */
export interface TripFate {
  trip_id: string
  title: string
  /** gelöscht, an Mitreisende übergeben, oder die Reise einer anderen Person verlassen */
  outcome: 'deleted' | 'handed_over' | 'left'
  successor_name: string | null
  own_posts: number
}

export const loadDeletionPreview = async (): Promise<TripFate[]> => {
  if (!isOnline()) throw new Error('Dafür braucht es eine Verbindung zum Internet.')
  const { data, error } = await supabase.rpc('account_deletion_preview')
  if (error) throw new Error(error.message)
  return (data ?? []) as TripFate[]
}

/** Alles entfernen, was zu diesem Konto auf dem Gerät liegt (ausser der Anmeldung selbst). */
const wipeDevice = async (userId: string, tripIds: string[]) => {
  const queued = await forgetQueued(userId).catch(() => [])
  for (const id of new Set([...tripIds, ...queued])) for (const d of await listDrafts(id).catch(() => [])) await deleteDraft(d.id).catch(() => undefined)
  await clearMediaCache().catch(() => undefined)
  if ('caches' in window) await caches.delete('wayfolio-media-v2').catch(() => undefined)
  try {
    for (const k of Object.keys(localStorage))
      if (k.startsWith('wayfolio-cache:') || k === 'wayfolio-current-trip' || k === `lf-ai-enabled:${userId}`) localStorage.removeItem(k)
  } catch {
    /* privater Modus */
  }
}

/** Konto endgültig löschen (Edge Function `delete-account`), danach die Kopien auf dem Gerät. */
export const deleteAccount = async (userId: string, trips: TripFate[], keepPosts: boolean) => {
  const { error } = await supabase.functions.invoke('delete-account', { body: { confirm: true, keepPosts } })
  if (error) {
    const ctx = (error as { context?: Response }).context
    const body = ctx instanceof Response ? await ctx.json().catch(() => null) : null
    throw new Error(body?.error ?? 'Das Konto konnte nicht gelöscht werden. Prüfe die Verbindung und versuche es nochmals.')
  }
  await wipeDevice(userId, trips.map((t) => t.trip_id))
}
