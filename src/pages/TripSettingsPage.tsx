import {
  IonActionSheet,
  IonAvatar,
  IonBadge,
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonItemGroup,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonPage,
  IonSpinner,
  IonToggle,
  useIonAlert,
  useIonToast,
  useIonViewWillEnter,
  useIonActionSheet,
} from '@ionic/react'
import { addCircle, locationOutline, helpCircleOutline,
  logOutOutline, phonePortraitOutline, mailOutline, refreshOutline, sparklesOutline, pulseOutline, createOutline, keyOutline, shieldCheckmarkOutline, trashOutline } from 'ionicons/icons'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { LargeTitle, PageHeader } from '../components/PageHeader'
import CachedImg from '../components/CachedImg'
import AiStyleModal from '../components/AiStyleModal'
import DeleteAccountModal from '../components/DeleteAccountModal'
import PasswordModal from '../components/PasswordModal'
import TripEditorModal from '../components/TripEditorModal'
import { useAiConsent } from '../lib/aiConsent'
import { signedInWithPassword, useAuth } from '../lib/auth'
import { geoDeniedHelp, useGeoPermission } from '../lib/geoPermission'
import { installHelp, useInstall } from '../lib/pwa'
import { clearCrashLog, crashLog } from '../lib/crashWatch'
import { APP_BUILD, usePwaUpdate } from '../lib/pwaUpdate'
import { loadOwnAvatar, loadOwnName, removeOwnAvatar, saveOwnAvatar, saveOwnName } from '../lib/members'
import { discardTrip, flushOutbox, useOutbox, type QueuedTrip } from '../lib/outbox'
import { isNativeApp } from '../lib/platform'
import { useTrip, type Trip } from '../lib/trip'

const formatRange = (t: Trip) => {
  const f = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('de-CH', { day: 'numeric', month: 'short', year: 'numeric' })
  if (!t.starts_on) return null
  return t.ends_on ? `${f(t.starts_on)} – ${f(t.ends_on)}` : `seit ${f(t.starts_on)}`
}

