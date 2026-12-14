# API Contract: Récupération et réinitialisation de mot de passe

**Feature**: `001-password-recovery` | **Base URL**: `/api/auth`

## `POST /api/auth/reset-password`

Permet à un utilisateur actif de réinitialiser son mot de passe à partir de son adresse courriel et d'enregistrer la date du changement.

### Request Body (`application/json`)

```json
{
  "email": "alice@mirapay.local",
  "newPassword": "NewPassword123!"
}
```

| Champ | Type | Requis | Validation |
|-------|------|--------|------------|
| `email` | `string` | Oui | Chaîne non vide, format courriel |
| `newPassword` | `string` | Oui | Chaîne non vide, longueur ≥ 6 |

### Responses

- **`200 OK`** — Mot de passe mis à jour et date enregistrée :
  ```json
  {
    "message": "Mot de passe réinitialisé avec succès",
    "changedAt": "2026-12-13T20:20:00.000Z"
  }
  ```

- **`400 Bad Request`** — Paramètres manquants ou invalides (courriel invalide ou mot de passe < 6 caractères) :
  ```json
  {
    "error": "Courriel et nouveau mot de passe (min. 6 caractères) requis"
  }
  ```

- **`403 Forbidden`** — Compte désactivé (`isActive === false`) :
  ```json
  {
    "error": "Ce compte est désactivé. Veuillez contacter un administrateur."
  }
  ```

- **`404 Not Found`** — Aucun utilisateur trouvé pour ce courriel :
  ```json
  {
    "error": "Aucun compte trouvé avec ce courriel"
  }
  ```
