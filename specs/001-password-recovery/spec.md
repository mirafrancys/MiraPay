# Feature Specification: Récupération et réinitialisation de mot de passe

**Feature Branch**: `001-password-recovery`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Il arrive des fois que je me souviens plus de mon mot de passe et comme je ne peux pas recréer mon utilisateur par mon courriel. Il nous faudrait trouver une nouvelle approche qui puisse réactiver ou que nous puissions réutiliser notre utilisateur avec un nouveau mot de passe mais que nous puissions concerver la date du changement. Si nous n'avons pas de table de pouvoir le créer."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Réinitialiser le mot de passe d'un compte existant (Priority: P1)

Un utilisateur ayant oublié son mot de passe et ne pouvant pas créer un nouveau compte avec la même adresse courriel demande à réinitialiser son mot de passe depuis l'écran de connexion afin de récupérer l'accès à son compte existant avec un nouveau mot de passe.

**Why this priority**: C'est le besoin principal exprimé : permettre à un utilisateur bloqué par un oubli de mot de passe de réutiliser son compte existant sans avoir à recréer un utilisateur avec le même courriel.

**Independent Test**: Peut être testé de bout en bout en partant de l'écran de connexion, en déclenchant la récupération de mot de passe avec un courriel existant, en définissant un nouveau mot de passe, puis en se connectant avec ce nouveau mot de passe.

**Acceptance Scenarios**:

1. **Given** un utilisateur possède déjà un compte enregistré avec un courriel donné, **When** il demande une réinitialisation de mot de passe depuis la page de connexion et complète la procédure avec un nouveau mot de passe valide, **Then** son mot de passe est mis à jour, son compte reste utilisable avec l'ensemble de ses données existantes, et il peut se connecter avec le nouveau mot de passe.
2. **Given** un utilisateur saisit un courriel qui ne correspond à aucun compte, **When** il demande une réinitialisation de mot de passe, **Then** le système affiche un message clair sans divulguer d'informations sensibles et n'autorise aucun changement de mot de passe.
3. **Given** un utilisateur saisit un nouveau mot de passe qui ne respecte pas les critères minimaux de validité, **When** il soumet le changement, **Then** le système refuse la modification et indique la règle non respectée.

---

### User Story 2 - Conserver l'historique et la date de changement de mot de passe (Priority: P2)

À chaque réinitialisation ou changement de mot de passe, le système enregistre et conserve la date et l'heure du changement dans un historique dédié afin d'assurer la traçabilité des modifications de mot de passe d'un utilisateur.

**Why this priority**: Exigence explicite de l'utilisateur (« que nous puissions conserver la date du changement. Si nous n'avons pas de table de pouvoir le créer ») pour garder une trace fiable et consultable de chaque changement.

**Independent Test**: Peut être testé en effectuant un changement de mot de passe pour un utilisateur, puis en vérifiant qu'une entrée d'historique datée a été créée et conservée pour cet utilisateur, sans écraser les changements précédents.

**Acceptance Scenarios**:

1. **Given** un utilisateur effectue une réinitialisation de mot de passe avec succès, **When** le nouveau mot de passe est enregistré, **Then** la date et l'heure exactes du changement sont enregistrées dans l'historique des changements de mot de passe de cet utilisateur.
2. **Given** un utilisateur a déjà changé son mot de passe par le passé, **When** il effectue un nouveau changement de mot de passe, **Then** la nouvelle date de changement est ajoutée tout en conservant les dates des changements précédents.

---

### User Story 3 - Empêcher la réinitialisation d'un compte désactivé (Priority: P3)

Si le compte associé au courriel est actuellement désactivé, le système refuse la réinitialisation du mot de passe et informe l'utilisateur que son compte est désactivé et doit être réactivé par un administrateur.

**Why this priority**: Préserve les décisions de désactivation administrative tout en fournissant un retour clair à l'utilisateur.

**Independent Test**: Peut être testé avec un compte marqué inactif en vérifiant que la tentative de réinitialisation est refusée, que le mot de passe reste inchangé et qu'aucun enregistrement d'historique n'est créé.

**Acceptance Scenarios**:

1. **Given** un compte utilisateur existant est marqué comme désactivé, **When** une tentative de réinitialisation de mot de passe est soumise pour ce courriel, **Then** le système refuse la modification, affiche un message clair indiquant que le compte est désactivé, et conserve le mot de passe et l'historique existants inchangés.

---

### Edge Cases

- Que se passe-t-il si une demande de réinitialisation est soumise avec un courriel inexistant ou mal formaté ?
- Que se passe-t-il si la réinitialisation est demandée pour un compte désactivé ?
- Que se passe-t-il si l'utilisateur saisit un nouveau mot de passe vide ou invalide ?
- Que se passe-t-il si plusieurs réinitialisations sont effectuées successivement pour le même compte ?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Le système DOIT proposer un parcours de récupération de mot de passe accessible depuis l'écran de connexion.
- **FR-002**: Le système DOIT permettre d'identifier un utilisateur existant par son adresse courriel (sans obliger à créer un nouveau compte pour le même courriel).
- **FR-003**: Le système DOIT permettre la réinitialisation directe depuis l'écran « Mot de passe oublié » en vérifiant l'existence du compte par son adresse courriel et son statut actif avant d'appliquer le nouveau mot de passe.
- **FR-004**: Le système DOIT permettre de définir un nouveau mot de passe valide pour l'utilisateur concerné et de se connecter immédiatement ensuite avec ce nouveau mot de passe.
- **FR-005**: Le système DOIT enregistrer et conserver l'historique des changements de mot de passe incluant au minimum l'identifiant de l'utilisateur concerné et la date/heure du changement.
- **FR-006**: Le système DOIT refuser la réinitialisation du mot de passe lorsque le compte associé est désactivé (seul un administrateur peut réactiver un compte désactivé) et afficher un message explicite.
- **FR-007**: Le système DOIT informer clairement l'utilisateur du succès ou de l'échec de l'opération.

### Key Entities *(include if feature involves data)*

- **Utilisateur (User)** : Représente le compte existant identifié de façon unique par son courriel et son nom d'utilisateur, avec son statut actif/inactif et son mot de passe actuel.
- **Historique de changement de mot de passe (PasswordChangeHistory)** : Nouvelle entité dédiée permettant de conserver la trace de chaque changement de mot de passe d'un utilisateur (référence à l'utilisateur, date et heure du changement, et éventuellement le motif ou l'auteur du changement).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un utilisateur ayant oublié son mot de passe peut retrouver l'accès à son compte existant avec un nouveau mot de passe en moins de 2 minutes.
- **SC-002**: 100 % des changements de mot de passe réussis produisent un enregistrement daté conservé dans l'historique dédié de l'utilisateur.
- **SC-003**: Aucun doublon de compte avec la même adresse courriel n'est nécessaire ou créé lors d'une récupération de mot de passe.
- **SC-004**: 100 % des tentatives avec un courriel inexistant, un mot de passe non conforme ou un compte désactivé retournent un retour clair sans altérer le compte existant.

## Assumptions

- Le système d'authentification existant (connexion par courriel ou nom d'utilisateur et inscription) est conservé.
- L'adresse courriel reste unique par utilisateur dans le système.
- L'application est utilisée dans un contexte local/personnel où la réinitialisation directe par courriel et nouveau mot de passe est suffisante sans serveur d'envoi de courriels.
