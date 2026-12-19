# Use Case: Entwurf sichern und später posten

## Overview

**Use Case ID:** UC-023  
**Use Case Name:** Entwurf sichern und später posten  
**Primary Actor:** Reisende:r  
**Goal:** Bei schlechtem Netz nichts verlieren: Beitrag mit Fotos auf dem Gerät sichern und später posten  
**Status:** Implemented

**Anforderungen:** FR-088, FR-089

## Preconditions

- Reisende:r ist angemeldet und erfasst einen neuen Beitrag (nicht beim Bearbeiten eines bestehenden).

## Main Success Scenario

1. Reisende:r erfasst Titel, Text, Fotos, Ort, Zeit oder Links.
2. Reisende:r tippt auf «Als Entwurf sichern» (unten im Dialog oder in der Abfrage beim Abbrechen).
3. System speichert den Entwurf mit allen Dateien in IndexedDB auf dem Gerät und schliesst den Dialog.
4. Im Feed erscheint «N Entwürfe auf diesem Gerät»; Reisende:r öffnet die Liste und tippt einen Entwurf an.
5. System öffnet den Dialog mit allen Angaben des Entwurfs.
6. Reisende:r tippt auf «Posten»; System zeigt den Fortschritt (Foto x von y, KB/MB, Tempo, Prozent).
7. Nach dem Veröffentlichen löscht das System den Entwurf.

## Alternative Flows

### A1: Posten scheitert (kein Netz)

1. System meldet «Nicht veröffentlicht – Keine Verbindung zum Internet» und bietet «Als Entwurf sichern» an.
2. Weiter bei Schritt 3.

### A2: Entwurf ändern

1. Reisende:r öffnet einen Entwurf, ändert ihn und wählt «Entwurf aktualisieren»; der bestehende Entwurf wird überschrieben.

### A3: Entwurf löschen

1. In der Liste nach links wischen oder Papierkorb antippen, bestätigen.

### A4: Zu wenig Speicher

1. System meldet, dass auf dem Gerät zu wenig Platz ist; der Dialog bleibt offen.

### A5: Automatische Sicherung

1. Während Reisende:r einen neuen Beitrag schreibt, sichert das System den Stand alle 30 Sekunden als Entwurf und
   zeigt «Automatisch gesichert um ‹Zeit›».
2. Lädt die Seite neu oder stürzt die App ab, steht der Stand unter «N Entwürfe» im Feed bereit.

## Business Rules

### BR-064: Automatische Sicherung

Ein neuer Beitrag mit Inhalt wird alle 30 Sekunden und beim Wechsel der App in den Hintergrund automatisch als
Entwurf gesichert, sofern sich etwas geändert hat. Fotos werden nur neu geschrieben, wenn sie sich geändert haben.
Wählt die Person «Verwerfen», verschwindet ein nur automatisch angelegter Entwurf wieder; ein geöffneter Entwurf
kehrt zu seinem Stand vor dem Öffnen zurück. Beim Bearbeiten bestehender Beiträge gibt es keine automatische Sicherung.

## Postconditions

- Entwürfe bleiben nur in diesem Browser auf diesem Gerät; niemand sonst sieht sie.

## Technik

- IndexedDB `littlefootnotes` (Version 2), Store `drafts` für Text, Ort und Zeit, Store `draftFiles` für die Dateien
  als Blob (`src/lib/localDrafts.ts`); ältere Entwürfe mit Dateien im Datensatz werden beim nächsten Sichern umgezogen; `navigator.storage.persist()`
  gegen das automatische Löschen durch Safari.
- Upload mit Fortschritt per XMLHttpRequest (`src/lib/uploadProgress.ts`), weil fetch keinen Upload-Fortschritt kennt.
