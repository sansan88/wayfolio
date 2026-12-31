import { Capacitor } from '@capacitor/core'

/** Läuft die App als native iOS-App (Capacitor) statt im Browser? */
export const isNativeApp = () => Capacitor.isNativePlatform()

/** Öffentliche Adresse der App – für alles, was die App verlässt (Reise-Links, Einladungen, Anmelde-Mails). */
export const PUBLIC_URL = 'https://littlefootnotes.app/'

/**
 * Adresse für Links nach aussen. In der iOS-App liegt die Oberfläche unter capacitor://localhost – damit könnte
 * niemand sonst etwas anfangen, darum dort immer die öffentliche Adresse.
 */
export const appUrl = () => (isNativeApp() ? PUBLIC_URL : localUrl())

/** Adresse innerhalb dieser App bzw. dieses Browsers (Weiterleitungen nach der Anmeldung usw.). */
export const localUrl = () => new URL(import.meta.env.BASE_URL, window.location.origin).toString()
