# Konzept: Preismodell in drei Stufen

Stand: 30. Dezember 2026 · Status: **Vorschlag** – auf der Startseite als «Bald verfügbar» angekündigt, Limiten und Bezahlung sind noch nicht gebaut.

## Die drei Stufen

| | Backpacker | Camper | Glamping |
| --- | --- | --- | --- |
| Leitsatz | Leichtes Gepäck: ein Moment pro Tag | Mehr Platz an Bord für die ganze Reise | Eure Reise als Bühne – für alle sichtbar |
| Preis | CHF 0 | CHF 5 pro Monat | CHF 15 pro Monat |
| Beiträge | 1 pro Tag | 3 pro Tag | unbegrenzt (faire Nutzung) |
| Fotos pro Beitrag | 1 | 3 | unbegrenzt (faire Nutzung) |
| Sichtbarkeit | privat per Secret Link | privat per Secret Link | öffentlich, ohne Secret Link |
| Schreibhilfe mit Claude | – | ja | ja |
| Für wen | Reisende, die einen Moment pro Tag teilen | Paare und Familien auf längerer Reise | Blogs, Creator, Influencer |

Wer mitliest (Follower), zahlt nie. Videos gibt es in keiner Stufe mehr (ausgebaut am 30.12.2026).

Die Schreibhilfe liegt im Vorschlag bei Camper, weil jeder Entwurf Geld kostet (Claude-API). Heute ist sie für alle
offen – das ist ein Entscheid, den Sandro noch bestätigen muss.

## Was ein Foto kostet (gemessen am 29.12.2026)

- Gespeichert pro Foto: grosses Bild rund 0.7 MB + Feed-Grösse rund 0.2 MB + Vorschau 0.04 MB ≈ **1 MB**.
- Übertragen pro Ansicht im Feed: rund **0.25 MB** (Feed-Grösse; danach liegt das Bild im Cache des Geräts).
- Ausgangslage vor den Sparmassnahmen: 673 MB Datenverkehr an einem Tag, davon 465 MB für zwei Videos.

## Was Supabase kostet

| | Free | Pro |
| --- | --- | --- |
| Grundpreis | USD 0 | USD 25 pro Monat |
| Dateispeicher inklusive | 1 GB | 100 GB |
| Datenverkehr (Egress) inklusive | 5 GB | 250 GB |
| Mehrverbrauch Speicher | – | USD 0.021 pro GB und Monat |
| Mehrverbrauch Datenverkehr | – (danach gesperrt) | USD 0.09 pro GB |

Quelle: supabase.com/pricing und Supabase-Dokumentation, abgerufen am 30.12.2026. Gerechnet wird vorsichtig mit
1 USD = 1 CHF.

## Verbrauch pro aktive Reise und Monat

Annahmen: Limiten werden voll ausgeschöpft; jede Leserin sieht jedes Foto einmal.

| | Backpacker | Camper | Glamping (klein) | Glamping (gross) |
| --- | --- | --- | --- | --- |
| Fotos pro Monat | 30 | 270 | 900 | 900 |
| Speicher neu pro Monat | 0.03 GB | 0.27 GB | 0.9 GB | 0.9 GB |
| Leser:innen | 10 Follower | 20 Follower | 2 000 Besuche à 40 Fotos | 20 000 Besuche à 40 Fotos |
| Datenverkehr pro Monat | 0.1 GB | 1.4 GB | 20 GB | 200 GB |
| Kosten zum Mehrverbrauchs-Tarif | CHF 0.01 | CHF 0.15 | CHF 1.90 | CHF 18 |

## Geht die Rechnung auf?

- **Free-Plan von Supabase:** 1 GB Speicher reicht für rund 1 000 Fotos insgesamt, 5 GB Datenverkehr für rund 50 aktive
  Backpacker-Reisen im Monat. Ein einziges Camper-Abo füllt den Speicher in knapp vier Monaten. Mit dem ersten
  zahlenden Abo braucht es also den Pro-Plan.
- **Fixkosten mit Pro-Plan:** rund CHF 25 (Supabase) + Domain und Mailversand, geschätzt **CHF 30 pro Monat**.
- **Camper zu CHF 5:** nach Zahlungsgebühren (Annahme 2.9 % + CHF 0.30) und CHF 0.15 Betrieb bleiben rund CHF 4.40.
  **Ab 7 Camper-Abos sind die Fixkosten gedeckt.**
- **Backpacker:** kostet rund 1 Rappen pro Monat. 1 000 aktive Gratis-Reisen kosten etwa CHF 10–20 und haben im
  Pro-Plan Platz (0.1 GB × 1 000 = 100 GB von 250 GB Datenverkehr).
- **Glamping zu CHF 15:** nach Gebühren rund CHF 14.25. Eine kleine öffentliche Reise kostet CHF 2, eine grosse CHF 18 –
  «unbegrenzt» braucht darum eine Regel für faire Nutzung, z. B. 100 GB Datenverkehr pro Monat inklusive
  (kostet CHF 9, es bleiben CHF 5). Darüber: Rücksprache oder ein höherer Preis.

## Stand der Umsetzung

- `trips.plan` und `trips.is_public` bestehen (Migration `20261230000100_trip_plan.sql`). Die Stufe vergibt der Betrieb per SQL, die App kann sie nicht ändern.
- Glamping-Reisen sind standardmässig privat; öffentlich nur über den Schalter mit Bestätigung im Reise-Dialog (nur Owner).

## Offene Punkte vor dem Start

- Limiten technisch durchsetzen (Zählung pro Tag und Reise, Meldung im Verfassen-Dialog) – am besten in der Datenbank.
- Bezahlung (Anbieter, Gebühren prüfen), Abo-Verwaltung, Rechnung, AGB und Widerruf, MWST-Pflicht klären.
- Was geschieht mit bestehenden Reisen, die über den Backpacker-Limiten liegen (heute: keine Limiten)?
- Öffentliche Reisen bauen (heute nur Secret Link); öffentliche Bilder über einen Cache ausliefern (günstiger).
- Jahrespreis als Option (z. B. zwei Monate geschenkt) und Zahlen pro Reisemonat statt als Dauer-Abo.
- Annahmen nach dem Start mit echten Zahlen aus den Supabase-Logs überprüfen.
