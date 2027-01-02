# Anforderungskatalog: Little Footnotes

Abgeleitet aus [docs/vision.md](vision.md) (Stand 2026-11-27). Status «Implemented» heisst: umgesetzt und live,
aber noch nicht mit einem Test oder Testplan bestätigt. Alle Schwellenwerte sind vom Product Owner bestätigt
(2026-11-27). Die Schwellen in NFR-025 bis NFR-031 beschreiben den gebauten Stand und sind noch zu bestätigen.

**Rollen**

| Rolle         | Beschreibung                                                                                   |
| ------------- | ---------------------------------------------------------------------------------------------- |
| Reisende:r    | Besitzer:in einer Reise, Konto per E-Mail (Link, Code oder Passwort)                           |
| Mitreisende:r | Per Einladung Mitglied einer Reise, schreibt mit                                               |
| Follower      | Familie und Freunde, lesen per Secret Link ohne Konto                                          |
| Abonnent:in   | Follower mit Konto (Magic Link), erhält den Newsletter                                         |
| Besucher:in   | Liest die Produktseite, trägt sich in die Warteliste ein                                       |
| Betreiber     | Sandro Scalco als Product Owner, Entwickler und Betreiber                                      |
| System        | Hintergrundprozesse (Newsletter-Versand, Link-Titel)                               |

---

## Funktionale Anforderungen

### Konto und Reise

| ID     | Title                  | User Story                                                                                                                                   | Priority | Status      |
| ------ | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| FR-001 | Anmelden per E-Mail-Link | Als Reisende:r möchte ich mich mit einem Link in meiner E-Mail anmelden, damit ich kein Passwort brauche.                                  | High     | Implemented |
| FR-002 | Reise anlegen          | Als Reisende:r möchte ich eine Reise mit Namen und Startdatum anlegen, damit ich Beiträge dazu sammeln kann.                                 | High     | Implemented |
| FR-003 | Reise bearbeiten       | Als Reisende:r möchte ich Name, Beschreibung, Start- und Enddatum meiner Reise ändern, damit die Reise aktuell bleibt.                       | Medium   | Implemented |
| FR-004 | Mitreisende einladen   | Als Reisende:r möchte ich Mitreisende per Einladungslink zur Reise hinzufügen, damit wir gemeinsam schreiben.                                | Medium   | Implemented |
| FR-005 | Einladung annehmen     | Als Mitreisende:r möchte ich eine Einladung annehmen, damit ich in der Reise Beiträge erfassen kann.                                         | Medium   | Implemented |
| FR-006 | Standortverzögerung    | Als Reisende:r möchte ich eine Verzögerung für den angezeigten Standort festlegen, damit Follower nicht in Echtzeit sehen, wo wir sind.     | Low      | Implemented |
| FR-077 | Profilfoto              | Als Reisende:r möchte ich ein Profilfoto hochladen, ändern und entfernen, damit an meinen Beiträgen neben meinem Namen ein Gesicht steht – auch für die Follower – und die Reise persönlicher wirkt. | Medium | Implemented |

### Beiträge festhalten

| ID     | Title                   | User Story                                                                                                                                             | Priority | Status      |
| ------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----------- |
| FR-010 | Beitrag erfassen        | Als Reisende:r möchte ich einen Beitrag mit Text, Fotos und Ort erfassen, damit ich einen Moment festhalte.                                    | High     | Implemented |
| FR-011 | Titel optional          | Als Reisende:r möchte ich einen Beitrag ohne Titel posten, damit ein Foto und ein Satz genügen; die Karte zeigt dann den Ort.                          | High     | Implemented |
| FR-012 | Ort automatisch         | Als Reisende:r möchte ich, dass der Ort aus GPS oder den Fotodaten (EXIF) übernommen wird, damit ich ihn nicht eintippen muss.                        | High     | Implemented |
| FR-013 | Ort manuell             | Als Reisende:r möchte ich den Ort per Suche oder Pin ändern, damit auch ein falscher oder fehlender Ort stimmt.                                       | High     | Implemented |
| FR-014 | Zeitpunkt frei wählen   | Als Reisende:r möchte ich Datum und Uhrzeit (5-Minuten-Schritte) frei wählen, damit ich einen Tag nachträglich erfassen kann.                         | High     | Implemented |
| FR-015 | Medien sortieren        | Als Reisende:r möchte ich die Reihenfolge der Fotos per Ziehen festlegen, damit das wichtigste Bild zuerst erscheint.                     | Medium   | Implemented |
| FR-016 | Links anhängen          | Als Reisende:r möchte ich beliebig viele Links an einen Beitrag hängen, damit Follower Unterkunft oder Ort nachschlagen können.                      | Medium   | Implemented |
| FR-017 | Links lesbar anzeigen   | Als Follower möchte ich Links als Dienst mit Namen und Symbol sehen statt als ganze URL, damit ich weiss, wohin sie führen.                           | Medium   | Implemented |
| FR-018 | Beitrag bearbeiten      | Als Reisende:r möchte ich einen Beitrag nachträglich bearbeiten, damit ich Fehler korrigieren und Fotos ergänzen kann.                               | High     | Implemented |
| FR-019 | Beitrag löschen         | Als Reisende:r möchte ich einen Beitrag löschen, damit Ungewolltes verschwindet.                                                                     | High     | Implemented |
| FR-020 | Entscheidung (Umfrage)  | Als Reisende:r möchte ich Follower über eine Frage abstimmen lassen, damit sie an Entscheidungen unterwegs teilhaben.                                | Low      | Rejected    |
| FR-021 | Fehlenden Tag nachtragen | Als Reisende:r möchte ich einen Tag ohne Beitrag in der Zeitleiste erkennen und direkt nachtragen, damit die Reise lückenlos bleibt.               | High     | Implemented |

