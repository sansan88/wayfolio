# Namen und Sprache

## Sprache

- **Code ist immer englisch:** Dateien, Ordner, Funktionen, Variablen, Typen, Komponenten, Hooks, CSS-Klassen, Test-Dateien.
- **Kommentare und Dokumentation** sind deutsch, Schweizer Rechtschreibung (kein ß, «Guillemets»).
- **Fachbegriffe** im Code folgen dem [Glossar](#glossar). Neue Begriffe im selben Pull Request ergänzen.
- **App-Texte** sind deutsch und stehen direkt im Code: Die App ist bewusst einsprachig (C-009), es gibt kein i18n-System. Du/Ihr-Form.
- **Produktseite** in vier Sprachen (de, en, fr, es) über `src/pages/landingI18n.ts`: neue Texte immer in allen vier, ohne Ersatztexte.
- **Rechtstexte und Hilfe** nur deutsch.
- **Adressen** der App sind deutsch (`/karte`, `/reise`, `/abos`) und bleiben stabil, weil sie in Mails und Links stehen.

## Namen

- **Komponenten und Seiten:** PascalCase, Datei gleich wie die Komponente. Seiten enden auf `Page`, Dialoge auf `Modal` oder `Sheet`.
- **`src/lib/`:** camelCase (`localDrafts.ts`). Hooks beginnen mit `use`.
- **CSS-Klassen:** BEM; gemeinsame Layout-Klassen mit `lf-`, Produktseite mit `lp-`.
- **Boolesche Funktionen und Eigenschaften:** `is`, `has`, `can`, `should` (`isOnline`, `isOpen`).
- **Lokaler Zustand in Komponenten:** kurze Partizipien wie `saving`, `busy`, `loading` sind etabliert und erlaubt.

## Glossar

| Fachbegriff | Im Code | Datenbank | Hinweis |
| --- | --- | --- | --- |
| Reise | `trip` | `trips` | |
| Beitrag | `post` | `posts` | `updates.ts` ist der alte Dateiname; Neues heisst `post` |
| Baustein | `block` | `post_blocks` | Text, Foto, Link |
| Ort eines Beitrags | `checkin`, `place` | `checkins` | `place` = Name, `checkin` = Datensatz |
| Mitreisende | `member` | `trip_members` | |
| Follower | `follower` | – | liest ohne Konto |
| Secret Link, Reise-Link | `share link`, `token` | `share_links` | |
| Abo | `subscription` | `trip_subscriptions` | |
| Zeitleiste | `timeline` | – | |
| Ausgang | `outbox`, `queued…` | – | nur auf dem Gerät |
| Entwurf | `draft` | – | nur auf dem Gerät |
| Rückblick | `recap` | `posts.kind = 'background'` | |
| Schreibstil | `aiStyle` | `profiles.ai_style` | |
| In der Nähe, Tipp | `nearby`, `tip` | RPC `nearby_tips` | |
| Erinnerung | `reminder` | `trips.reminder_days` | |
| Standort-Verzögerung | `delay` | `trips.location_delay_minutes` | |
| Stufe | `plan` | `trips.plan` | Backpacker, Camper, Glamping |
| Warteliste | `waitlist` | `waitlist` | |
| Fassung eines Bilds | `variant` | `media.variants` | `thumb`, `feed`, `poster` |
| Glaslinse | `glassEffect`, `lens` | – | nur iOS-App |
