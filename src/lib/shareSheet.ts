import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

import { toBase64 } from './durableStore'
import { isNativeApp } from './platform'

interface Content {
  title?: string
  text?: string
  url?: string
  file?: File
}

/** Gibt es hier ein Teilen-Menü (für Text bzw. für eine Datei)? */
export const canShare = (file?: File) =>
  isNativeApp() || (file ? !!navigator.canShare?.({ files: [file] }) : !!navigator.share)

/**
 * Teilen-Menü des Geräts öffnen: in der iOS-App über das Share-Plugin, im Browser über die Web Share API.
 * `false` = abgebrochen. Andere Fehler werden weitergereicht.
 */
export const openShareSheet = async ({ file, ...content }: Content): Promise<boolean> => {
  try {
    if (!isNativeApp()) {
      await navigator.share(file ? { ...content, files: [file] } : content)
      return true
    }
    if (!file) {
      await Share.share({ ...content, title: content.title || undefined })
      return true
    }
    // das Plugin teilt nur Dateien, die auf dem Gerät liegen; der Cache-Ordner wird vom System geleert
    const { uri } = await Filesystem.writeFile({ path: file.name, data: await toBase64(file), directory: Directory.Cache })
    await Share.share({ files: [uri] })
    return true
  } catch (e) {
    if ((e as Error).name === 'AbortError' || /cancel/i.test((e as Error).message ?? '')) return false
    throw e
  }
}