### Schreiben mit Claude

| ID     | Title                  | User Story                                                                                                                                      | Priority | Status      |
| ------ | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| FR-030 | KI-Einwilligung        | Als Reisende:r möchte ich vor dem ersten Gebrauch erfahren, welche Daten an Anthropic gehen, und zustimmen oder ablehnen, damit ich die Kontrolle behalte. | High | Implemented |
| FR-031 | KI ausschalten         | Als Reisende:r möchte ich die Schreibhilfe in meinem Profil wieder ausschalten, damit keine Daten mehr übermittelt werden.                       | High     | Implemented |
| FR-032 | Entwurf aus Stichworten | Als Reisende:r möchte ich aus Stichworten und bis zu vier Fotos einen Entwurf erhalten, damit ich abends nur noch kurz anpassen muss.          | Medium   | Implemented |
| FR-033 | Text überarbeiten      | Als Reisende:r möchte ich vorhandenen Text korrigieren, kürzen, verlängern oder nach eigenem Wunsch umformulieren lassen, damit er besser liest. | Medium   | Implemented |
| FR-034 | Rückblick              | Als Reisende:r möchte ich die Beiträge seit dem letzten Rückblick (max. 14 Tage) zusammenfassen lassen, damit ich eine Woche in wenigen Absätzen erzähle. | Medium | Implemented |
| FR-035 | Entwurf verwerfen      | Als Reisende:r möchte ich einen KI-Entwurf rückgängig machen, damit mein eigener Text erhalten bleibt.                                          | Medium   | Implemented |

### Reise ansehen (Reisende)

| ID     | Title               | User Story                                                                                                                       | Priority | Status      |
| ------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| FR-040 | Feed                | Als Reisende:r möchte ich alle Beiträge der Reise als Karten in zeitlicher Folge sehen, damit ich die Reise nachlese.            | High     | Implemented |
| FR-041 | Zeitleiste pro Tag  | Als Reisende:r möchte ich eine Zeitleiste mit einem Punkt pro Reisetag sehen, die mit dem Feed mitscrollt, damit ich schnell zu einem Tag springe. | High | Implemented |
| FR-042 | Karte mit Route     | Als Reisende:r möchte ich die Route aller Orte mit Fotos als Marker auf einer Karte sehen, damit die Reise räumlich sichtbar wird. | High   | Implemented |
| FR-043 | Ort im Detail       | Als Reisende:r möchte ich auf einen Ort tippen und alle Beiträge von dort sehen, damit ich Erlebnisse am selben Ort finde.         | Medium   | Implemented |
| FR-044 | Galerie             | Als Reisende:r möchte ich alle Fotos der Reise in einer Galerie sehen, damit ich Bilder ohne Text durchblättern kann.             | Medium   | Implemented |
| FR-045 | Routenbilder        | Als System möchte ich zu Beiträgen automatisch ein Routenbild erzeugen, damit der Weg zwischen zwei Orten sichtbar wird.           | Low      | Rejected    |
| FR-047 | Aktionen am Beitrag     | Als Reisende:r möchte ich Teilen und «…» (Bearbeiten, Links sperren, Löschen) als sichtbare Knöpfe direkt am Beitrag finden (Teilen oben links im Bild), damit ich nicht nach dem Menü suchen muss. | High | Implemented |
| FR-046 | Ziehen zum Aktualisieren | Als Reisende:r möchte ich den Feed durch Ziehen aktualisieren, damit ich neue Beiträge von Mitreisenden sehe.                  | Medium   | Implemented |

### Teilen und Mitlesen

| ID     | Title                     | User Story                                                                                                                                     | Priority | Status      |
| ------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| FR-050 | Reise teilen              | Als Reisende:r möchte ich den Secret Link der Reise über die Teilen-Funktion (z. B. WhatsApp) verschicken, damit meine Familie mitliest.       | High     | Implemented |
| FR-051 | Beitrag einzeln teilen    | Als Reisende:r möchte ich einen einzelnen Beitrag mit eigenem Secret Link teilen, damit nicht die ganze Reise sichtbar wird.                  | Medium   | Implemented |
| FR-052 | Link sperren              | Als Reisende:r möchte ich einen geteilten Link sperren, damit ihn niemand mehr öffnen kann.                                                   | High     | Implemented |
| FR-053 | Tagebuch ohne Konto lesen | Als Follower möchte ich das Tagebuch über den Link im Browser lesen, damit ich weder App noch Konto brauche.                                  | High     | Implemented |
| FR-054 | Route als Follower        | Als Follower möchte ich die Route auf der Karte sehen und von einem Ort zurück ins Tagebuch springen, damit ich weiss, wo die Reisenden sind. | High     | Implemented |
| FR-055 | Einzelbeitrag lesen       | Als Follower möchte ich einen geteilten Einzelbeitrag öffnen, damit ich genau diesen Moment sehe.                                             | Medium   | Implemented |
| FR-057 | Bild für Instagram        | Als Reisende:r möchte ich aus einem Beitrag ein Bild im Stil der Produktseite mit Datum, Reisetag und Ort erzeugen, damit ich einmal Erfasstes auch auf Instagram teilen kann. | High | Implemented |
| FR-058 | Story oder Beitrag        | Als Reisende:r möchte ich zwischen Story (9:16) und Feed-Beitrag (4:5) wählen, damit das Bild ohne Zuschneiden passt.                          | High     | Implemented |
| FR-059 | Foto für das Bild wählen  | Als Reisende:r möchte ich bei mehreren Fotos das Motiv wählen, damit das beste Bild auf Instagram landet.                                     | Medium   | Implemented |
| FR-048 | Design für das Bild    | Als Reisende:r möchte ich zwischen mehreren Farbdesigns (Foto-Verlauf aus dem gewählten Foto, Sand, Nacht, Mint, Terrakotta, Salbei) wählen, damit das Bild zu meinem Foto und meinem Profil passt. | Medium   | Implemented |
| FR-049 | Symbol für das Bild     | Als Reisende:r möchte ich das Symbol oben rechts aus Gruppen wählen (Unterwegs, Tiere, Aktivitäten, Essen & Trinken – z. B. Camper, Elefant, Surfen, Wein) oder keines, damit es zum Moment passt. | Low      | Implemented |
| FR-056 | Abstimmen als Follower    | Als Follower möchte ich an einer Entscheidung der Reisenden teilnehmen, damit ich mitreden kann.                                              | Low      | Rejected    |

