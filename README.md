# Little Footnotes

**Bewusst reisen. Momente teilen mit denen, die euch wichtig sind.**

Little Footnotes ist ein Open-Source-Reisetagebuch als Progressive Web App (PWA). Reisende halten unterwegs mit wenigen Tipps fest, wo sie sind und was sie erleben. Familie und Freunde lesen per Secret Link mit – im Browser, ohne App und ohne Konto. Es gibt keine Likes, keine Followerzahlen und keinen Algorithmus. Auf Wunsch ist Little Footnotes KI-gestützt: Claude schreibt aus Stichworten und Fotos Entwürfe, liest Korrektur oder fasst die letzten Tage zusammen – nur mit Einwilligung, jederzeit ausschaltbar.

Die Daten liegen in Zürich und werden nicht weiterverwendet: kein KI-Training, kein Verkauf an Dritte. Ausnahmen lösen die Reisenden selbst aus – mit der Schreibhilfe (Text und Fotos gehen dann zur Verarbeitung an Anthropic) oder wenn sie Bilder auf Instagram oder anderen Plattformen teilen.

Live: **https://littlefootnotes.app**

## Funktionen

**Für Reisende (mit Konto; Anmeldung per E-Mail-Link, Code oder Passwort)**

- **Beitrag:** eine einzige Art, Inhalte zu erfassen – Titel (optional, sonst der Ort), Text, Fotos, Links, Ort und Zeitpunkt. Der Ort kommt automatisch per GPS oder aus den Fotodaten und lässt sich per Suche oder Pin ändern; die Uhrzeit wählt man in 5-Minuten-Schritten. Fotos und Audio lassen sich beim Erfassen und Bearbeiten über den Griff rechts in die gewünschte Reihenfolge ziehen.
- **Newsletter-Abos sehen:** Im Reise-Editor (Reisen › Reise antippen) stehen alle Abonnent:innen mit Name, E-Mail, Häufigkeit und Status; einzelne lassen sich entfernen. Ältere, nie bestätigte Anmeldungen erscheinen als «E-Mail nicht bestätigt».
- **Links:** Beiträge können mehrere Links haben (Unterkunft, Museum, Google-Maps-Ort, Instagram-Profil …). Angezeigt wird nie die ganze Adresse, sondern ein Symbol, darunter der Dienst: bei Google Maps der Ortsname, bei Airbnb/Booking die Unterkunft (z. B. «Apartment · Kerikeri»), bei Instagram «@profil», sonst der Seitentitel. Titel liest die Edge Function `link-title` beim Speichern; ältere Links ohne Titel ergänzt die App einmalig im Hintergrund.
- **Mit Claude schreiben:** Im Beitrags-Dialog machen ein paar Stichworte und/oder Fotos auf Knopfdruck einen ausformulierten Entwurf (Titel + Text, Schweizer Rechtschreibung, Stil der bisherigen Beiträge). Der Entwurf lässt sich anpassen oder rückgängig machen; gespeichert wird erst beim Posten.
- **Mit Claude überarbeiten:** Steht schon Text im Beitrag, öffnet der Claude-Knopf eine Auswahl: Korrekturlesen, Kürzen, Länger, Umformulieren (mit eigenem Änderungswunsch) oder aus Stichworten neu schreiben.
- **Einwilligung:** Beim ersten Gebrauch erklärt ein Dialog, welche Daten an Anthropic gehen; erst nach «Ja, aktivieren» wird `profiles.ai_enabled_at` gesetzt (auch serverseitig geprüft). Ein- und ausschalten unter Reisen › Dein Profil.
- **Rückblick mit Claude:** im Claude-Menü eines leeren Beitrags. Claude fasst alle Beiträge seit dem letzten Rückblick (höchstens 14 Tage) (Orte, Texte, bis zu vier Fotos) zu einer Vorlage zusammen; sie öffnet sich als normaler Beitrag zum Bearbeiten und lässt sich danach nochmals mit Claude überarbeiten.
- **Ort und Zeit frei wählbar:** Beiträge lassen sich rückwirkend erfassen; Ort und Aufnahmezeit werden wenn möglich aus den Foto-Metadaten (EXIF) übernommen. Beiträge sind nachträglich bearbeitbar.
- **Feed mit Zeitleiste:** einheitliche Karten (Bild oben, Titel, Ort, Metazeile). Im Kopf eine Zeitleiste mit **einem Punkt pro Tag** (erstes Foto des Tages, Zähler bei mehreren Beiträgen); fehlende Tage erscheinen als gestrichelter Punkt mit «+» zum Nachtragen. Feed und Zeitleiste scrollen synchron.
- **Karte:** Route aller Orte (MapLibre + OpenFreeMap), Fotos als Marker, Tipp auf einen Ort öffnet ein Sheet mit allen Beiträgen von dort.
- **Galerie** aller Fotos der Reise.
- **Teilen:** über die Share-API (z. B. WhatsApp) mit Einleitung «Wir sind heute hier.» bzw. «Wir haben ein Update für euch». Wahlweise mit dem Link zur ganzen Reise oder mit einem **eigenen Secret Link nur für diesen Beitrag**. Beitrags-Links lassen sich sperren.
- **Bild für Instagram:** Der Teilen-Knopf am Beitrag erzeugt ein Bild im Stil der Startseite (Sand, Serif, Mint) mit Reisetag, Datum und Ort – als Story (1080 × 1920) oder Feed-Beitrag (1080 × 1350), in sechs Farbdesigns («Foto»: Farbverlauf aus dem gewählten Foto, dazu Sand, Nacht, Mint, Terrakotta, Salbei; die Wahl merkt sich das Gerät) und mit wählbarem Symbol oben rechts in vier Gruppen: Unterwegs (Sonne, Mond, Palme, Camper, Zelt …), Tiere (Elefant, Giraffe, Löwe, Wal, Pinguin …), Aktivitäten (Skifahren, Biken, Wandern, Surfen, Tennis …) und Essen & Trinken (Fleisch, Fisch, Pommes, Drink, Bier, Wein …) – oder keines. Ein Teil der Symbole stammt aus Tabler Icons (MIT). Bei mehreren Fotos wählt man das Motiv. Das Bild entsteht im Browser und geht über das Teilen-Menü an Instagram (ohne Teilen-Menü: Download).
- **Aktionen am Beitrag:** zwei kleine FAB-Knöpfe – Teilen (Link oder Instagram-Bild) oben links im Bild, «…» (Bearbeiten, Beitrags-Links sperren, Löschen) an der unteren Bildkante; ohne Bild beide oben rechts.
- **Mitreisende** per Einladung.
- **Profilfoto:** unter Reisen › Dein Profil wählen, ändern oder entfernen. Es wird im Browser quadratisch auf 256 px zugeschnitten, privat gespeichert (Bucket `avatars`) und an jedem Beitrag klein neben dem Namen gezeigt – für Mitreisende und Follower. Ohne Foto erscheint der Anfangsbuchstabe.
- **Fortschritt und Entwürfe:** Beim Posten zeigt der Dialog, welches Foto hochlädt, wie viel schon übertragen ist und wie schnell. Bei schlechtem Netz lässt sich ein Beitrag mit allen Fotos als Entwurf auf dem Gerät sichern (IndexedDB, mehrere pro Reise) – auch automatisch angeboten, wenn das Posten scheitert. Im Feed: «N Entwürfe auf diesem Gerät». Während des Schreibens sichert die App einen neuen Beitrag alle 30 Sekunden automatisch als Entwurf, damit nach einem Neuladen der Seite nichts verloren ist.
- **Ohne Netz posten:** Neue Beiträge und Reisen warten auf dem Gerät («Wartet auf Netz» im Feed) und gehen von selbst hoch, sobald Netz da ist – auch nach einem Abbruch genau einmal. Bereits veröffentlichte Beiträge lassen sich nur mit Netz ändern.
- **In der Nähe entdecken:** Kompass oben links im Feed. Rund um den Standort (sonst den letzten Ort der Reise) drei Reiter: «Reisende» (Links aus Beiträgen anderer Reisen – ohne Namen, Texte oder Fotos, Ort auf ~1 km gerundet, frühestens 24 h später; pro Reise abschaltbar unter Reise bearbeiten › «Links als Tipps teilen»), «Wikipedia» und «Orte» (OpenStreetMap). Umkreis 5–50 km.
- **Erinnerung bei Funkstille:** Kommt bei einer laufenden Reise 3 Tage lang kein Beitrag, bekommen die Besitzer:innen eine Mail «Bist du noch da?». Höchstens eine pro Pause; unter Reise bearbeiten › Erinnerung auf 2, 3, 5 oder 7 Tage stellen oder ausschalten.
- **Mehrere Reisen und Stufe:** Unter Reisen zwischen Reisen wechseln und neue anlegen. Bei der Stufe Glamping gibt es den Schalter «Reise öffentlich machen» (nur Besitzer:in, mit Bestätigung; die öffentlichen Seiten sind noch nicht gebaut).
- **Anmeldung:** Der Link aus der E-Mail funktioniert in jedem Browser, der Code auch auf einem anderen Gerät und in der iOS-App. Ist die iOS-App installiert, öffnet der Link sie direkt (siehe «Universal Links»). Unter Reisen › Dein Profil lässt sich zusätzlich ein Passwort festlegen.
- **Konto löschen:** ganz unten unter Reisen (ohne Reise auf der Willkommensseite oder unter «Meine Abos»). Die App zeigt vorher, was mit jeder Reise passiert: Reisen ohne Mitreisende werden samt Fotos gelöscht, gemeinsame gehen an die Person, die am längsten mitreist; die eigenen Beiträge darin kann man löschen oder ohne Namen stehen lassen.
- **Hilfe und Kontakt:** `/hilfe`, ohne Anmeldung erreichbar; im Tab «Reisen», in der Fusszeile der Startseite und als Support-Link im App Store.
- **PWA:** installierbar auf dem Home-Bildschirm, offline nutzbar (zuletzt geladene Beiträge, Fotos, Kartenkacheln; Beiträge und Reisen erfassen, hochgeladen wird später), Hinweis bei neuen Versionen.

