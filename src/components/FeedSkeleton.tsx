import { IonCard, IonCardContent, IonCardHeader, IonSkeletonText } from '@ionic/react'

/** Platzhalter-Karten, solange die Beiträge laden (gleiche Form wie die echten Karten). */
const FeedSkeleton = ({ count = 2 }: { count?: number }) => (
  <div aria-busy="true" aria-label="Beiträge werden geladen">
    {Array.from({ length: count }, (_, i) => (
      <IonCard key={i} className="post skeleton-card">
        <IonSkeletonText animated className="skeleton-card__media" />
        <IonCardHeader>
          <IonSkeletonText animated className="skeleton-card__title" />
          <IonSkeletonText animated className="skeleton-card__place" />
          <IonSkeletonText animated className="skeleton-card__meta" />
        </IonCardHeader>
        <IonCardContent>
          <IonSkeletonText animated className="skeleton-card__line" />
          <IonSkeletonText animated className="skeleton-card__line skeleton-card__line--short" />
        </IonCardContent>
      </IonCard>
    ))}
  </div>
)

export default FeedSkeleton