### Newsletter

| ID     | Title                 | User Story                                                                                                                                       | Priority | Status      |
| ------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----------- |
| FR-060 | Newsletter abonnieren | Als Follower möchte ich über die Glocke in der Kopfzeile des Reise-Links mit meiner E-Mail und gewählter Häufigkeit (täglich / wöchentlich) Updates abonnieren, damit ich nichts verpasse. | Medium | Implemented |
| FR-061 | Abo bestätigen        | Als Abonnent:in möchte ich mein Abo über einen Bestätigungslink aktivieren, damit niemand fremde Adressen einträgt.                              | High     | Implemented |
| FR-062 | Abos verwalten        | Als Abonnent:in möchte ich unter «Meine Abos» Häufigkeit ändern, pausieren und beenden, damit ich die Mails steuere.                           | Medium   | Implemented |
| FR-063 | Abmelden ohne Login   | Als Abonnent:in möchte ich mich über einen Link in der Mail abmelden, ohne mich anzumelden, damit das Abmelden einen Klick dauert.             | High     | Implemented |
| FR-064 | Newsletter versenden  | Als System möchte ich neue Beiträge gemäss Häufigkeit an aktive Abonnent:innen versenden, damit sie per Mail informiert sind.                  | Medium   | Implemented |
| FR-065 | Abonnent:innen sehen  | Als Reisende:r möchte ich alle Abonnent:innen meiner Reise mit Status sehen und einzelne entfernen, damit ich weiss, wer mitliest (alle Mitglieder der Reise). | Medium   | Implemented |

### App und Produktseite

| ID     | Title                   | User Story                                                                                                                                         | Priority | Status      |
| ------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| FR-070 | App installieren        | Als Reisende:r möchte ich die App auf dem Home-Bildschirm installieren, damit sie wie eine native App startet.                                      | High     | Implemented |
| FR-071 | Offline lesen           | Als Reisende:r möchte ich die zuletzt geladenen Beiträge, Fotos und Kartenkacheln ohne Netz sehen, damit die App auch im Funkloch funktioniert.  | High     | Implemented |
| FR-072 | Update-Hinweis          | Als Reisende:r möchte ich einen Hinweis bei einer neuen App-Version erhalten, damit ich bewusst aktualisiere.                                     | Medium   | Implemented |
| FR-073 | Produktseite mehrsprachig | Als Besucher:in möchte ich die Produktseite auf Deutsch, Englisch, Französisch oder Spanisch lesen, damit ich das Angebot verstehe.            | Medium   | Implemented |
| FR-074 | Warteliste              | Als Besucher:in möchte ich mich mit meiner E-Mail in die Warteliste für öffentliche Reisen eintragen, damit ich beim Start informiert werde.     | Low      | Implemented |
| FR-076 | Vergleich mit Reise-Apps | Als Besucher:in möchte ich Little Footnotes in einer Tabelle mit typischen Reise-Apps vergleichen (Likes/Algorithmus, Mitlesen ohne Konto, Datenstandort, KI-Training, Verkauf an Dritte, Open Source, KI-Schreibhilfe, E-Mail-Updates, Kosten), damit ich den Unterschied ohne Werbesprache verstehe. | Medium | Implemented |
| FR-075 | Öffentliche Reise       | Als Reisende:r möchte ich meine Reise als öffentliche Seite ohne Secret Link zeigen, damit auch Unbekannte mitlesen.                              | Low      | Deferred    |

### Produkt-Ziel «Reisen bleiben lebendig»

