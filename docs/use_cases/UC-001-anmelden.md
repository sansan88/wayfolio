# Use Case: Anmelden

## Overview

**Use Case ID:** UC-001  
**Use Case Name:** Anmelden  
**Primary Actor:** Reisende:r (auch Mitreisende:r)  
**Goal:** Mit der E-Mail-Adresse in die App gelangen und dort die eigenen Reisen sehen  
**Status:** Implemented

**Anforderungen:** FR-001, FR-104, FR-119, FR-120, FR-121, C-013, FR-126, NFR-031

## Preconditions

- Die Person hat Zugriff auf ihr E-Mail-Postfach (auf einem beliebigen Gerät) oder hat ein Passwort festgelegt.

## Main Success Scenario

1. Reisende:r tippt auf der Startseite auf «Anmelden» oder «Kostenlos starten».
2. System zeigt die Anmeldeseite mit einem Feld für die E-Mail-Adresse.
3. Reisende:r gibt die E-Mail-Adresse ein und tippt auf «Anmeldelink senden».
4. System sendet eine E-Mail mit Anmeldelink und Code und zeigt «Schau in dein Postfach» mit einem Feld für den Code.
5. Reisende:r öffnet den Link in einem beliebigen Browser und tippt auf «Jetzt anmelden».
6. System meldet die Person in diesem Browser an und öffnet den Feed der aktuellen Reise.

## Alternative Flows

### A1: Noch keine Reise

**Trigger:** Die Person ist neu oder hat noch keine Reise (Schritt 6)
**Flow:**

1. System zeigt «Willkommen» mit «Eine eigene Reise starten» und «Einer Reise folgen».
2. Weiter mit [UC-002](UC-002-reise-anlegen-und-verwalten.md) bzw. [UC-013](UC-013-newsletter-abonnieren.md).

### A2: Andere E-Mail verwenden

**Trigger:** Reisende:r hat sich bei der Adresse vertippt (nach Schritt 4)
**Flow:**

1. Reisende:r tippt auf «Andere E-Mail verwenden».
2. Use Case wird bei Schritt 2 fortgesetzt.

### A3: Anmelden über eine Einladung

**Trigger:** Mitreisende:r öffnet einen Einladungslink ohne angemeldet zu sein (statt Schritt 1)
**Flow:**

1. System zeigt die Anmeldeseite mit «Du bist eingeladen».
2. Schritte 3 bis 5 wie oben; der Anmeldelink führt zurück zur Einladung.
3. Weiter mit [UC-003](UC-003-mitreisende-einladen.md), Annehmen der Einladung.

### A4: Versand schlägt fehl

**Trigger:** Der Anmeldelink kann nicht gesendet werden (Schritt 4)
**Flow:**

1. System zeigt die Fehlermeldung unter dem Formular; die Eingabe bleibt erhalten.
2. Reisende:r versucht es erneut.

### A5: Bereits angemeldet

**Trigger:** Die Person ist schon angemeldet (Schritt 1)
**Flow:**

1. Im Browser zeigt die Startseite «Zur App» bzw. «Zu meinem Tagebuch» statt «Anmelden»; ein Tipp öffnet den Feed.
2. Die installierte App startet direkt im Feed.

### A6: Abmelden

**Trigger:** Reisende:r möchte sich auf diesem Gerät abmelden
**Flow:**

1. Reisende:r tippt im Tab «Reisen» auf «Abmelden».
2. System meldet die Person ab und zeigt wieder die Startseite (in der iOS-App die Anmeldeseite).

### A7: Mit Code anmelden

**Trigger:** Die Mail liegt auf einem anderen Gerät, oder die Person meldet sich in der iOS-App an (Schritt 5)
**Flow:**

1. Reisende:r gibt den Code aus der E-Mail ein und tippt auf «Mit Code anmelden».
2. Use Case wird bei Schritt 6 fortgesetzt.

### A8: Mit Passwort anmelden

**Trigger:** Reisende:r hat ein Passwort festgelegt ([UC-026](UC-026-profil-pflegen.md)) und tippt auf «Mit Passwort anmelden» (Schritt 3)
**Flow:**

1. Reisende:r gibt E-Mail-Adresse und Passwort ein und tippt auf «Anmelden».
2. Use Case wird bei Schritt 6 fortgesetzt. Wer das Passwort vergessen hat, meldet sich per E-Mail an und legt ein neues fest.

### A9: Link abgelaufen oder verwendet

**Trigger:** Der Link gilt nicht mehr (Schritt 5)
**Flow:**

1. System zeigt «Dieser Link ist abgelaufen oder wurde schon verwendet.» und «Zur Anmeldung».
2. Use Case wird bei Schritt 2 fortgesetzt.

### A10: Link öffnet die iOS-App

**Trigger:** Die iOS-App ist installiert, und Reisende:r tippt in der Mail auf den Link (Schritt 5)
**Flow:**

1. iOS öffnet die App statt des Browsers.
2. System zeigt «Tippe auf den Knopf, um dich in der App anzumelden».
3. Reisende:r tippt auf «Jetzt anmelden»; System meldet die Person in der App an und öffnet das Ziel des Links, sonst den
   Feed (BR-081).

## Postconditions

### Success Postconditions

- Die Person ist auf diesem Gerät angemeldet und bleibt es, bis sie sich abmeldet.
- Bei der ersten Anmeldung besteht ein Konto zur E-Mail-Adresse.

### Failure Postconditions

- Die Person bleibt abgemeldet; es werden keine Reisedaten angezeigt.

## Business Rules

### BR-021: Anmeldung über die E-Mail-Adresse

Link und Code aus der E-Mail funktionieren immer. Ein Passwort ist freiwillig und gilt zusätzlich. Der Link wird erst
mit dem Tipp auf «Jetzt anmelden» eingelöst, damit Mail-Programme ihn nicht vorher verbrauchen.

### BR-022: Konto beim ersten Anmelden

Öffnet eine Person den Anmeldelink zum ersten Mal, entsteht ihr Konto. Mit der Anmeldung gilt die
Datenschutzerklärung.
