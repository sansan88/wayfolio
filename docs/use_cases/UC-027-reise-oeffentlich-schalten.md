# Use Case: Reise öffentlich schalten

## Overview

**Use Case ID:** UC-027  
**Use Case Name:** Reise öffentlich schalten  
**Primary Actor:** Reisende:r (Besitzer:in einer Glamping-Reise)  
**Goal:** Bewusst festlegen, dass eine Reise öffentlich werden darf  
**Status:** Implemented (Schalter; die öffentliche Seite selbst ist noch nicht gebaut, FR-075)

**Anforderungen:** FR-107

## Preconditions

- Die Reise hat die Stufe Glamping; die Stufe vergibt der Betreiber.
- Die Person ist Besitzer:in der Reise und hat eine Verbindung zum Internet.

## Main Success Scenario

1. Reisende:r öffnet im Tab «Reisen» die Reise zum Bearbeiten.
2. System zeigt die «Stufe» und den ausgeschalteten Schalter «Reise öffentlich machen».
3. Reisende:r schaltet ihn ein.
4. System fragt «Reise öffentlich machen?».
5. Reisende:r bestätigt.
6. System speichert die Wahl und meldet «Reise als öffentlich markiert».

## Alternative Flows

### A1: Nicht bestätigen

**Trigger:** Reisende:r bricht die Abfrage ab (Schritt 5)
**Flow:**

1. Der Schalter springt zurück; die Reise bleibt privat.

### A2: Wieder privat

**Trigger:** Die Reise ist als öffentlich markiert und Reisende:r schaltet den Schalter aus (Schritt 3)
**Flow:**

1. System speichert die Wahl und meldet «Reise ist wieder privat».

### A3: Andere Stufe oder Mitreisende:r

**Trigger:** Die Reise ist Backpacker oder Camper, oder die Person ist nicht Besitzer:in (Schritt 2)
**Flow:**

1. System zeigt nur die Stufe, keinen Schalter.

## Postconditions

### Success Postconditions

- Die Reise ist als öffentlich markiert, bleibt aber nur über den Secret Link erreichbar, bis die öffentlichen Seiten
  gebaut sind.

### Failure Postconditions

- Die Reise bleibt privat.

## Business Rules

### BR-076: Nie von selbst öffentlich

Jede Reise ist zu Beginn privat. Öffentlich markieren kann sie nur die Besitzer:in, nur bei der Stufe Glamping und nur
mit Bestätigung.

### BR-077: Stufe vergibt der Betreiber

Aus der App lässt sich die Stufe nicht ändern.

### Weitere Regeln

- BR-067 (Öffentlich schalten nur mit Netz), siehe [UC-024](UC-024-ohne-netz-posten.md).
