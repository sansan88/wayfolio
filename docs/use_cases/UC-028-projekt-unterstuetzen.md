# Use Case: Projekt unterstützen

## Overview

**Use Case ID:** UC-028  
**Use Case Name:** Projekt unterstützen  
**Primary Actor:** Besucher:in (auch Follower und Abonnent:in)  
**Goal:** Little Footnotes freiwillig mit einem Beitrag unterstützen  
**Status:** Implemented

**Anforderungen:** FR-124, C-008, C-017

## Preconditions

- Die Person liest die Startseite, eine geteilte Reise oder einen Newsletter.

## Main Success Scenario

1. Besucher:in sieht den Hinweis auf «Buy me a coffee».
2. Besucher:in tippt darauf.
3. System öffnet die Seite von Buy Me a Coffee in einem neuen Tab.
4. Besucher:in wählt dort einen Betrag und bezahlt.

## Alternative Flows

### A1: QR-Code am Computer

**Trigger:** Die Startseite ist mindestens 900 px breit (Schritt 2)
**Flow:**

1. Besucher:in scannt den QR-Code mit dem Handy.
2. Use Case wird auf dem Handy bei Schritt 4 fortgesetzt.

### A2: iOS-App

**Trigger:** Die Person verwendet die iOS-App (Schritt 1)
**Flow:**

1. System zeigt keinen Hinweis (BR-079).

## Postconditions

### Success Postconditions

- Der Beitrag liegt beim Zahlungsdienst; Little Footnotes erhält keine Zahlungsdaten.

### Failure Postconditions

- Es ändert sich nichts; alle Funktionen bleiben nutzbar.

## Business Rules

### BR-078: Freiwillig

Ein Beitrag schaltet nichts frei. Follower lesen immer kostenlos.

### BR-079: Nicht in der iOS-App

Apple verlangt für Beiträge an die Entwicklung den In-App-Kauf; darum fehlt der Link in der App.
