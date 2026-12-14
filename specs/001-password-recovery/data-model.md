# Data Model: Récupération et réinitialisation de mot de passe

**Feature**: `001-password-recovery` | **Date**: 2026-12-13

## Entities

### `User` (existant — `prisma/schema.prisma`)

Champs pertinents pour cette fonctionnalité :
- `id` (`String`, UUID, PK)
- `email` (`String`, unique)
- `username` (`String`, unique)
- `password` (`String`, hash bcrypt)
- `isActive` (`Boolean`, défaut `true`)
- Relation ajoutée : `passwordChangeHistory PasswordChangeHistory[]`

### `PasswordChangeHistory` (nouvelle table — `prisma/schema.prisma`)

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `String` | `@id @default(uuid())` | Identifiant unique de l'entrée |
| `userId` | `String` | FK → `User.id` (`onDelete: Cascade`), indexé | Utilisateur concerné par le changement |
| `changedAt` | `DateTime` | `@default(now())` | Date et heure exactes du changement |
| `reason` | `String?` | Optionnel (ex. `"FORGOT_PASSWORD"`) | Contexte du changement de mot de passe |

## Validation Rules & State Transitions

1. **Courriel (`email`)** : requis, format courriel valide.
2. **Nouveau mot de passe (`newPassword`)** : requis, non vide, minimum 6 caractères.
3. **Statut du compte (`User.isActive`)** :
   - `true` → réinitialisation autorisée : `User.password` est mis à jour avec le nouveau hash `bcrypt` et une ligne `PasswordChangeHistory` est créée avec `changedAt`. `User.isActive` reste `true`.
   - `false` → réinitialisation refusée (`403`) : aucune modification sur `User` ni création dans `PasswordChangeHistory`.
