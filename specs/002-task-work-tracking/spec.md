# Feature Specification: Suivi du travail sur tâche (documents, notes et temps par punch ou plage horaire)

**Feature Branch**: `002-task-work-tracking`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Quand j'ai travaillé sur une tâche que je puisse ratracer ou mettre un lien avec un ou des documents en plus que je puisse mettre des notes de suivie sur la tâche. Les documents doit être placer dans un endroit que le backend puisse le gérer. En faissant cela, nous devons pouvoir configurer cet information. Nous devons pouvoir dire que ce document vient de ce projet ratacher à une tâche fait à une date donnée. Nous devons pouvoir indiquer le temps passer sur une tâche par un moyen d'un punch ou d'indiquer le début et la fin."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Rattacher et gérer des documents liés à une tâche, un projet et une date (Priority: P1)

Lorsqu'un utilisateur travaille sur une tâche, il peut y associer un ou plusieurs documents (par exemple un livrable, une capture, un devis ou un compte-rendu), en indiquant le projet d'origine, la tâche rattachée et la date associée au document. Ces documents sont conservés et gérés dans un emplacement configurable côté serveur afin d'être retrouvés, consultés ou téléchargés ultérieurement.

**Why this priority**: C'est le cœur nouveau de la demande : permettre la traçabilité documentaire par projet, tâche et date avec un emplacement de stockage géré et configurable.

**Independent Test**: Peut être testé en configurant l'emplacement de stockage, en ajoutant un document sur une tâche d'un projet à une date donnée, puis en vérifiant qu'il est enregistré dans l'emplacement configuré, visible dans la fiche de la tâche avec son projet et sa date, et accessible en lecture/téléchargement.

**Acceptance Scenarios**:

1. **Given** un utilisateur consulte une tâche appartenant à un projet et l'emplacement de stockage des documents est configuré, **When** il rattache un document en précisant la date associée (par défaut la date du jour), **Then** le document est conservé dans l'emplacement géré par le système, lié au projet, à la tâche et à la date donnée, et apparaît dans la liste des documents de la tâche.
2. **Given** l'emplacement de stockage des documents est modifié dans la configuration, **When** un nouveau document est ajouté, **Then** il est enregistré dans le nouvel emplacement configuré sans perte d'accès aux métadonnées existantes.
3. **Given** un document est rattaché à une tâche, **When** l'utilisateur consulte le document depuis la tâche ou le supprime, **Then** il peut l'ouvrir/télécharger ou le retirer proprement de la tâche.

---

### User Story 2 - Enregistrer le temps passé sur une tâche par punch ou plage début/fin (Priority: P1)

Lorsqu'un utilisateur travaille sur une tâche, il peut mesurer ou déclarer le temps passé de deux façons complémentaires : soit en utilisant un chronomètre « Punch In / Punch Out » en temps réel, soit en saisissant directement une heure de début et une heure de fin pour calculer automatiquement la durée.

**Why this priority**: Même priorité P1 car le suivi du temps par punch ou par début/fin est explicitement demandé pour tracer le travail effectué sur chaque tâche.

**Independent Test**: Peut être testé en démarrant un punch sur une tâche puis en l'arrêtant (vérifiant l'enregistrement de la durée et des heures début/fin), ainsi qu'en saisissant manuellement une plage début/fin sur une tâche.

**Acceptance Scenarios**:

1. **Given** un utilisateur est sur une tâche, **When** il déclenche « Punch In » puis « Punch Out » après un certain temps, **Then** une saisie de temps rattachée au projet et à la tâche est enregistrée avec l'heure de début, l'heure de fin et la durée calculée automatiquement.
2. **Given** un utilisateur déclare son temps manuellement sur une tâche, **When** il saisit une date, une heure de début et une heure de fin valide (fin postérieure au début), **Then** la durée en heures est calculée automatiquement et enregistrée sur la tâche.
3. **Given** un utilisateur saisit une heure de fin antérieure ou égale à l'heure de début, **When** il tente d'enregistrer, **Then** le système refuse la saisie et affiche un message d'erreur clair.

---

### User Story 3 - Ajouter et consulter des notes de suivi sur une tâche (Priority: P2)

Lorsqu'un utilisateur travaille sur une tâche, il peut rédiger des notes de suivi horodatées pour documenter l'avancement, les décisions ou les blocages rencontrés, et consulter l'historique complet de ces notes par ordre chronologique.

**Why this priority**: Complète le suivi documentaire et temporel pour offrir une vue complète du travail réalisé sur la tâche (des notes de tâche existent déjà partiellement dans le système et doivent être pleinement intégrées au suivi de travail).

**Independent Test**: Peut être testé en ajoutant plusieurs notes de suivi sur une tâche et en vérifiant leur affichage ordonné avec auteur et date/heure de création.

