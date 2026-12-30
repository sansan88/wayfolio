# CLAUDE.md – Little Footnotes

Hinweise für Claude (und andere Mitwirkende) zur Arbeit an diesem Repository. Funktionsübersicht: siehe README.md.

## Sprache und Ton

- Antworten an Sandro auf Deutsch, Schweizer Rechtschreibung (kein ß, «Guillemets»).
- App-Texte auf Deutsch, Du/Ihr-Form an die Reisenden («eure Reise»). Die Produktseite gibt es zusätzlich auf EN/FR/ES (`src/pages/landingI18n.ts`); neue Texte dort in allen vier Sprachen ergänzen.
- Rechtstexte (Impressum, Datenschutz in `LegalPage.tsx`) bleiben deutsch. Neue Datenverarbeitungen dort nachtragen und das Datum `STAND` anpassen.

## Befehle

```bash
npm run dev                         # Entwicklung
BASE_PATH=/ npm run build           # Build wie in Produktion (eigene Domain → Base «/»)
BASE_PATH=/ npx vite preview --port 4173
npx tsc -p tsconfig.app.json --noEmit
```

Vor jedem Commit bauen. UI-Änderungen mit Playwright prüfen (Chrome: `/usr/bin/google-chrome --use-angle=swiftshader`, Viewport 390 × 844), hell und dunkel.

## Architektur in Kürze

