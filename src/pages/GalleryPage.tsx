import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonIcon,
  IonLoading,
  IonPage,
  IonText,
  useIonAlert,
  useIonToast,
  useIonViewWillEnter,
} from '@ionic/react'
import { addOutline, shareSocialOutline } from 'ionicons/icons'
import { useCallback, useRef, useState } from 'react'

import CamperRefresher from '../components/CamperRefresher'
import GalleryGrid from '../components/GalleryGrid'
import { LargeTitle, PageHeader } from '../components/PageHeader'
import { useAuth } from '../lib/auth'
import {
  deleteMedia,
  loadGallery,
  uploadToGallery,
  type GalleryDay,
  type GalleryItem,
} from '../lib/gallery'
import { isVideo, NO_VIDEO } from '../lib/updates'
import { useTrip } from '../lib/trip'
import { useTripShare } from '../lib/useTripShare'
import { useFreshSignedUrls } from '../lib/freshUrls'

/** Private Fotogalerie der Reise: alle Fotos und Videos nach Tagen. */
const GalleryPage = () => {
  const { session } = useAuth()
  const { trip } = useTrip()
  const [presentToast] = useIonToast()
  const [presentAlert] = useIonAlert()
  const fileInput = useRef<HTMLInputElement>(null)
  const [days, setDays] = useState<GalleryDay[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const toast = (message: string, color: 'success' | 'danger' | 'warning' = 'success') =>
    presentToast({ message, duration: 2500, position: 'top', color })

  const refresh = useCallback(async () => {
    if (!trip) return
    try {
      setDays(await loadGallery(trip.id))
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [trip])
  useFreshSignedUrls(refresh)

  useIonViewWillEnter(() => {
    void refresh()
  }, [refresh])

  const upload = async (picked: File[]) => {
    const files = picked.filter((f) => !isVideo(f))
    if (files.length < picked.length) toast(NO_VIDEO, 'warning')
    if (!trip || !session || !files.length) return
    setBusy(`${files.length} ${files.length === 1 ? 'Datei' : 'Dateien'} werden hochgeladen …`)
    try {
      await uploadToGallery(trip.id, session.user.id, files)
      toast('Zur Galerie hinzugefügt')
      await refresh()
    } catch (e) {
      toast((e as Error).message, 'danger')
    } finally {
      setBusy(null)
    }
  }

  const remove = (item: GalleryItem) =>
    presentAlert({
      header: 'Endgültig löschen?',
      message: 'Das Foto bzw. Video verschwindet auch aus Beiträgen, in denen es vorkommt.',
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Löschen',
          role: 'destructive',
          handler: () =>
            void deleteMedia(item)
              .then(refresh)
              .catch((e: Error) => toast(e.message, 'danger')),
        },
      ],
    })

  // gleicher Reise-Link wie überall; öffnet bei Followern direkt die Fotos
  const shareTrip = useTripShare()
  const share = () => shareTrip('fotos')

  const count = days?.reduce((n, d) => n + d.items.length, 0) ?? 0

  return (
    <IonPage>
      <PageHeader
        title={count ? `Galerie · ${count}` : 'Galerie'}
        end={
          <>
            <IonButton onClick={() => fileInput.current?.click()} aria-label="Fotos hinzufügen">
              <IonIcon slot="icon-only" icon={addOutline} />
            </IonButton>
            <IonButton onClick={() => void share()} aria-label="Reise teilen">
              <IonIcon slot="icon-only" icon={shareSocialOutline} />
            </IonButton>
          </>
        }
      />
      <IonContent fullscreen className="lf-column lf-column--wide">
        <LargeTitle title="Galerie" />
        <CamperRefresher onRefresh={() => refresh()} />
        {error && (
          <IonText color="danger">
            <p className="ion-padding">{error}</p>
          </IonText>
        )}
        {days && days.length === 0 && (
          <IonCard>
            <IonCardContent>
              Hier sammeln sich alle Fotos eurer Reise – aus Beiträgen und Stories. Mit «+» ladet ihr
              zusätzliche Bilder nur in die Galerie, ohne sie zu posten.
            </IonCardContent>
          </IonCard>
        )}
        {days && <GalleryGrid days={days} onDelete={(i) => void remove(i)} />}
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? [])
            e.target.value = ''
            void upload(files)
          }}
        />
        <IonLoading isOpen={busy !== null} message={busy ?? ''} />
      </IonContent>
    </IonPage>
  )
}

export default GalleryPage