**Für Familie und Freunde (ohne Konto)**

- Ein Link `/t/<token>` öffnet das Tagebuch; die Karte öffnet sich mit einem Tipp auf den Ort eines Beitrags (oben rechts steht nur noch die Glocke für den Newsletter), zurück geht es mit «‹ Tagebuch» (keine separate Fotogalerie); ein Beitrags-Link `/p/<token>` zeigt nur diesen einen Beitrag.
- Tipp auf einen Ort springt auf der Karte genau dorthin.
- Kein Download-Knopf für Fotos.
- **Newsletter mit eigenem Konto:** Glocke oben rechts im Reise-Link (oder «Updates per E-Mail erhalten» unten) öffnet «Updates per E-Mail» als Blatt; die Glocke ist ausgefüllt, wenn das Gerät die Reise schon abonniert hat. Darin: Häufigkeit wählen (täglich oder wöchentlich), E-Mail eingeben. Supabase schickt einen Bestätigungs-Link; damit ist das Konto angelegt und das Abo aktiv, auch wenn der Link in einem anderen Browser aufgeht. Eine Karte im Tagebuch weist einmalig darauf hin und lässt sich ausblenden. Unter `/abos` («Meine Abos») verwaltet man alle abonnierten Reisen (Häufigkeit, Pausieren, Beenden) und seinen Namen. Ein Konto kann mehrere Reisen abonnieren und später auch eigene anlegen.

