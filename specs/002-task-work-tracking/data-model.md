# Data Model: Suivi du travail sur tâche

**Feature**: `002-task-work-tracking` | **Date**: 2026-12-13

## Entities

### `AppSetting` (nouvelle table — `prisma/schema.prisma`)

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `key` | `String` | `@id` | Clé de configuration (ex. `"DOCUMENTS_STORAGE_PATH"`) |
| `value` | `String` | Requis | Valeur configurée (chemin absolu du dossier racine des documents) |
| `updatedAt` | `DateTime` | `@updatedAt` | Date de dernière modification |

### `TaskDocument` (nouvelle table — `prisma/schema.prisma`)

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `String` | `@id @default(uuid())` | Identifiant unique du document |
| `projetId` | `String` | FK → `Project.id`, indexé, requis | Projet d'origine |
| `tacheId` | `String` | FK → `Task.id` (`onDelete: Cascade`), indexé, requis | Tâche rattachée |
| `userId` | `String` | FK → `User.id`, requis | Auteur du dépôt |
| `dateDocument` | `DateTime` | Requis | Date associée au document |
| `nomOriginal` | `String` | Requis | Nom original du fichier téléversé |
| `nomStocke` | `String` | Requis | Nom unique généré sur disque |
| `mimeType` | `String` | Requis | Type MIME du fichier |
| `tailleOctets` | `Int` | Requis (> 0, max 26 214 400 octets = 25 Mo) | Taille du fichier en octets |
| `cheminComplet` | `String` | Requis | Chemin physique géré par le backend |
| `createdAt` | `DateTime` | `@default(now())` | Horodatage d'ajout |
| `updatedAt` | `DateTime` | `@updatedAt` | Horodatage de mise à jour |

### `TimeEntry` (existant étendu — `prisma/schema.prisma`)

Champs existants conservés (`id`, `userId`, `date`, `projetId`, `tacheId`, `dureeHeures`, `estFacturable`, `commentaire`, `statut`, `bankHourId`, `createdAt`, `updatedAt`) + ajouts :

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `heureDebut` | `DateTime?` | Optionnel (requis lors d'un punch ou d'une plage horaire) | Heure de début du travail |
| `heureFin` | `DateTime?` | Optionnel (`heureFin > heureDebut` si renseigné) | Heure de fin du travail |
| `enCours` | `Boolean` | `@default(false)` | Indique un punch actif (`Punch In` sans `Punch Out`) |

## Validation Rules & State Transitions

1. **`AppSetting` (`DOCUMENTS_STORAGE_PATH`)** : chemin non vide, dossier créé/vérifié en écriture avant sauvegarde.
2. **`TaskDocument`** :
   - `tacheId` doit exister ; `projetId` est vérifié/aligné avec `Task.projetId`.
   - `dateDocument` est obligatoire (format ISO date valide).
   - Taille fichier ≤ 25 Mo (`26214400` octets).
3. **`TimeEntry` (Punch)** :
   - `Punch In` : interdit si l'utilisateur (`userId`) possède déjà une entrée avec `enCours = true` (`409 Conflict`). Crée une entrée avec `enCours = true`, `heureDebut = now`, `dureeHeures = 0`, `date = now`.
   - `Punch Out` : uniquement sur une entrée `enCours = true`. Fixe `heureFin = now`, `enCours = false`, et calcule `dureeHeures`.
4. **`TimeEntry` (Plage début/fin)** :
   - Si `heureDebut` et `heureFin` sont fournis, `heureFin` doit être strictement postérieure à `heureDebut` (`400 Bad Request` sinon) et `dureeHeures` est calculé automatiquement.