| ID     | Title                        | User Story                                                                                                                                         | Priority | Status |
| ------ | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------ |
| FR-080 | Messgrösse Reisetage         | Als Betreiber möchte ich pro Reise den Anteil Reisetage mit mindestens einem Beitrag sehen (Zeitzone der Reise), damit ich das Produkt-Ziel messe. | High     | Open   |
| FR-081 | Messgrösse letzte Reisewoche | Als Betreiber möchte ich sehen, wie viele abgeschlossene Reisen in ihrer letzten Woche noch Beiträge haben, damit ich erkenne, ob Reisen verstummen. | High   | Open   |
| FR-082 | Reiseende festlegen          | Als Reisende:r möchte ich das Enddatum meiner Reise setzen, damit Zeitleiste und Messung wissen, wann die Reise vorbei ist.                       | Medium   | Implemented |
| FR-083 | Erfassungsdauer messen       | Als Betreiber möchte ich die Dauer vom Öffnen bis zum Posten eines Beitrags anonym erfassen, damit ich sehe, ob Festhalten wenig Zeit kostet.     | Medium   | Open   |
| FR-084 | Erinnerung bei Funkstille    | Als Reisende:r möchte ich per E-Mail erinnert werden, wenn einige Tage (Standard 3) kein Beitrag kam, damit Familie und Freunde nicht vergeblich warten. Höchstens eine Erinnerung pro Pause, nur während die Reise läuft. | Medium | Implemented |
| FR-086 | In der Nähe entdecken        | Als Reisende:r möchte ich über den Kompass oben links Tipps rund um meinen Standort (GPS, sonst letzter Ort der Reise) sehen – Links anderer Reisender, Wikipedia-Artikel und Orte aus OpenStreetMap –, damit ich unterwegs Neues entdecke. Umkreis 5/10/25/50 km. | Medium | Implemented |
| FR-087 | Links als Tipps teilen       | Als Reisende:r möchte ich, dass Links meiner Beiträge anonym als Tipps für andere erscheinen (nur Link ohne Tracking-Parameter, Seitentitel, Ort auf ~1 km gerundet, frühestens 24 h später, nur Follower-Beiträge), und das pro Reise ausschalten können. Standard: an. | Medium | Implemented |
| FR-085 | Erinnerung einstellen        | Als Reisende:r möchte ich die Erinnerung pro Reise auf 2, 3, 5 oder 7 Tage stellen oder ausschalten, damit sie zu meinem Reiserhythmus passt. | Medium | Implemented |
| FR-088 | Fortschritt beim Posten      | Als Reisende:r möchte ich beim Posten und Sichern sehen, welches Foto gerade hochlädt, wie viel schon übertragen ist und wie schnell (KB/s), damit ich bei schlechtem Netz weiss, woran ich bin. | High | Implemented |
| FR-089 | Entwürfe auf dem Gerät       | Als Reisende:r möchte ich Beiträge mit allen Fotos als Entwurf auf meinem Gerät sichern (mehrere pro Reise), später weiterschreiben und posten – auch automatisch angeboten, wenn das Posten am Netz scheitert. | High | Implemented |

### Zugangsschutz (Konzept: [konzept-zugangsschutz.md](konzept-zugangsschutz.md))

