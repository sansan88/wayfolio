import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { supabase } from './supabase'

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
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  return <AuthContext.Provider value={{ session, loading, signOut }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth muss innerhalb von <AuthProvider> verwendet werden')
  return ctx
}

/** Ziel-URL im Magic Link: die App selbst, inkl. Unterpfad (z.B. GitHub Pages). */
export const appUrl = () => new URL(import.meta.env.BASE_URL, window.location.origin).toString()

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

/** Passwort fürs eigene Konto festlegen oder ändern (zusätzlich zum Anmeldelink). */
export const setPassword = async (password: string) => {
  if (password.length < MIN_PASSWORD) throw new Error(`Bitte mindestens ${MIN_PASSWORD} Zeichen.`)
  // has_password: nur damit die App «festlegen» oder «ändern» anzeigen kann
  const { error } = await supabase.auth.updateUser({ password, data: { has_password: true } })
  if (error) throw new Error(passwordError(error.message, error.code))
}

/** Anmelden mit E-Mail und Passwort. */
export const signInWithPassword = async (email: string, password: string) => {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error(passwordError(error.message, error.code))
}
