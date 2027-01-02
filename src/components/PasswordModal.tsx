import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonItemGroup,
  IonList,
  IonModal,
  IonNote,
  IonSpinner,
  IonTitle,
  IonToolbar,
  useIonToast,
} from '@ionic/react'
import { useRef, useState } from 'react'

import { MIN_PASSWORD, setPassword } from '../lib/auth'

interface Props {
  /** ob schon ein Passwort gesetzt ist (nur für die Beschriftung) */
  hasPassword: boolean
  isOpen: boolean
  onClose: () => void
}

/** Profil › Passwort: zusätzlich zum Anmeldelink ein Passwort festlegen oder ändern. */
const PasswordModal = ({ hasPassword, isOpen, onClose }: Props) => {
  const modal = useRef<HTMLIonModalElement>(null)
  const [presentToast] = useIonToast()
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tooShort = first.length < MIN_PASSWORD
  const differs = second.length > 0 && first !== second

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      await setPassword(first)
      void presentToast({ message: hasPassword ? 'Passwort geändert' : 'Passwort festgelegt', duration: 2200, position: 'top', color: 'success' })
      void modal.current?.dismiss()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <IonModal
      ref={modal}
      isOpen={isOpen}
      onWillPresent={() => {
        setFirst('')
        setSecond('')
        setError(null)
      }}
      onDidDismiss={onClose}
    >
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => void modal.current?.dismiss()}>Abbrechen</IonButton>
          </IonButtons>
          <IonTitle>{hasPassword ? 'Passwort ändern' : 'Passwort festlegen'}</IonTitle>
          <IonButtons slot="end">
            <IonButton strong disabled={saving || tooShort || first !== second} onClick={() => void save()}>
              {saving ? <IonSpinner name="dots" /> : 'Sichern'}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!saving && !tooShort && first === second) void save()
          }}
        >
          <IonList inset>
            <IonItemGroup>
              <IonItem>
                <IonInput
                  type="password"
                  label="Neues Passwort"
                  labelPlacement="stacked"
                  placeholder={`mindestens ${MIN_PASSWORD} Zeichen`}
                  autocomplete="new-password"
                  value={first}
                  onIonInput={(e) => setFirst(String(e.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  type="password"
                  label="Passwort wiederholen"
                  labelPlacement="stacked"
                  autocomplete="new-password"
                  value={second}
                  onIonInput={(e) => setSecond(String(e.detail.value ?? ''))}
                />
              </IonItem>
            </IonItemGroup>
          </IonList>
          {/* damit die Eingabetaste das Formular abschickt */}
          <button type="submit" hidden />
        </form>
        <IonNote className="ion-padding" style={{ display: 'block' }} color={differs || error ? 'danger' : undefined}>
          {error ??
            (differs
              ? 'Die beiden Eingaben stimmen nicht überein.'
              : 'Das Passwort gilt zusätzlich zum Anmeldelink. Wenn du es vergisst, meldest du dich einfach per Link an und legst hier ein neues fest. Am sichersten ist ein langes Passwort aus dem Passwortmanager, das du nirgends sonst verwendest.')}
        </IonNote>
      </IonContent>
    </IonModal>
  )
}

export default PasswordModal
