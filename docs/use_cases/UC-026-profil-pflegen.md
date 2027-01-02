# Use Case: Profil pflegen

## Overview

**Use Case ID:** UC-026  
**Use Case Name:** Profil pflegen  
**Primary Actor:** Reisende:r (auch Mitreisende:r)  
**Goal:** Festlegen, wie man an den eigenen Beiträgen erscheint, wie man sich anmeldet und wie Claude schreibt  
**Status:** Implemented

**Anforderungen:** FR-077, FR-100, FR-104, FR-118, FR-128

## Preconditions

- Die Person ist angemeldet und Mitglied einer Reise.

## Main Success Scenario

1. Reisende:r öffnet den Tab «Reisen» und geht zu «Dein Profil».
2. System zeigt Profilfoto, Name, E-Mail, Passwort, «Meine Abos» und «KI-Funktionen (Claude)».
3. Reisende:r tippt beim Profilfoto auf «Wählen» und wählt ein Foto.
4. System schneidet das Foto quadratisch zu, speichert es und zeigt es an den Beiträgen neben dem Namen.
5. Reisende:r ändert den Namen und verlässt das Feld.
6. System speichert ihn und meldet «Name gespeichert».

## Alternative Flows

### A1: Foto ersetzen oder entfernen

**Trigger:** Es gibt schon ein Profilfoto (Schritt 3)
**Flow:**

1. Reisende:r wählt «Neues Foto wählen» oder «Foto entfernen».
2. System ersetzt bzw. löscht die Datei; ohne Foto erscheint der Anfangsbuchstabe.

### A2: Passwort festlegen oder ändern

**Trigger:** Reisende:r tippt auf «Passwort festlegen» bzw. «Passwort ändern» (Schritt 2)
**Flow:**

1. Reisende:r gibt das neue Passwort zweimal ein.
2. System lässt «Sichern» erst zu, wenn es mindestens 10 Zeichen hat und beide Eingaben übereinstimmen.
3. System speichert es und meldet «Passwort festgelegt» bzw. «Passwort geändert».

Ist die Person mit Passwort angemeldet, fragt das System zusätzlich nach dem bisherigen Passwort (BR-082). Stimmt es nicht,
zeigt es «Das bisherige Passwort stimmt nicht.»; die Eingaben bleiben erhalten.

### A3: Schreibstil für Claude

**Trigger:** Die KI-Funktionen sind eingeschaltet und Reisende:r tippt auf «Schreibstil für Claude» (Schritt 2)
**Flow:**

1. Reisende:r beschreibt den gewünschten Stil (höchstens 2000 Zeichen) oder kehrt zum Standard zurück.
2. System speichert ihn; er gilt ab dem nächsten Text von Claude ([UC-006](UC-006-mit-claude-schreiben.md)).

### A4: Speichern schlägt fehl

**Trigger:** Keine Verbindung oder Serverfehler (Schritt 4 oder 6)
**Flow:**

1. System zeigt den Grund; der bisherige Stand gilt weiter.

## Postconditions

### Success Postconditions

- Name und Foto erscheinen an allen eigenen Beiträgen, auch für Follower.
- Ein festgelegtes Passwort gilt zusätzlich zu Link und Code (BR-021, siehe [UC-001](UC-001-anmelden.md)).

### Failure Postconditions

- Das Profil bleibt unverändert.

## Business Rules

### BR-074: Profilfoto

Das Foto wird auf 256 × 256 Pixel verkleinert und privat gespeichert. Sehen können es die Person selbst, Mitreisende und
alle mit dem Reise- oder Beitrags-Link.

### BR-075: Passwortlänge

Ein Passwort hat mindestens 10 Zeichen.

### BR-082: Bisheriges Passwort

Wer mit Passwort angemeldet ist, muss zum Ändern das bisherige eingeben. So kann niemand an einem offenen Gerät das Passwort
austauschen. Wer es vergessen hat, meldet sich per Link oder Code neu an und legt ohne das bisherige ein neues fest.