**Produktseite (`/`)**

- App-Icon und Favicon: der Camper aus der Ladeanimation (`public/icon.svg`, `icon-maskable.svg`, `favicon.svg`, daraus die PNGs).
- Positionierung als Open-Source-Reisetagebuch für bewusstes Reisen, Boho-/Travel-Design.
- Sprachen Deutsch, Englisch, Französisch, Spanisch; helles und dunkles Design (Wahl wird im Browser gespeichert); Kopfzeile bleibt beim Scrollen oben.
- Echte App-Bilder einer Demo-Reise Zürich → Dubai → Auckland → Wellington.
- Vergleichstabelle «Little Footnotes im Vergleich» gegenüber typischen Reise-Apps (ohne Namen): Likes/Algorithmus, Mitlesen ohne Konto, Datenstandort, KI-Training, Verkauf an Dritte, Open Source, KI-Schreibhilfe, E-Mail-Updates, Kosten – mit dem Datenversprechen darunter.
- Angemeldete sehen die Startseite ebenfalls, mit «Zur App».
- «Buy me a coffee» auf der Startseite (mit QR-Code am Computer), in der Follower-Ansicht und im Newsletter; nicht in der iOS-App (Apple-Regeln).
- Die App selbst ist derzeit nur auf Deutsch.

