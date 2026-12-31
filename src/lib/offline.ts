import { Network } from '@capacitor/network'
import { useEffect, useState } from 'react'

import { isNativeApp } from './platform'

const PREFIX = 'wayfolio-cache:'

// ---------------------------------------------------------------------------
// Verbindung: im Browser navigator.onLine, in der iOS-App das Network-Plugin (meldet Wechsel zuverlässig)
// ---------------------------------------------------------------------------

let nativeOnline: boolean | null = null
const onlineListeners = new Set<(online: boolean) => void>()

export const isOnline = () => nativeOnline ?? (typeof navigator === 'undefined' ? true : navigator.onLine)

/** Auf Verbindungswechsel hören; liefert die Funktion zum Abmelden. */
export const onOnlineChange = (listener: (online: boolean) => void) => {
  onlineListeners.add(listener)
  return () => {
    onlineListeners.delete(listener)
  }
}
const notifyOnline = () => onlineListeners.forEach((l) => l(isOnline()))

/** Einmal beim Start aufrufen (main.tsx), bevor die App Daten lädt. */
export const initNetwork = async () => {
  if (!isNativeApp()) {
    window.addEventListener('online', notifyOnline)
    window.addEventListener('offline', notifyOnline)
    return
  }
  try {
    nativeOnline = (await Network.getStatus()).connected
    await Network.addListener('networkStatusChange', (s) => {
      nativeOnline = s.connected
      notifyOnline()
    })
  } catch {
    nativeOnline = null
  }
}

/** Reisen, die erst auf diesem Gerät existieren (offline angelegt, noch im Ausgang). Pflegt lib/outbox.ts. */
let localTrips = new Set<string>()
export const setLocalTrips = (ids: string[]) => {
  localTrips = new Set(ids)
}
export const isLocalTrip = (id: string) => localTrips.has(id)

/**
 * Daten laden und die letzte erfolgreiche Antwort lokal speichern. Ohne Verbindung
 * (oder bei einem Netzwerkfehler) wird die gespeicherte Antwort zurückgegeben.
 * Bilder kommen offline aus dem Service-Worker-Cache.
 */
export const cachedLoad = async <T>(key: string, load: () => Promise<T>): Promise<T> => {
  const read = (): T | undefined => {
    try {
      const raw = localStorage.getItem(PREFIX + key)
      return raw ? (JSON.parse(raw) as T) : undefined
    } catch {
      return undefined
    }
  }
  if (!isOnline()) {
    const cached = read()
    if (cached !== undefined) return cached
  }
  try {
    const fresh = await load()
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(fresh))
    } catch {
      /* Speicher voll: dann eben ohne Offline-Kopie */
    }
    return fresh
  } catch (e) {
    // nur bei fehlender Verbindung auf die gespeicherte Kopie ausweichen (nicht z.B. bei gesperrtem Link)
    const cached = isNetworkError(e) ? read() : undefined
    if (cached !== undefined) return cached
    if (isNetworkError(e)) throw new Error('Keine Verbindung – hier ist noch nichts auf diesem Gerät gespeichert.')
    throw e
  }
}

export const isNetworkError = (e: unknown) =>
  !isOnline() ||
  /fetch|network|load failed|internet connection|keine verbindung|verbindung ist zu langsam|timed? ?out/i.test(String((e as Error)?.message ?? e))

/** Online-Status des Geräts (für den Offline-Hinweis). */
export const useOnline = () => {
  const [online, setOnline] = useState(isOnline)
  useEffect(() => {
    setOnline(isOnline())
    return onOnlineChange(setOnline)
  }, [])
  return online
}

/** Gespeicherte Kopie sofort lesen (für die erste Anzeige, bevor das Netz antwortet). */
export const peekCache = <T>(key: string): T | undefined => {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : undefined
  } catch {
    return undefined
  }
}
