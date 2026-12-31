# Use Case: Ohne Netz posten und Reisen verwalten

## Overview

**Use Case ID:** UC-024  
**Use Case Name:** Ohne Netz posten und Reisen verwalten  
**Primary Actor:** Reisende:r  
**Goal:** Im Funkloch Beiträge posten und Reisen anlegen, ohne später daran denken zu müssen  
**Status:** Implemented (Web-App; iOS-App noch nicht auf dem Gerät getestet)

**Anforderungen:** FR-109, FR-110, FR-111, FR-113, NFR-025

## Preconditions

- Reisende:r hat sich auf diesem Gerät schon einmal angemeldet und die Reisen einmal geladen.

## Main Success Scenario

1. Reisende:r erfasst ohne Netz einen Beitrag und tippt auf «Posten».
2. System verkleinert die Fotos, speichert alles auf dem Gerät und meldet «Auf dem Gerät gespeichert – wird hochgeladen, sobald du wieder Netz hast».
3. Der Beitrag steht zuoberst im Feed unter «Wartet auf Netz».
4. Die Verbindung kommt zurück; das System lädt den Beitrag hoch und zeigt den Fortschritt.
5. System meldet «Beitrag veröffentlicht» und zeigt ihn im Feed mit dem Zeitpunkt, an dem er erfasst wurde.

## Alternative Flows

### A1: Neue Reise ohne Netz

1. Reisende:r legt unter «Reisen» eine Reise an; sie ist sofort aktuell und trägt den Hinweis «wartet auf Netz».
2. Beiträge dieser Reise warten, bis die Reise selbst hochgeladen ist.

### A2: Verbindung bricht mitten im Hochladen ab

1. System behält den Stand und fährt beim nächsten Anlauf dort weiter (nach 5, 15 und 30 Sekunden, danach jede Minute, beim Öffnen der App und sobald das Netz zurückkommt).

### A3: Server lehnt ab

1. System zeigt den Grund am wartenden Beitrag. Reisende:r versucht es nochmals, bearbeitet ihn weiter oder löscht ihn.

### A4: Abmelden mit wartenden Einträgen

1. System weist darauf hin; die Einträge bleiben auf dem Gerät und gehen nach der nächsten Anmeldung mit demselben Konto hoch.

## Business Rules

### BR-065: Kennungen vom Gerät

Beitrag, Fotos, Ort und Reise bekommen ihre ID beim Erfassen. «Gibt es schon» gilt beim Hochladen als erledigt. Der
Beitrag wird unveröffentlicht angelegt und erst zuletzt veröffentlicht.

### BR-066: Nur Geändertes übertragen

Eine offline geänderte Reise überträgt nur die geänderten Angaben, damit Änderungen von Mitreisenden bestehen bleiben.

### BR-067: Öffentlich schalten nur mit Netz

«Reise öffentlich machen» wird nie vorgemerkt.

## Postconditions

- Der Beitrag ist genau einmal auf dem Server; die Kopie auf dem Gerät ist gelöscht.

## Technik

- `src/lib/outbox.ts` (Ablauf), `src/lib/durableStore.ts` (Speicher: iOS Dateisystem `Library/outbox`, Browser IndexedDB `littlefootnotes-outbox`), Anzeige `QueuedPosts.tsx`.
