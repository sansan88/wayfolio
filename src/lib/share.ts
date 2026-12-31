import { canShare, openShareSheet } from './shareSheet'
import type { FeedPost } from './updates'
import { getOrCreatePostLink, getOrCreateShareLink } from './updates'

/**
 * Text für WhatsApp & Co.: Einleitung, Ort bzw. Titel, Anfang des Textes und der Link direkt zum Beitrag (ohne Foto).
 * Beiträge mit einem Ort von heute beginnen mit «Wir sind heute hier.», sonst mit «Wir haben ein Update für euch».
 */
const shareText = (post: FeedPost, url: string) => {
  const place = post.place_name?.split(',').map((x) => x.trim())
  // «Wir sind heute hier.» nur für einen Ort von heute, sonst ein allgemeines Update
  const today = new Date(post.published_at).toDateString() === new Date().toDateString()
  const intro = place && today ? 'Wir sind heute hier.' : 'Wir haben ein Update für euch'
  const ownTitle = post.title && post.title !== post.place_name && post.title !== place?.[0] ? post.title : null
  const headline = [ownTitle ? `✍️ ${ownTitle}` : '', place ? `📍 ${place.join(', ')}` : ''].filter(Boolean).join('\n')
  const body = post.blocks.find((b) => b.kind === 'text' && b.text)?.text?.trim()
  const teaser = body ? (body.length > 180 ? `${body.slice(0, 177).trimEnd()} …` : body) : ''
  return [intro, headline, teaser, url].filter(Boolean).join('\n\n')
}

/**
 * Beitrag über das Teilen-Menü des Geräts (Web Share API) teilen – z.B. in die WhatsApp-Community.
 * Ergebnis: 'shared' | 'copied' (kein Teilen-Menü: Text in die Zwischenablage) | 'cancelled'
 */
export const sharePost = async (
  post: FeedPost,
  tripId: string,
  scope: 'post' | 'trip' = 'trip',
): Promise<'shared' | 'copied' | 'cancelled'> => {
  // «post»: eigener Secret Link nur für diesen Beitrag; «trip»: Reise-Link, springt zum Beitrag
  const url = scope === 'post' ? await getOrCreatePostLink(post, tripId) : `${await getOrCreateShareLink(tripId)}#p-${post.id}`
  const text = shareText(post, url)
  if (canShare()) {
    try {
      // Nur Text mit Link, kein Foto: Mit einer Datei übernehmen viele Ziele auf dem iPhone (z. B. «Kopieren»)
      // nur das Bild, und der Link geht verloren. Ein Bild gibt es separat über «Bild für Instagram».
      // Leerer Titel: iOS stellt sonst den Seitentitel voran.
      return (await openShareSheet({ title: '', text })) ? 'shared' : 'cancelled'
    } catch {
      /* dann eben die Zwischenablage */
    }
  }
  await navigator.clipboard?.writeText(text)
  return 'copied'
}
