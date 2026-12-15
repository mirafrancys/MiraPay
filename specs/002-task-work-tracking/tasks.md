---

description: "Task list for Suivi du travail sur tâche (documents, notes et temps par punch ou plage horaire)"
---

# Tasks: Suivi du travail sur tâche (documents, notes et temps par punch ou plage horaire)

**Input**: Design documents from `/specs/002-task-work-tracking/`
**Prerequisites**: [plan.md](file:///c:/Projects.web/Personal/MiraPay/specs/002-task-work-tracking/plan.md), [spec.md](file:///c:/Projects.web/Personal/MiraPay/specs/002-task-work-tracking/spec.md), [research.md](file:///c:/Projects.web/Personal/MiraPay/specs/002-task-work-tracking/research.md), [data-model.md](file:///c:/Projects.web/Personal/MiraPay/specs/002-task-work-tracking/data-model.md), [contracts/task-work-tracking.md](file:///c:/Projects.web/Personal/MiraPay/specs/002-task-work-tracking/contracts/task-work-tracking.md)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Installer `multer` et mettre à jour les modèles partagés et traductions

- [X] T001 Install `multer` and `@types/multer` via `pnpm add` in `package.json`
- [X] T002 [P] Add `ITaskDocument`, `IStorageConfig`, and extend `ITimeEntry` (`heureDebut`, `heureFin`, `enCours`) in `libs/shared-models/src/lib/shared-models.ts`
- [X] T003 [P] Add task work-tracking i18n keys (`TASKS.DOCS*`, `TASKS.PUNCH*`, `TASKS.NOTES*`, `SETTINGS.STORAGE*`) in `apps/mirapay-frontend/public/i18n/fr.json`, `en.json`, and `es.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Mettre à jour le schéma Prisma (`AppSetting`, `TaskDocument`, `TimeEntry`) et régénérer le client

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 Add `AppSetting` (`AppSetting.key`, `AppSetting.value` per `data-model.md`), `TaskDocument` (`TaskDocument.id`, `TaskDocument.projetId`, `TaskDocument.tacheId`, `TaskDocument.userId`, `TaskDocument.dateDocument`, `TaskDocument.nomOriginal`, `TaskDocument.nomStocke`, `TaskDocument.mimeType`, `TaskDocument.tailleOctets`, `TaskDocument.cheminComplet` per `data-model.md`), and extend `TimeEntry` (`TimeEntry.heureDebut`, `TimeEntry.heureFin`, `TimeEntry.enCours` per `data-model.md`) in `prisma/schema.prisma`
- [X] T005 Apply Prisma schema changes via `pnpm run db:push` and regenerate client via `pnpm run db:generate` (`apps/mirapay-backend/src/generated/prisma`)

**Checkpoint**: Foundation ready — user story implementation can now begin

---

## Phase 3: User Story 1 - Rattacher et gérer des documents liés à une tâche, un projet et une date (Priority: P1) 🎯 MVP

**Goal**: Configurer le répertoire de stockage côté serveur, téléverser des fichiers rattachés à un projet + tâche + date, les lister, télécharger et supprimer.

**Independent Test**: Configurer le dossier de stockage, téléverser un document sur une tâche avec une date, vérifier son stockage physique sous `<root>/<projetId>/<tacheId>/...`, son affichage et son téléchargement.

### Implementation for User Story 1

- [X] T006 [P] [US1] Implement `StorageSettingsService` (`AppSetting.key`, `AppSetting.value` per `data-model.md`) with default fallback and writable-directory validation in `apps/mirapay-backend/src/app/services/storage-settings.service.ts`
- [X] T007 [P] [US1] Implement `TaskDocumentsService` (`TaskDocument.projetId`, `TaskDocument.tacheId`, `TaskDocument.userId`, `TaskDocument.dateDocument`, `TaskDocument.tailleOctets`, `TaskDocument.cheminComplet` per `data-model.md`) for upload, filtered listing, download, and deletion in `apps/mirapay-backend/src/app/services/task-documents.service.ts`
- [X] T008 [US1] Implement `storageSettingsController` and `taskDocumentsController` (including `multer` 25 Mo limit and path-traversal guard) in `apps/mirapay-backend/src/app/controllers/storage-settings.controller.ts` and `apps/mirapay-backend/src/app/controllers/task-documents.controller.ts`
- [X] T009 [US1] Register `/api/settings/storage`, `/api/documents`, and `/api/tasks/:taskId/documents` routes in `apps/mirapay-backend/src/app/routes/settings.ts`, `documents.ts`, `tasks.ts`, and `index.ts`
- [X] T010 [P] [US1] Add Vitest unit tests for `StorageSettingsService` and `TaskDocumentsService` in `apps/mirapay-backend/src/tests/services/task-documents.service.spec.ts`
- [X] T011 [P] [US1] Implement `TaskDocumentsGateway` (`getStorageConfig`, `updateStorageConfig`, `getByTask`, `upload`, `getDownloadUrl`, `delete`) in `apps/mirapay-frontend/src/app/cores/gateways/task-documents.gateway.ts`
- [X] T012 [US1] Integrate document upload (with date picker, project/task context), list, download, delete, and storage path configuration UI in `apps/mirapay-frontend/src/app/pages/projects/project-detail/project-detail.ts`, `project-detail.html`, and `project-detail.scss`

**Checkpoint**: User Story 1 (documents + configurable storage) is complete and testable independently

---

## Phase 4: User Story 2 - Enregistrer le temps passé sur une tâche par punch ou plage début/fin (Priority: P1)

**Goal**: Permettre le suivi du temps par `Punch In / Punch Out` (1 seul punch actif par utilisateur) ou par saisie manuelle `heureDebut` / `heureFin` avec calcul automatique de `dureeHeures`.

**Independent Test**: Démarrer un punch sur une tâche, rafraîchir la page, arrêter le punch et vérifier la durée ; saisir une plage début/fin valide et vérifier le calcul automatique (et le rejet si fin ≤ début).

### Implementation for User Story 2

- [X] T013 [US2] Extend `TimeEntriesService` (`TimeEntry.heureDebut`, `TimeEntry.heureFin`, `TimeEntry.enCours` per `data-model.md`) with `getActivePunch`, `punchIn` (enforcing single active punch `409`), `punchOut`, and start/end validation + `dureeHeures` calculation in `apps/mirapay-backend/src/app/services/time-entries.service.ts`
- [X] T014 [US2] Add `getActive`, `punchIn`, and `punchOut` controller handlers and routes in `apps/mirapay-backend/src/app/controllers/time-entries.controller.ts` and `apps/mirapay-backend/src/app/routes/time-entries.ts`
- [X] T015 [P] [US2] Add Vitest unit tests for `punchIn`/`punchOut`, single-active-punch `409`, and start/end duration calculation in `apps/mirapay-backend/src/tests/services/time-entries.service.spec.ts`
- [X] T016 [P] [US2] Extend `TimeEntriesGateway` with `getActivePunch`, `punchIn`, `punchOut`, and `heureDebut`/`heureFin` payload support in `apps/mirapay-frontend/src/app/cores/gateways/time-entries.gateway.ts`
- [X] T017 [US2] Add Punch In / Punch Out controls and start/end time range inputs in `apps/mirapay-frontend/src/app/pages/projects/project-detail/project-detail.{ts,html,scss}` and `apps/mirapay-frontend/src/app/pages/time-entries/time-entries.{ts,html,scss}`

**Checkpoint**: User Stories 1 and 2 work independently

---

## Phase 5: User Story 3 - Ajouter et consulter des notes de suivi sur une tâche (Priority: P2)

**Goal**: Permettre la rédaction et la consultation chronologique des notes de suivi directement dans le panneau de suivi d'une tâche.

**Independent Test**: Ouvrir une tâche, ajouter une note de suivi et vérifier son affichage immédiat avec auteur et horodatage.

### Implementation for User Story 3

- [X] T018 [P] [US3] Add `getNotes(taskId)` and `addNote(taskId, userId, contenu)` methods in `apps/mirapay-frontend/src/app/cores/gateways/tasks.gateway.ts`
- [X] T019 [US3] Add task follow-up notes section (list + add form, zoneless-safe) in `apps/mirapay-frontend/src/app/pages/projects/project-detail/project-detail.{ts,html,scss}`

**Checkpoint**: All 3 user stories are independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Tests E2E Playwright, builds et validation globale

- [X] T020 [P] Add Playwright E2E tests covering task documents, storage configuration, punch in/out, start/end range, and task notes in `apps/mirapay-frontend-e2e/src/task-work-tracking.spec.ts`
- [X] T021 Ensure `.gitignore` ignores default local `storage/` uploads directory if not already ignored in `.gitignore`
- [X] T022 Run `pnpm exec nx run-many -t build`, `pnpm exec nx test mirapay-backend`, and Playwright `src/task-work-tracking.spec.ts` per `specs/002-task-work-tracking/quickstart.md`

---

## Dependencies & Execution Order

- **Phase 1 (`T001`–`T003`)** → **Phase 2 (`T004`–`T005`)** (blocks all user stories)
- **Phase 3 (`US1`)**, **Phase 4 (`US2`)**, **Phase 5 (`US3`)** can proceed in parallel after Phase 2 (except shared edits on `project-detail.{ts,html,scss}` which should be sequenced cleanly: `T012` → `T017` → `T019`)
- **Phase 6 (`T020`–`T022`)** runs after Phases 3–5

## Implementation Strategy

- **MVP First**: Phases 1–3 (`T001`–`T012`) deliver configurable document storage & task document management.
- **Incremental Delivery**: Phase 4 adds Punch In/Out & start/end time tracking; Phase 5 integrates task notes; Phase 6 verifies everything end-to-end.
