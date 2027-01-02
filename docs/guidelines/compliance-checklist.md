# Checkliste

Vor dem Abschluss jeder Aufgabe:

- [ ] Aus Ionic und dem Inventar gebaut; neue Komponenten begründet und [eingetragen](ui-components.md)
- [ ] Standardmuster eingehalten: `IonItemGroup`, Hauptaktion `strong` bzw. `preferred`, `aria-label`
- [ ] Keine festen Farben, Inline-Styles oder `!important` ausserhalb der [Ausnahmen](styling.md)
- [ ] Hell und dunkel bei 390 × 844 geprüft; iOS-App zusätzlich bei 375 px und in iPad-Grösse
- [ ] Dateien am [richtigen Ort](project-structure.md), Namen englisch, Begriffe aus dem [Glossar](naming-and-language.md)
- [ ] App-Texte deutsch ohne ß; Produktseite in allen vier Sprachen
- [ ] Daten über `src/lib/`, Fehler sichtbar, auch offline geprüft ([Regeln](state-and-data-access.md))
- [ ] Betrifft es Follower? `follower-api` mitgeändert und neu deployt
- [ ] Anforderungen, Use Case, README und Datenschutz gemäss `CLAUDE.md` nachgeführt
- [ ] Test für den neuen Ablauf bzw. den behobenen Fehler geschrieben ([TESTING.md](../../TESTING.md))
- [ ] Typen, Lint, `npm test`, `BASE_PATH=/ npm run build` und `npm run test:e2e` fehlerfrei
