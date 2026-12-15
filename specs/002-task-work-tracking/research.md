# Research: Suivi du travail sur tâche (documents, notes et temps par punch ou plage horaire)

**Feature**: `002-task-work-tracking` | **Date**: 2026-12-13

## 1. Stockage physique configurable des documents côté backend

- **Decision**: Stocker la configuration d'emplacement dans une table `AppSetting` (`key = "DOCUMENTS_STORAGE_PATH"`) en base PostgreSQL, avec repli sur `process.env.DOCUMENTS_STORAGE_PATH`, puis sur `path.resolve(process.cwd(), 'storage', 'documents')`. Les fichiers sont organisés sous `<root>/<projetId>/<tacheId>/<uuid>-<nomSanitise>`.
- **Rationale**: Permet à l'utilisateur de modifier l'emplacement depuis l'interface/API à tout moment sans redéployer, tout en garantissant un chemin par défaut fonctionnel dès le premier démarrage. Le stockage du `cheminStockage` absolu ou relatif par document évite de casser l'accès aux anciens fichiers si l'utilisateur change le dossier racine ultérieurement.
- **Alternatives considered**:
  - Variable `.env` uniquement : rejeté car non modifiable dynamiquement depuis l'application (`FR-003`).
  - Stockage BLOB en base PostgreSQL : rejeté car l'utilisateur demande explicitement un emplacement géré sur disque et configurable.

## 2. Réception et téléchargement sécurisés des fichiers

- **Decision**: Utiliser `multer` (stockage mémoire ou temporaire puis écriture contrôlée dans le répertoire configuré) avec validation de taille (ex. 25 Mo max), assainissement du nom de fichier et vérification de chemin (`path.resolve` contenu dans la racine autorisée) lors du téléchargement.
- **Rationale**: `multer` est le standard Express pour `multipart/form-data` ; écrire vers le répertoire configuré dynamiquement après validation de la tâche (`Task` → `projetId`) garantit que le fichier n'est écrit que si le projet, la tâche et la date sont valides.
- **Alternatives considered**:
  - `multer.diskStorage` direct avec chemin statique : moins souple lorsque le dossier racine est configurable à chaud.

## 3. Suivi du temps : Punch In / Punch Out et plage début/fin

- **Decision**: Étendre `TimeEntry` avec `heureDebut DateTime?`, `heureFin DateTime?` et `enCours Boolean @default(false)`.
  - Lors d'un `punch-in`, vérifier qu'aucune entrée `enCours: true` n'existe pour `userId` (`409 Conflict` sinon, conformément à `Q2: A`).
  - Lors d'un `punch-out`, fixer `heureFin = new Date()`, `enCours = false`, et calculer `dureeHeures = Math.round(((heureFin - heureDebut) / 3600000) * 100) / 100` (arrondi au centième d'heure, minimum `0.01` h si > 0).
  - Lors d'une saisie manuelle avec `heureDebut` et `heureFin`, valider `heureFin > heureDebut` (`400 Bad Request` sinon) et calculer `dureeHeures` automatiquement.
- **Rationale**: Réutiliser `TimeEntry` conserve la compatibilité totale avec les factures (`InvoiceLine`) et banques d'heures (`BankHour`) existantes tout en persistant le punch actif côté serveur (résistant aux rechargements de page et changements d'onglet).
- **Alternatives considered**:
  - Table `ActiveTimer` séparée : ajoute une table et une synchronisation supplémentaire alors que `TimeEntry` porte déjà `userId`, `projetId`, `tacheId`, `dureeHeures` et `date`.

## 4. Notes de suivi de tâche

- **Decision**: Réutiliser le modèle `TaskNote` et les endpoints `GET/POST /api/tasks/:taskId/notes` déjà présents dans `apps/mirapay-backend/src/app/routes/tasks.ts`, en les exposant dans l'interface de détail/suivi de tâche avec les documents et le suivi du temps.
- **Rationale**: Évite toute duplication de modèle ou d'API.
