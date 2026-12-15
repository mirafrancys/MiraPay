# API Contracts: Suivi du travail sur tâche

**Feature**: `002-task-work-tracking` | **Base URL**: `/api`

## 1. Configuration du stockage des documents

### `GET /api/settings/storage`
Retourne le chemin racine configuré (ou par défaut) et son état d'accessibilité.
- **`200 OK`**:
  ```json
  {
    "storagePath": "C:\\Projects.web\\Personal\\MiraPay\\storage\\documents",
    "isDefault": true,
    "writable": true
  }
  ```

### `PUT /api/settings/storage`
Met à jour le chemin racine des documents et vérifie qu'il est accessible en écriture.
- **Request**: `{ "storagePath": "D:\\MiraPayDocs" }`
- **`200 OK`**: `{ "storagePath": "D:\\MiraPayDocs", "isDefault": false, "writable": true }`
- **`400 Bad Request`**: chemin vide ou inaccessible en écriture.

## 2. Documents de tâche

### `GET /api/documents`
Liste les documents filtrables par `projetId`, `tacheId`, `date` (YYYY-MM-DD).

### `GET /api/tasks/:taskId/documents`
Liste les documents rattachés à une tâche (triés par `dateDocument` desc).

### `POST /api/tasks/:taskId/documents` (`multipart/form-data`)
Téléverse un fichier dans l'emplacement géré par le backend et crée l'entrée `TaskDocument` liée au projet de la tâche, à la tâche et à `dateDocument`.
- **Fields**: `file` (binaire, max 25 Mo), `dateDocument` (ISO date), `userId` (UUID)
- **`201 Created`**: objet `TaskDocument` (incluant `projet`, `tache`, `user`).
- **`400 Bad Request`**: fichier manquant, taille > 25 Mo ou `dateDocument` invalide.
- **`404 Not Found`**: tâche introuvable.

### `GET /api/documents/:id/download`
Télécharge/affiche le fichier géré par le backend (`200 OK` flux binaire, `404` si absent).

### `DELETE /api/documents/:id`
Supprime l'entrée `TaskDocument` et le fichier physique associé (`200 OK`).

## 3. Punch & Plages horaires (`TimeEntry`)

### `GET /api/time-entries/active?userId=<id>`
Retourne le punch actif (`enCours: true`) de l'utilisateur ou `null` (`200 OK`).

### `POST /api/time-entries/punch-in`
Démarre un punch sur une tâche (`{ userId, tacheId, commentaire? }`).
- **`201 Created`**: `TimeEntry` avec `enCours: true`, `heureDebut`.
- **`409 Conflict`**: un punch est déjà actif pour cet utilisateur.

### `POST /api/time-entries/:id/punch-out`
Arrête le punch actif (`{ commentaire? }`), fixe `heureFin`, `enCours: false` et calcule `dureeHeures` (`200 OK`).

### `POST /api/time-entries` & `PATCH /api/time-entries/:id`
Accepte optionnellement `heureDebut` et `heureFin` ; si fournis, valide `heureFin > heureDebut` (`400` sinon) et calcule `dureeHeures` automatiquement.
