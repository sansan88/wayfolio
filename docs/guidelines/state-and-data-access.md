# Zustand und Daten

- **Zustand:** React-Bordmittel. Gemeinsames über Context (`AuthProvider`, `TripProvider`, `CaptureProvider`) oder `useSyncExternalStore` (`useOutbox`). Keine zusätzliche Bibliothek.
- **Datenzugriff:** nur in `src/lib/`. Komponenten rufen Funktionen wie `loadUpdates()` auf, nicht `supabase.from(…)`. Ausnahme: Anmeldung über `supabase.auth` auf den Anmeldeseiten.
  - Abweichung: `SubscriptionsPage.tsx` und `UnsubscribePage.tsx` greifen direkt zu.
- **Lesen:** `cachedLoad()` aus `offline.ts`, damit Inhalte ohne Netz bleiben.
- **Schreiben:** Neue Beiträge sowie neue und geänderte Reisen nur über den Ausgang (`outbox.ts`). Jeder Schritt muss beliebig oft laufen dürfen.
- **Verbindung:** `isOnline()` oder `useOnline()`, nie `navigator.onLine`.
- **Follower:** kein direkter Zugriff, alles über `follower-api`.
- **Geräte-Speicher:** Zugriffe auf `localStorage` in `try/catch`; die App muss ohne ihn laufen.

## Fehler

- Jede Aktion einer Person meldet ihren Fehler sichtbar, mit Toast oder Text im Dialog. Eingaben bleiben erhalten.
- Fehlertexte dürfen nicht von Karte, Kopfzeile oder Tab-Leiste verdeckt werden.
- `catch(() => undefined)` nur für Nebensachen, mit Begründung im Kommentar. Fällt etwas Sichtbares aus, zusätzlich `console.warn`.
- Was startet, wird beendet: Listener, Karten, Object-URLs und Effekte im Cleanup abbauen.