**Acceptance Scenarios**:

1. **Given** un utilisateur consulte une tâche, **When** il saisit une note de suivi non vide et la valide, **Then** la note est enregistrée avec son auteur et la date/heure, et s'affiche immédiatement dans le fil de suivi de la tâche.
2. **Given** une tâche possède déjà des notes de suivi, **When** un utilisateur ouvre la tâche, **Then** toutes les notes sont affichées de manière lisible avec leur date/heure.

---

### Edge Cases

- Que se passe-t-il si l'emplacement de stockage configuré n'existe pas encore ou n'est pas accessible en écriture ?
- Que se passe-t-il si un utilisateur lance un « Punch In » puis ferme son navigateur ou change de page avant de faire « Punch Out » ?
- Que se passe-t-il si un utilisateur tente d'ajouter un document dépassant la taille maximale autorisée ou un format interdit ?
- Que se passe-t-il si une tâche est supprimée ou archivée alors qu'elle contient des documents, notes ou saisies de temps ?
- Que se passe-t-il si une saisie début/fin chevauche minuit (ex. 23:00 à 01:00) ou a une durée nulle ?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Le système DOIT permettre de rattacher un ou plusieurs documents à une tâche, en enregistrant systématiquement le projet d'origine, la tâche concernée et la date associée au document.
- **FR-002**: Le système DOIT gérer le stockage des documents dans un emplacement dédié et configurable côté serveur (sans chemin codé en dur).
- **FR-003**: Le système DOIT permettre de configurer l'emplacement de stockage des documents et valider son accessibilité.
- **FR-004**: Le système DOIT supporter uniquement le téléversement de fichiers stockés et gérés physiquement dans le dossier configuré côté serveur (avec nom original, type, taille et chemin relatif géré).
- **FR-005**: Le système DOIT permettre de consulter, télécharger et supprimer un document rattaché à une tâche, ainsi que de filtrer ou retrouver les documents par projet, tâche et date.
- **FR-006**: Le système DOIT permettre d'ajouter et de consulter des notes de suivi horodatées sur chaque tâche.
- **FR-007**: Le système DOIT permettre d'enregistrer le temps passé sur une tâche par un mécanisme de « Punch In / Punch Out » mémorisant l'heure de début même si l'utilisateur change de page ou recharge l'application.
- **FR-008**: Le système DOIT limiter chaque utilisateur à un seul punch actif à la fois (empêcher ou inviter à arrêter le punch en cours avant d'en démarrer un autre sur une autre tâche).
- **FR-009**: Le système DOIT permettre d'enregistrer ou modifier le temps passé sur une tâche en indiquant une date, une heure de début et une heure de fin, avec calcul automatique de la durée.

### Key Entities *(include if feature involves data)*

- **Tâche (Task)** : Entité existante rattachée à un projet (`Project`), regroupant ses notes de suivi, ses documents et ses saisies de temps.
- **Document de tâche (TaskDocument)** : Nouvelle entité représentant un document rattaché à un projet, une tâche et une date donnée, avec son nom, son type, son emplacement/référence géré(e) par le serveur et son auteur.
- **Configuration de stockage (StorageConfiguration)** : Paramètre configurable définissant le répertoire/emplacement racine où le backend stocke et gère les documents.
- **Note de suivi (TaskNote)** : Entité représentant une note horodatée rattachée à une tâche et à son auteur.
- **Saisie de temps (TimeEntry)** : Entité existante enrichie pour supporter le suivi par heure de début, heure de fin et état de punch en cours (`Punch In / Punch Out`), rattachée à un projet, une tâche et un utilisateur.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un utilisateur peut rattacher un document (avec projet, tâche et date) à une tâche en moins de 30 secondes et le retrouver immédiatement dans la fiche de la tâche.
- **SC-002**: 100 % des documents déposés sont stockés dans l'emplacement configuré et restent accessibles tant que l'entrée existe.
- **SC-003**: Un utilisateur peut démarrer un punch, naviguer dans l'application, arrêter le punch et obtenir une saisie de temps exacte (à la minute près) sans ressaisie manuelle.
- **SC-004**: 100 % des saisies par plage début/fin calculent automatiquement et exactement la durée, tout en bloquant les plages invalides (fin ≤ début).

## Assumptions

- Les entités `Project`, `Task`, `TaskNote` et `TimeEntry` existantes sont réutilisées et étendues plutôt que remplacées.
- L'authentification existante fournit l'utilisateur courant pour tracer l'auteur des documents, des notes et des saisies de temps.
- Les documents sont stockés sur le système de fichiers local du serveur dans un répertoire configurable (avec valeur par défaut si non configuré).
