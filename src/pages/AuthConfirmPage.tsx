import { IonButton, IonContent, IonPage, IonSpinner, IonText } from '@ionic/react'
import type { EmailOtpType } from '@supabase/supabase-js'
import { useState } from 'react'

import { toLocalUrl } from '../lib/deepLinks'
import { isNativeApp, localUrl } from '../lib/platform'
import { supabase } from '../lib/supabase'
import './LoginPage.css'

const TYPES: EmailOtpType[] = ['email', 'magiclink', 'signup', 'invite', 'recovery', 'email_change']

/**
 * Ziel nach der Anmeldung. `next` steht in der Mail-Vorlage als letzter Parameter und ist dort nicht kodiert
 * ({{ .RedirectTo }} kann selbst «?» und «&» enthalten) – darum alles nach «next=» nehmen. Nur eigene Adressen.
 */
const targetFrom = (search: string) => {
  const fallback = `${localUrl()}feed`
  const i = search.indexOf('next=')
  if (i < 0) return fallback
  let raw = search.slice(i + 5)
  try {
    if (/^https?%3A/i.test(raw)) raw = decodeURIComponent(raw)
    // iOS-App: Das Ziel in der Mail ist die öffentliche Adresse – dieselbe Seite in der App öffnen
    if (isNativeApp()) {
      const target = toLocalUrl(raw)
      return !target || target === localUrl() ? fallback : target
    }
    const url = new URL(raw, window.location.origin)
    if (url.origin !== window.location.origin) return fallback
    // Startseite als Ziel: direkt in die App
    return url.pathname === import.meta.env.BASE_URL && !url.search ? fallback : url.toString()
  } catch {
    return fallback
  }
}

/**
 * Anmeldelink aus der E-Mail: /auth/confirm?token_hash=…&type=email&next=…
 * Anders als der alte Supabase-Link funktioniert er in jedem Browser (auch kopiert). Eingelöst wird er erst mit
 * einem Tipp auf «Jetzt anmelden» – so verbrauchen Link-Scanner der Mail-Programme den Link nicht vorher.
 */
const AuthConfirmPage = () => {
  const params = new URLSearchParams(window.location.search)
  const tokenHash = params.get('token_hash')
  const type = (TYPES.find((t) => t === params.get('type')) ?? 'email') as EmailOtpType
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(tokenHash ? null : 'Dieser Link ist unvollständig.')

  const confirm = async () => {
    if (!tokenHash) return
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
    if (err) {
      setBusy(false)
      setError(
        /expired|invalid/i.test(err.message)
          ? 'Dieser Link ist abgelaufen oder wurde schon verwendet.'
          : `Die Anmeldung hat nicht geklappt: ${err.message}`,
      )
      return
    }
    window.location.replace(targetFrom(window.location.search))
  }

  return (
    <IonPage>
      <IonContent color="light">
        <div className="login">
          <a className="login__back" href={import.meta.env.BASE_URL}>
            ← Little Footnotes
          </a>
          <h1>Anmelden</h1>
          {error ? (
            <IonText>
              <p>{error}</p>
              <p>Fordere einen neuen Link an – oder gib den Code aus der E-Mail auf der Anmeldeseite ein.</p>
              <IonButton expand="block" href={`${import.meta.env.BASE_URL}login`}>
                Zur Anmeldung
              </IonButton>
            </IonText>
          ) : (
            <>
              <p className="login__claim">Tippe auf den Knopf, um dich {isNativeApp() ? 'in der App' : 'in diesem Browser'} anzumelden.</p>
              <IonButton expand="block" onClick={() => void confirm()} disabled={busy}>
                {busy ? <IonSpinner name="dots" /> : 'Jetzt anmelden'}
              </IonButton>
            </>
          )}
        </div>
      </IonContent>
    </IonPage>
  )
}

export default AuthConfirmPage
