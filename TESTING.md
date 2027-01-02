# Testkonzept

> Testartefakte werden mit dem Plugin `ai-architect-testing` erstellt.
> Skills: `/manual-test` · `/playwright-test` · `/vitest`

Little Footnotes wird von einer Person entwickelt, und jeder Push auf `main` geht sofort live. Darum tragen automatische Tests die Hauptlast und **sperren den Deploy**, wenn einer fehlschlägt. Von Hand geprüft wird nur, was ein Browser auf dem Computer nicht zeigen kann: das echte iPhone.

Stand: 2027-01-02. Alle automatischen Tests laufen gegen nachgestellte Daten, nie gegen Supabase oder echte Reisen.

---

## 1. Manuelle Tests

### Was

Der wichtigste Ablauf der iOS-App auf einem echten iPhone: einen Beitrag posten.

### Warum

Kamera, GPS, Tastatur, Hintergrundwechsel und die Glas-Effekte von iOS 27 verhalten sich auf dem Gerät anders als in der Nachstellung. Läuft auf dem iPhone der Speicher voll, lädt iOS die Seite neu, und das sieht kein automatischer Test.

### Wie

- **Gerät:** iPhone mit iOS 27, über TestFlight.
- **Wann:** vor jedem App-Build, der an Testpersonen oder in den Store geht.
- **Pflichtablauf, Beitrag posten (UC-004):**
  1. «+» antippen; der Ort erscheint per GPS.
  2. Ein Foto mit der Kamera aufnehmen und eines aus der Mediathek wählen.
  3. Text schreiben; die Tastatur verdeckt weder Feld noch «Posten».
  4. Posten; der Beitrag erscheint im Feed am richtigen Tag und auf der Karte.
  5. Durch den Feed scrollen: flüssig, ohne Neuladen der Seite.
- **Fehler** werden als GitHub-Issue erfasst (`/ai-issue`).
- Ausführliche Testpläne entstehen bei Bedarf mit `/manual-test`.

**Bewusst nicht abgedeckt:** ältere iPhones (die App läuft ab iOS 16), echtes iPad und Android. Entscheid Sandro, 2027-01-02. Vor der ersten Einreichung im App Store neu beurteilen.

---

## 2. End-to-End-Tests (Playwright)

### Was

Ganze Abläufe in der fertig gebauten App, als iOS-App (nachgestellte Capacitor-Brücke) und als Web-App.

### Warum

Eine Codebasis bedient iPhone, iPad und Browser, und das Design kommt teils von einem fremden Theme. Fehler entstehen vor allem im Zusammenspiel: verdeckte Meldungen, nicht antippbare Knöpfe, unlesbare Farben im Dunkelmodus. Typen und Lint sehen das nicht.

### Wie

- **Konfiguration:** `playwright.config.ts`, Tests in `e2e/*.spec.ts`, gemeinsame Vorbereitung in `e2e/fixtures.ts`.
- **App:** der Build aus `dist/` über `vite preview`, Port 4174 (startet automatisch).
- **Server:** nachgestellt mit `scripts/store/demo.cjs`, derselben Demo-Reise wie für die App-Store-Bilder. Karten bekommen einen leeren Stil, es gibt keine Zugriffe nach aussen.
- **Ansichten (Chromium):**

| Projekt | Grösse | Tests |
| --- | --- | --- |
| `app-iphone` | 375 × 812 | Beitrag posten, ohne Netz posten, Karte, Passwort ändern, Bedienung |
| `app-ipad` | 1032 × 1376 | Bedienung |
| `web` | 390 × 844 | Follower, Anmelden, Abmelden, öffentliche Seiten, Passwort ändern, Karte |

- **Schwerpunkte:** Posten (UC-004, UC-024), Mitlesen ohne Konto (UC-011), Karte (UC-009), Kopfzeilen und Glaslinse (NFR-033, NFR-034), Trennung von App und Web (NFR-036).
- **Ausführen:** `BASE_PATH=/ npm run build && npm run test:e2e`; einmalig vorher `npx playwright install chromium`.
- Testnamen beginnen mit der ID des Use Case oder der Anforderung.
- Neue Tests entstehen mit `/playwright-test`.

**Grenze:** Getestet wird mit Chromium, das iPhone verwendet WebKit. Darstellungsfehler, die nur dort auftreten, findet erst der manuelle Test. `ios.yml` prüft zusätzlich, dass die App im Simulator startet.

---

## 3. Unit-Tests (Vitest)

### Was

Logik in `src/lib/` ohne Oberfläche.

### Warum

Der Ausgang (`outbox.ts`) ist der heikelste Teil: Reisende schreiben im Funkloch, und ein Fehler bedeutet verlorene oder doppelte Beiträge. Abbrüche an jeder Stelle lassen sich nur hier gezielt nachstellen.

### Wie

- **Konfiguration:** `vitest.config.ts` (jsdom). Tests liegen neben dem Code als `*.test.ts`.
- **Schwerpunkte:**
  - `outbox.ts`: nichts doppelt, nichts halb, nichts verloren (NFR-025)
  - `offline.ts`: gespeicherte Inhalte ohne Netz, echte Fehler nicht verschweigen
  - `links.ts`, `deepLinks.ts`: Adressen prüfen, fremde Links ablehnen (NFR-031)
  - `auth.tsx`: Passwort ändern, mit und ohne bisheriges (FR-128)
  - `geo.ts`, `datetime.ts`: Distanz und lokale Zeit
- **Ausführen:** `npm test`, beim Entwickeln `npm run test:watch`.
- Neue Tests entstehen mit `/vitest`.

---

## Datenbank und Edge Functions

Noch ohne automatische Tests. SQL-Funktionen werden in einer Transaktion mit erfundenen Konten geprüft, die zurückgerollt wird; nach Schemaänderungen die Supabase-Advisors laufen lassen.

## Zusammenfassung

| Teststufe | Werkzeug | Dauer | Abdeckung | Wann |
| --- | --- | --- | --- | --- |
| Manuell | – | einige Minuten | Kamera, GPS, Tastatur, Tempo auf dem iPhone | vor jedem App-Build |
| End-to-End | Playwright | unter 1 Minute | ganze Abläufe, App und Web | bei jedem Push, sperrt den Deploy |
| Unit | Vitest | Sekunden | Logik, vor allem der Ausgang | bei jedem Push, sperrt den Deploy |