## Preise

| | Backpacker | Camper | Glamping |
| --- | --- | --- | --- |
| Preis | kostenlos | CHF 5 pro Monat, **bald verfügbar** | CHF 15 pro Monat, **bald verfügbar** |
| Umfang | 1 Beitrag pro Tag, 1 Foto | 3 Beiträge pro Tag, 3 Fotos pro Beitrag | unbegrenzt, öffentliche Reise |
| Status | umgesetzt (Limiten gelten noch nicht) | noch nicht gebaut | noch nicht gebaut |

Herleitung und Kostenrechnung: `docs/konzept-preismodell.md`. Interessierte tragen sich auf der Startseite in eine Warteliste ein.

Follower zahlen nie.

## Tech-Stack

| Bereich | Technologie |
| --- | --- |
| Web-App | Ionic React 9 (iOS-Modus), React Router 6, TypeScript, Vite |
| PWA | vite-plugin-pwa (Workbox, `registerType: 'prompt'`) |
| Backend | Supabase: Postgres + PostGIS, Auth, Storage, Edge Functions – Region Zürich (eu-central-2) |
| Karten | MapLibre GL, OpenFreeMap, Nominatim (Suche und Ortsnamen) |
| KI-Entwürfe | Claude (Anthropic API) über die Edge Function `ai-draft` |
| E-Mail | Supabase Auth über SMTP von Infomaniak (`team@littlefootnotes.app`) |
| Hosting | GitHub Pages mit eigener Domain, Deploy über GitHub Actions |
| iOS-App | Capacitor 9 mit Swift Package Manager (`ios/`), Ausgang im Dateisystem, Anmeldung in Preferences; Design von iOS 27 (Liquid Glass) mit `@rdlabo/ionic-theme-ios27` |

## Lokal starten

```bash
npm install
cp .env.example .env.local   # Supabase-URL und Publishable Key
npm run dev                  # http://localhost:5173
BASE_PATH=/ npm run build    # Produktions-Build inkl. Service Worker
BASE_PATH=/ npx vite preview --port 4173
npm test                     # Unit-Tests
npx playwright install chromium   # einmalig
npm run test:e2e             # Browser-Tests gegen den Build
```

Was wie getestet wird, steht in [TESTING.md](TESTING.md). Ins Frontend gehört nur der **Publishable Key**. Der Secret Key (`sb_secret_…`) wird nie eingecheckt.

## Projektstruktur

