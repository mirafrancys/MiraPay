# Research: Récupération et réinitialisation de mot de passe

**Feature**: `001-password-recovery` | **Date**: 2026-12-13

## 1. Stockage de l'historique des changements de mot de passe

- **Decision**: Créer un nouveau modèle Prisma `PasswordChangeHistory` dans `prisma/schema.prisma` lié à `User` par `userId` (`onDelete: Cascade`), avec `changedAt DateTime @default(now())` et un champ optionnel `reason` (ex. `"FORGOT_PASSWORD"`).
- **Rationale**: Le modèle `User` actuel ne possède que `createdAt` et `updatedAt`, qui est écrasé à chaque mise à jour du profil. Une table dédiée conserve la date et l'heure exactes de chaque changement de mot de passe sans perte d'historique.
- **Alternatives considered**:
  - Ajouter un champ `passwordUpdatedAt` sur `User` : rejeté car cela écrase la date des changements précédents et ne répond pas au besoin de conservation historique.

## 2. Atomicité de la réinitialisation et de l'historique

- **Decision**: Exécuter la mise à jour de `User.password` et la création de l'entrée `PasswordChangeHistory` dans une transaction Prisma (`prisma.$transaction`).
- **Rationale**: Garantit qu'aucun changement de mot de passe ne puisse réussir sans qu'une entrée datée ne soit enregistrée dans l'historique (et inversement).
- **Alternatives considered**:
  - Deux requêtes séquentielles sans transaction : rejeté car une panne entre les deux opérations casserait l'invariant `SC-002` (100 % des changements enregistrés).

## 3. Flux de réinitialisation et gestion des comptes désactivés

- **Decision**: Exposer un endpoint `POST /api/auth/reset-password` recevant `{ email, newPassword }`.
  - Si aucun utilisateur ne correspond à `email` → `404` (`Aucun compte trouvé avec ce courriel`).
  - Si `user.isActive === false` → `403` (`Ce compte est désactivé. Veuillez contacter un administrateur.`).
  - Sinon → hachage `bcrypt` (`10` rounds, cohérent avec la création utilisateur), mise à jour du mot de passe et insertion dans `PasswordChangeHistory`, retour `200` avec la date `changedAt`.
- **Rationale**: Correspond directement aux choix clarifiés (`Q1: B` réinitialisation directe par courriel + nouveau mot de passe ; `Q2: B` refus des comptes désactivés).
- **Alternatives considered**:
  - Jeton par courriel / SMTP : écarté suite à `Q1: B` pour l'usage local/personnel sans serveur mail.

## 4. Intégration Frontend Angular (Zoneless)

- **Decision**: Ajouter une route `/forgot-password` (`ForgotPasswordComponent` standalone) accessible depuis un lien sur `/login`, une méthode `resetPassword(email, newPassword)` dans `AuthGateway`, et utiliser des `signal()` (ou `ChangeDetectorRef.markForCheck()`) pour les états `isLoading`, `errorMessage` et `successMessage`.
- **Rationale**: `app.config.ts` active `provideZonelessChangeDetection()`. L'usage de signaux ou de `markForCheck()` évite tout blocage de rafraîchissement d'interface après les appels HTTP asynchrones.
- **Alternatives considered**:
  - Modale intégrée dans `LoginComponent` : une route dédiée `/forgot-password` suit la même structure que `/login` et `/register` et facilite la navigation et les tests E2E Playwright.
