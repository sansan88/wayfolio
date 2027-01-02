# Regeln pro Bibliothek

Gegen die offizielle Dokumentation geprüft (Context7, 2027-01-02): Ionic, supabase-js und MapLibre. Die Dokumentation lag teils in einer neueren Version vor als die installierte. React Router, Vite PWA und Capacitor beruhen nur auf dem Code.

| Bibliothek | Version | Regel | Quelle |
| --- | --- | --- | --- |
| `@ionic/react` | 9.1.2 | Aussehen über CSS-Variablen (`--background`) und `::part()` anpassen | Ionic Docs |
| `@ionic/react` | 9.1.2 | Daten einer Tab-Seite in `useIonViewWillEnter` laden: Verlassene Tabs bleiben stehen, `useEffect` läuft beim Zurückkehren nicht | Ionic Docs |
| `@ionic/react` | 9.1.2 | Bei `isOpen` immer `onDidDismiss` setzen und dort den Zustand zurücksetzen | Ionic Docs |
| `@ionic/react` | 9.1.2 | `horizontal`, `collapse` usw. sind Eigenschaften: in CSS die Klassen verwenden (`fab-horizontal-end`) | `CLAUDE.md` |
| `@rdlabo/ionic-theme-ios27` | 2.3.2 | Nur über `src/theme/ios27.ts` laden. Effekte mit Code über `useGlassEffect()` | Code |
| `@rdlabo/ionic-theme-ios27` | 2.3.2 | In `fullscreen`-Seiten läuft der Inhalt unter der Kopfzeile durch: Positionen mit `--offset-top` verrechnen. Fixiertes unten über `--lf-tab-bar-top` | Code |
| `maplibre-gl` | 6.19 | Jede Karte beim Abbau mit `map.remove()` freigeben (WebGL-Speicher) | MapLibre Docs |
| `maplibre-gl` | 6.19 | Quellenangabe nie verdecken oder ausblenden | OpenStreetMap-Lizenz |
| `maplibre-gl` | 6.19 | `pixelRatio: MAP_PIXEL_RATIO` (höchstens 2) setzen | `src/lib/map.ts` |
| `@supabase/supabase-js` | 2.119 | Abfragen werfen nicht: `error` immer prüfen und weitergeben, auch bei Netzfehlern | Supabase Docs |
| `@supabase/supabase-js` | 2.119 | Nur die eine Instanz aus `src/lib/supabase.ts` | Code |
| `@capacitor/*` | 9 | Unterschiede App/Browser über `isNativeApp()`. `CapApp-SPM/Package.swift` nie von Hand ändern | `CLAUDE.md` |
