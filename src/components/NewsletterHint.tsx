import { IonButton, IonIcon } from '@ionic/react'
import { mailOutline } from 'ionicons/icons'
import { useState } from 'react'

const DISMISS_KEY = 'lf-newsletter-hint-dismissed'

/**
 * Hinweis-Karte in der Follower-Ansicht (wie «Auf den Home-Bildschirm»): neue Beiträge per E-Mail abonnieren.
 * Erscheint nur, solange die Reise auf diesem Gerät nicht abonniert ist und die Karte nicht ausgeblendet wurde.
 */
const NewsletterHint = ({ subscribed, onSubscribe }: { subscribed: boolean | null; onSubscribe: () => void }) => {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })
  // erst zeigen, wenn feststeht, dass noch kein Abo besteht (kein Aufblitzen bei Abonnent:innen)
  if (subscribed !== false || dismissed) return null
  return (
    <div className="geo-banner newsletter-hint">
      <IonIcon icon={mailOutline} className="geo-banner__icon" aria-hidden="true" />
      <div className="geo-banner__body">
        <strong>Neue Beiträge per E-Mail</strong>
        <p>
          Einmal am Tag oder einmal pro Woche eine Mail mit den neuen Fussnoten – mit Fotos und Links. Abmelden geht
          jederzeit mit einem Klick.
        </p>
        <div className="geo-banner__actions">
          <IonButton size="small" onClick={onSubscribe}>
            Abonnieren
          </IonButton>
          <IonButton
            size="small"
            fill="clear"
            onClick={() => {
              try {
                localStorage.setItem(DISMISS_KEY, '1')
              } catch {
                /* egal */
              }
              setDismissed(true)
            }}
          >
            Ausblenden
          </IonButton>
        </div>
      </div>
    </div>
  )
}

export default NewsletterHint
