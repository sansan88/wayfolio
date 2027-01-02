import {
  IonButton,
  IonContent,
  IonInput,
  IonItem,
  IonItemGroup,
  IonList,
  IonNote,
  IonPage,
  IonSpinner,
  IonText,
} from '@ionic/react'
import { useState, type FormEvent } from 'react'

import { appUrl, signInWithPassword } from '../lib/auth'
import { isNativeApp, localUrl } from '../lib/platform'
import { supabase } from '../lib/supabase'
import './LoginPage.css'

/** iOS-App: Der Link aus der Mail öffnet den Browser, nicht die App – dort meldet man sich mit dem Code an. */
const native = isNativeApp()

const LoginPage = ({ invite = false, returnHere = false }: { invite?: boolean; returnHere?: boolean }) => {
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [checking, setChecking] = useState(false)
  /** Anmelden mit Passwort statt Link (nur wer eines festgelegt hat) */
  const [usePassword, setUsePassword] = useState(false)
  const [password, setPassword] = useState('')

  /** Code aus der E-Mail: gilt in jedem Browser und in der installierten App */
  const verifyCode = async (event: FormEvent) => {
    event.preventDefault()
    setChecking(true)
    setError(null)
    const { error: err } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.replace(/\s/g, ''), type: 'email' })
    setChecking(false)
    if (err) {
      setError(/expired|invalid/i.test(err.message) ? 'Der Code stimmt nicht oder ist abgelaufen.' : err.message)
      return
    }
    // eingeloggt: Einladung bzw. Abos hier weiterführen, sonst in die App
    if (invite || returnHere) window.location.reload()
    else window.location.replace(`${localUrl()}feed`)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSending(true)
    setError(null)
    if (usePassword) {
      try {
        await signInWithPassword(email, password)
      } catch (e) {
        setSending(false)
        setError((e as Error).message)
        return
      }
      // eingeloggt: Einladung bzw. Abos hier weiterführen, sonst in die App
      if (invite || returnHere) window.location.reload()
      else window.location.replace(`${localUrl()}feed`)
      return
    }
    const here = window.location.pathname.slice(import.meta.env.BASE_URL.length) + window.location.search
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      // Bei Einladungen zurück auf den Einladungslink, sonst an den Anfang der App
      options: { emailRedirectTo: invite || returnHere ? `${appUrl()}${here}` : appUrl() },
    })
    setSending(false)
    if (err) setError(err.message)
    else setSent(true)
  }

  return (
    <IonPage>
      <IonContent color="light">
        <div className="login">
          {!native && (
            <a className="login__back" href={import.meta.env.BASE_URL}>
              ← Little Footnotes
            </a>
          )}
          <h1>{invite ? 'Du bist eingeladen' : 'Anmelden'}</h1>
          <p className="login__claim">
            {invite
              ? 'Melde dich mit deiner E-Mail an, um bei der Reise mitzuschreiben.'
              : 'Nehmt eure Liebsten mit auf die Reise.'}
          </p>

          {sent ? (
            <IonText>
              <h2>Schau in dein Postfach</h2>
              <p>
                {native ? (
                  <>
                    Wir haben eine E-Mail an <strong>{email}</strong> geschickt. Gib hier den Code daraus ein:
                  </>
                ) : (
                  <>
                    Wir haben einen Anmeldelink an <strong>{email}</strong> geschickt. Du kannst ihn in jedem Browser
                    öffnen – auch kopiert. Oder gib hier den Code aus der E-Mail ein:
                  </>
                )}
              </p>
              <form onSubmit={verifyCode}>
                <IonList inset className="login__list">
                  <IonItemGroup>
                    <IonItem>
                      <IonInput
                        aria-label="Code aus der E-Mail"
                        placeholder="Code aus der E-Mail"
                        autocomplete="one-time-code"
                        inputmode="numeric"
                        maxlength={10}
                        value={code}
                        onIonInput={(e) => setCode(String(e.detail.value ?? ''))}
                      />
                    </IonItem>
                  </IonItemGroup>
                </IonList>
                <IonButton type="submit" expand="block" disabled={checking || code.replace(/\s/g, '').length < 6} className="ion-margin-top">
                  {checking ? <IonSpinner name="dots" /> : 'Mit Code anmelden'}
                </IonButton>
              </form>
              {error && (
                <IonText color="danger">
                  <p>{error}</p>
                </IonText>
              )}
              <IonButton fill="clear" onClick={() => setSent(false)}>
                Andere E-Mail verwenden
              </IonButton>
            </IonText>
          ) : (
            <form onSubmit={submit}>
              <IonList inset className="login__list">
                <IonItemGroup>
                  <IonItem>
                    <IonInput
                      type="email"
                      aria-label="E-Mail"
                      placeholder="E-Mail-Adresse"
                      autocomplete="email"
                      inputmode="email"
                      required
                      value={email}
                      onIonInput={(e) => setEmail(String(e.detail.value ?? ''))}
                    />
                  </IonItem>
                  {usePassword && (
                    <IonItem>
                      <IonInput
                        type="password"
                        aria-label="Passwort"
                        placeholder="Passwort"
                        autocomplete="current-password"
                        required
                        value={password}
                        onIonInput={(e) => setPassword(String(e.detail.value ?? ''))}
                      />
                    </IonItem>
                  )}
                </IonItemGroup>
              </IonList>
              <IonButton type="submit" expand="block" disabled={sending || !email || (usePassword && !password)} className="ion-margin-top">
                {sending ? <IonSpinner name="dots" /> : usePassword ? 'Anmelden' : native ? 'Code per E-Mail senden' : 'Anmeldelink senden'}
              </IonButton>
              <IonButton
                fill="clear"
                expand="block"
                size="small"
                onClick={() => {
                  setUsePassword(!usePassword)
                  setError(null)
                }}
              >
                {usePassword ? (native ? 'Lieber mit Code anmelden' : 'Lieber per Link anmelden') : 'Mit Passwort anmelden'}
              </IonButton>
              <IonNote>
                {usePassword
                  ? 'Passwort vergessen oder noch keines? Melde dich per E-Mail an und lege es unter Reisen › Dein Profil fest. '
                  : `Kein Passwort nötig – du bekommst einen ${native ? 'Code' : 'Link'} per E-Mail. `}
                Mit der Anmeldung gilt die <a href={`${import.meta.env.BASE_URL}datenschutz`}>Datenschutzerklärung</a>.
              </IonNote>
              {error && (
                <IonText color="danger">
                  <p>{error}</p>
                </IonText>
              )}
            </form>
          )}
        </div>
      </IonContent>
    </IonPage>
  )
}

export default LoginPage
