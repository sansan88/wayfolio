import {
  IonIcon,
  IonItem,
  IonItemGroup,
  IonLabel,
  IonList,
  IonListHeader,
  IonProgressBar,
  IonThumbnail,
  useIonActionSheet,
  useIonAlert,
  useIonToast,
} from '@ionic/react'
import { alertCircleOutline, cloudUploadOutline, documentTextOutline } from 'ionicons/icons'
import { useEffect, useState } from 'react'

import { formatWhen } from '../lib/datetime'
import { saveDraft, type LocalDraft } from '../lib/localDrafts'
import { useOnline } from '../lib/offline'
import { discardQueued, flushOutbox, queuedFiles, queuedThumb, useOutbox, type QueuedPost } from '../lib/outbox'

const Thumb = ({ item }: { item: QueuedPost }) => {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let created: string | null = null
    let alive = true
    void queuedThumb(item).then((b) => {
      if (!b || !alive) return
      created = URL.createObjectURL(b)
      setUrl(created)
    })
    return () => {
      alive = false
      if (created) URL.revokeObjectURL(created)
    }
    // der Inhalt eines wartenden Beitrags ändert sich nicht mehr, nur sein Stand
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id])
  return url ? (
    <IonThumbnail slot="start" className="queued__thumb">
      <img src={url} alt="" />
    </IonThumbnail>
  ) : (
    <IonIcon slot="start" icon={documentTextOutline} color="primary" aria-hidden="true" />
  )
}

const label = (p: QueuedPost) => p.title || p.text.split('\n')[0].slice(0, 60) || p.place?.name || 'Beitrag ohne Text'

interface Props {
  tripId: string | undefined
  userId: string
  /** als Entwurf weiter bearbeiten */
  onEdit: (draft: LocalDraft) => void
}

/** Beiträge, die auf dem Gerät liegen und noch hochgeladen werden – zuoberst im Feed. */
const QueuedPosts = ({ tripId, userId, onEdit }: Props) => {
  const { items, activeId, progress } = useOutbox()
  const online = useOnline()
  const [presentSheet] = useIonActionSheet()
  const [presentAlert] = useIonAlert()
  const [presentToast] = useIonToast()
  const posts = items.filter((i): i is QueuedPost => i.op === 'post' && i.tripId === tripId && i.userId === userId)
  if (!posts.length) return null

  const fail = (e: unknown) => void presentToast({ message: (e as Error).message, duration: 4000, position: 'top', color: 'danger' })

  const edit = async (p: QueuedPost) => {
    try {
      const files = await queuedFiles(p)
      const place = p.position && p.place ? { position: p.position, place: p.place } : null
      const draft = await saveDraft(
        {
          id: crypto.randomUUID(),
          tripId: p.tripId,
          title: p.title,
          text: p.text,
          links: p.links,
          at: p.at,
          location: p.manualPlace ? place : null,
          autoLocation: p.manualPlace ? null : place,
          recap: p.recap,
        },
        files,
      )
      await discardQueued(p)
      onEdit({ ...draft, files: files.map((f) => ({ name: f.name, type: f.type, lastModified: f.lastModified, blob: f })) })
    } catch (e) {
      fail(e)
    }
  }

  const openMenu = (p: QueuedPost) => {
    if (p.id === activeId) return
    void presentSheet({
      header: label(p),
      subHeader: p.error ?? (online ? 'Wird gleich hochgeladen.' : 'Wird hochgeladen, sobald du wieder Netz hast.'),
      buttons: [
        ...(online ? [{ text: 'Jetzt hochladen', handler: () => void flushOutbox() }] : []),
        { text: 'Weiter bearbeiten', handler: () => void edit(p) },
        {
          text: 'Löschen',
          role: 'destructive',
          handler: () =>
            void presentAlert({
              header: 'Beitrag löschen?',
              message: 'Er wurde noch nicht hochgeladen und wird mit allen Fotos von diesem Gerät gelöscht.',
              buttons: [
                { text: 'Abbrechen', role: 'cancel' },
                { text: 'Löschen', role: 'destructive', handler: () => void discardQueued(p).catch(fail) },
              ],
            }),
        },
        { text: 'Abbrechen', role: 'cancel' },
      ],
    })
  }

  return (
    <IonList inset className="feed__queued">
      <IonListHeader>
        <IonLabel>{posts.every((p) => p.error) ? 'Nicht hochgeladen' : online ? 'Wird hochgeladen' : 'Wartet auf Netz'}</IonLabel>
      </IonListHeader>
      <IonItemGroup>
        {posts.map((p) => {
          const active = p.id === activeId
          return (
            <IonItem key={p.id} button={!active} detail={false} onClick={() => openMenu(p)}>
              <Thumb item={p} />
              <IonLabel className="ion-text-wrap">
                <h3>{label(p)}</h3>
                {active ? (
                  <p>
                    {progress?.label ?? 'Wird vorbereitet'}
                    {progress?.detail && ` · ${progress.detail}`}
                  </p>
                ) : p.error ? (
                  <p className="queued__error">{p.error}</p>
                ) : (
                  <p>
                    {[formatWhen(new Date(p.at)), p.files.length ? `${p.files.length} ${p.files.length === 1 ? 'Datei' : 'Dateien'}` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                {active && (
                  <IonProgressBar
                    type={progress?.fraction == null ? 'indeterminate' : 'determinate'}
                    value={progress?.fraction ?? 0}
                    aria-label="Fortschritt"
                  />
                )}
              </IonLabel>
              {!active && (
                <IonIcon
                  slot="end"
                  icon={p.error ? alertCircleOutline : cloudUploadOutline}
                  color={p.error ? 'danger' : 'medium'}
                  aria-hidden="true"
                />
              )}
            </IonItem>
          )
        })}
      </IonItemGroup>
    </IonList>
  )
}

export default QueuedPosts