| ID     | Title                       | User Story                                                                                                                                       | Priority | Status   |
| ------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | -------- |
| FR-090 | Passwort festlegen          | Als Reisende:r möchte ich in den Reise-Einstellungen optional ein Passwort für den Reise-Link festlegen, damit ein öffentlich geposteter Link allein nicht genügt. | High | Open |
| FR-091 | Passwort ändern/entfernen   | Als Reisende:r möchte ich das Passwort ändern oder entfernen, damit ich den Zugang anpassen kann; nach einer Änderung müssen alle Geräte es neu eingeben. | High | Open |
| FR-092 | Passwort beim Teilen        | Als Reisende:r möchte ich beim Teilen sehen, dass ein Passwort gilt, und es getrennt vom Link kopieren können, damit ich es auf einem anderen Weg schicke. | High | Open |
| FR-093 | Passwort eingeben           | Als Follower möchte ich beim ersten Öffnen eines geschützten Links das Passwort eingeben und danach auf diesem Gerät direkt lesen, damit ich es nur einmal brauche. | High | Open |
| FR-094 | Schutz vor Durchprobieren   | Als Reisende:r möchte ich, dass nach 5 Fehlversuchen in 15 Minuten keine weiteren Versuche möglich sind, damit das Passwort nicht erraten wird.   | High     | Open     |
| FR-095 | Newsletter nur freigeschaltet | Als Reisende:r möchte ich, dass nur freigeschaltete Geräte den Newsletter einer geschützten Reise abonnieren, damit das Passwort nicht über die Mail umgangen wird. | Medium | Open |
| FR-096 | Zugang anfragen             | Als Follower möchte ich mit meinem Namen Zugang zu einer Reise anfragen, damit die Reisenden mich freischalten können.                         | Low      | Deferred |
| FR-097 | Anfragen freigeben          | Als Reisende:r möchte ich offene Zugangsanfragen sehen und annehmen oder ablehnen, damit nur Menschen mitlesen, die ich kenne.                | Low      | Deferred |
| FR-098 | Geräte sperren              | Als Reisende:r möchte ich einzelne freigeschaltete Geräte sperren, damit ich einen Zugang zurückziehen kann, ohne den Link für alle zu erneuern. | Low   | Deferred |
| FR-099 | Zugangsstufe wählen         | Als Reisende:r möchte ich pro Reise zwischen «Link genügt», «Link + Passwort» und «Link + Freigabe» wählen, damit der Schutz zur Reise passt.  | Low      | Deferred |
| FR-100 | Schreibstil für Claude      | Als Reisende:r möchte ich in meinem Profil festlegen, in welchem Stil Claude meine Beiträge schreibt und überarbeitet (Sprache, Ton, Länge, Emojis, Titel), und zum Standard zurückkehren können, damit die Texte nach mir klingen. | Medium   | Implemented |
| FR-101 | Newsletter ohne Doppelversand | Als Abonnent:in möchte ich jeden Beitrag höchstens einmal und erst in der überarbeiteten Fassung erhalten, damit Korrekturen kurz nach dem Posten keine zweite Mail auslösen. | High     | Implemented |
| FR-102 | Automatische Sicherung       | Als Reisende:r möchte ich, dass ein neuer Beitrag beim Schreiben alle 30 Sekunden automatisch als Entwurf auf meinem Gerät gesichert wird, damit ich nichts verliere, wenn die Seite neu lädt. | High     | Implemented |
| FR-103 | Sparsame Medien | Als Reisende:r möchte ich, dass Feed und Follower-Ansicht Fotos in passender Grösse und Videos erst beim Abspielen laden, damit die Reise schnell lädt und wenig Daten verbraucht. | High | Implemented |
| FR-104 | Anmelden mit Passwort | Als Reisende:r möchte ich in meinem Profil zusätzlich zum Anmeldelink ein Passwort (mindestens 10 Zeichen) festlegen und mich damit anmelden, damit ich nicht jedes Mal auf eine E-Mail warten muss. | Medium | Implemented |
| FR-105 | Keine Videos | Als Betreiber möchte ich, dass keine Videos mehr hochgeladen werden können, damit Speicher und Datenverkehr klein bleiben; bestehende Videos bleiben abspielbar. | High | Implemented |
| FR-106 | Drei Stufen | Als Betreiber möchte ich die Stufen Backpacker (gratis, 1 Beitrag pro Tag mit 1 Foto), Camper (3 Beiträge pro Tag, 3 Fotos pro Beitrag) und Glamping (öffentlich, unbegrenzt) anbieten, damit der Betrieb gedeckt ist (siehe `docs/konzept-preismodell.md`). | Medium | Proposed |
| FR-107 | Stufe und Öffentlich-Schalter | Als Besitzer:in einer Glamping-Reise möchte ich meine Stufe sehen und die Reise nur über einen Schalter mit Bestätigung öffentlich machen können, damit sie nie versehentlich öffentlich wird. | High | Implemented (öffentliche Seite offen) |
| FR-108 | Abo geht nicht verloren | Als Follower:in möchte ich, dass mein Newsletter-Abo auch dann aktiv wird, wenn ich den Anmeldelink in einem anderen Browser öffne, und nach der Anmeldung wählen können, ob ich einer Reise folgen oder eine eigene starten will. | High | Implemented |
| FR-109 | Offline posten | Als Reisende:r möchte ich Beiträge mit Fotos ohne Netz posten können; sie warten auf dem Gerät und gehen von selbst hoch, sobald Netz da ist, damit ich im Funkloch nicht daran denken muss. | High | Implemented |
| FR-110 | Reisen offline verwalten | Als Reisende:r möchte ich Reisen ohne Netz anlegen und bearbeiten und in einer neuen Reise sofort schreiben, damit ich unterwegs nicht blockiert bin. | High | Implemented |
| FR-111 | Wartende Beiträge steuern | Als Reisende:r möchte ich wartende Beiträge mit Stand und Fehler im Feed sehen und sie sofort hochladen, weiter bearbeiten oder löschen, damit ich die Kontrolle behalte. | High | Implemented |
| FR-112 | Native iOS-App | Als Reisende:r möchte ich Little Footnotes als iOS-App nutzen, damit meine noch nicht hochgeladenen Beiträge sicher auf dem iPhone liegen. | High | In Arbeit (Projekt, Store-Texte und Bilder stehen; Test auf dem Gerät und Einreichung offen) |
| FR-113 | Offline angemeldet bleiben | Als Reisende:r möchte ich ohne Netz auch nach Tagen angemeldet bleiben, damit ich im Funkloch weiterschreiben kann. | High | Implemented |
| FR-114 | Konto in der App löschen | Als Person mit Konto möchte ich mein Konto samt Daten selbst in der App löschen, damit ich ohne Anfrage an den Betreiber gehen kann (Pflicht im App Store, Richtlinie 5.1.1). | High | Implemented |
| FR-115 | Folgen vor dem Löschen sehen | Als Person mit Konto möchte ich vor dem Löschen sehen, was mit jeder meiner Reisen passiert, damit ich nichts aus Versehen verliere. | High | Implemented |
| FR-116 | Gemeinsame Reise bleibt | Als Mitreisende:r möchte ich, dass eine gemeinsame Reise bestehen bleibt, wenn die Besitzer:in ihr Konto löscht, damit meine Beiträge nicht verschwinden. | High | Implemented |
| FR-117 | Beiträge ohne Namen behalten | Als Person mit Konto möchte ich beim Löschen wählen, ob meine Beiträge in gemeinsamen Reisen gelöscht werden oder ohne meinen Namen bleiben, damit ich selbst entscheide. | Medium | Implemented |
| FR-118 | Datenschutz in der App | Als Person mit Konto möchte ich die Datenschutzerklärung im Tab «Reisen» öffnen, damit ich jederzeit nachlesen kann, was gespeichert und wie es gelöscht wird. | High | Implemented |
| FR-119 | Anmelden mit Code | Als Reisende:r möchte ich mich mit einem Code aus der E-Mail anmelden, damit es auch in der iOS-App und auf einem anderen Gerät als dem mit der Mail klappt. | High | Implemented |
| FR-120 | Anmeldelink in jedem Browser | Als Reisende:r möchte ich den Anmeldelink in einem beliebigen Browser öffnen, damit die Anmeldung nicht am Browser der Mail-App scheitert. | High | Implemented |
| FR-121 | Nach der Anmeldung in die App | Als Reisende:r möchte ich nach der Anmeldung direkt im Feed meiner Reise landen, damit ich nicht über die Produktseite gehen muss. | Medium | Implemented |
| FR-122 | Passende Reise beim ersten Öffnen | Als Reisende:r möchte ich in einem neuen Browser die Reise mit dem jüngsten Beitrag sehen, damit ich gleich weiterschreiben kann. | Medium | Implemented |
| FR-123 | Hinweis auf den Newsletter | Als Follower möchte ich im Tagebuch einmalig auf den Newsletter hingewiesen werden und den Hinweis ausblenden können, damit ich das Abo finde, ohne gestört zu werden. | Medium | Implemented |
| FR-124 | Projekt unterstützen | Als Leser:in möchte ich das Projekt über «Buy me a coffee» freiwillig unterstützen, damit Little Footnotes kostenlos bleiben kann (Startseite, Follower-Ansicht, Newsletter; nicht in der iOS-App). | High | Implemented |
| FR-125 | Fotos am Computer blättern | Als Follower möchte ich Fotos mit Pfeilen, Punkten und den Tasten ← und → blättern, damit das Karussell auch ohne Touchscreen funktioniert. | Medium | Implemented |
| FR-126 | Links öffnen die App | Als Reisende:r möchte ich, dass Anmelde- und Einladungslinks auf dem iPhone direkt in der installierten App aufgehen, damit ich keinen Code abtippen und nicht zwischen Browser und App wechseln muss. | High | In Arbeit (gebaut; wirkt, sobald die Apple Team ID im Xcode-Projekt steht) |
| FR-127 | Hilfe und Kontakt | Als Leser:in oder Reisende:r möchte ich eine Hilfeseite mit Kontaktadresse ohne Anmeldung öffnen, damit ich bei Fragen, Fehlern oder unpassenden Inhalten weiss, an wen ich mich wende. | High | Implemented |
| FR-128 | Bisheriges Passwort bestätigen | Als Reisende:r möchte ich beim Ändern meines Passworts das bisherige eingeben, damit niemand an meinem offenen Gerät das Passwort austauschen kann. | High | Implemented |

