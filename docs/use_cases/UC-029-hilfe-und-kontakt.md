# Use Case: Hilfe finden und Kontakt aufnehmen

## Overview

**Use Case ID:** UC-029  
**Use Case Name:** Hilfe finden und Kontakt aufnehmen  
**Primary Actor:** Reisende:r (auch Mitreisende:r, Follower und Besucher:in)  
**Goal:** Eine Frage selbst beantworten oder den Betreiber erreichen  
**Status:** Implemented

**Anforderungen:** FR-127, C-017

## Preconditions

- Keine. Ein Konto ist nicht nötig.

## Main Success Scenario

1. Reisende:r tippt im Tab «Reisen» auf «Hilfe und Kontakt».
2. System zeigt die Kontaktadresse und Antworten zu Anmelden, Einladen, Schreiben ohne Netz, Ort, Melden von Inhalten und
   Konto löschen.
3. Reisende:r findet die Antwort und kehrt mit «Little Footnotes» zurück.

## Alternative Flows

### A1: Antwort fehlt

**Trigger:** Die Seite beantwortet die Frage nicht (Schritt 3)
**Flow:**

1. Reisende:r tippt auf die E-Mail-Adresse.
2. Das Gerät öffnet das Mail-Programm mit der Adresse des Betreibers.

### A2: Unpassenden Inhalt melden

**Trigger:** Die Person sieht unter «In der Nähe» oder in einem geteilten Tagebuch etwas Unpassendes (Schritt 1)
**Flow:**

1. Die Person schickt den Link oder ein Bildschirmfoto an die Kontaktadresse.
2. Betreiber prüft die Meldung und entfernt unzulässige Inhalte.

### A3: Ohne Anmeldung

**Trigger:** Follower oder Besucher:in ist nicht angemeldet (Schritt 1)
**Flow:**

1. Die Person öffnet «Hilfe» in der Fusszeile der Startseite oder kommt über den Support-Link im App Store.
2. Use Case wird bei Schritt 2 fortgesetzt.

## Postconditions

### Success Postconditions

- Die Frage ist beantwortet, oder die Person hat eine Nachricht an den Betreiber begonnen.

### Failure Postconditions

- Die Seite ist ohne Netz nicht erreichbar (nur im Browser, wenn die App dort nie geladen wurde); es ändert sich nichts.

## Business Rules

### BR-080: Kontakt ohne Konto

Hilfe und Kontaktadresse sind ohne Anmeldung erreichbar. Die Adresse ist als Support-URL im App Store hinterlegt.

### BR-081: Welche Links die iOS-App öffnet

Nur Anmelde- und Einladungslinks öffnen die App. Reise- und Beitrags-Links bleiben im Browser: Sie sind für Menschen ohne
App, und Reisende sehen so dieselbe Ansicht wie ihre Familie.
