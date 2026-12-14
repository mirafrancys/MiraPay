# Implementation Plan: Récupération et réinitialisation de mot de passe

**Branch**: `001-password-recovery` | **Date**: 2026-12-13 | **Spec**: [spec.md](file:///c:/Projects.web/Personal/MiraPay/specs/001-password-recovery/spec.md)

**Input**: Feature specification from `/specs/001-password-recovery/spec.md`

## Summary

Permettre à un utilisateur actif ayant oublié son mot de passe de réutiliser son compte existant en réinitialisant directement son mot de passe depuis l'écran « Mot de passe oublié » (`/forgot-password`), tout en refusant la réinitialisation pour les comptes désactivés (`isActive = false`) et en conservant l'historique daté de chaque changement dans une nouvelle table Prisma `PasswordChangeHistory`.

## Technical Context

**Language/Version**: TypeScript 6.0.3, Node.js (Express 5.2.1), Angular 22.2 (zoneless)
**Primary Dependencies**: Express 5, Prisma 7.8 (`@prisma/client`, `@prisma/adapter-pg`), `bcrypt` 6.0, Angular Standalone Components, RxJS 7.8
**Storage**: PostgreSQL (schéma géré via `prisma/schema.prisma`)
**Testing**: Vitest 2.1 (`mirapay-backend:test`), Playwright 1.58 (`mirapay-frontend-e2e`)
**Target Platform**: Application web locale / serveur Node.js + navigateur web moderne
**Project Type**: Web application (monorepo Nx 24 avec `pnpm`)
**Performance Goals**: Réponse de réinitialisation fluide (< 500 ms en local)
**Constraints**: Compatible `provideZonelessChangeDetection()` côté Angular ; atomicité garantie entre mise à jour du mot de passe et insertion d'historique via `prisma.$transaction`
**Scale/Scope**: 1 nouvelle table Prisma (`PasswordChangeHistory`), 1 endpoint API (`POST /api/auth/reset-password`), 1 page Angular (`/forgot-password`) + lien depuis `/login`, couverture tests unitaires & E2E

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

La constitution dans `.specify/memory/constitution.md` contient actuellement le modèle par défaut sans principes spécifiques ratifiés. Principes appliqués par défaut pour ce projet :
- Respect de l'architecture Nx existante (`mirapay-backend`, `mirapay-frontend`, `mirapay-frontend-e2e`, `prisma/schema.prisma`)
- Couverture par tests unitaires (Vitest) et E2E (Playwright)
- Aucune complexité superflue (pas de serveur SMTP ni de table de jetons inutiles suite à `Q1: B`)

*Post-Phase 1 re-check*: Conforme — aucune violation détectée.

## Project Structure

### Documentation (this feature)

```text
specs/001-password-recovery/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   └── password-recovery.md
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
prisma/
└── schema.prisma                                      # Ajout du modèle PasswordChangeHistory + relation User

apps/mirapay-backend/src/app/
├── controllers/auth.controller.ts                     # Méthode resetPassword + transaction Prisma
└── routes/auth.ts                                     # Route POST /api/auth/reset-password

apps/mirapay-frontend/
├── public/i18n/{fr,en,es}.json                        # Clés AUTH.FORGOT_PASSWORD*
└── src/app/
    ├── app.routes.ts                                  # Route publique /forgot-password
    ├── cores/gateways/auth.gateway.ts                 # Méthode resetPassword()
    └── pages/auth/
        ├── login.html                                 # Lien vers /forgot-password
        └── forgot-password.{ts,html,scss}             # Page de réinitialisation

apps/mirapay-frontend-e2e/src/
└── auth.spec.ts                                       # Scénarios E2E mot de passe oublié
```

**Structure Decision**: Réutilisation directe de la structure Nx existante (`prisma/`, `apps/mirapay-backend`, `apps/mirapay-frontend`, `apps/mirapay-frontend-e2e`).

## Complexity Tracking

Aucune violation de complexité à justifier.
