import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemGroup,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonTitle,
  IonToolbar,
  useIonAlert,
} from '@ionic/react'
import { documentTextOutline, imagesOutline, trashOutline } from 'ionicons/icons'

import { formatWhen } from '../lib/datetime'
import { deleteDraft, draftLabel, draftSize, type LocalDraft } from '../lib/localDrafts'
import { useCardPresenter } from '../lib/modal'
import { formatBytes } from '../lib/uploadProgress'

interface Props {
  isOpen: boolean
  drafts: LocalDraft[]
  onOpen: (d: LocalDraft) => void
  onChanged: () => void
  onClose: () => void
}

/** Entwürfe auf diesem Gerät: antippen zum Weiterschreiben, nach links wischen zum Löschen. */
const DraftsModal = ({ isOpen, drafts, onOpen, onChanged, onClose }: Props) => {
  const presenter = useCardPresenter(isOpen)
  const [presentAlert] = useIonAlert()

  const remove = (d: LocalDraft) =>
    void presentAlert({
      header: 'Entwurf löschen?',
      message: `«${draftLabel(d)}» wird mit ${d.files.length === 1 ? 'dem Foto' : d.files.length ? `allen ${d.files.length} Fotos` : 'allem'} von diesem Gerät gelöscht.`,
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Löschen',
          role: 'destructive',
          handler: () => {
            void deleteDraft(d.id).then(onChanged)
          },
        },
      ],
    })

  return (
    <IonModal isOpen={isOpen} presentingElement={presenter} onDidDismiss={onClose}>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={onClose}>Schliessen</IonButton>
          </IonButtons>
          <IonTitle>Entwürfe</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light">
        {drafts.length === 0 ? (
          <p className="ion-padding ion-text-center">Keine Entwürfe auf diesem Gerät.</p>
        ) : (
          <IonList inset>
            <IonItemGroup>
              {drafts.map((d) => {
                const media = d.files.length
                return (
                  <IonItemSliding key={d.id}>
                    <IonItem button detail onClick={() => onOpen(d)}>
                      <IonIcon slot="start" icon={media ? imagesOutline : documentTextOutline} color="primary" aria-hidden="true" />
                      <IonLabel className="ion-text-wrap">
                        <h3>{draftLabel(d)}</h3>
                        <p>
                          {[
                            media ? `${media} ${media === 1 ? 'Datei' : 'Dateien'} · ${formatBytes(draftSize(d))}` : null,
                            `gesichert ${formatWhen(new Date(d.updatedAt))}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </IonLabel>
                      <IonButton
                        slot="end"
                        fill="clear"
                        color="medium"
                        aria-label="Entwurf löschen"
                        onClick={(e) => {
                          e.stopPropagation()
                          remove(d)
                        }}
                      >
                        <IonIcon slot="icon-only" icon={trashOutline} />
                      </IonButton>
                    </IonItem>
                    <IonItemOptions side="end">
                      <IonItemOption color="danger" onClick={() => remove(d)}>
                        Löschen
                      </IonItemOption>
                    </IonItemOptions>
                  </IonItemSliding>
                )
              })}
            </IonItemGroup>
          </IonList>
        )}
        <IonNote className="list-footnote">
          Entwürfe bleiben nur auf diesem Gerät und in diesem Browser – mit allen Fotos, bis du sie postest oder löschst.
          Andere Reisende und Follower sehen sie nicht.
        </IonNote>
      </IonContent>
    </IonModal>
  )
}

export default DraftsModal