- Ionic React 9 im iOS-Modus, React Router 6, Vite, vite-plugin-pwa (`registerType: 'prompt'`, Update-Hinweis über `src/lib/pwaUpdate.ts`).
- Supabase (`fmafhdivuooqfixoozmi`, eu-central-2): Postgres/PostGIS mit RLS, privater Bucket `media`, Edge Function `follower-api`.
- Eine Beitragsart: `ComposeModal.tsx` → `createPost()` in `src/lib/updates.ts`, `posts.kind = 'feed'` (Ausnahme: Rückblicke `background`; Entscheidungen `poll` wurden 2026-11-27 ausgebaut, Tabellen bleiben leer bestehen). Titel optional, die Karte zeigt sonst den Ort. Ort automatisch (GPS/Foto-EXIF) oder manuell, Zeitpunkt frei (Rückdatieren, Minuten in 5er-Schritten). Medien per `IonReorderGroup` sortierbar; beim Bearbeiten tauscht `reorderMedia()` nur die Positionen der Medienbausteine (zweistufig wegen `unique (post_id, position)`). Alte `route_update`/`story` wurden migriert (Sicherung in `backup.posts_kind_title_20261125`).
- Aktuelle Reise: pro Browser in `localStorage` (`wayfolio-current-trip`). Ohne gültige Wahl nimmt `pickDefaultTrip()` in `src/lib/trip.tsx` die Reise mit dem jüngsten Beitrag, sonst eine laufende, sonst die neueste. Wechseln unter «Reisen»: Tipp auf eine andere Reise → «Diese Reise öffnen» / «Bearbeiten».
- Zeitleiste: ein Punkt **pro Tag** (`TimelineDots.tsx`), Lücken nur für Besitzer als «+».
- Links: beliebig viele pro Beitrag (`LinksEditor.tsx`, `src/lib/links.ts`). Link-Baustein = `url` + Seitentitel in `text_content` (Edge Function `link-title`). Anzeige über `describeLink()`: bekannte Dienste mit Namen/Symbol, nie die ganze URL.
- Newsletter: Community-Konten abonnieren über den Follower-Link (`NewsletterCard.tsx` → Magic Link → `/abos`, `SubscriptionsPage.tsx`). Tabelle `trip_subscriptions`, Versand `supabase/functions/newsletter` (Cron täglich um 00:00 UTC; Häufigkeit `daily` oder `weekly` – «Bei jedem Beitrag» (`instant`) wurde 2026-12-22 zu `daily`; RPC `newsletter_due` liefert pro Abo die reifen Beiträge: seit 60 Min. unverändert über `posts.updated_at`, noch nicht in `newsletter_sent` – so geht jeder Beitrag pro Abo genau einmal raus, auch nach Bearbeiten; Vorschau mit `{"dryRun": true}` + Header `x-newsletter-secret` aus dem Vault). Admin-Liste im `TripEditorModal`. In der Follower-Ansicht wirbt `NewsletterHint.tsx` (wie die Home-Bildschirm-Karte) fürs Abo, solange nicht abonniert und nicht ausgeblendet. Mail-Layout = Startseite (Sand, Serif, Mint). Dieselbe Function schickt Erinnerungen «Bist du noch da?» an die Besitzer:innen, wenn seit `trips.reminder_days` Tagen (Standard 3, `null` = aus, einstellbar im `TripEditorModal`) kein Beitrag kam – RPC `trip_reminders_due`, höchstens eine pro Pause über `trips.reminder_sent_at`.
- Posten mit Fortschritt: Medien-Upload per XHR (`src/lib/uploadProgress.ts`, fetch kennt keinen Upload-Fortschritt), `Context.onProgress` → Anzeige im `ComposeModal` (Balken unter der Toolbar + Schritt/MB/Tempo). Entwürfe nur auf dem Gerät in IndexedDB (`src/lib/localDrafts.ts`, DB `littlefootnotes` Version 2, Store `drafts` für Text/Ort/Zeit, Store `draftFiles` für die Dateien als Blob); sichern über Abbrechen-Abfrage, Knopf im Dialog, Angebot nach Fehlschlag und automatisch alle 30 Sekunden sowie beim Wechsel in den Hintergrund (nur neuer Beitrag; `storeDraft(true)` im `ComposeModal`, Dateien nur bei Änderung neu geschrieben, «Verwerfen» nimmt die automatische Sicherung zurück); Liste `DraftsModal.tsx` über «N Entwürfe» im Feed; nach dem Posten wird der Entwurf gelöscht.
- In der Nähe entdecken: Kompass oben links im Feed → `NearbyModal.tsx`, Quellen in `src/lib/nearby.ts` (`NEARBY_SOURCES`; neue Quelle = weiterer Eintrag). «Reisende» = RPC `nearby_tips` (Links anderer Reisen, `private.clean_share_url` entfernt Tracking-Parameter, Ort auf ~1 km gerundet, frühestens 24 h, nur `visibility = 'followers'`, abschaltbar über `trips.share_tips`). Wikipedia über Edge Function `nearby` (verify_jwt), OpenStreetMap direkt aus dem Browser über Overpass (overpass-api.de antwortet Rechenzentren mit 406).
- Profilfoto: `profiles.avatar_path` → privater Bucket `avatars` (`<profil-id>/<uuid>.jpg`, 256 px, im Browser zugeschnitten; Policies: eigener Ordner schreiben, selbst und Mitreisende lesen). Funktionen in `src/lib/members.ts`, Anzeige in `PostCard` neben dem Namen (auch für Follower; `follower-api` signiert die Fotos).
- Signierte Bild-Adressen gelten 1 h: `useFreshSignedUrls()` (`src/lib/freshUrls.ts`) lädt Feed, Galerie und Follower-Ansicht neu, wenn die App nach > 45 Min. wieder sichtbar wird oder ein signiertes Bild nicht lädt. Service-Worker-Cache `wayfolio-media-v2`: Bilder per CORS geholt, nur Status 200 gespeichert, Schlüssel = Pfad ohne Token (früher `wayfolio-media` mit opaken Antworten – speicherte auch Fehler «abgelaufen» als «?»; wird in `main.tsx` gelöscht).
- Sparsame Medien (Egress): `media.variants` trägt neben `thumb` (480 px) auch `feed` (1080 px, Anzeige in Feed und Follower-Ansicht als `viewUrl`, das grosse Bild nur noch in Galerie-Vollbild und Instagram-Bild) und für Videos `poster` + `w`/`h` (Standbild, `posterUrl`/`ratio`). Videos laden erst beim Abspielen (`preload="none"`), im Galerie-Raster steht nur das Standbild. Neue Medien bekommen die Fassungen beim Upload (`uploadMedia`), ältere rüsten Reisende nebenbei nach (`src/lib/mediaVariants.ts`: Fotos nach dem Anzeigen aus dem Service-Worker-Cache, höchstens 60 pro Sitzung; Videos beim ersten Abspielen).
- Feed-Fenster: `Windowed.tsx` – in Feed und Follower-Ansicht sind nur Karten nahe am sichtbaren Bereich im DOM, der Rest sind Platzhalter mit gemessener Höhe; `WindowedList suspended` baut alle ab, solange ein Dialog offen ist. Kein `content-visibility` auf den Karten (kollidiert mit den Platzhaltern). `PhotoCarousel` lädt nur die aktuelle Folie ±1 (ohne `loading="lazy"`, das Firefox in seitlichen Scrollbereichen nicht lädt), merkt sich Seitenverhältnisse (`knownRatios`) und hat für Maus/Tastatur Pfeile, klickbare Punkte und ←/→. Absturz-Diagnose nur lokal: `src/lib/crashWatch.ts`, Anzeige unter Reisen.
- Anmeldung: Mail-Vorlagen in `supabase/templates/` (im Supabase-Dashboard unter Authentication › Emails einfügen) verlinken auf `/auth/confirm?token_hash=…&type=email&next=…` (`AuthConfirmPage.tsx`, `verifyOtp` mit `token_hash` – funktioniert in jedem Browser, eingelöst erst per Knopf, damit Link-Scanner ihn nicht verbrauchen; `next` steht unkodiert am Schluss). Zusätzlich `{{ .Token }}` als Code, einzugeben auf der Login-Seite (`verifyOtp` mit `email` + `token`).
- Desktop (≥ 900 px): Klasse `lf-column` auf `IonContent` legt den Inhalt in eine zentrierte Spalte (680 px, `lf-column--wide` 1040 px für Galerien); Kopfzeilen, Tab-Leiste und «+»-Knopf richten sich danach, die Tageszeitleiste läuft über die ganze Breite (`src/theme/variables.css`, Abschnitt «Desktop»). Dialoge 640 × bis 880 px. Karte und Startseite bleiben breit. Ionic React setzt `horizontal`, `collapse` usw. als Eigenschaften, nicht als Attribute: in CSS die Klassen (`fab-horizontal-end`, `header-collapse-condense`) verwenden.
- Teilen: `src/lib/share.ts` – ganze Reise (`/t/<token>`) oder nur ein Beitrag (`/p/<token>`). Instagram-Bild: `src/lib/shareImage.ts` (Canvas, Farben der Startseite) + `ShareImageModal.tsx`; Aktionen am Beitrag als `IonFabButton` in `PostCard.tsx`.
- Produktdokumente: `docs/vision.md`, `docs/requirements.md`, `docs/use_cases.md` + `docs/use_cases/`, `docs/backlog.md`, Konzepte `docs/konzept-*.md`. Bei neuen Funktionen Anforderungen und Use Cases nachführen.
- Routenbilder: automatische Kartenbilder wurden 2026-11-28 ausgebaut und die bestehenden am 2026-11-29 aus den Beiträgen entfernt (Sicherung in `backup.route_images_20261129`, Dateien im Bucket bleiben).
- Instagram: `src/lib/social.ts` (`@littefootnotes`) – Startseite (Kopfzeile, Schluss, Footer), Impressum, Follower-Ansicht; im Newsletter als Konstante `INSTAGRAM`. «Buy me a coffee» (`COFFEE_URL`, im Newsletter `COFFEE`): Startseite (Kasten im Schluss mit QR-Code `public/coffee-qr.webp` ab 900 px, dazu `LegalFooter`), Follower-Ansicht (Zeile über der Fusszeile), Newsletter (Absatz am Ende + Fusszeile, auch Nur-Text) und Erinnerung (Fusszeile).
- Startseite `/` ist auch für Angemeldete sichtbar (ausser in der installierten PWA, die startet auf `/feed`); wer über einen Anmeldelink mit Token in der Adresse auf `/` landet, kommt direkt in die App (`cameFromLogin` in `App.tsx`).
- Entwürfe mit Claude: Knopf «Mit Claude schreiben» in `ComposeModal.tsx` → `src/lib/aiDraft.ts` → Edge Function `ai-draft` (Prompt dort). Bilder werden im Browser auf 1024 px verkleinert, max. 4. Limit pro Tag über `ai_usage`. Nur mit Einwilligung: `profiles.ai_enabled_at` (Dialog über `useAiConsent().ensure()` in `src/lib/aiConsent.tsx`, die Function prüft es ebenfalls). Antwort als strukturierte Ausgabe (`output_config.format`, JSON-Schema `title`/`text`), `max_tokens` grosszügig, weil das Nachdenken mitzählt. Der Prompt besteht aus festem Rahmen + Schreibstil: Standard in der Function (`DEFAULT_STYLE`) und gleichlautend in `aiDraft.ts` (`DEFAULT_AI_STYLE`), überschreibbar pro Person in `profiles.ai_style` (`AiStyleModal.tsx`, Reisen › Dein Profil). Mit vorhandenem Text Parameter `action` (`proofread`, `shorten`, `lengthen`, `rewrite` + `instruction`). Modus `recap` («Rückblick der letzten Tage» im Claude-Menü eines leeren Beitrags): fasst Beiträge seit dem letzten Rückblick (`background`, max. 14 Tage) zusammen; gepostet wird er als `background`. Embeds auf `post_blocks` immer mit `post_blocks!post_blocks_post_id_fkey` (zwei Fremdschlüssel zu `posts`).
- Ladeanimation: `PageSpinner.tsx` (Camper auf der Strasse), respektiert `prefers-reduced-motion`. Derselbe Camper (`CamperScene`) zeigt sich beim Ziehen zum Aktualisieren (`CamperRefresher.tsx`) und ist App-Icon und Favicon; PNGs mit `rsvg-convert` aus den SVGs in `public/` erzeugen.

