# Implementation Plan: Suivi du travail sur tâche (documents, notes et temps par punch ou plage horaire)

**Branch**: `002-task-work-tracking` | **Date**: 2026-12-13 | **Spec**: [spec.md](file:///c:/Projects.web/Personal/MiraPay/specs/002-task-work-tracking/spec.md)

**Input**: Feature specification from `/specs/002-task-work-tracking/spec.md`

## Summary

Ajouter le suivi complet du travail sur tâche dans MiraPay :
1. **Documents gérés par le backend (`TaskDocument` + `AppSetting`)** : téléversement de fichiers stockés dans un répertoire configurable côté serveur, rattachés à un projet, une tâche et une date donnée, avec consultation, téléchargement, filtrage et suppression.
2. **Suivi du temps par Punch (`Punch In / Punch Out`) ou plage `heureDebut` / `heureFin`** sur `TimeEntry`, limité à un seul punch actif par utilisateur et calculant automatiquement `dureeHeures`.
3. **Notes de suivi (`TaskNote`)** intégrées directement dans la vue de suivi d'une tâche aux côtés des documents et du suivi du temps.

## Technical Context

**Language/Version**: TypeScript 6.0.3, Node.js (Express 5.2.1), Angular 22.2 (zoneless)
**Primary Dependencies**: Express 5, `multer` (upload `multipart/form-data`), Prisma 7.8 (`@prisma/client`, `@prisma/adapter-pg`), Angular Standalone Components, RxJS 7.8
**Storage**: PostgreSQL (`prisma/schema.prisma`) + système de fichiers local configurable pour les binaires de `TaskDocument`
**Testing**: Vitest 2.1 (`mirapay-backend:test`), Playwright 1.58 (`mirapay-frontend-e2e`)
**Target Platform**: Application web locale / serveur Node.js + navigateur web moderne
**Project Type**: Web application (monorepo Nx 24 avec `pnpm`)
**Performance Goals**: Téléversement/téléchargement fluide (fichiers ≤ 25 Mo) et réponse < 300 ms sur les opérations de punch/notes
**Constraints**: Compatible `provideZonelessChangeDetection()` côté Angular ; protection contre la traversée de répertoire (`path.resolve`) ; un seul punch actif par utilisateur
**Scale/Scope**: 2 nouvelles tables Prisma (`AppSetting`, `TaskDocument`), extension de `TimeEntry`, 3 groupes d'endpoints (`/api/settings/storage`, `/api/tasks/:taskId/documents` & `/api/documents`, `/api/time-entries/punch-*`), UI de suivi sur `project-detail` / `time-entries`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

La constitution dans `.specify/memory/constitution.md` utilise encore le gabarit par défaut. Principes appliqués :
- Réutilisation de l'architecture Nx existante (`mirapay-backend`, `mirapay-frontend`, `shared-models`, `prisma/schema.prisma`).
- Réutilisation de `TaskNote` et `TimeEntry` sans duplication.
- Couverture par tests unitaires Vitest et E2E Playwright.

*Post-Phase 1 re-check*: Conforme — aucune violation détectée.

## Project Structure

### Documentation (this feature)

```text
specs/002-task-work-tracking/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── task-work-tracking.md
└── tasks.md             # (/speckit-tasks command)
```

### Source Code (repository root)

```text
prisma/
└── schema.prisma                                      # AppSetting, TaskDocument, extension TimeEntry

libs/shared-models/src/lib/
└── shared-models.ts                                   # Interfaces ITaskDocument, IStorageConfig, ITimeEntry étendue

apps/mirapay-backend/src/app/
├── services/
│   ├── storage-settings.service.ts                    # Lecture/écriture/validation du dossier de stockage
│   ├── task-documents.service.ts                      # CRUD + gestion fichiers disque
│   └── time-entries.service.ts                        # Punch In/Out + calcul durée début/fin
├── controllers/
│   ├── storage-settings.controller.ts
│   ├── task-documents.controller.ts
│   └── time-entries.controller.ts
└── routes/
    ├── settings.ts                                    # /api/settings/storage
    ├── documents.ts                                   # /api/documents
    ├── tasks.ts                                       # /:taskId/documents
    ├── time-entries.ts                                # /active, /punch-in, /:id/punch-out
    └── index.ts                                       # Montage /settings et /documents

apps/mirapay-frontend/src/app/
├── cores/gateways/
│   ├── task-documents.gateway.ts                      # Config stockage + documents de tâche
│   ├── tasks.gateway.ts                               # Notes de tâche
│   └── time-entries.gateway.ts                        # Punch In/Out + saisie début/fin
└── pages/
    ├── projects/project-detail/                       # Panneau suivi tâche (documents, notes, punch/temps, config dossier)
    └── time-entries/                                  # Support plage début/fin + punch actif

apps/mirapay-frontend-e2e/src/
└── task-work-tracking.spec.ts                         # Scénarios E2E documents, notes, punch & début/fin
```

**Structure Decision**: Extension directe des modules `tasks`, `time-entries` et `project-detail` existants dans le monorepo Nx.

## Complexity Tracking

Aucune violation de complexité à justifier.
