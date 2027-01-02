import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonItemGroup,
  IonLabel,
  IonList,
  IonListHeader,
  IonModal,
  IonNote,
  IonRadio,
  IonRadioGroup,
  IonSpinner,
  IonTitle,
  IonToolbar,
  useIonAlert,
} from '@ionic/react'
import { exitOutline, peopleOutline, trashOutline } from 'ionicons/icons'
import { useRef, useState } from 'react'

import { deleteAccount, loadDeletionPreview, type TripFate } from '../lib/account'
import { useOutbox } from '../lib/outbox'
import { localUrl } from '../lib/platform'
import { supabase } from '../lib/supabase'

const WORD = 'LÖSCHEN'

const posts = (n: number) => `${n} ${n === 1 ? 'Beitrag' : 'Beiträge'} von dir`

const describe = (t: TripFate) => {
  if (t.outcome === 'deleted') return `Wird mit allen Beiträgen und Fotos gelöscht (${posts(t.own_posts)})`
  if (t.outcome === 'handed_over') return `Geht an ${t.successor_name || 'deine Mitreisende'} über (${posts(t.own_posts)})`
  return `Du verlässt die Reise (${posts(t.own_posts)})`
}
const ICON = { deleted: trashOutline, handed_over: peopleOutline, left: exitOutline }

interface Props {
  userId: string
  email: string | undefined
  isOpen: boolean
  onClose: () => void
}

/** Reisen › Dein Profil › Konto löschen: zeigt zuerst, was verschwindet, und verlangt eine ausdrückliche Bestätigung. */
const DeleteAccountModal = ({ userId, email, isOpen, onClose }: Props) => {
  const modal = useRef<HTMLIonModalElement>(null)
  const [presentAlert] = useIonAlert()
  const [trips, setTrips] = useState<TripFate[] | null>(null)
  const [keep, setKeep] = useState<'delete' | 'keep' | null>(null)
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const waiting = useOutbox().items.filter((i) => i.userId === userId).length

  // nur fragen, wenn es in gemeinsamen Reisen etwas zu behalten gibt
  const mustChoose = !!trips?.some((t) => t.outcome !== 'deleted' && t.own_posts > 0)
  const ready = !!trips && (!mustChoose || keep !== null) && word.trim().toUpperCase() === WORD && !busy

  const load = () => {
    setTrips(null)
    setError(null)
    loadDeletionPreview().then(setTrips, (e: Error) => setError(e.message))
  }

  const run = async () => {
    if (!trips) return
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(userId, trips, keep === 'keep')
      const leave = async () => {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined)
        window.location.replace(localUrl())
      }
      await presentAlert({
        header: 'Dein Konto ist gelöscht',
        message: 'Danke, dass du mit Little Footnotes unterwegs warst.',
        backdropDismiss: false,
        buttons: ['Schliessen'],
        onDidDismiss: () => void leave(),
      })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <IonModal
      ref={modal}
      isOpen={isOpen}
      canDismiss={!busy}
      onWillPresent={() => {
        setKeep(null)
        setWord('')
        load()
      }}
      onDidDismiss={onClose}
    >
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton disabled={busy} onClick={() => void modal.current?.dismiss()}>
              Abbrechen
            </IonButton>
          </IonButtons>
          <IonTitle>Konto löschen</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light">
        <p className="ion-padding-horizontal">
          Dein Konto{email ? ` ${email}` : ''} wird endgültig gelöscht, mit Profil, Profilfoto, Antworten und Newsletter-Abos.{' '}
          <strong>Das lässt sich nicht rückgängig machen.</strong>
        </p>

        {!trips && !error && (
          <div className="ion-text-center ion-padding">
            <IonSpinner aria-label="Wird geladen" />
          </div>
        )}

        {!!trips?.length && (
          <IonList inset>
            <IonListHeader>
              <IonLabel>Deine Reisen</IonLabel>
            </IonListHeader>
            <IonItemGroup>
              {trips.map((t) => (
                <IonItem key={t.trip_id}>
                  <IonIcon slot="start" icon={ICON[t.outcome]} color={t.outcome === 'deleted' ? 'danger' : 'medium'} aria-hidden="true" />
                  <IonLabel className="ion-text-wrap">
                    <h3>{t.title}</h3>
                    <p>{describe(t)}</p>
                  </IonLabel>
                </IonItem>
              ))}
            </IonItemGroup>
          </IonList>
        )}

        {mustChoose && (
          <IonRadioGroup value={keep} onIonChange={(e) => setKeep(e.detail.value)}>
            <IonList inset>
              <IonListHeader>
                <IonLabel>Gemeinsame Reisen</IonLabel>
              </IonListHeader>
              <IonItemGroup>
                <IonItem>
                  <IonRadio value="keep" disabled={busy}>
                    Meine Beiträge ohne Namen behalten
                  </IonRadio>
                </IonItem>
                <IonItem>
                  <IonRadio value="delete" disabled={busy}>
                    Meine Beiträge und Fotos löschen
                  </IonRadio>
                </IonItem>
              </IonItemGroup>
            </IonList>
          </IonRadioGroup>
        )}

        {trips && (
          <>
            {waiting > 0 && (
              <IonNote className="ion-padding" style={{ display: 'block' }} color="danger">
                {waiting === 1 ? 'Ein Eintrag wartet' : `${waiting} Einträge warten`} auf diesem Gerät noch aufs Hochladen und{' '}
                {waiting === 1 ? 'geht' : 'gehen'} verloren.
              </IonNote>
            )}
            <IonList inset>
              <IonItemGroup>
                <IonItem>
                  <IonInput
                    label={`Zum Bestätigen «${WORD}» eingeben`}
                    labelPlacement="stacked"
                    autocapitalize="characters"
                    autocorrect={false}
                    autocomplete="off"
                    disabled={busy}
                    value={word}
                    onIonInput={(e) => setWord(String(e.detail.value ?? ''))}
                  />
                </IonItem>
              </IonItemGroup>
            </IonList>
          </>
        )}

        {error && (
          <IonNote className="ion-padding" style={{ display: 'block' }} color="danger" role="alert">
            {error}
          </IonNote>
        )}

        <div className="ion-padding">
          {trips ? (
            <IonButton expand="block" color="danger" disabled={!ready} onClick={() => void run()}>
              {busy ? <IonSpinner name="dots" /> : 'Konto endgültig löschen'}
            </IonButton>
          ) : (
            error && (
              <IonButton expand="block" fill="outline" onClick={load}>
                Nochmals versuchen
              </IonButton>
            )
          )}
        </div>
      </IonContent>
    </IonModal>
  )
}

export default DeleteAccountModal