---

## Nicht-funktionale Anforderungen

| ID      | Title                      | Requirement                                                                                                                                  | Category        | Priority | Status      |
| ------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | -------- | ----------- |
| NFR-001 | Schnell gepostet           | Ein Beitrag mit einem Foto und einem Satz lässt sich in höchstens 60 Sekunden vom Öffnen bis zum Posten erfassen.               | Usability       | High     | Open        |
| NFR-002 | Ladezeit Follower-Ansicht  | Die Follower-Ansicht zeigt die ersten Beiträge über 4G innerhalb von 3 Sekunden (Largest Contentful Paint).                      | Performance     | High     | Open        |
| NFR-003 | Bildgrösse                 | Fotos werden vor dem Hochladen im Browser auf höchstens 1600 px lange Kante verkleinert (JPEG ca. 82 %).                                    | Performance     | High     | Implemented |
| NFR-004 | KI-Bildgrösse              | An Claude gehen höchstens 4 Bilder pro Anfrage, verkleinert auf 1024 px.                                                                    | Security        | High     | Implemented |
| NFR-005 | KI-Tageslimit              | Pro Person sind höchstens 40 KI-Anfragen pro Tag möglich (konfigurierbar über `AI_DAILY_LIMIT`).                                            | Scalability     | Medium   | Implemented |
| NFR-006 | Secret Link                | Follower-Zugriff erfolgt ausschliesslich über die Edge Function `follower-api` mit Prüfung des Secret Links; `anon` hat 0 Leserechte auf Reisedaten. | Security   | High     | Implemented |
| NFR-007 | Row Level Security         | 100 % der Tabellen im Schema `public` haben RLS aktiviert; die Supabase-Advisors melden keine Sicherheitswarnung der Stufe ERROR.           | Security        | High     | Implemented |
| NFR-008 | Private Medien             | Fotos liegen im privaten Bucket `media` und werden nur über signierte URLs mit begrenzter Gültigkeit ausgeliefert.                          | Security        | High     | Implemented |
| NFR-009 | Keine Foto-Downloads       | Die Follower-Ansicht enthält 0 Download-Knöpfe für Fotos und Videos.                                                                         | Security        | High     | Implemented |
| NFR-010 | Keine Reichweitenmetriken  | Keine Ansicht zeigt Likes, Followerzahlen oder Aufrufzahlen; Beiträge erscheinen chronologisch, nicht algorithmisch sortiert.               | Usability       | High     | Implemented |
| NFR-011 | Offline-Cache              | Der Service Worker hält bis zu 600 Medien für 120 Tage und bis zu 3000 Kartenkacheln für 60 Tage vor.                                       | Availability    | Medium   | Implemented |
| NFR-012 | Newsletter-Takt            | Der Versand läuft einmal täglich um 00:00 UTC. Ein Beitrag geht mit dem ersten Lauf raus, bei dem er seit mindestens 60 Minuten nicht mehr bearbeitet wurde; pro Abo höchstens 1 Mail pro Tag (täglich) bzw. pro 7 Tage (wöchentlich). | Performance     | Medium   | Implemented |
| NFR-013 | Mobile Darstellung         | Alle Ansichten sind bei 390 × 844 px ohne horizontales Scrollen bedienbar, im hellen und dunklen Design.                                    | Usability       | High     | Implemented |
| NFR-014 | Barrierefreiheit           | Die App erfüllt WCAG 2.1 AA für Kontrast und Bedienelemente mit zugänglichem Namen.                                             | Usability       | Medium   | Open        |
| NFR-015 | Reduzierte Bewegung        | Animationen (Camper-Ladeanimation, Aktualisieren) entfallen, wenn `prefers-reduced-motion` gesetzt ist.                                     | Usability       | Low      | Implemented |
| NFR-016 | Verfügbarkeit              | Die App ist über 30 Tage zu mindestens 99,5 % erreichbar; abhängig von GitHub Pages und Supabase).                               | Availability    | Medium   | Open        |
| NFR-017 | Geprüft vor dem Deploy  | Jeder Commit auf `main` baut fehlerfrei; veröffentlicht wird er nur, wenn 100 % der Unit- und Browser-Tests bestehen (`TESTING.md`).           | Maintainability | High     | Implemented |
| NFR-022 | Speicher auf iOS           | Der Feed hält nur Karten in der Nähe des sichtbaren Bereichs im DOM (höchstens rund 10 Karten und 20 Fotos gleichzeitig, unabhängig von der Länge der Reise); ist ein Dialog offen, sind es 0. Ein Karussell lädt nur die aktuelle Folie und ihre Nachbarn. Kein Foto wird in Originalauflösung angezeigt oder mehrfach dekodiert (Vorschau max. 160 px, Upload max. 1600 px); Leinwände werden nach Gebrauch freigegeben; Karten zeichnen mit höchstens 2-facher Pixeldichte und werden beim Verlassen abgebaut. | Performance | High | Implemented |
| NFR-024 | Absturz-Diagnose           | Unerwartete Neustarts der Seite werden auf dem Gerät festgehalten (Zeit, offener Dialog, Zahl der Karten und Bilder, Version; höchstens 20 Einträge, keine Inhalte) und unter Reisen angezeigt; nichts davon wird übertragen. | Maintainability | Medium | Implemented |
| NFR-023 | Bilder nie verzerrt       | Fotos und App-Bilder werden nie gestreckt (auch nicht in Safari) und beim Verkleinern nach den EXIF-Angaben ausgerichtet. Das Karussell übernimmt das Seitenverhältnis des ersten Fotos (zwischen 4:5 und 16:9); Fotos, die mehr als 10 % davon abweichen, werden vollständig gezeigt – Querformate immer in der ganzen Breite. Handy-Rahmen der Produktseite 390:844. | Usability | High | Implemented |
| NFR-018 | Messgrössen ohne Tracking  | Die Messung des Produkt-Ziels kommt ohne Drittanbieter-Tracking und ohne Cookies für Follower aus.                                          | Security        | High     | Open        |
| NFR-025 | Nichts doppelt, nichts halb | Bricht das Hochladen an beliebiger Stelle ab, entsteht nach dem nächsten Anlauf genau 1 Beitrag; bis dahin ist für Follower nichts davon sichtbar. | Availability | High | Implemented |
| NFR-026 | Bild-Speicher iOS | Die iOS-App hält bis zu 1200 Bilder bzw. 350 MB auf dem Gerät vor und lädt ein Bild trotz wechselnder Signatur nur einmal. | Performance | Medium | Implemented |
| NFR-027 | Grosser Bildschirm | Ab 900 px Breite steht der Inhalt in einer zentrierten Spalte (680 px, Galerien 1040 px); Dialoge sind 640 px breit und höchstens 880 px hoch. | Usability | Medium | Implemented |
| NFR-028 | Bilder bleiben sichtbar | Signierte Bild-Adressen gelten 1 Stunde; wird die App nach mehr als 45 Minuten wieder sichtbar oder lädt ein Bild nicht, holt sie neue. Fehlerantworten landen nie im Bild-Speicher. | Availability | High | Implemented |
| NFR-029 | Löschung vollständig | Nach dem Löschen eines Kontos gibt es 0 Datensätze mit seiner Kennung oder E-Mail-Adresse in den Tabellen der App. Dateien, die sich nicht sofort entfernen lassen, werden mindestens einmal täglich erneut versucht. | Security | High | Implemented |
| NFR-030 | Löschung ganz oder gar nicht | Schlägt das Löschen eines Kontos in der Datenbank fehl, bleiben 100 % der Daten unverändert. | Security | High | Implemented |
| NFR-031 | Nur eigene Links | Die iOS-App öffnet aus Links nur `/auth/confirm` und `/einladung/…` von `https://littlefootnotes.app`; 0 andere Adressen oder Domains lösen eine Navigation aus, auch nicht als Ziel nach der Anmeldung. | Security | High | Implemented |
| NFR-032 | Design von iOS 27 | Die iOS-App zeigt 100 % ihrer Ansichten im Design von iOS 27 (Liquid Glass), hell und dunkel; Hauptaktionen sind mintgrün gefüllt. | Usability | Medium | Implemented |
| NFR-033 | Glaslinse | In Tab-Leiste und Umschaltern der iOS-App wandert beim Tippen und Ziehen eine Glaslinse mit; mit «Bewegung reduzieren» erscheint sie nie. | Usability | Low | Implemented |
| NFR-034 | Kopfzeilen ohne Überlappung | In der iOS-App überlappen sich ab 375 px Breite in 0 Kopfzeilen Titel und Knöpfe; alle Knöpfe sind auf iPhone und iPad antippbar. | Usability | High | Implemented |
| NFR-035 | Quellenangabe der Karte | Die Quellenangabe von OpenStreetMap ist in der iOS-App auf jeder Karte vollständig sichtbar und von keinem Bedienelement verdeckt. | Regulatory | High | Implemented |
| NFR-036 | Web-App ohne iOS-Design | Im Browser werden 0 Dateien des iOS-27-Designs geladen oder vorab gespeichert. | Performance | Medium | Implemented |
| NFR-037 | Kontrast gefüllter Knöpfe | Text auf mintgrün gefüllten Knöpfen und Marken erreicht hell und dunkel einen Kontrast von mindestens 4,5:1. | Usability | Medium | Implemented |