/** Tab «Reisen»: alle Reisen (je mit Details und Mitreisenden) und das eigene Profil. */
const TripSettingsPage = () => {
  const { session, signOut } = useAuth()
  const ai = useAiConsent()
  const userId = session!.user.id
  const { trip: current, trips, createTrip, selectTrip } = useTrip()
  const [presentSheet] = useIonActionSheet()
  const navigate = useNavigate()
  const [presentToast] = useIonToast()
  const [presentAlert] = useIonAlert()
  const [editing, setEditing] = useState<Trip | null>(null)
  const [myName, setMyName] = useState('')
  const [crashes, setCrashes] = useState(crashLog)
  const [myAvatar, setMyAvatar] = useState<string | null>(null)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [avatarMenu, setAvatarMenu] = useState(false)
  const avatarInput = useRef<HTMLInputElement>(null)
  const geo = useGeoPermission()
  const app = useInstall()
  const update = usePwaUpdate()
  const [checking, setChecking] = useState(false)
  const [styleOpen, setStyleOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const hasPassword = !!session?.user.user_metadata?.has_password || signedInWithPassword(session)

  const toast = (message: string, color: 'success' | 'danger' = 'success') =>
    presentToast({ message, duration: 2500, position: 'top', color })

  useIonViewWillEnter(() => {
    void loadOwnName(userId).then(setMyName)
    setCrashes(crashLog())
    void loadOwnAvatar(userId).then(setMyAvatar)
  }, [userId])

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return
    setAvatarBusy(true)
    try {
      setMyAvatar(await saveOwnAvatar(userId, file))
      void toast('Profilfoto gespeichert')
    } catch (e) {
      void toast((e as Error).message, 'danger')
    } finally {
      setAvatarBusy(false)
      if (avatarInput.current) avatarInput.current.value = ''
    }
  }

  const dropAvatar = async () => {
    setAvatarBusy(true)
    try {
      await removeOwnAvatar(userId)
      setMyAvatar(null)
      void toast('Profilfoto entfernt')
    } catch (e) {
      void toast((e as Error).message, 'danger')
    } finally {
      setAvatarBusy(false)
    }
  }

  // Reisen und Änderungen, die noch auf die Verbindung warten
  const outbox = useOutbox()
  const waiting = outbox.items.filter((i) => i.userId === userId)
  const queuedTrip = (id: string) => waiting.find((i): i is QueuedTrip => i.op !== 'post' && i.tripId === id)

  /** Der Server hat die vorgemerkte Änderung abgelehnt: nochmals versuchen oder verwerfen */
  const resolveQueued = (item: QueuedTrip) =>
    presentAlert({
      header: 'Nicht übertragen',
      message: item.error ?? '',
      buttons: [
        { text: 'Nochmals versuchen', handler: () => void flushOutbox() },
        {
          text: item.op === 'trip' ? 'Reise verwerfen' : 'Änderung verwerfen',
          role: 'destructive',
          handler: () => void discardTrip(item).catch((e: Error) => toast(e.message, 'danger')),
        },
        { text: 'Schliessen', role: 'cancel' },
      ],
    })

  const leave = () => {
    const n = waiting.length
    if (!n) return void signOut()
    void presentAlert({
      header: 'Noch nicht alles hochgeladen',
      message: `${n === 1 ? 'Ein Eintrag wartet' : `${n} Einträge warten`} auf diesem Gerät auf die Verbindung. Sie bleiben gespeichert und werden hochgeladen, sobald du dich hier wieder anmeldest.`,
      buttons: [
        { text: 'Angemeldet bleiben', role: 'cancel' },
        { text: 'Trotzdem abmelden', role: 'destructive', handler: () => void signOut() },
      ],
    })
  }

  const newTrip = () =>
    presentAlert({
      header: 'Neue Reise',
      inputs: [{ name: 'title', placeholder: 'Name der Reise', attributes: { autocapitalize: 'sentences' } }],
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Anlegen',
          role: 'preferred',
          handler: (v: { title: string }) => {
            if (!v.title?.trim()) return false
            void createTrip(v.title.trim(), new Date().toISOString().slice(0, 10))
              .then((sent) => toast(sent ? 'Neue Reise angelegt und geöffnet' : 'Neue Reise auf dem Gerät angelegt – wird übertragen, sobald du Netz hast'))
              .catch((e: Error) => toast(e.message, 'danger'))
          },
        },
      ],
    })

  return (
    <IonPage>
      <PageHeader title="Reisen" />
      <IonContent fullscreen className="lf-column lf-grouped">
        <LargeTitle title="Reisen" />

        <IonList inset>
          <IonItemGroup>
            {trips.map((t) => (
              <IonItem
                key={t.id}
                button
                detail
                onClick={() =>
                  queuedTrip(t.id)?.error
                    ? void resolveQueued(queuedTrip(t.id)!)
                    : t.id === current?.id
                    ? setEditing(t)
                    : void presentSheet({
                        header: t.title,
                        buttons: [
                          {
                            text: 'Diese Reise öffnen',
                            handler: () => {
                              selectTrip(t.id)
                              navigate('/feed')
                            },
                          },
                          { text: 'Bearbeiten', handler: () => setEditing(t) },
                          { text: 'Abbrechen', role: 'cancel' },
                        ],
                      })
                }
              >
                <IonLabel>
                  <h2>{t.title}</h2>
                  <p>
                    {[formatRange(t), t.owner_id !== userId ? 'als Mitreisende' : null, queuedTrip(t.id) ? (queuedTrip(t.id)!.error ? 'nicht übertragen – tippen' : 'wartet auf Netz') : null].filter(Boolean).join(' · ') ||
                      'Details, Mitreisende'}
                  </p>
                </IonLabel>
                {t.id === current?.id && (
                  <IonBadge slot="end" color="primary">
                    Aktuell
                  </IonBadge>
                )}
              </IonItem>
            ))}
            <IonItem button detail={false} onClick={() => void newTrip()}>
              <IonIcon slot="start" icon={addCircle} color="success" />
              <IonLabel>Neue Reise anlegen</IonLabel>
            </IonItem>
          </IonItemGroup>
        </IonList>
        <IonNote className="list-footnote">
          Tippe auf eine andere Reise, um sie zu öffnen oder zu bearbeiten. Die aktuelle Reise öffnet direkt Details,
          Standort-Verzögerung und Mitreisende.
        </IonNote>

        <IonList inset>
          <IonListHeader>
            <IonLabel>Dein Profil</IonLabel>
          </IonListHeader>
          <IonItemGroup>
            {/* Profilfoto: erscheint an euren Beiträgen neben dem Namen – auch für Follower */}
            <IonItem button detail={false} onClick={() => (myAvatar ? setAvatarMenu(true) : avatarInput.current?.click())}>
              <IonAvatar slot="start" className="profile-avatar">
                {avatarBusy ? (
                  <IonSpinner name="crescent" />
                ) : myAvatar ? (
                  <CachedImg src={myAvatar} alt="Dein Profilfoto" />
                ) : (
                  <span className="profile-avatar__initial" aria-hidden="true">
                    {(myName.trim().charAt(0) || '?').toUpperCase()}
                  </span>
                )}
              </IonAvatar>
              <IonLabel>
                <h3>Profilfoto</h3>
                <p>Erscheint an euren Beiträgen neben dem Namen – auch für Follower.</p>
              </IonLabel>
              <IonButton slot="end" fill="clear" disabled={avatarBusy}>
                {myAvatar ? 'Ändern' : 'Wählen'}
              </IonButton>
            </IonItem>
            <input
              ref={avatarInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => void pickAvatar(e.target.files?.[0])}
            />
            <IonActionSheet
              isOpen={avatarMenu}
              header="Profilfoto"
              onDidDismiss={() => setAvatarMenu(false)}
              buttons={[
                { text: 'Neues Foto wählen', handler: () => avatarInput.current?.click() },
                { text: 'Foto entfernen', role: 'destructive', handler: () => void dropAvatar() },
                { text: 'Abbrechen', role: 'cancel' },
              ]}
            />
            <IonItem>
              <IonInput
                autocapitalize="words"
                label="Dein Name"
                className="ion-text-end"
                value={myName}
                onIonInput={(e) => setMyName(String(e.detail.value ?? ''))}
                onIonBlur={() =>
                  myName.trim() &&
                  void saveOwnName(userId, myName)
                    .then(() => toast('Name gespeichert'))
                    .catch((e: Error) => toast(e.message, 'danger'))
                }
              />
            </IonItem>
            <IonItem>
              <IonLabel>E-Mail</IonLabel>
              <IonNote slot="end">{session?.user.email}</IonNote>
            </IonItem>
            <IonItem button detail onClick={() => setPasswordOpen(true)}>
              <IonIcon slot="start" icon={keyOutline} color="primary" />
              <IonLabel>{hasPassword ? 'Passwort ändern' : 'Passwort festlegen'}</IonLabel>
            </IonItem>
            <IonItem button href={`${import.meta.env.BASE_URL}abos`} detail>
              <IonIcon slot="start" icon={mailOutline} color="primary" />
              <IonLabel>Meine Abos</IonLabel>
            </IonItem>
            <IonItem>
              <IonIcon slot="start" icon={sparklesOutline} color="primary" />
              <IonToggle
                checked={!!ai.enabled}
                onIonChange={async (e) => {
                  const on = e.detail.checked
                  try {
                    if (on) {
                      // Einschalten nur mit bestätigtem Hinweis
                      if (!(await ai.ensure())) e.target.checked = false
                      else toast('KI-Funktionen aktiviert')
                    } else {
                      await ai.disable()
                      toast('KI-Funktionen ausgeschaltet')
                    }
                  } catch (err) {
                    e.target.checked = !on
                    toast((err as Error).message, 'danger')
                  }
                }}
              >
                KI-Funktionen (Claude)
              </IonToggle>
            </IonItem>
            {ai.enabled && (
              <IonItem button detail onClick={() => setStyleOpen(true)}>
                <IonIcon slot="start" icon={createOutline} color="primary" />
                <IonLabel>Schreibstil für Claude</IonLabel>
              </IonItem>
            )}
          </IonItemGroup>
        </IonList>
        <IonNote className="list-footnote">
          Dein Name steht an deinen Beiträgen. Mit den KI-Funktionen schreibt und überarbeitet Claude Beiträge; dafür gehen
          Text, Ort, Datum und Fotos an Anthropic. Unter «Schreibstil» legst du fest, wie Claude für dich schreibt.
        </IonNote>

        <IonList inset>
          <IonListHeader>
            <IonLabel>Berechtigungen</IonLabel>
          </IonListHeader>
          <IonItemGroup>
            <IonItem
              button
              detail={geo.state !== 'granted'}
              onClick={async () => {
                if (geo.state === 'granted') return toast('Standort ist freigegeben')
                if (geo.state === 'denied')
                  return presentAlert({ header: 'Standortzugriff gesperrt', message: geoDeniedHelp(), buttons: ['OK'] })
                const s = await geo.request()
                if (s === 'granted') toast(isNativeApp() ? 'Standort freigegeben' : 'Standort freigegeben – der Browser merkt sich das')
                else if (s === 'denied') presentAlert({ header: 'Standortzugriff gesperrt', message: geoDeniedHelp(), buttons: ['OK'] })
              }}
            >
              <IonIcon slot="start" icon={locationOutline} color="primary" />
              <IonLabel>Standort</IonLabel>
              <IonNote slot="end" color={geo.state === 'granted' ? 'success' : geo.state === 'denied' ? 'danger' : 'medium'}>
                {geo.state === 'granted' ? 'Erlaubt' : geo.state === 'denied' ? 'Gesperrt' : 'Freigeben'}
              </IonNote>
            </IonItem>
          </IonItemGroup>
        </IonList>
        <IonNote className="list-footnote">Für Standort-Updates und Fotos ohne Ortsdaten.</IonNote>

        {/* in der iOS-App gegenstandslos */}
        {!isNativeApp() && (
          <>
            <IonList inset>
              <IonItemGroup>
                <IonItem
                  button
                  detail={app.mode !== 'installed'}
                  onClick={async () => {
                    if (app.mode === 'installed') return toast('Little Footnotes ist installiert')
                    if (app.mode === 'prompt') return void (await app.install())
                    presentAlert({ header: 'Auf den Home-Bildschirm', message: installHelp(), buttons: ['OK'] })
                  }}
                >
                  <IonIcon slot="start" icon={phonePortraitOutline} color="primary" />
                  <IonLabel>Als App installieren</IonLabel>
                  <IonNote slot="end" color={app.mode === 'installed' ? 'success' : 'medium'}>
                    {app.mode === 'installed' ? 'Installiert' : 'Anleitung'}
                  </IonNote>
                </IonItem>
              </IonItemGroup>
            </IonList>
            <IonNote className="list-footnote">Startet vom Home-Bildschirm und zeigt die zuletzt geladenen Beiträge auch offline.</IonNote>
          </>
        )}

        <IonList inset>
          <IonItemGroup>
            {isNativeApp() ? (
              <IonItem>
                <IonIcon slot="start" icon={refreshOutline} color="primary" />
                <IonLabel>Version</IonLabel>
                <IonNote slot="end">{APP_BUILD}</IonNote>
              </IonItem>
            ) : (
              <IonItem
                button
                detail={false}
                disabled={checking}
                onClick={async () => {
                  if (update.needRefresh) return void update.applyUpdate()
                  setChecking(true)
                  const found = await update.checkForUpdate()
                  setChecking(false)
                  if (found) void update.applyUpdate()
                  else toast('Du hast die neueste Version')
                }}
              >
                <IonIcon slot="start" icon={refreshOutline} color="primary" />
                <IonLabel>{update.needRefresh ? 'Jetzt aktualisieren' : checking ? 'Suche nach Updates …' : 'Nach Updates suchen'}</IonLabel>
                <IonNote slot="end">{APP_BUILD}</IonNote>
              </IonItem>
            )}
            {/* Diagnose: unerwartete Neustarts der Seite, nur auf diesem Gerät gespeichert */}
            <IonItem
              button={crashes.length > 0}
              detail={false}
              onClick={() =>
                crashes.length > 0 &&
                presentAlert({
                  header: 'Unerwartete Neustarts',
                  message: crashes
                    .slice(0, 8)
                    .map(
                      (c) =>
                        `${new Date(c.at).toLocaleString('de-CH', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${c.note} · ${c.cards} Karten, ${c.images} Bilder · ${c.build}`,
                    )
                    .join('\n'),
                  cssClass: 'crash-alert',
                  buttons: [
                    {
                      text: 'Kopieren',
                      handler: () => void navigator.clipboard?.writeText(JSON.stringify(crashes, null, 1)).then(() => toast('Kopiert')),
                    },
                    {
                      text: 'Zurücksetzen',
                      role: 'destructive',
                      handler: () => {
                        clearCrashLog()
                        setCrashes([])
                      },
                    },
                    { text: 'Schliessen', role: 'cancel' },
                  ],
                })
              }
            >
              <IonIcon slot="start" icon={pulseOutline} color={crashes.length ? 'warning' : 'medium'} />
              <IonLabel>Unerwartete Neustarts</IonLabel>
              <IonNote slot="end">{crashes.length || 'keine'}</IonNote>
            </IonItem>
          </IonItemGroup>
        </IonList>

        <IonList inset>
          <IonItemGroup>
            <IonItem button detail href={`${import.meta.env.BASE_URL}hilfe`}>
              <IonIcon slot="start" icon={helpCircleOutline} color="primary" />
              <IonLabel>Hilfe und Kontakt</IonLabel>
            </IonItem>
            <IonItem button detail href={`${import.meta.env.BASE_URL}datenschutz`}>
              <IonIcon slot="start" icon={shieldCheckmarkOutline} color="primary" />
              <IonLabel>Datenschutz</IonLabel>
            </IonItem>
            <IonItem button detail={false} onClick={leave}>
              <IonIcon slot="start" icon={logOutOutline} color="danger" />
              <IonLabel color="danger">Abmelden</IonLabel>
            </IonItem>
            <IonItem button detail onClick={() => setDeleteOpen(true)}>
              <IonIcon slot="start" icon={trashOutline} color="danger" />
              <IonLabel color="danger">Konto löschen</IonLabel>
            </IonItem>
          </IonItemGroup>
        </IonList>

        <TripEditorModal trip={editing} onClose={() => setEditing(null)} />
        <AiStyleModal userId={userId} isOpen={styleOpen} onClose={() => setStyleOpen(false)} />
        <DeleteAccountModal userId={userId} email={session?.user.email} isOpen={deleteOpen} onClose={() => setDeleteOpen(false)} />
        <PasswordModal hasPassword={hasPassword} isOpen={passwordOpen} onClose={() => setPasswordOpen(false)} />
      </IonContent>
    </IonPage>
  )
}

export default TripSettingsPage
