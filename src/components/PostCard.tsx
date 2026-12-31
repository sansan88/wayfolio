import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonFabButton,
  IonIcon,
} from '@ionic/react'
import { chevronBack, chevronForward, ellipsisHorizontal, location, openOutline, shareOutline } from 'ionicons/icons'
import { useRef, useState } from 'react'

import { describeLink } from '../lib/links'
import type { FeedPost } from '../lib/updates'
import { queueFeedVariant, savePosterOnce } from '../lib/mediaVariants'
import CachedImg from './CachedImg'
import './PostCard.css'

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleString('de-CH', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

interface Props {
  post: FeedPost
  /** Ansicht (Reisende oder Follower); beide zeigen inzwischen, wer geschrieben hat */
  mode: 'owner' | 'follower'
  onReact?: (postId: string, emoji: string) => void
  onReply?: (postId: string, body: string, isPrivate: boolean) => Promise<void>
  onHideReply?: (replyId: string) => void
  /** Menü «Bearbeiten / Löschen» (nur Reisende) */
  onMenu?: (post: FeedPost) => void
  /** Teilen: Link für WhatsApp & Co. oder Bild für Instagram (nur Reisende) */
  onShare?: (post: FeedPost) => void
  /** Reisetag für die Kopfzeile */
  day?: number | null
  /** Tipp auf den Ort: zur Karte an diesen Punkt */
  onPlace?: (post: FeedPost) => void
}

/**
 * Video mit Hinweis, falls das Gerät das Format nicht abspielen kann (iPhone-Videos sind oft HEVC,
 * das viele Android- und Windows-Browser nicht kennen) – statt einer stummen schwarzen Fläche.
 */
/**
 * Video: geladen wird erst beim Abspielen (`preload="none"`) – vorher zeigt die Karte nur das Standbild.
 * Ein Video ohne Standbild bekommt bei Reisenden eines, sobald es zum ersten Mal läuft.
 */
const VideoBlock = ({ block }: { block: FeedPost['blocks'][number] }) => {
  const [failed, setFailed] = useState(false)
  const src = block.mediaUrl!
  const capture = !!block.mediaId && !block.posterUrl
  if (failed)
    return (
      <p className="post__video-error">
        Dieses Video lässt sich auf diesem Gerät nicht abspielen – vermutlich das iPhone-Format HEVC. Auf iPhone, iPad
        und Mac klappt es.
      </p>
    )
  return (
    <video
      className="post__media post__video"
      src={src}
      poster={block.posterUrl ?? undefined}
      style={{ aspectRatio: String(block.ratio ?? 16 / 9) }}
      // Leinwand fürs Standbild braucht CORS; sonst unverändert laden
      crossOrigin={capture ? 'anonymous' : undefined}
      onTimeUpdate={capture ? (e) => e.currentTarget.currentTime > 0.3 && void savePosterOnce(block.mediaId!, e.currentTarget) : undefined}
      controls
      controlsList="nodownload"
      disablePictureInPicture
      playsInline
      preload="none"
      onError={(e) => {
        // nur echte Format-/Dekodierfehler, nicht abgebrochene Ladevorgänge
        const code = e.currentTarget.error?.code
        if (code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED || code === MediaError.MEDIA_ERR_DECODE) setFailed(true)
      }}
    />
  )
}

/** Ein Beitrag im Feed – für Reisende und Follower. */
export const MediaBlocks = ({ post, route = false, other = false }: { post: FeedPost; route?: boolean; other?: boolean }) => (
  <>
    {post.blocks
      .filter((b) => (route ? b.route : other ? !b.route && b.kind !== 'photo' : !b.route))
      .map((b) => {
        if (b.kind === 'photo' && b.mediaUrl)
          return <CachedImg key={b.position} className={route ? 'post__media post__route' : 'post__media'} src={b.mediaUrl} alt={route ? 'Routenkarte' : ''} loading="lazy" decoding="async" />
        if (b.kind === 'video' && b.mediaUrl)
          return <VideoBlock key={b.position} block={b} />
        if (b.kind === 'audio' && b.mediaUrl)
          return <audio key={b.position} className="post__audio" src={b.mediaUrl} controls preload="metadata" />
        return null
      })}
  </>
)

/** Fotos zum Durchwischen (wie bei Instagram) mit Zähler. */
/** Rahmen des Karussells: so hoch wie 4:5, so flach wie 16:9 – dazwischen das Format des ersten Fotos. */
const FRAME_MIN = 4 / 5
const FRAME_MAX = 16 / 9

/**
 * Fotos zum Durchwischen. Der Rahmen nimmt das Seitenverhältnis des ersten Fotos an (wie bei Instagram).
 * Passt ein Foto ungefähr dazu, füllt es den Rahmen; weicht es stärker ab (z. B. Querformat in einem
 * Hochformat-Karussell), wird es vollständig gezeigt – Querformate also immer in der ganzen Breite.
 */
/**
 * Bekannte Seitenverhältnisse (Breite/Höhe) je Foto, über das Ab- und Aufbauen der Karten hinweg (Windowed):
 * So hat eine wieder aufgebaute Karte sofort ihre richtige Höhe und der Feed springt nicht.
 * Schlüssel ist der Pfad ohne das wechselnde Token der signierten URL.
 */
const knownRatios = new Map<string, number>()
const ratioKey = (url: string) => {
  try {
    return new URL(url, window.location.href).pathname
  } catch {
    return url
  }
}

export const PhotoCarousel = ({ photos }: { photos: FeedPost['blocks'] }) => {
  const [index, setIndex] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  /** zu einer Folie blättern (Pfeile, Punkte, Tastatur – für Maus und Tastatur am Desktop) */
  const go = (i: number) => {
    const el = track.current
    if (!el) return
    const to = Math.max(0, Math.min(photos.length - 1, i))
    el.scrollTo({ left: to * el.clientWidth, behavior: 'smooth' })
  }
  // Seitenverhältnis (Breite/Höhe) je Foto, sobald es geladen ist
  const [ratios, setRatios] = useState<Record<number, number>>(() => {
    const known: Record<number, number> = {}
    for (const p of photos) {
      const r = p.mediaUrl ? knownRatios.get(ratioKey(p.mediaUrl)) : undefined
      if (r) known[p.position] = r
    }
    return known
  })
  const remember = (p: FeedPost['blocks'][number], img: HTMLImageElement) => {
    const { naturalWidth: w, naturalHeight: h } = img
    if (!w || !h) return
    if (p.mediaUrl) knownRatios.set(ratioKey(p.mediaUrl), w / h)
    // älteres Foto ohne Feed-Grösse: bei Reisenden nebenbei nachrüsten
    if (p.mediaId && !p.viewUrl && p.mediaUrl && !p.route) queueFeedVariant(p.mediaId, p.mediaUrl)
    setRatios((cur) => (cur[p.position] ? cur : { ...cur, [p.position]: w / h }))
  }
  const first = ratios[photos[0]?.position]
  const frame = first ? Math.min(Math.max(first, FRAME_MIN), FRAME_MAX) : 1
  const fit = (position: number) => {
    const r = ratios[position]
    // bis 10 % Abweichung leicht zuschneiden, sonst ganz zeigen
    return r && Math.abs(r / frame - 1) > 0.1 ? 'contain' : 'cover'
  }
  if (photos.length === 1)
    return (
      <CachedImg
        className="post__media post__photo"
        src={photos[0].viewUrl ?? photos[0].mediaUrl!}
        alt=""
        loading="lazy"
        decoding="async"
        // bekanntes Format gleich reservieren, damit beim Laden nichts springt
        style={ratios[photos[0].position] ? { aspectRatio: String(ratios[photos[0].position]) } : undefined}
        onLoad={(e) => remember(photos[0], e.currentTarget)}
      />
    )
  return (
    <div className="carousel">
      <div
        ref={track}
        className="carousel__track"
        tabIndex={0}
        aria-label={`Fotos, ${index + 1} von ${photos.length}`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            go(index + 1)
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault()
            go(index - 1)
          }
        }}
        onScroll={(e) => {
          const el = e.currentTarget
          setIndex(Math.round(el.scrollLeft / el.clientWidth))
        }}
      >
        {photos.map((p, i) => (
          // Rahmen mit festem Seitenverhältnis; das Foto liegt darin – nie gestreckt (auch in Safari).
          // Nur die aktuelle Folie und ihre Nachbarn tragen ein Bild: ein Beitrag mit 7 Fotos hält so 2–3 statt 7
          // grosse Bilder im Speicher.
          <div key={p.position} className="carousel__slide" style={{ aspectRatio: String(frame) }}>
            {Math.abs(i - index) <= 1 && (
            <CachedImg
              src={p.viewUrl ?? p.mediaUrl!}
              alt=""
              // nicht «lazy»: es sind ohnehin nur 2–3 Bilder im DOM, und Firefox lädt lazy-Bilder in
              // seitlich scrollenden Bereichen teils gar nicht (leere Folie)
              decoding="async"
              className={`carousel__img--${fit(p.position)}`}
              onLoad={(e) => remember(p, e.currentTarget)}
            />
            )}
          </div>
        ))}
      </div>
      <span className="carousel__count">
        {index + 1}/{photos.length}
      </span>
      {index > 0 && (
        <button type="button" className="carousel__arrow carousel__arrow--prev" aria-label="Vorheriges Foto" onClick={() => go(index - 1)}>
          <IonIcon icon={chevronBack} aria-hidden="true" />
        </button>
      )}
      {index < photos.length - 1 && (
        <button type="button" className="carousel__arrow carousel__arrow--next" aria-label="Nächstes Foto" onClick={() => go(index + 1)}>
          <IonIcon icon={chevronForward} aria-hidden="true" />
        </button>
      )}
      <div className="carousel__dots">
        {photos.map((p, i) => (
          <button
            type="button"
            key={p.position}
            className={i === index ? 'active' : ''}
            aria-label={`Foto ${i + 1}`}
            aria-current={i === index}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </div>
  )
}

/** Reisetag ab Start der Reise (1 = erster Tag). */
export const dayNumber = (iso: string, start: string | null | undefined) => {
  if (!start) return null
  const d = (x: string) => new Date(new Date(x).toLocaleDateString('sv-SE') + 'T00:00').getTime()
  const n = Math.round((d(iso) - d(start)) / 86400000) + 1
  return n >= 1 ? n : null
}

const PostCard = ({ post, onMenu, onShare, day, onPlace }: Props) => {
  const texts = post.blocks.filter((b) => b.kind === 'text' && b.text)
  const links = post.blocks.filter((b) => b.kind === 'link' && b.url)
  // Bilder oben: Fotos, danach das Routenbild (bei Orten ohne Fotos ist es das einzige Bild)
  const media = [
    ...post.blocks.filter((b) => b.kind === 'photo' && b.mediaUrl && !b.route),
    ...post.blocks.filter((b) => b.kind === 'photo' && b.mediaUrl && b.route),
  ]
  const others = post.blocks.some((b) => (b.kind === 'video' || b.kind === 'audio') && b.mediaUrl)
  const placeParts = post.place_name?.split(',').map((x) => x.trim()) ?? []
  // Eigener Titel hat Vorrang; ohne Titel ist der Ort der Titel (darunter das Land), sonst steht der ganze Ort darunter.
  // Ältere Check-ins speicherten den Ortsnamen als Titel – das zählt nicht als eigener Titel.
  const ownTitle = post.title?.trim() && post.title.trim() !== post.place_name?.trim() && post.title.trim() !== placeParts[0] ? post.title.trim() : null
  const title = ownTitle ?? placeParts[0] ?? 'Beitrag'
  const place = post.place_name ? (ownTitle ? placeParts.join(', ') : placeParts.slice(1).join(', ') || null) : null

  return (
    <IonCard className={`post post--${post.kind}${onShare || onMenu ? (media.length > 0 ? ' post--actions-edge' : ' post--actions-top') : ''}`}>
      {/* Ionic-Card-Standard: Medien oben, dann Kopf (Titel + Untertitel), dann Inhalt */}
      {media.length > 0 && (
        <div className="post__media-wrap">
          <PhotoCarousel photos={media} />
          {onShare && (
            // Teilen oben links im Bild
            <IonFabButton size="small" className="post__share" onClick={() => onShare(post)} aria-label="Beitrag teilen">
              <IonIcon icon={shareOutline} />
            </IonFabButton>
          )}
        </div>
      )}

      <IonCardHeader className="post__header">
        {(onShare || onMenu) && (
          // «…» als kleiner FAB-Knopf am unteren Bildrand; ohne Bild oben rechts, dann auch mit Teilen
          <div className={`post__actions${media.length > 0 ? ' post__actions--edge' : ''}`}>
            {onShare && media.length === 0 && (
              <IonFabButton size="small" onClick={() => onShare(post)} aria-label="Beitrag teilen">
                <IonIcon icon={shareOutline} />
              </IonFabButton>
            )}
            {onMenu && (
              <IonFabButton size="small" color="light" onClick={() => onMenu(post)} aria-label="Weitere Aktionen: bearbeiten, Links sperren, löschen">
                <IonIcon icon={ellipsisHorizontal} />
              </IonFabButton>
            )}
          </div>
        )}
        <IonCardTitle>{title}</IonCardTitle>
        {place &&
          (onPlace && post.checkin_id ? (
            <button type="button" className="post__place post__place--link" onClick={() => onPlace(post)} aria-label={`${place} auf der Karte zeigen`}>
              <IonIcon icon={location} aria-hidden="true" /> {place}
            </button>
          ) : (
            <span className="post__place">
              <IonIcon icon={location} aria-hidden="true" /> {place}
            </span>
          ))}
        <div className="post__meta">
          {post.author_name && (
            // wer geschrieben hat: Profilfoto (oder Anfangsbuchstabe) und Name – auch für Follower
            <span className="post__author-chip">
              {post.author_avatar ? (
                <CachedImg className="post__avatar" src={post.author_avatar} alt="" loading="lazy" decoding="async" />
              ) : (
                <span className="post__avatar post__avatar--initial" aria-hidden="true">
                  {post.author_name.trim().charAt(0).toUpperCase()}
                </span>
              )}
              {post.author_name}
            </span>
          )}
          <span>{[day ? `Tag ${day}` : null, formatTime(post.published_at)].filter(Boolean).join(' · ')}</span>
        </div>
      </IonCardHeader>

      {(texts.length > 0 || links.length > 0 || others) && (
        <IonCardContent className="post__body">
          {texts.map((b) => (
            <p key={b.position} className="post__text">
              {b.text}
            </p>
          ))}
          <MediaBlocks post={post} other />
          {links.length > 0 && (
            <div className="post__links">
              {links.map((b) => {
                const d = describeLink(b.url!, b.text)
                return (
                  <a key={b.position} href={b.url!} target="_blank" rel="noopener noreferrer" className="post__link">
                    <span className="post__link-icon">
                      <IonIcon icon={d.icon} aria-hidden="true" />
                    </span>
                    <span className="post__link-text">
                      <strong>{d.label}</strong>
                      {d.service && <span>{d.service}</span>}
                    </span>
                    <IonIcon icon={openOutline} className="post__link-open" aria-hidden="true" />
                  </a>
                )
              })}
            </div>
          )}
        </IonCardContent>
      )}

    </IonCard>
  )
}

export default PostCard
