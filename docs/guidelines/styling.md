# Gestaltung

- **Ansatz:** normale CSS-Dateien. Gemeinsames in `src/theme/variables.css`, Eigenes neben der Komponente oder Seite (`PostCard.css`), Klassen nach BEM (`post__title`, `post--background`).
- **Farben:** nur Variablen. `--ion-color-*` und `--ion-background-color` in der App, `--lp-*` auf Produktseite und Rechtstexten (`src/pages/LandingPage.css`).
- **Gefüllte Flächen mit Text:** `--lf-primary-fill` statt `--ion-color-primary`, sonst fehlt im hellen Design der Kontrast von 4,5:1.
- **Design-Vorlage:** App im Stil von iOS 27. Produktseite und Mails im Stil der Startseite (Sand, Serif, Mint). Keine externe Vorlage.
- **Hell und dunkel:** jede Änderung in beiden Darstellungen prüfen, bei 390 × 844 px.
- **Nur iOS-App:** Anpassungen an das iOS-27-Theme stehen in `src/theme/ios27.css`, nie in `variables.css`.

## Verboten

- **Feste Farben im CSS.** Ausnahmen: Definition der Variablen selbst, Ersatzwert in `var(--x, #fff)`, Camper-Zeichnung (`PageSpinner.css`), Flächen direkt über Fotos oder Karte (immer schwarz bzw. weiss, unabhängig vom Dunkelmodus).
- **Inline-Styles.** Ausnahme: berechnete Werte wie `aspectRatio`, Koordinaten oder Vorschaufarben.
- **`!important`.** Ausnahme: `src/theme/ios27.css` gegen das fremde Theme, jeweils mit Kommentar.
- **Ionic nachbauen** oder Ionic-Quellcode kopieren.
- `color="light"` oder `color="dark"` auf einer Fläche, die immer dunkel bzw. hell ist: Diese Farben kehren sich im Dunkelmodus um.
- Statusfarben (`success`, `warning`, `danger`) als Schmuck.

## Abweichungen

Entscheid Sandro, 2027-01-02: Die Regeln werden überall durchgesetzt, Bestehendes wird bereinigt. Stand der Erfassung:

| Regel | Heute | Zu tun |
| --- | --- | --- |
| Inline-Styles | 22 in 13 Dateien | Prüfen; fest sind z. B. `FeedSkeleton.tsx` (5), `DeleteAccountModal.tsx` (2), `PasswordModal.tsx`, `DateTimeSheet.tsx`, `MapPage.tsx`, `UnsubscribePage.tsx` |
| Feste Farben | `GalleryGrid.css`, `PostCard.css`, `FeedPage.css`, `ShareImageModal.css`, `variables.css`, `ios27.css` | Was keine Fläche über Fotos ist, auf Variablen umstellen |
| `!important` | `LandingPage.css` (14), `variables.css` (1) | Durch passendere Selektoren ersetzen |
| Tote Klassen | `FeedPage.css` (`stories`, `story__*`, `story-modal`, `story-view*`, `share-hint`), `PostCard.css` (`reaction*`, `post__reactions`, `post__replies`, `post__who`, `post__top`) | Löschen |
