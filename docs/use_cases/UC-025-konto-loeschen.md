# Use Case: Konto löschen

## Overview

**Use Case ID:** UC-025  
**Use Case Name:** Konto löschen  
**Primary Actor:** Reisende:r (auch Mitreisende:r und Abonnent:in)  
**Goal:** Das eigene Konto samt Daten selbst und endgültig löschen, ohne Mitreisenden ihre Reise zu nehmen  
**Status:** Implemented

**Anforderungen:** FR-114, FR-115, FR-116, FR-117, FR-118, NFR-029, NFR-030, C-017

## Preconditions

- Die Person ist angemeldet (UC-001) und hat eine Verbindung zum Internet.

## Main Success Scenario

1. Reisende:r tippt ganz unten im Tab «Reisen» auf «Konto löschen».
2. System zeigt, dass das Löschen endgültig ist, und listet jede Reise mit ihrer Folge: «Wird mit allen Beiträgen und
   Fotos gelöscht», «Geht an … über» oder «Du verlässt die Reise».
3. Reisende:r gibt zum Bestätigen «LÖSCHEN» ein und tippt auf «Konto endgültig löschen».
4. System löscht Konto, Profil, Antworten, Abos und die Reisen ohne Mitreisende samt Fotos.
5. System entfernt Entwürfe, wartende Beiträge und gespeicherte Kopien von diesem Gerät.
6. System meldet «Dein Konto ist gelöscht», meldet die Person ab und zeigt die Startseite bzw. in der iOS-App die
   Anmeldeseite.

## Alternative Flows

### A1: Beiträge in gemeinsamen Reisen

**Trigger:** Die Person hat in einer Reise geschrieben, die bestehen bleibt (Schritt 2)
**Flow:**

1. System fragt unter «Gemeinsame Reisen», was mit den Beiträgen geschehen soll.
2. Reisende:r wählt «Meine Beiträge ohne Namen behalten» oder «Meine Beiträge und Fotos löschen».
3. Use Case wird bei Schritt 3 fortgesetzt; ohne Wahl ist das Löschen nicht möglich.

### A2: Einträge warten noch aufs Hochladen

**Trigger:** Auf dem Gerät warten Beiträge oder Reisen (Schritt 2)
**Flow:**

1. System weist darauf hin, dass sie verloren gehen.
2. Reisende:r bricht ab und lädt sie zuerst hoch, oder der Use Case wird bei Schritt 3 fortgesetzt.

### A3: Konto ohne Reise

**Trigger:** Die Person hat keine Reise, z. B. nur Newsletter-Abos (statt Schritt 1)
**Flow:**

1. Die Person tippt auf der Willkommensseite oder unter «Meine Abos» auf «Konto löschen».
2. Use Case wird bei Schritt 2 ohne Reiseliste fortgesetzt.

### A4: Abbrechen

**Trigger:** Reisende:r tippt auf «Abbrechen» (Schritt 2 oder 3)
**Flow:**

1. System schliesst den Dialog; nichts ist verändert.

### A5: Keine Verbindung

**Trigger:** Das Gerät ist offline (Schritt 2)
**Flow:**

1. System zeigt «Dafür braucht es eine Verbindung zum Internet.» und «Nochmals versuchen».

### A6: Löschen schlägt fehl

**Trigger:** Serverfehler oder abgelaufene Anmeldung (Schritt 4)
**Flow:**

1. System zeigt den Grund; der Dialog bleibt offen.
2. Reisende:r versucht es nochmals oder bricht ab.

## Postconditions

### Success Postconditions

- Konto, Profil und Profilfoto bestehen nicht mehr; eine Anmeldung mit derselben Adresse legt ein neues, leeres Konto an.
- Reisen ohne Mitreisende sind samt Beiträgen, Fotos, Links und Abos gelöscht; ihre Reise-Links zeigen nichts mehr.
- Reisen mit Mitreisenden bestehen weiter und haben eine neue Besitzer:in.

### Failure Postconditions

- Konto und Daten sind unverändert, die Person bleibt angemeldet.

## Business Rules

### BR-069: Übergabe gemeinsamer Reisen

Löscht die Besitzer:in ihr Konto, geht die Reise an die Person über, die am längsten mitreist. Gibt es keine
Mitreisenden, wird die Reise gelöscht.

### BR-070: Ohne Namen behalten

Behaltene Beiträge zeigen weder Name noch Profilfoto der gelöschten Person. Mitreisende können sie weiter bearbeiten
oder löschen.

### BR-071: Orte anderer bleiben

Ein Ort, an dem auch Beiträge anderer hängen, bleibt beim Löschen der eigenen Beiträge bestehen.

### BR-072: Nur das eigene Konto

Jede Person kann nur ihr eigenes Konto löschen. Eine Wiederherstellung gibt es nicht.

### BR-073: Dateien werden nachgeholt

Lassen sich einzelne Dateien nicht sofort entfernen, versucht es das System täglich erneut, bis keine übrig ist.

## Technik

- Dialog `DeleteAccountModal.tsx`, Ablauf `src/lib/account.ts`, Vorschau RPC `account_deletion_preview`.
- Edge Function `delete-account` prüft die Anmeldung und ruft `delete_account(…)` auf (nur Service Role, eine Transaktion);
  Dateien über die Liste `storage_deletions`, Cron-Job `storage-deletions` täglich 02:37 UTC.
