import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { isOnline } from './offline'
import { readStoredSession, supabase } from './supabase'

interface AuthState {
  session: Session | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    const apply = (next: Session | null) => {
      if (!alive) return
      setSession(next)
      setLoading(false)
    }
    /** Supabase meldet «keine Sitzung»: nur glauben, wenn auch keine mehr gespeichert ist (sonst fehlt bloss das Netz) */
    const applyMissing = () => void readStoredSession().then(apply)

    // ohne Netz nicht auf die Erneuerung des Tokens warten (Supabase versucht das bis zu 30 Sekunden lang)
    if (!isOnline()) applyMissing()
    // online, aber das Netz antwortet nicht: nach ein paar Sekunden mit der gespeicherten Anmeldung weiter
    const slow = window.setTimeout(() => void readStoredSession().then((s) => s && apply(s)), 4000)

    void supabase.auth
      .getSession()
      .then(({ data }) => (data.session ? apply(data.session) : applyMissing()))
      .catch(applyMissing)
      .finally(() => window.clearTimeout(slow))
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (next) apply(next)
      else if (event === 'SIGNED_OUT') apply(null)
      else applyMissing()
    })
    return () => {
      alive = false
      window.clearTimeout(slow)
      data.subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    // ohne Netz lässt sich die Sitzung nur auf diesem Gerät beenden
    const { error } = await supabase.auth.signOut(isOnline() ? undefined : { scope: 'local' })
    if (error) await supabase.auth.signOut({ scope: 'local' })
  }

  return <AuthContext.Provider value={{ session, loading, signOut }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth muss innerhalb von <AuthProvider> verwendet werden')
  return ctx
}

/** Ziel-URL im Magic Link und in allen Links nach aussen. */
// eslint-disable-next-line react-refresh/only-export-components
export { appUrl } from './platform'

/** Mindestlänge fürs Passwort (die App prüft sie; in Supabase unter Authentication › Passwords gleich einstellen). */
export const MIN_PASSWORD = 10

/** Deutsche Meldungen für die häufigsten Fehler der Passwort-Anmeldung */
const passwordError = (message: string, code?: string) => {
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(message))
    return 'E-Mail oder Passwort stimmen nicht. Hast du noch kein Passwort festgelegt? Dann melde dich per Link an.'
  if (code === 'weak_password' || /weak|pwned|at least/i.test(message)) return `Dieses Passwort ist zu schwach – bitte mindestens ${MIN_PASSWORD} Zeichen und kein bekanntes Passwort.`
  if (code === 'same_password' || /different from the old/i.test(message)) return 'Das ist bereits dein Passwort.'
  if (code === 'reauthentication_needed' || /reauthenticat/i.test(message))
    return 'Bitte melde dich zuerst neu an (per Link) und lege das Passwort dann gleich fest.'
  if (code === 'over_request_rate_limit' || /rate limit/i.test(message)) return 'Zu viele Versuche – bitte warte einen Moment.'
  return message
}

/**
 * Ist diese Sitzung mit Passwort angemeldet? Dann verlangt Supabase beim Ändern das bisherige Passwort. Nach einer
 * Anmeldung per Link oder Code nicht: So lässt sich ein vergessenes Passwort ersetzen.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const signedInWithPassword = (session: Session | null) => {
  try {
    const payload = JSON.parse(atob(session!.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { amr?: { method: string }[] }
    return !!payload.amr?.length && payload.amr.every((a) => a.method === 'password')
  } catch {
    return false
  }
}

/** Supabase verlangt das bisherige Passwort: Der Dialog zeigt dann das Feld dafür. */
export class CurrentPasswordNeeded extends Error {}

/** Passwort fürs eigene Konto festlegen oder ändern (zusätzlich zum Anmeldelink). */
export const setPassword = async (password: string, current?: string) => {
  if (password.length < MIN_PASSWORD) throw new Error(`Bitte mindestens ${MIN_PASSWORD} Zeichen.`)
  // has_password: nur damit die App «festlegen» oder «ändern» anzeigen kann
  const { error } = await supabase.auth.updateUser({ password, ...(current && { current_password: current }), data: { has_password: true } })
  if (!error) return
  // gleicher englischer Text für «fehlt» und «falsch»: am Code und an der Eingabe unterscheiden
  if (error.code?.startsWith('current_password') || /current password/i.test(error.message)) {
    if (current) throw new Error('Das bisherige Passwort stimmt nicht.')
    throw new CurrentPasswordNeeded('Bitte gib zuerst dein bisheriges Passwort ein.')
  }
  throw new Error(passwordError(error.message, error.code))
}

/** Anmelden mit E-Mail und Passwort. */
export const signInWithPassword = async (email: string, password: string) => {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error(passwordError(error.message, error.code))
}
