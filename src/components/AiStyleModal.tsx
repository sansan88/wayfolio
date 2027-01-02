import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonItemGroup,
  IonList,
  IonModal,
  IonNote,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  useIonToast,
} from '@ionic/react'
import { useRef, useState } from 'react'

import { DEFAULT_AI_STYLE, MAX_AI_STYLE, loadAiStyle, saveAiStyle } from '../lib/aiDraft'

interface Props {
  userId: string
  isOpen: boolean
  onClose: () => void
}

/** Profil › Schreibstil: die Stilvorgaben, die Claude für die eigenen Beiträge bekommt. */
const AiStyleModal = ({ userId, isOpen, onClose }: Props) => {
  const modal = useRef<HTMLIonModalElement>(null)
  const [presentToast] = useIonToast()
  const [text, setText] = useState(DEFAULT_AI_STYLE)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const toast = (message: string, color?: string) => void presentToast({ message, duration: 2200, color, position: 'top' })

  const load = async () => {
    setLoading(true)
    try {
      setText((await loadAiStyle(userId)) ?? DEFAULT_AI_STYLE)
    } catch (e) {
      toast((e as Error).message, 'danger')
    } finally {
      setLoading(false)
    }
  }

  const save = async () => {
    setSaving(true)
    try {
      const saved = await saveAiStyle(userId, text)
      toast(saved ? 'Schreibstil gesichert' : 'Der Standard-Schreibstil gilt')
      void modal.current?.dismiss()
    } catch (e) {
      toast((e as Error).message, 'danger')
    } finally {
      setSaving(false)
    }
  }

  const isDefault = text.trim() === DEFAULT_AI_STYLE

  return (
    <IonModal ref={modal} isOpen={isOpen} onWillPresent={() => void load()} onDidDismiss={onClose}>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => void modal.current?.dismiss()}>Abbrechen</IonButton>
          </IonButtons>
          <IonTitle>Schreibstil</IonTitle>
          <IonButtons slot="end">
            <IonButton strong disabled={saving || loading} onClick={() => void save()}>
              {saving ? <IonSpinner name="dots" /> : 'Sichern'}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light">
        <IonList inset>
          <IonItemGroup>
            <IonItem lines="none">
              <IonTextarea
                aria-label="Schreibstil für Claude"
                autoGrow
                rows={10}
                autocapitalize="sentences"
                spellcheck
                counter
                maxlength={MAX_AI_STYLE}
                disabled={loading}
                value={text}
                placeholder="Beschreibe, wie Claude für dich schreiben soll."
                onIonInput={(e) => setText(String(e.detail.value ?? ''))}
              />
            </IonItem>
          </IonItemGroup>
        </IonList>
        <IonNote className="list-footnote">
          So schreibt und überarbeitet Claude deine Beiträge: Sprache, Ton, Form, Länge, Emojis und Titel. Das gilt für
          dich in allen Reisen. Immer fest bleibt: Claude erfindet nichts dazu und erwähnt Fotos nicht als Fotos.
        </IonNote>
        <div className="ion-padding-horizontal ion-text-center">
          <IonButton fill="clear" disabled={isDefault || loading} onClick={() => setText(DEFAULT_AI_STYLE)}>
            Standard wiederherstellen
          </IonButton>
        </div>
      </IonContent>
    </IonModal>
  )
}

export default AiStyleModal
