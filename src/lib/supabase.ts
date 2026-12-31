import { Preferences } from '@capacitor/preferences'
import { createClient, type Session } from '@supabase/supabase-js'

import { isNativeApp } from './platform'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? 'http://localhost:54321'
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

if (!import.meta.env.VITE_SUPABASE_URL || !supabaseKey) {
  console.warn(
    'Supabase ist nicht konfiguriert: VITE_SUPABASE_URL und VITE_SUPABASE_PUBLISHABLE_KEY in .env.local setzen (siehe .env.example).',
  )
}

/** Gleicher Name wie der Standard von supabase-js (bestehende Anmeldungen bleiben gültig). */
const STORAGE_KEY = `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`

/** iOS-App: Anmeldung in den Preferences (UserDefaults) – localStorage darf iOS bei Platzmangel räumen. */
const nativeStorage = {
  getItem: async (key: string) => (await Preferences.get({ key })).value,
  setItem: (key: string, value: string) => Preferences.set({ key, value }),
  removeItem: (key: string) => Preferences.remove({ key }),
}

export const supabase = createClient(supabaseUrl, supabaseKey ?? 'missing-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: !isNativeApp(),
    storageKey: STORAGE_KEY,
    ...(isNativeApp() ? { storage: nativeStorage } : {}),
  },
})

/**
 * Gespeicherte Anmeldung lesen, ohne sie zu erneuern. Supabase liefert ohne Netz «keine Sitzung», sobald das
 * Zugriffstoken (1 h) abgelaufen ist – die Person ist aber weiterhin angemeldet und soll offline weiterarbeiten.
 */
export const readStoredSession = async (): Promise<Session | null> => {
  try {
    const raw = isNativeApp() ? await nativeStorage.getItem(STORAGE_KEY) : localStorage.getItem(STORAGE_KEY)
    const s = raw ? (JSON.parse(raw) as Session) : null
    return s?.user?.id && s.refresh_token ? s : null
  } catch {
    return null
  }
}