---

## Rahmenbedingungen

| ID    | Title                   | Constraint                                                                                                              | Category    | Priority | Status      |
| ----- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------- | -------- | ----------- |
| C-001 | PWA mit Ionic React     | Die App ist eine Progressive Web App mit Ionic React 9 (iOS-Modus), React Router 6, TypeScript und Vite.                | Technical   | High     | Implemented |
| C-002 | Supabase                | Backend ist Supabase (Postgres/PostGIS, Auth, Storage, Edge Functions), Projekt `fmafhdivuooqfixoozmi`.                 | Technical   | High     | Implemented |
| C-003 | Datenstandort Schweiz   | Datenbank und Fotos liegen in der Region Zürich (eu-central-2).                                                         | Regulatory  | High     | Implemented |
| C-004 | Datenschutz             | Datenbearbeitung gemäss revDSG; jede neue Datenverarbeitung wird in der Datenschutzerklärung nachgetragen (`STAND` aktualisieren). | Regulatory | High | Implemented |
| C-005 | Nur Publishable Key     | Im Frontend steht nur der Publishable Key; Secret-, Service-Role-, SMTP- und API-Keys liegen nur als Supabase-Secrets.  | Technical   | High     | Implemented |
| C-006 | Schemaänderungen        | Jede Schemaänderung liegt als Datei in `supabase/migrations/` und ist im Projekt eingespielt; neue Tabellen mit RLS.    | Operational | High     | Implemented |
| C-007 | Open Source             | Der Quellcode ist unter BSD-3-Clause öffentlich auf GitHub.                                                             | Business    | High     | Implemented |
| C-008 | Kostenlos für Follower  | Follower zahlen nie; private Reisen sind kostenlos.                                                                     | Business    | High     | Implemented |
| C-009 | Sprache                 | App-Texte auf Deutsch (Du/Ihr-Form, Schweizer Rechtschreibung); Produktseite zusätzlich EN/FR/ES; Rechtstexte deutsch. | Business    | High     | Implemented |
| C-010 | Karten                  | Karten mit MapLibre GL und OpenFreeMap, Ortssuche über Nominatim.                                                       | Technical   | Medium   | Implemented |
| C-011 | KI-Anbieter             | Schreibhilfe nur über Claude (Anthropic API) via Edge Function `ai-draft`, nur mit Einwilligung (`profiles.ai_enabled_at`). | Regulatory | High   | Implemented |
| C-012 | Hosting und Deploy      | Hosting auf GitHub Pages unter `littlefootnotes.app`; jeder Push auf `main` deployt über GitHub Actions.                | Operational | High     | Implemented |
| C-013 | E-Mail-Versand          | E-Mails über SMTP von Infomaniak (`team@littlefootnotes.app`).                                                          | Technical   | Medium   | Implemented |
| C-014 | Echte Reisedaten        | Echte Reisedaten werden nur gelesen; Tests laufen mit dem Testkonto, Testdaten werden danach gelöscht.                  | Operational | High     | Implemented |
| C-015 | Horizont Produkt-Ziel   | Das Produkt-Ziel «Reisen bleiben lebendig» wird am 27.02.2027 überprüft.                                                | Schedule    | High     | Open        |
| C-016 | Ein Entwickler          | Entwicklung und Betrieb durch eine Person (Sandro Scalco).                                                              | Business    | Medium   | Implemented |
| C-017 | App-Store-Regeln        | Die iOS-App erfüllt die Richtlinien von Apple: Kontolöschung in der App (5.1.1), Datenschutzerklärung und Kontakt in der App (1.2, 1.5), keine Beiträge an die Entwicklung ohne In-App-Kauf und keine angekündigten Bezahlstufen (2.1, 3.1.1). | Regulatory  | High     | Implemented |
| C-018 | App-Store-Eintrag | Texte und Bilder im App Store zeigen nur umgesetzte Funktionen und eine erfundene Demo-Reise ohne Fotos echter Reisen oder Personen; ein Eintrag pro Sprache, die die App kann (heute Deutsch). | Regulatory  | High     | Implemented |

