# Quickstart & Validation Guide: Récupération et réinitialisation de mot de passe

**Feature**: `001-password-recovery`

## Prérequis

- PostgreSQL démarré et `DATABASE_URL` configuré dans `.env`
- Dépendances installées via `pnpm install`

## 1. Appliquer le schéma Prisma

```powershell
pnpm run db:push
pnpm run db:generate
```

## 2. Démarrer l'application

```powershell
pnpm start
```

- Frontend : `http://localhost:4231`
- Backend API : `http://localhost:3231/api`

## 3. Scénarios de validation manuelle (E2E)

1. **Réinitialisation réussie (compte actif)** :
   - Ouvrir `http://localhost:4231/login`, cliquer sur « Mot de passe oublié ? » (`/forgot-password`).
   - Saisir le courriel d'un compte actif existant et un nouveau mot de passe (≥ 6 caractères), puis valider.
   - Vérifier l'affichage du message de succès et la redirection/lien vers `/login`.
   - Se connecter sur `/login` avec le même courriel et le nouveau mot de passe → accès à `/dashboard`.
   - Vérifier dans `pnpm run db:studio` qu'une ligne a été ajoutée dans `PasswordChangeHistory` avec l'horodatage `changedAt`.
2. **Compte désactivé (`isActive = false`)** :
   - Tenter une réinitialisation avec le courriel d'un compte désactivé.
   - Vérifier le message d'erreur (`403`) et l'absence de nouvelle entrée dans `PasswordChangeHistory`.
3. **Courriel inexistant** :
   - Tenter une réinitialisation avec un courriel inconnu.
   - Vérifier le message d'erreur (`404`) sans modification en base.

## 4. Tests automatisés

```powershell
pnpm exec nx test mirapay-backend
```

```powershell
Push-Location apps/mirapay-frontend-e2e
node ../../node_modules/@playwright/test/cli.js test src/auth.spec.ts --project=chromium --reporter=list
Pop-Location
```
