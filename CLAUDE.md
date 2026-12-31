# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Little Footnotes** ist ein Reisetagebuch: Reisende mit Konto schreiben, Familie und Freunde lesen per Secret Link ohne Konto. Eine Codebasis für Web-App/PWA und iOS-App, Backend Supabase. Funktionsübersicht: README.md.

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
npm run lint                        # oxlint
npm run cap:sync                    # iOS: Web-App bauen und nach ios/ kopieren
```

Eine Testsuite gibt es noch nicht (kein `npm test`). Geprüft wird mit Typen, Lint, Build und Playwright-Skripten gegen die Vorschau mit nachgestelltem Server; SQL-Funktionen in einer Transaktion mit erfundenen Konten, die zurückgerollt wird.

Vor jedem Commit bauen. UI-Änderungen mit Playwright prüfen (Viewport 390 × 844), hell und dunkel; lokal mit Chrome `--use-angle=swiftshader`, in der Cloud ist Chromium vorinstalliert.

## Neue Funktionen dokumentieren

Gilt für jede neue oder geänderte Funktion, im selben Pull Request wie der Code:

1. **Anforderungen** mit dem Skill `/ai-architect-core:requirements` in `docs/requirements.md`: nächste freie Nummer (FR/NFR/C), eine Anforderung pro Zeile, Status setzen.
2. **Use Case** mit dem Skill `/ai-architect-core:use-case-spec` in `docs/use_cases/UC-XXX-….md`: neu anlegen oder den bestehenden nachführen (Abläufe, Regeln BR-XXX), dazu Diagramm und Tabelle in `docs/use_cases.md`.
3. **README.md**: Funktionsübersicht, bei neuen Edge Functions oder Tabellen auch «Datenbank und Server».
4. **CLAUDE.md**: nur, was man aus dem Code nicht rasch erkennt.
5. **Datenschutzerklärung** (`LegalPage.tsx`, `STAND`), wenn Daten neu bearbeitet, anders aufbewahrt oder gelöscht werden.

Überholte Stellen korrigieren statt nur Neues anzuhängen.

## Architektur in Kürze

**Das Wichtigste zuerst**

- Zwei getrennte Wege zu den Daten: Reisende greifen mit ihrem Konto direkt auf Supabase zu (RLS). Follower haben kein Konto und lesen nur über die Edge Function `follower-api`, die den Secret Link prüft. Änderungen am Beitrag betreffen fast immer beide: `src/lib/updates.ts` und `follower-api` (+ `src/lib/follower.ts`).
- Einstieg `src/App.tsx`: öffentliche Seiten nach Pfad (`/`, `/t/`, `/p/`, `/datenschutz` …), sonst Anmeldung → `TripProvider` (aktuelle Reise) → Tabs Feed, Karte, Galerie, Reisen.
- Neue Beiträge sowie neue und geänderte Reisen gehen nie direkt an den Server, sondern über den Ausgang (`src/lib/outbox.ts`). Bestehende Beiträge bearbeiten braucht Netz.
- Dieselbe Oberfläche läuft im Browser und in der iOS-App; Unterschiede hängen an `isNativeApp()`.

**Einzelne Bereiche**

- Ionic React 9 im iOS-Modus, React Router 6, Vite, vite-plugin-pwa (`registerType: 'prompt'`, Update-Hinweis über `src/lib/pwaUpdate.ts`).
- Supabase (`fmafhdivuooqfixoozmi`, eu-central-2): Postgres/PostGIS mit RLS, privater Bucket `media`, Edge Function `follower-api`.
- Eine Beitragsart: `ComposeModal.tsx` → `queuePost()` in `src/lib/outbox.ts` (Ausgang, siehe unten), `posts.kind = 'feed'` (Ausnahme: Rückblicke `background`; Entscheidungen `poll` wurden 2026-11-27 ausgebaut, Tabellen bleiben leer bestehen). Titel optional, die Karte zeigt sonst den Ort. Ort automatisch (GPS/Foto-EXIF) oder manuell, Zeitpunkt frei (Rückdatieren, Minuten in 5er-Schritten). Medien per `IonReorderGroup` sortierbar; beim Bearbeiten tauscht `reorderMedia()` nur die Positionen der Medienbausteine (zweistufig wegen `unique (post_id, position)`). Alte `route_update`/`story` wurden migriert (Sicherung in `backup.posts_kind_title_20261125`).
- Aktuelle Reise: pro Browser in `localStorage` (`wayfolio-current-trip`). Ohne gültige Wahl nimmt `pickDefaultTrip()` in `src/lib/trip.tsx` die Reise mit dem jüngsten Beitrag, sonst eine laufende, sonst die neueste. Wechseln unter «Reisen»: Tipp auf eine andere Reise → «Diese Reise öffnen» / «Bearbeiten».
- Stufe: `trips.plan` (`backpacker` Standard, `camper`, `glamping`) vergibt nur der Betrieb per SQL (`update public.trips set plan = … where …`); der Trigger `private.protect_trip_plan` verhindert Änderungen aus der App. `trips.is_public` (nur Glamping per Check, nur Owner) setzt der Schalter «Reise öffentlich machen» im `TripEditorModal` nach einer Bestätigung (`setTripPublic()` in `src/lib/trip.tsx`). Öffentliche Seiten sind noch nicht gebaut – der Schalter merkt sich nur die Wahl.
- Zeitleiste: ein Punkt **pro Tag** (`TimelineDots.tsx`), Lücken nur für Besitzer als «+».
- Links: beliebig viele pro Beitrag (`LinksEditor.tsx`, `src/lib/links.ts`). Link-Baustein = `url` + Seitentitel in `text_content` (Edge Function `link-title`). Anzeige über `describeLink()`: bekannte Dienste mit Namen/Symbol, nie die ganze URL.
- Newsletter: Community-Konten abonnieren über den Follower-Link (`NewsletterCard.tsx` → Magic Link → `/abos`, `SubscriptionsPage.tsx`). Der Abo-Wunsch wird zusätzlich auf dem Server vorgemerkt (`follower-api` Aktion `subscribe_intent` → Tabelle `subscription_intents`, 14 Tage) und nach der Anmeldung per RPC `claim_subscriptions()` eingelöst (`useClaimedSubscriptions` in `App.tsx`) – so klappt es auch, wenn der Anmeldelink in einem anderen Browser aufgeht. Ohne Reise fragt `CreateTripPage.tsx` zuerst «Eine eigene Reise starten» / «Einer Reise folgen». Tabelle `trip_subscriptions`, Versand `supabase/functions/newsletter` (Cron täglich um 00:00 UTC; Häufigkeit `daily` oder `weekly` – «Bei jedem Beitrag» (`instant`) wurde 2026-12-22 zu `daily`; RPC `newsletter_due` liefert pro Abo die reifen Beiträge: seit 60 Min. unverändert über `posts.updated_at`, noch nicht in `newsletter_sent` – so geht jeder Beitrag pro Abo genau einmal raus, auch nach Bearbeiten; Vorschau mit `{"dryRun": true}` + Header `x-newsletter-secret` aus dem Vault). Admin-Liste im `TripEditorModal`. In der Follower-Ansicht wirbt `NewsletterHint.tsx` (wie die Home-Bildschirm-Karte) fürs Abo, solange nicht abonniert und nicht ausgeblendet. Mail-Layout = Startseite (Sand, Serif, Mint). Dieselbe Function schickt Erinnerungen «Bist du noch da?» an die Besitzer:innen, wenn seit `trips.reminder_days` Tagen (Standard 3, `null` = aus, einstellbar im `TripEditorModal`) kein Beitrag kam – RPC `trip_reminders_due`, höchstens eine pro Pause über `trips.reminder_sent_at`.
- Posten mit Fortschritt: Medien-Upload per XHR (`src/lib/uploadProgress.ts`, fetch kennt keinen Upload-Fortschritt), `Context.onProgress` → Anzeige im `ComposeModal` (Balken unter der Toolbar + Schritt/MB/Tempo). Entwürfe nur auf dem Gerät in IndexedDB (`src/lib/localDrafts.ts`, DB `littlefootnotes` Version 2, Store `drafts` für Text/Ort/Zeit, Store `draftFiles` für die Dateien als Blob); sichern über Abbrechen-Abfrage, Knopf im Dialog, Angebot nach Fehlschlag und automatisch alle 30 Sekunden sowie beim Wechsel in den Hintergrund (nur neuer Beitrag; `storeDraft(true)` im `ComposeModal`, Dateien nur bei Änderung neu geschrieben, «Verwerfen» nimmt die automatische Sicherung zurück); Liste `DraftsModal.tsx` über «N Entwürfe» im Feed; nach dem Posten wird der Entwurf gelöscht.
- In der Nähe entdecken: Kompass oben links im Feed → `NearbyModal.tsx`, Quellen in `src/lib/nearby.ts` (`NEARBY_SOURCES`; neue Quelle = weiterer Eintrag). «Reisende» = RPC `nearby_tips` (Links anderer Reisen, `private.clean_share_url` entfernt Tracking-Parameter, Ort auf ~1 km gerundet, frühestens 24 h, nur `visibility = 'followers'`, abschaltbar über `trips.share_tips`). Wikipedia über Edge Function `nearby` (verify_jwt), OpenStreetMap direkt aus dem Browser über Overpass (overpass-api.de antwortet Rechenzentren mit 406).
- Ausgang (offline posten): `src/lib/outbox.ts` nimmt **jeden** neuen Beitrag sowie neue/geänderte Reisen auf, sichert sie auf dem Gerät (`durableStore.ts`: iOS Dateisystem, Browser IndexedDB `littlefootnotes-outbox`) und lädt sie hoch, sobald Netz da ist. IDs und Bucket-Pfade entstehen beim Erfassen, «gibt es schon» (23505, «already exists») gilt als erledigt, `published_at` wird erst zuletzt gesetzt – jeder Schritt muss beliebig oft laufen dürfen. Pro Browser sendet nur ein Tab (`navigator.locks`). Reisen gehen vor ihren Beiträgen; `trip.tsx` legt Vorgemerktes über die Liste (`withQueued`). Anzeige: `QueuedPosts.tsx`. Verbindung immer über `isOnline()`/`useOnline()` aus `offline.ts`, nie `navigator.onLine`.
- iOS-App (Capacitor 8, `ios/`, SPM): Anleitung im README. `isNativeApp()` in `src/lib/platform.ts`; `appUrl()` = öffentliche Adresse für Links nach aussen, `localUrl()` = Weiterleitungen in der App. Nativ: Anmeldung in Preferences (`supabase.ts`), kein Service Worker → Bilder über `CachedImg`/`mediaCache.ts` (für signierte Bilder immer `CachedImg` statt `<img>`), Teilen über `openShareSheet()` (`shareSheet.ts`), keine Produktseite, kein Kaffee-Link (Apple-Regeln), Anmeldung per Code oder Passwort. Offline mit abgelaufenem Token gilt die gespeicherte Sitzung (`readStoredSession`). Berechtigungstexte in `Info.plist`, Datenschutz-Manifest `PrivacyInfo.xcprivacy`. `CapApp-SPM/Package.swift` nie von Hand ändern (`npx cap sync`). `.github/workflows/ios.yml` kompiliert und startet die App im Simulator.
- Konto löschen (App-Store-Pflicht 5.1.1): `DeleteAccountModal.tsx` (Tab Reisen, Willkommensseite, «Meine Abos») → `src/lib/account.ts` → Edge Function `delete-account` (verify_jwt aus, prüft die Anmeldung selbst) → `public.delete_account(user, keep_posts)` (nur Service Role, eine Transaktion). Reisen ohne Mitreisende werden gelöscht, andere gehen an die Person, die am längsten mitreist; eigene Beiträge darin löschen oder ohne Namen behalten, darum dürfen `posts.author_id`, `media.uploaded_by`, `checkins.author_id` leer sein. Dateien über die Liste `storage_deletions`, Reste holt der Cron-Job `storage-deletions` täglich (gleiches Geheimnis wie der Newsletter). Neue Tabellen mit Personenbezug: Löschregel (`on delete …`) setzen oder in `delete_account` aufnehmen, und Ziffer 7 der Datenschutzerklärung nachführen.
- Profilfoto: `profiles.avatar_path` → privater Bucket `avatars` (`<profil-id>/<uuid>.jpg`, 256 px, im Browser zugeschnitten; Policies: eigener Ordner schreiben, selbst und Mitreisende lesen). Funktionen in `src/lib/members.ts`, Anzeige in `PostCard` neben dem Namen (auch für Follower; `follower-api` signiert die Fotos).
- Signierte Bild-Adressen gelten 1 h: `useFreshSignedUrls()` (`src/lib/freshUrls.ts`) lädt Feed, Galerie und Follower-Ansicht neu, wenn die App nach > 45 Min. wieder sichtbar wird oder ein signiertes Bild nicht lädt. Service-Worker-Cache `wayfolio-media-v2`: Bilder per CORS geholt, nur Status 200 gespeichert, Schlüssel = Pfad ohne Token (früher `wayfolio-media` mit opaken Antworten – speicherte auch Fehler «abgelaufen» als «?»; wird in `main.tsx` gelöscht).
- Sparsame Medien (Egress): `media.variants` trägt neben `thumb` (480 px) auch `feed` (1080 px, Anzeige in Feed und Follower-Ansicht als `viewUrl`, das grosse Bild nur noch in Galerie-Vollbild und Instagram-Bild) und für Videos `poster` + `w`/`h` (Standbild, `posterUrl`/`ratio`). Videos laden erst beim Abspielen (`preload="none"`), im Galerie-Raster steht nur das Standbild. Videos wurden 2026-12-30 ausgebaut: kein Upload mehr (`NO_VIDEO`/`isVideo` in `updates.ts`), bestehende bleiben abspielbar. Neue Fotos bekommen die Fassungen beim Upload (`uploadMedia`), ältere rüsten Reisende nebenbei nach (`src/lib/mediaVariants.ts`: Fotos nach dem Anzeigen aus dem Service-Worker-Cache, höchstens 60 pro Sitzung; Videos beim ersten Abspielen).
- Feed-Fenster: `Windowed.tsx` – in Feed und Follower-Ansicht sind nur Karten nahe am sichtbaren Bereich im DOM, der Rest sind Platzhalter mit gemessener Höhe; `WindowedList suspended` baut alle ab, solange ein Dialog offen ist. Kein `content-visibility` auf den Karten (kollidiert mit den Platzhaltern). `PhotoCarousel` lädt nur die aktuelle Folie ±1 (ohne `loading="lazy"`, das Firefox in seitlichen Scrollbereichen nicht lädt), merkt sich Seitenverhältnisse (`knownRatios`) und hat für Maus/Tastatur Pfeile, klickbare Punkte und ←/→. Absturz-Diagnose nur lokal: `src/lib/crashWatch.ts`, Anzeige unter Reisen.
- Anmeldung: Mail-Vorlagen in `supabase/templates/` (im Supabase-Dashboard unter Authentication › Emails einfügen) verlinken auf `/auth/confirm?token_hash=…&type=email&next=…` (`AuthConfirmPage.tsx`, `verifyOtp` mit `token_hash` – funktioniert in jedem Browser, eingelöst erst per Knopf, damit Link-Scanner ihn nicht verbrauchen; `next` steht unkodiert am Schluss). Zusätzlich `{{ .Token }}` als Code, einzugeben auf der Login-Seite (`verifyOtp` mit `email` + `token`). Optional ein Passwort: `PasswordModal.tsx` (Reisen › Dein Profil) → `setPassword()` in `src/lib/auth.tsx` (mind. 10 Zeichen, `user_metadata.has_password` nur für die Beschriftung), Anmeldung über den Umschalter «Mit Passwort anmelden» auf der Login-Seite; «vergessen» = per Link anmelden und neu festlegen. Der Schutz gegen geleakte Passwörter braucht den Pro-Plan und ist aus.
- Desktop (≥ 900 px): Klasse `lf-column` auf `IonContent` legt den Inhalt in eine zentrierte Spalte (680 px, `lf-column--wide` 1040 px für Galerien); Kopfzeilen, Tab-Leiste und «+»-Knopf richten sich danach, die Tageszeitleiste läuft über die ganze Breite (`src/theme/variables.css`, Abschnitt «Desktop»). Dialoge 640 × bis 880 px. Karte und Startseite bleiben breit. Ionic React setzt `horizontal`, `collapse` usw. als Eigenschaften, nicht als Attribute: in CSS die Klassen (`fab-horizontal-end`, `header-collapse-condense`) verwenden.
- Teilen: `src/lib/share.ts` – ganze Reise (`/t/<token>`) oder nur ein Beitrag (`/p/<token>`). Instagram-Bild: `src/lib/shareImage.ts` (Canvas, Farben der Startseite) + `ShareImageModal.tsx`; Aktionen am Beitrag als `IonFabButton` in `PostCard.tsx`.
- Produktdokumente: `docs/vision.md`, `docs/requirements.md`, `docs/use_cases.md` + `docs/use_cases/`, `docs/backlog.md`, Konzepte `docs/konzept-*.md`.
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
- Die Abos Camper und Glamping (öffentliche Reisen) sind **noch nicht gebaut** – auf der Startseite als «Bald verfügbar» mit Warteliste (`waitlist`) kennzeichnen. Stufen, Preise und Kostenrechnung: `docs/konzept-preismodell.md`; die Limiten von Backpacker werden noch nicht durchgesetzt.

## Plugins

`.claude/settings.json` bindet den Marketplace `liitu-ch/liitu-ai-architect-marketplace` ein und aktiviert `ai-architect-core`, `-testing`, `-dev-tools` und `-product` (Slash-Befehle wie `/ai-requirements`, `/ai-playwright-test`, `/ai-commit`, `/ai-product-backlog`).

## Commits und Deploy

- Autor: `Sandro Scalco <sandro.scalco@liitu.ch>`. Push auf `main` deployt automatisch über GitHub Actions auf `littlefootnotes.app`; danach prüfen, dass das neue Bundle live ist.