## Regeln

- **Nur den Publishable Key** im Frontend. Secret Key, Service-Role-Key, SMTP-Passwörter und API-Keys (z. B. Claude/Anthropic) nie einchecken, nie ins Frontend – nur als Supabase-Secret für Edge Functions.
- Schemaänderungen immer als Datei in `supabase/migrations/` (Zeitstempel-Präfix) **und** im Projekt einspielen. Jede neue Tabelle mit RLS; danach Advisors prüfen.
- Follower haben kein Konto: kein `anon`-Zugriff auf Reisedaten, alles über `follower-api` mit Secret-Link-Prüfung. Nach Änderungen die Function neu deployen.
- Keine Download-Knöpfe für Fotos in der Follower-Ansicht.
- Echte Reisedaten (Reise «Michelle & Sandro in Aotearoa») nur lesen; Änderungen nur nach Rückfrage. Für Tests das Testkonto verwenden und Testdaten danach löschen.
- Personenfotos aus echten Reisen nicht ohne Zustimmung auf der Produktseite verwenden.
- Produktseite: App-Bilder in `public/screens/` (390 × 844, WebP) immer im festen Seitenverhältnis zeigen, nie verzerren. Sie gehören nicht in den Precache des Service Workers.
- Öffentliche Reisen (Abo) sind **noch nicht gebaut** – auf der Startseite als «Bald verfügbar» mit Warteliste (`waitlist`) kennzeichnen.

## Plugins

`.claude/settings.json` bindet den Marketplace `liitu-ch/liitu-ai-architect-marketplace` ein und aktiviert `ai-architect-core`, `-testing`, `-dev-tools` und `-product` (Slash-Befehle wie `/ai-requirements`, `/ai-playwright-test`, `/ai-commit`, `/ai-product-backlog`).

## Commits und Deploy

- Autor: `Sandro Scalco <sandro.scalco@liitu.ch>`. Push auf `main` deployt automatisch über GitHub Actions auf `littlefootnotes.app`; danach prüfen, dass das neue Bundle live ist.
