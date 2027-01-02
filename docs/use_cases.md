# Use Cases – Übersicht

Abgeleitet aus [requirements.md](requirements.md). Detaillierte Spezifikationen aller Use Cases liegen in [use_cases/](use_cases/) (verlinkt in der Tabelle).

```mermaid
flowchart LR
    reisende([👤 Reisende:r])
    mitreisende([🧳 Mitreisende:r])
    follower([👀 Follower])
    abonnent([📧 Abonnent:in])
    besucher([🌐 Besucher:in])
    betreiber([🔧 Betreiber])
    system([🖥️ System])
    claude([🤖 Claude / Anthropic])

    subgraph "Little Footnotes"
        UC001[UC-001\nAnmelden]
        UC002[UC-002\nReise anlegen und verwalten]
        UC003[UC-003\nMitreisende einladen]
        UC004[UC-004\nBeitrag erfassen]
        UC005[UC-005\nBeitrag bearbeiten oder löschen]
        UC006[UC-006\nMit Claude schreiben]
        UC007[UC-007\nRückblick erstellen]
        UC008[UC-008\nEntscheidung stellen – obsolet]
        UC009[UC-009\nReise nachlesen]
        UC010[UC-010\nReise oder Beitrag teilen]
        UC011[UC-011\nTagebuch per Link lesen]
        UC012[UC-012\nAn Entscheidung teilnehmen – obsolet]
        UC013[UC-013\nNewsletter abonnieren]
        UC014[UC-014\nAbos verwalten]
        UC015[UC-015\nNewsletter versenden]
        UC016[UC-016\nIn Warteliste eintragen]
        UC017[UC-017\nProdukt-Ziel messen]
        UC018[UC-018\nBild für Instagram erstellen]
        UC019[UC-019\nReise-Link mit Passwort schützen]
        UC020[UC-020\nZugang anfragen und freigeben]
        UC021[UC-021\nErinnerung bei Funkstille]
        UC022[UC-022\nIn der Nähe entdecken]
        UC023[UC-023\nEntwurf sichern und posten]
        UC024[UC-024\nOhne Netz posten und Reisen verwalten]
        UC025[UC-025\nKonto löschen]
        UC026[UC-026\nProfil pflegen]
        UC027[UC-027\nReise öffentlich schalten]
        UC028[UC-028\nProjekt unterstützen]
        UC029[UC-029\nHilfe und Kontakt]
    end
    instagram([📷 Instagram])

    reisende --> UC001
    reisende --> UC002
    reisende --> UC003
    reisende --> UC004
    reisende --> UC005
    reisende --> UC006
    reisende --> UC007
    reisende --> UC008
    reisende --> UC009
    reisende --> UC010
    reisende --> UC018
    reisende --> UC019
    reisende --> UC020
    mitreisende --> UC018
    mitreisende --> UC007
    mitreisende --> UC001
    mitreisende --> UC004
    mitreisende --> UC005
    mitreisende --> UC006
    mitreisende --> UC009
    follower --> UC011
    follower --> UC012
    follower --> UC013
    follower --> UC019
    follower --> UC020
    abonnent --> UC014
    besucher --> UC016
    betreiber --> UC017
    system --> UC015
    system --> UC021
    reisende --> UC021
    reisende --> UC022
    reisende --> UC023
    reisende --> UC024
    reisende --> UC025
    mitreisende --> UC025
    abonnent --> UC025
    reisende --> UC026
    mitreisende --> UC026
    reisende --> UC027
    besucher --> UC028
    follower --> UC028
    reisende --> UC029
    follower --> UC029
    besucher --> UC029
    UC006 --> claude
    UC007 --> claude
    UC018 --> instagram
```

`UC-008` und `UC-012` sind obsolet (Entscheidungen ausgebaut, 2026-11-27). `UC-019` und `UC-020` sind Konzepte (Status `Draft`), noch nicht gebaut. `UC-006` und `UC-007` setzen die KI-Einwilligung voraus (FR-030). Mitreisende werden durch `UC-003` zu Mitgliedern
der Reise.

## Rückverfolgbarkeit

