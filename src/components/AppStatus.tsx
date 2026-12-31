import { IonIcon } from '@ionic/react'
import { cloudOfflineOutline } from 'ionicons/icons'

import { useOnline } from '../lib/offline'
import { useOutbox } from '../lib/outbox'

/** Hinweis, solange keine Verbindung besteht (Inhalte kommen dann aus dem Speicher). */
const AppStatus = () => {
  const online = useOnline()
  const waiting = useOutbox().items.filter((i) => i.op === 'post').length
  if (online) return null
  return (
    <div className="offline-pill" role="status">
      <IonIcon icon={cloudOfflineOutline} aria-hidden="true" /> Offline –{' '}
      {waiting ? (waiting === 1 ? '1 Beitrag wartet' : `${waiting} Beiträge warten`) : 'zuletzt geladene Inhalte'}
    </div>
  )
}

export default AppStatus