---

## Offene Punkte

- Zugangsschutz: Beitrags-Links öffnen ohne Passwort (Entscheid PO 2026-11-27, UC-019 BR-058).
- `follower-api` kennt noch die Aktionen `react` (Emoji-Reaktionen) und `reply` (Antworten), die App zeigt sie
  nicht. Entscheid 2026-11-27: werden nicht gebaut und aus dem Backend entfernt (Backlog Rang 7).
- FR-020/FR-056 Entscheidungen: 2026-11-27 ausgebaut (Entscheid PO); bei echtem Bedarf neu beurteilen. Die leeren
  Tabellen `polls`, `poll_options`, `votes` und der Wert `poll` von `post_kind` bleiben vorerst in der Datenbank.
- Rechte: Alle Mitglieder (auch Mitreisende) dürfen Reise bearbeiten, jeden Beitrag ändern oder löschen,
  einladen und Abonnent:innen verwalten; nur die Besitzer:in entfernt Mitreisende (BR-024, BR-027, BR-029, BR-043).
- FR-045 Routenbilder: 2026-11-28 ausgebaut (Entscheid PO); die 13 bestehenden am 2026-11-29 aus den Beiträgen entfernt (Migration `20261129000100_remove_route_images.sql`, Sicherung `backup.route_images_20261129`).
