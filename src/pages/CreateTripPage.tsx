import { IonButton, IonContent, IonInput, IonItem, IonItemGroup, IonLabel, IonList, IonPage, IonSpinner, IonText } from '@ionic/react'
import { useEffect, useState, type FormEvent } from 'react'

import DeleteAccountModal from '../components/DeleteAccountModal'
import { useAuth } from '../lib/auth'
import { mySubscriptions } from '../lib/subscriptions'
import { useTrip } from '../lib/trip'
import './LoginPage.css'

const CreateTripPage = () => {
  const { createTrip } = useTrip()
  const { session, signOut } = useAuth()
  const [deleteOpen, setDeleteOpen] = useState(false)
  // Wer sich angemeldet hat, will nicht zwingend selbst reisen: zuerst fragen
  const [mode, setMode] = useState<'choice' | 'trip' | 'follow'>('choice')
  const [link, setLink] = useState('')
  const followToken = link.match(/\/t\/([0-9a-f]{32,})/i)?.[1] ?? null
  const [title, setTitle] = useState('')
  const [startsOn, setStartsOn] = useState(new Date().toISOString().slice(0, 10))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Community-Mitglieder mit Abos: Weg zu «Meine Abos»
  const [subCount, setSubCount] = useState(0)
  useEffect(() => {
    void mySubscriptions()
      .then((s) => setSubCount(s.filter((x) => x.status !== 'unsubscribed').length))
      .catch(() => undefined)
  }, [])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createTrip(title.trim(), startsOn || null)
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <IonPage>
      <IonContent className="lf-column" color="light">
        <div className="login">
          {subCount > 0 && (
            <IonButton expand="block" fill="outline" href={`${import.meta.env.BASE_URL}abos`} className="ion-margin-bottom">
              Meine Abos ({subCount})
            </IonButton>
          )}
          {mode === 'choice' && (
            <>
              <h1>Willkommen</h1>
              <p className="login__claim">Was möchtest du tun?</p>
              <IonButton expand="block" onClick={() => setMode('trip')}>
                Eine eigene Reise starten
              </IonButton>
              <IonButton expand="block" fill="outline" className="ion-margin-top" onClick={() => setMode('follow')}>
                Einer Reise folgen
              </IonButton>
            </>
          )}
          {mode === 'follow' && (
            <>
              <h1>Einer Reise folgen</h1>
              <p className="login__claim">
                Füge den Link ein, den dir die Reisenden geschickt haben. Auf der Reiseseite kannst du die Updates per
                E-Mail abonnieren.
              </p>
              <IonList inset className="login__list">
                <IonItemGroup>
                  <IonItem>
                    <IonInput
                      type="url"
                      inputmode="url"
                      aria-label="Link zur Reise"
                      placeholder="https://littlefootnotes.app/t/…"
                      value={link}
                      onIonInput={(e) => setLink(String(e.detail.value ?? ''))}
                    />
                  </IonItem>
                </IonItemGroup>
              </IonList>
              <IonButton
                expand="block"
                className="ion-margin-top"
                disabled={!followToken}
                href={followToken ? `${import.meta.env.BASE_URL}t/${followToken}` : undefined}
              >
                Reise öffnen
              </IonButton>
              {link.trim() && !followToken && (
                <IonText color="medium">
                  <p>Das sieht nicht nach einem Reise-Link aus. Er enthält «/t/» und eine lange Zeichenfolge.</p>
                </IonText>
              )}
              <IonButton fill="clear" size="small" onClick={() => setMode('choice')}>
                Zurück
              </IonButton>
            </>
          )}
          {mode === 'trip' && <h1>Eure erste Reise</h1>}
          {mode === 'trip' && <p className="login__claim">Gib ihr einen Namen – den sehen später auch eure Follower.</p>}
          <form onSubmit={submit} hidden={mode !== 'trip'}>
            <IonList inset className="login__list">
              <IonItemGroup>
                <IonItem>
                  <IonInput
                    autocapitalize="sentences"
                    aria-label="Name der Reise"
                    placeholder="Name, z.B. Vietnam mit dem Camper"
                    required
                    value={title}
                    onIonInput={(e) => setTitle(String(e.detail.value ?? ''))}
                  />
                </IonItem>
                <IonItem>
                  <IonLabel>Start</IonLabel>
                  <input
                    slot="end"
                    type="date"
                    className="login__date"
                    value={startsOn}
                    onChange={(e) => setStartsOn(e.target.value)}
                  />
                </IonItem>
              </IonItemGroup>
            </IonList>
            <IonButton type="submit" expand="block" className="ion-margin-top" disabled={saving || !title.trim()}>
              {saving ? <IonSpinner name="dots" /> : 'Reise anlegen'}
            </IonButton>
            {error && (
              <IonText color="danger">
                <p>{error}</p>
              </IonText>
            )}
          </form>
          {mode === 'trip' && (
            <IonButton fill="clear" size="small" onClick={() => setMode('choice')}>
              Zurück
            </IonButton>
          )}
          <IonButton fill="clear" size="small" onClick={signOut}>
            Abmelden
          </IonButton>
          {mode === 'choice' && (
            <IonButton fill="clear" size="small" color="medium" onClick={() => setDeleteOpen(true)}>
              Konto löschen
            </IonButton>
          )}
        </div>
        <DeleteAccountModal
          userId={session!.user.id}
          email={session!.user.email}
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
        />
      </IonContent>
    </IonPage>
  )
}

export default CreateTripPage
