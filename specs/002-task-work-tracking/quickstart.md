# Quickstart & Validation Guide: Suivi du travail sur tâche

**Feature**: `002-task-work-tracking`

## 1. Appliquer le schéma Prisma

```powershell
pnpm run db:push
pnpm run db:generate
```

## 2. Scénarios de validation manuelle

1. **Configurer le stockage des documents** :
   - Ouvrir l'application (`http://localhost:4231`), accéder aux paramètres de stockage des documents, vérifier le chemin par défaut, puis tester la sauvegarde d'un répertoire local valide.
2. **Rattacher un document à une tâche** :
   - Ouvrir un projet puis une tâche, sélectionner un fichier et une date, envoyer.
   - Vérifier que le fichier apparaît dans le dossier configuré sous `<root>/<projetId>/<tacheId>/...`, s'affiche dans la fiche de la tâche avec projet + date, et se télécharge correctement.
3. **Punch In / Punch Out** :
   - Cliquer sur « Punch In » sur une tâche, rafraîchir la page, vérifier que le chronomètre actif reste affiché, puis cliquer sur « Punch Out ».
   - Vérifier la création de la saisie de temps avec `heureDebut`, `heureFin` et `dureeHeures`.
4. **Plage début / fin & Notes de suivi** :
   - Ajouter une saisie manuelle avec heure de début et heure de fin (vérifier le calcul automatique et le refus si `fin <= début`).
   - Ajouter une note de suivi sur la tâche et vérifier son affichage chronologique.

## 3. Tests automatisés

```powershell
pnpm exec nx run-many -t build
pnpm exec nx test mirapay-backend
```