```
src/
  App.tsx                Routen: Startseite, /login, /impressum, /datenschutz, /t/, /p/, /g/ und Tabs (feed, karte, galerie, reise)
  pages/                 LandingPage (+ landingI18n.ts), FeedPage, MapPage, GalleryPage, TripSettingsPage,
                         FollowerPage (/t/), SharedPostPage (/p/), PublicGalleryPage (/g/, alt), LegalPage, LoginPage
  components/            PostCard, ComposeModal, LocationPicker, DateTimeSheet, LocationSheet,
                         RouteMap, TimelineDots, GalleryGrid, PageSpinner (Camper-Ladeanimation), UpdateBanner …
  lib/                   updates.ts (Beiträge, Medien, Links), share.ts, follower.ts, map.ts, geo.ts, offline.ts,
                         outbox.ts (Ausgang ohne Netz), account.ts (Konto löschen), pwaUpdate.ts, location.ts …
  theme/variables.css    Farben (Mint #11a683 / dunkel #5ee0b5)
  theme/ios27.ts, .css   Design von iOS 27, nur in der iOS-App geladen
public/screens/          App-Bilder für die Startseite (390 × 844, WebP)
e2e/                     Browser-Tests (Playwright); Unit-Tests liegen neben dem Code
supabase/migrations/     Datenbankschema mit Row-Level-Security
supabase/functions/follower-api/   Zugriff für Follower ohne Konto
supabase/functions/ai-draft/       Beitragsentwürfe mit Claude
supabase/functions/delete-account/ Konto löschen
                         weitere: newsletter, link-title, nearby
ios/                     Xcode-Projekt der iOS-App (Capacitor)
resources/store/         Texte und Bilder für den App Store
scripts/store/           Demo-Reise und Skripte dafür
docs/                    Vision, Anforderungen, Use Cases, Richtlinien (guidelines/), Backlog, Konzepte
```

## Datenbank und Server

- Supabase-Projekt `fmafhdivuooqfixoozmi`. Alle Migrationen in `supabase/migrations/` sind eingespielt.
- Reisende greifen mit ihrem Konto über RLS zu. Follower haben kein Konto: Sie lesen nur über die Edge Function `follower-api`, die den Secret Link prüft (`verify_jwt = false`).
- `share_links.role`: `follower` (ganze Reise), `post` (ein Beitrag), `gallery` (alt).
- Fotos liegen im privaten Bucket `media` (`<trip_id>/<uuid>.jpg` plus `_thumb.jpg`), ausgeliefert über signierte URLs.
- Newsletter: Tabelle `trip_subscriptions` (Konto ↔ Reise, `frequency` daily/weekly, `status`), RPCs `subscribe_trip` (nur mit gültigem Follower-Link), `my_subscriptions`, `trip_subscribers` (nur Reise-Mitglieder). Versand durch die Edge Function `newsletter` täglich um 00:00 UTC (pg_cron + pg_net; ein Beitrag geht erst raus, wenn er seit 60 Minuten nicht mehr bearbeitet wurde, und laut Tabelle `newsletter_sent` an jedes Abo nur einmal; Geheimnis im Vault `newsletter_cron_secret`), SMTP über Infomaniak mit dem Secret `SMTP_PASS`. Layout der Mail wie die Startseite. Abmelden ohne Login über `/abmelden/<token>`.
- `link-title`: liest beim Speichern den Titel verlinkter Seiten (JWT-Prüfung aktiv, keine privaten Adressen/IPs); gespeichert in `post_blocks.text_content` des Link-Bausteins.
- `ai-draft`: Edge Function für Entwürfe mit Claude (JWT-Prüfung aktiv, nur Mitglieder der Reise). Secret `ANTHROPIC_API_KEY`, optional `AI_MODEL` (Standard `claude-sonnet-5-5`) und `AI_DAILY_LIMIT` (Standard 40 pro Person und Tag, gezählt in `ai_usage`).
- `delete-account`: löscht das Konto der angemeldeten Person (`public.delete_account`, eine Transaktion) und danach die Dateien. Was liegen bleibt, steht in `storage_deletions` und wird täglich nachgeholt (Cron-Job `storage-deletions`).
- `nearby`: Wikipedia-Artikel rund um einen Ort (JWT-Prüfung aktiv).
- `waitlist`: Warteliste für öffentliche Reisen – `anon` darf nur einfügen, lesen nur mit dem Service-Role-Key.

## Dokumentation

Anforderungen (`docs/requirements.md`) und Use Cases (`docs/use_cases.md`, `docs/use_cases/`) gehören zu jeder neuen Funktion. Sie entstehen mit den Skills `/ai-architect-core:requirements` und `/ai-architect-core:use-case-spec` (Plugins in `.claude/settings.json`).

## Deploy

