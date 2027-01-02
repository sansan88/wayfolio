# UI-Komponenten

## Bibliothek

Ionic React 9 im iOS-Modus auf allen Plattformen, eingerichtet in `src/main.tsx`. Die iOS-App lädt zusätzlich das Design von iOS 27 (`src/theme/ios27.ts`), der Browser nicht.

## Wiederverwenden vor Neubauen

Eine neue Komponente ist nur erlaubt, wenn **weder Ionic noch eine Komponente aus dem Inventar** passt (Entscheid Sandro, 2027-01-02).

- Neue gemeinsame Komponenten liegen in `src/components/`, mit einem kurzen Kommentar zum Zweck.
- Ionic-Komponenten werden nie nachgebaut oder kopiert, sondern über Eigenschaften, CSS-Variablen und `::part()` angepasst.
- Neue Komponenten im selben Pull Request im Inventar eintragen.

## Inventar (`src/components/`)

| Komponente | Zweck |
| --- | --- |
| `AiStyleModal` | Schreibstil für Claude bearbeiten |
| `AppStatus` | Hinweis «Offline» |
| `CachedImg` | Bild aus dem Bild-Speicher; für signierte Bilder immer statt `<img>` |
| `CamperRefresher` | Ziehen zum Aktualisieren |
| `ComposeModal` | Beitrag erfassen und bearbeiten |
| `DateTimeSheet` | Datum und Zeit wählen |
| `DeleteAccountModal` | Konto löschen |
| `DraftsModal` | Entwürfe auf dem Gerät |
| `FeedSkeleton` | Platzhalter, solange Beiträge laden |
| `GalleryGrid` | Fotos nach Tagen mit Vollbild |
| `GeoPermissionBanner` | Standort freigeben |
| `InstallHint` | «Auf den Home-Bildschirm» (nur Browser) |
| `LinksEditor` | Links eines Beitrags |
| `LocationPicker` | Ort suchen oder per Pin wählen |
| `LocationSheet` | Details zu einem Ort auf der Karte |
| `NearbyModal` | In der Nähe entdecken |
| `NewsletterCard`, `NewsletterHint` | Abo in der Follower-Ansicht |
| `PageHeader` (`PageHeader`, `LargeTitle`) | Kopfzeile und grosser Titel einer Seite |
| `PageSpinner` | Ladeanzeige mit Camper |
| `PasswordModal` | Passwort festlegen oder ändern |
| `PickerMap` | Karte mit festem Pin |
| `PostCard` | Beitrag in Feed, Ort und Follower-Ansicht |
| `QueuedPosts` | Wartende Beiträge des Ausgangs |
| `RouteMap` | Karte mit Route und Foto-Markern |
| `ShareImageModal` | Bild für Instagram |
| `TimelineDots` | Zeitleiste, ein Punkt pro Tag |
| `TripEditorModal` | Reise bearbeiten |
| `UpdateBanner` | «Neue Version verfügbar» (nur Browser) |
| `Windowed` (`Windowed`, `WindowedList`) | Nur sichtbare Karten im DOM |

## Standardmuster

| Muster | Standard | Vorbild |
| --- | --- | --- |
| Dialog | `IonModal` als Karte mit `presentingElement={useCardPresenter(isOpen)}`; links «Abbrechen», rechts die Hauptaktion mit `strong` | `TripEditorModal.tsx` |
| Listengruppe | `IonList inset` → `IonListHeader` (optional) → `IonItemGroup` mit den `IonItem`. Ohne `IonItemGroup` fehlt in der iOS-App der Hintergrund | `TripSettingsPage.tsx` |
| Erklärung unter einer Gruppe | `IonNote className="list-footnote"`, im Beitragsdialog `compose__note` | `TripSettingsPage.tsx` |
| Hinweis mit Hauptaktion | `useIonAlert`, Hauptaktion `role: 'preferred'`, Löschen `role: 'destructive'`. Einwilligungen werden nicht hervorgehoben | `TripSettingsPage.tsx`, Ausnahme `aiConsent.tsx` |
| Aktionsmenü | `useIonActionSheet`, zuletzt «Abbrechen» mit `role: 'cancel'` | `FeedPage.tsx` |
| Rückmeldung | `useIonToast`, oben, 2,5 s, Farbe `success` oder `danger` | `FeedPage.tsx` |
| Seite mit Liste | `PageHeader` + `IonContent fullscreen className="lf-column lf-grouped"` + `LargeTitle` | `TripSettingsPage.tsx` |
| Symbol ohne Text | immer mit `aria-label` auf Deutsch | `FeedPage.tsx` |