| Use Case | Titel                           | Akteure                       | Anforderungen                          |
| -------- | ------------------------------- | ----------------------------- | -------------------------------------- |
| [UC-001](use_cases/UC-001-anmelden.md) | Anmelden                        | Reisende:r, Mitreisende:r     | FR-001, FR-104, FR-119 – FR-121, FR-126 |
| [UC-002](use_cases/UC-002-reise-anlegen-und-verwalten.md) | Reise anlegen und verwalten     | Reisende:r                    | FR-002, FR-003, FR-006, FR-082, FR-110, FR-122 |
| [UC-003](use_cases/UC-003-mitreisende-einladen.md) | Mitreisende einladen            | Reisende:r, Mitreisende:r     | FR-004, FR-005, FR-126                 |
| [UC-004](use_cases/UC-004-beitrag-erfassen.md) | Beitrag erfassen                | Reisende:r, Mitreisende:r     | FR-010 – FR-016, FR-021                |
| [UC-005](use_cases/UC-005-beitrag-bearbeiten-oder-loeschen.md) | Beitrag bearbeiten oder löschen | Reisende:r, Mitreisende:r     | FR-015, FR-018, FR-019, FR-047         |
| [UC-006](use_cases/UC-006-mit-claude-schreiben.md) | Mit Claude schreiben            | Reisende:r, Mitreisende:r     | FR-030 – FR-033, FR-035                |
| [UC-007](use_cases/UC-007-rueckblick-erstellen.md) | Rückblick erstellen             | Reisende:r, Mitreisende:r     | FR-030, FR-034                         |
| [UC-008](use_cases/UC-008-entscheidung-stellen.md) | Entscheidung stellen            | Reisende:r                    | FR-020                                 |
| [UC-009](use_cases/UC-009-reise-nachlesen.md) | Reise nachlesen                 | Reisende:r, Mitreisende:r     | FR-040 – FR-044, FR-046, FR-070 – FR-072 |
| [UC-010](use_cases/UC-010-reise-oder-beitrag-teilen.md) | Reise oder Beitrag teilen       | Reisende:r                    | FR-050 – FR-052                        |
| [UC-011](use_cases/UC-011-tagebuch-per-link-lesen.md) | Tagebuch per Link lesen         | Follower                      | FR-017, FR-053 – FR-055                |
| [UC-012](use_cases/UC-012-an-entscheidung-teilnehmen.md) | An Entscheidung teilnehmen      | Follower                      | FR-056                                 |
| [UC-013](use_cases/UC-013-newsletter-abonnieren.md) | Newsletter abonnieren           | Follower                      | FR-060, FR-061, FR-108, FR-123 |
| [UC-014](use_cases/UC-014-abos-verwalten.md) | Abos verwalten                  | Abonnent:in, Reisende:r       | FR-062, FR-063, FR-065                 |
| [UC-015](use_cases/UC-015-newsletter-versenden.md) | Newsletter versenden            | System                        | FR-064, FR-101 |
| [UC-016](use_cases/UC-016-in-warteliste-eintragen.md) | In Warteliste eintragen         | Besucher:in                   | FR-073, FR-074                         |
| [UC-017](use_cases/UC-017-produkt-ziel-messen.md) | Produkt-Ziel messen             | Betreiber                     | FR-080, FR-081, FR-083                 |
| [UC-018](use_cases/UC-018-bild-fuer-instagram-erstellen.md) | Bild für Instagram erstellen | Reisende:r, Mitreisende:r | FR-047 – FR-049, FR-057 – FR-059 |
| [UC-019](use_cases/UC-019-reise-link-mit-passwort-schuetzen.md) | Reise-Link mit Passwort schützen | Reisende:r, Follower | FR-090 – FR-095 |
| [UC-020](use_cases/UC-020-zugang-anfragen-und-freigeben.md) | Zugang anfragen und freigeben | Follower, Reisende:r | FR-096 – FR-099 |
| [UC-021](use_cases/UC-021-erinnerung-bei-funkstille.md) | Erinnerung bei Funkstille | System, Reisende:r | FR-084, FR-085 |
| [UC-022](use_cases/UC-022-in-der-naehe-entdecken.md) | In der Nähe entdecken | Reisende:r | FR-086, FR-087 |
| [UC-023](use_cases/UC-023-entwurf-sichern-und-posten.md) | Entwurf sichern und später posten | Reisende:r | FR-088, FR-089, FR-102 |
| [UC-024](use_cases/UC-024-ohne-netz-posten.md) | Ohne Netz posten und Reisen verwalten | Reisende:r | FR-109, FR-110, FR-111, FR-113 |
| [UC-025](use_cases/UC-025-konto-loeschen.md) | Konto löschen | Reisende:r, Mitreisende:r, Abonnent:in | FR-114 – FR-118 |
| [UC-026](use_cases/UC-026-profil-pflegen.md) | Profil pflegen | Reisende:r, Mitreisende:r | FR-077, FR-100, FR-104, FR-118, FR-128 |
| [UC-027](use_cases/UC-027-reise-oeffentlich-schalten.md) | Reise öffentlich schalten | Reisende:r | FR-107 |
| [UC-028](use_cases/UC-028-projekt-unterstuetzen.md) | Projekt unterstützen | Besucher:in, Follower | FR-124 |
| [UC-029](use_cases/UC-029-hilfe-und-kontakt.md) | Hilfe finden und Kontakt aufnehmen | Reisende:r, Follower, Besucher:in | FR-127 |
