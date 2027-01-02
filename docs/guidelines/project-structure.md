# Projektstruktur

| Ordner | Inhalt | Neue Datei hierher, wenn … |
| --- | --- | --- |
| `src/pages/` | Seiten mit eigener Adresse (`FeedPage.tsx`) | eine neue Route entsteht |
| `src/components/` | Gemeinsame Komponenten und Dialoge | die Komponente kein eigenes Ziel hat |
| `src/lib/` | Datenzugriff, Hooks, Geräte-Funktionen, reine Logik | nichts gezeichnet wird |
| `src/theme/` | Variablen, gemeinsame Muster, iOS-27-Design | es für mehrere Seiten gilt |
| `supabase/migrations/` | Schemaänderungen mit Zeitstempel | sich die Datenbank ändert |
| `supabase/functions/<name>/` | Edge Functions | ein Geheimnis oder Zugriff ohne Konto nötig ist |
| `scripts/store/` | Demo-Reise und Store-Bilder | es dem App-Store-Eintrag dient |
| `docs/` | Anforderungen, Use Cases, Richtlinien, Konzepte | es Fachliches beschreibt |

- Öffentliche Seiten und Karten werden mit `lazy()` geladen, damit das Hauptpaket klein bleibt.
- Ein Beitrag hat zwei Wege zu den Daten: `src/lib/updates.ts` (Reisende) und `follower-api` mit `src/lib/follower.ts` (Follower). Änderungen fast immer an beiden.
- Tests: Unit-Tests neben dem Code (`*.test.ts`), Browser-Tests in `e2e/*.spec.ts`. Regeln dazu stehen in `TESTING.md`.
