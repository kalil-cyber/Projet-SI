# Traçabilité : de la conception au code

Chaque élément du MVP se rattache à la conception des séances 1 et 2.

## BPMN TO-BE → code

| Tâche BPMN | Couloir | Implémentation |
|---|---|---|
| t1 Saisir la demande et joindre les pièces | Étudiant | `FormDemande.tsx` · `DemandesService.creer()` et `ajouterPiece()` |
| t2 / g1 Vérifier la complétude | Système | `DemandesService.soumettre()` → SOUMISE ou INCOMPLETE (action « Système » dans l'historique) |
| t3 Compléter le dossier | Étudiant | `FormDemande.tsx` (mode modification) puis nouvelle soumission |
| t4 / g2 Examiner et décider | Service des stages | `DetailDemande.tsx` · `DemandesService.decider()` |
| t5 Consulter le motif de refus | Étudiant | `SuiviDemande.tsx` |
| t6 Générer la convention et notifier l'entreprise | Système | `DemandesService.genererConvention()` · `ConventionPdfService` · `NotificationService` |
| t7 Confirmer et signer | Entreprise | Hors application dans le MVP : la convention est envoyée au tuteur par e-mail |
| t8 Signer et archiver la convention | Service des stages | `DemandesService.deposerConventionSignee()` |
| t9 à t11 Suivi, évaluation, clôture | — | Itération 2 |

## Règles de gestion (S1) → contrôles

| Règle | Où elle est appliquée |
|---|---|
| Une demande est rattachée à un seul étudiant | `demande_stage.etudiant_id` ; accès contrôlé dans `verifierAcces()` |
| Toute action est horodatée | `HistoriqueService.tracer()` appelé à chaque étape |
| Une demande incomplète ne peut pas être validée | `decider()` exige le statut SOUMISE |
| Seul le service des stages décide | Route `POST /demandes/:id/decision` réservée au rôle SERVICE_STAGES |
| Tout refus doit avoir un motif | `decider()` refuse un motif vide |
| La convention n'est générée qu'après validation | `genererConvention()` appelée uniquement après VALIDER |
| Une seule convention par demande | Contrôle dans `genererConvention()` + colonne `demande_id` unique |

## Modèle de données S2 → entités

Les 10 tables du S2 sont reprises dans `backend/src/entities/` avec les mêmes noms de colonnes (stratégie de nommage snake_case) : utilisateur, filiere, etudiant, campagne, entreprise, demande_stage, piece_jointe, convention, historique_action, notification.

## API REST

| Méthode | Route | Rôle | User story |
|---|---|---|---|
| POST | /api/auth/login | public | US-01 |
| GET | /api/auth/moi | connecté | US-01 |
| GET | /api/referentiel | étudiant | US-02 |
| GET | /api/mes-demandes | étudiant | US-05 |
| POST, PUT | /api/demandes, /api/demandes/:id | étudiant | US-02, US-04 |
| POST | /api/demandes/:id/pieces | étudiant | US-02 |
| POST | /api/demandes/:id/soumettre | étudiant | US-03 |
| GET | /api/demandes | service, admin | US-06 |
| GET | /api/filtres | service, admin | US-06 |
| POST | /api/demandes/:id/decision | service | US-07, US-08, US-09 |
| POST | /api/demandes/:id/convention-signee | service | US-10 |
| GET | /api/demandes/:id | propriétaire, service, admin | US-05 |
| GET | /api/demandes/:id/convention | propriétaire, service, admin | US-08 |
| GET | /api/pieces/:id/fichier | propriétaire, service, admin | US-07 |
| GET | /api/historique | admin | US-11 |

## Tests réalisés

Parcours complet joué dans un navigateur (Chrome) puis rejoué via l'API :

1. Mauvais mot de passe → message neutre ; connexion étudiant → espace étudiant.
2. Formulaire incomplet → liste des champs manquants ; fichier non PDF → refusé.
3. Soumission avec 2 pièces → INCOMPLETE ; ajout de la 3e → SOUMISE.
4. Service : compteurs, filtre par statut, recherche par nom.
5. Refus sans motif → bloqué ; validation → convention CONV-2027-xxxx générée, e-mails à l'étudiant et au tuteur.
6. Un autre étudiant ne peut pas ouvrir la demande (403) ; un étudiant ne peut pas ouvrir l'espace service.
7. Dépôt de la convention signée → CONVENTION_SIGNEE ; historique complet visible par l'administrateur.