Jeder Push auf `main` baut und veröffentlicht die App über `.github/workflows/deploy-pages.yml` auf GitHub Pages (`littlefootnotes.app`). Vorher laufen alle Tests; schlägt einer fehl, bleibt die bisherige Version live.

## iOS-App

Dieselbe Oberfläche als native App für Reisende (Capacitor, Ordner `ios/`). Beiträge und Reisen lassen sich ohne Netz erfassen; sie liegen im App-Ordner auf dem Gerät und werden hochgeladen, sobald Netz da ist.

**Bauen und auf dem eigenen iPhone starten** (Mac mit Xcode 27 oder neuer, Node 24 – mit nvm: `nvm use`; die App läuft ab iOS 16):

```bash
npm ci
cp .env.example .env.local
npm run cap:sync      # baut die Web-App und kopiert sie ins Xcode-Projekt
npx cap open ios
```

In Xcode: Target «App» → *Signing & Capabilities* → eigenes Team wählen, iPhone anschliessen, ▶. Mit einer kostenlosen Apple-ID läuft die App 7 Tage, für TestFlight und App Store braucht es das Apple Developer Program. Nach jeder Änderung am Code wieder `npm run cap:sync`.

**Anmelden:** mit dem Code aus der E-Mail, mit Passwort oder über den Link in der Mail, sobald die Universal Links aktiv sind.

**Universal Links:** Anmelde- und Einladungslinks (`/auth/confirm`, `/einladung/…`) öffnen die App. Dafür braucht es die Team ID aus dem Apple Developer Program:

1. In Xcode unter *Signing & Capabilities* das bezahlte Team wählen. Xcode schreibt `DEVELOPMENT_TEAM` in `project.pbxproj`; diese Änderung einchecken.
2. Beim nächsten Deploy entsteht daraus `https://littlefootnotes.app/.well-known/apple-app-site-association` (`vite.config.ts`).
3. Prüfen, was Apple davon sieht: `https://app-site-association.cdn-apple.com/a/v1/littlefootnotes.app`. Danach die App neu installieren.

Mit einer kostenlosen Apple-ID lässt sich die App wegen «Associated Domains» nicht signieren. Wer vor dem Beitritt testen will, entfernt diese Capability in Xcode vorübergehend.

**Prüfung ohne Mac:** `.github/workflows/ios.yml` kompiliert die App auf einem macOS-Runner für den Simulator, startet sie und legt ein Bildschirmfoto als Artefakt ab.

**Xcode Cloud:** `ios/App/ci_scripts/ci_post_clone.sh` läuft nach dem Klonen, installiert Node und die npm-Pakete und führt `npm run cap:sync` aus. Ohne das Skript fehlen `node_modules` (dort liegen die Swift-Pakete der Capacitor-Plugins) und die Web-App.

**App Store:** Texte, Links, Datenschutz-Angaben, Altersfreigabe und Review-Hinweise stehen in `resources/store/de/apple.md`, die Bilder daneben (`iphone-69/`, `iphone-63/`, `ipad-13/`). Sie zeigen eine erfundene Demo-Reise mit Illustrationen. Neu erzeugen:

```bash
npx playwright install chromium
BASE_PATH=/ npm run build && BASE_PATH=/ npx vite preview --port 4173   # in einem zweiten Terminal offen lassen
node scripts/store/screenshots.cjs                # alle; oder z. B.: iphone-69 karte
node scripts/store/count.cjs                      # Zeichen der Texte zählen
```

**Noch offen für den App Store:** Beitritt zum Apple Developer Program, Test auf einem echten iPhone, Demo-Konto für das Review, Einreichung in App Store Connect.

**Grenzen:** Karten zeigen ohne Netz keine Kacheln. Bereits veröffentlichte Beiträge lassen sich nur mit Netz ändern. Wechselt die App in den Hintergrund, pausiert das Hochladen und geht beim nächsten Öffnen weiter.

## Lizenz

BSD 3-Clause, siehe [LICENSE](LICENSE). Made with ❤️ and some ☕️.
