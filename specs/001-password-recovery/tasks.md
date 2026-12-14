---

description: "Task list for Récupération et réinitialisation de mot de passe"
---

# Tasks: Récupération et réinitialisation de mot de passe

**Input**: Design documents from `/specs/001-password-recovery/`
**Prerequisites**: [plan.md](file:///c:/Projects.web/Personal/MiraPay/specs/001-password-recovery/plan.md), [spec.md](file:///c:/Projects.web/Personal/MiraPay/specs/001-password-recovery/spec.md), [research.md](file:///c:/Projects.web/Personal/MiraPay/specs/001-password-recovery/research.md), [data-model.md](file:///c:/Projects.web/Personal/MiraPay/specs/001-password-recovery/data-model.md), [contracts/password-recovery.md](file:///c:/Projects.web/Personal/MiraPay/specs/001-password-recovery/contracts/password-recovery.md)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Vérifier les prérequis i18n et la structure de routage avant les modifications

- [X] T001 [P] Add `AUTH.FORGOT_PASSWORD*` translation keys in `apps/mirapay-frontend/public/i18n/fr.json`
- [X] T002 [P] Add `AUTH.FORGOT_PASSWORD*` translation keys in `apps/mirapay-frontend/public/i18n/en.json`
- [X] T003 [P] Add `AUTH.FORGOT_PASSWORD*` translation keys in `apps/mirapay-frontend/public/i18n/es.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Créer la table dédiée `PasswordChangeHistory` dans Prisma et régénérer le client avant toute user story

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 Add `PasswordChangeHistory` model (`PasswordChangeHistory.id`, `PasswordChangeHistory.userId`, `PasswordChangeHistory.changedAt`, `PasswordChangeHistory.reason` per `data-model.md`) and `User.passwordChangeHistory` relation in `prisma/schema.prisma`
- [X] T005 Apply Prisma schema changes to PostgreSQL via `pnpm run db:push` and regenerate client via `pnpm run db:generate` (`apps/mirapay-backend/src/generated/prisma`)

**Checkpoint**: Foundation ready — user story implementation can now begin

---

## Phase 3: User Story 1 - Réinitialiser le mot de passe d'un compte existant (Priority: P1) 🎯 MVP

**Goal**: Permettre à un utilisateur actif ayant oublié son mot de passe de définir un nouveau mot de passe via son courriel et de se connecter immédiatement avec celui-ci.

**Independent Test**: Depuis `/login`, cliquer vers `/forgot-password`, saisir un courriel actif existant et un nouveau mot de passe valide (≥ 6 caractères), soumettre, puis se connecter sur `/login` avec ce nouveau mot de passe.

### Implementation for User Story 1

- [X] T006 [US1] Implement `resetPassword` handler in `apps/mirapay-backend/src/app/controllers/auth.controller.ts` validating `email` and `newPassword` (`data-model.md`: `User.email`, `newPassword` min 6 chars), returning `400` on invalid input and `404` when user is not found, hashing with `bcrypt`, and updating `User.password`
- [X] T007 [US1] Register `POST /api/auth/reset-password` route in `apps/mirapay-backend/src/app/routes/auth.ts`
- [X] T008 [P] [US1] Add `resetPassword(email: string, newPassword: string)` method in `apps/mirapay-frontend/src/app/cores/gateways/auth.gateway.ts`
- [X] T009 [P] [US1] Create `ForgotPasswordComponent` standalone component (zoneless-safe with `ChangeDetectorRef.markForCheck()` or `signal()`) in `apps/mirapay-frontend/src/app/pages/auth/forgot-password.ts`, `apps/mirapay-frontend/src/app/pages/auth/forgot-password.html`, and `apps/mirapay-frontend/src/app/pages/auth/forgot-password.scss`
- [X] T010 [US1] Add public `/forgot-password` route in `apps/mirapay-frontend/src/app/app.routes.ts`
- [X] T011 [US1] Add link to `/forgot-password` from the login form in `apps/mirapay-frontend/src/app/pages/auth/login.html`

**Checkpoint**: User Story 1 is functional and testable end-to-end as the MVP

---

## Phase 4: User Story 2 - Conserver l'historique et la date de changement de mot de passe (Priority: P2)

**Goal**: Enregistrer la date et l'heure exactes de chaque changement de mot de passe dans `PasswordChangeHistory` sans écraser les entrées précédentes.

**Independent Test**: Réinitialiser le mot de passe d'un utilisateur deux fois de suite et vérifier que deux enregistrements distincts avec `changedAt` sont conservés dans `PasswordChangeHistory`.

### Implementation for User Story 2

- [X] T012 [US2] Wrap `User.password` update and `PasswordChangeHistory` creation (`PasswordChangeHistory.userId`, `PasswordChangeHistory.changedAt`, `PasswordChangeHistory.reason` per `data-model.md`) inside `prisma.$transaction` and return `changedAt` in `apps/mirapay-backend/src/app/controllers/auth.controller.ts`
- [X] T013 [US2] Add Vitest unit tests verifying transactional `PasswordChangeHistory` creation and preservation across multiple resets in `apps/mirapay-backend/src/app/controllers/auth.controller.spec.ts`

**Checkpoint**: User Stories 1 and 2 both work independently and preserve full password change history

---

## Phase 5: User Story 3 - Empêcher la réinitialisation d'un compte désactivé (Priority: P3)

**Goal**: Refuser la réinitialisation du mot de passe lorsque `User.isActive === false` afin qu'un administrateur reste responsable de la réactivation.

**Independent Test**: Tenter une réinitialisation pour un utilisateur avec `isActive = false` et vérifier la réponse `403`, l'affichage du message d'erreur côté UI, et l'absence de modification sur `User` ou `PasswordChangeHistory`.

### Implementation for User Story 3

- [X] T014 [US3] Enforce `User.isActive` check (`data-model.md`: `User.isActive`) returning `403` before any update or history insert in `apps/mirapay-backend/src/app/controllers/auth.controller.ts`
- [X] T015 [US3] Add Vitest unit test case for disabled account (`403`) rejection in `apps/mirapay-backend/src/app/controllers/auth.controller.spec.ts`

**Checkpoint**: All 3 user stories are independently functional and verified

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Couverture E2E Playwright, vérification des builds et validation finale

- [X] T016 [P] Add Playwright E2E tests for `/forgot-password` (navigation from `/login`, validation, `404`/`403` errors, successful reset) in `apps/mirapay-frontend-e2e/src/auth.spec.ts`
- [X] T017 Run `pnpm exec nx run-many -t build`, `pnpm exec nx test mirapay-backend`, and Playwright `src/auth.spec.ts` per `specs/001-password-recovery/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — i18n keys (`T001`–`T003`) can run in parallel immediately.
- **Foundational (Phase 2)**: `T004` → `T005` blocks all User Stories (schema + generated Prisma Client).
- **User Story 1 (Phase 3)**: Depends on Phase 2. `T006` → `T007` (backend) and `T008`/`T009` (frontend) can run in parallel, followed by `T010` and `T011`.
- **User Story 2 (Phase 4)**: Depends on `T006` (extends `resetPassword` with `$transaction` + `PasswordChangeHistory`).
- **User Story 3 (Phase 5)**: Depends on `T006` (adds `isActive` guard before transaction).
- **Polish (Phase 6)**: Depends on Phases 3–5.

### Parallel Opportunities

- `T001`, `T002`, `T003` (i18n JSON files)
- `T008` (`auth.gateway.ts`) and `T009` (`forgot-password.{ts,html,scss}`) in parallel with `T006`–`T007` (backend)
- `T016` (Playwright E2E tests) once `T009`–`T011` are complete

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (`T001`–`T003`) and Phase 2 (`T004`–`T005`).
2. Complete Phase 3 (`T006`–`T011`).
3. Validate `/login` → `/forgot-password` → `/login` end-to-end.

### Incremental Delivery

1. Add Phase 4 (`T012`–`T013`) to persist `PasswordChangeHistory` atomically.
2. Add Phase 5 (`T014`–`T015`) to protect disabled accounts (`403`).
3. Finish with Phase 6 (`T016`–`T017`) for Playwright E2E and full build/test verification.
