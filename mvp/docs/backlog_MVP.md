# Product backlog du MVP (rapport S2)

Application : **Suivi Stages**, système de suivi et de gestion des demandes de stages (EIGSI).
Rôles : ETUDIANT, SERVICE_STAGES, ENTREPRISE (reçoit des e-mails dans le MVP), ADMIN.
Stack prévue en S2 : React + TypeScript (frontend), NestJS (backend), PostgreSQL + Prisma, JWT.

| ID | User story | Critères d'acceptation | BPMN · Exigence | Points | Sprint |
|---|---|---|---|---|---|
| US-01 | En tant qu'utilisateur, je veux me connecter avec mon e-mail et mon mot de passe afin d'accéder aux fonctions de mon rôle. | Mot de passe haché (bcrypt) ; message neutre en cas d'erreur ; menu selon le rôle. | FR-01 | 3 | 1 |
| US-02 | En tant qu'étudiant, je veux saisir ma demande et joindre mes pièces. | Champs obligatoires contrôlés ; pièces PDF de 5 Mo max. ; brouillon possible. | t1 · FR-02 | 5 | 1 |
| US-03 | En tant que système, je veux vérifier la complétude d'un dossier soumis. | 3 pièces requises (CV, lettre d'acceptation, assurance) → SOUMISE, sinon INCOMPLETE ; horodatage. | t2, g1 · FR-03 | 3 | 1 |
| US-04 | En tant qu'étudiant, je veux compléter un dossier incomplet afin de le resoumettre. | Pièces manquantes signalées ; vérification relancée. | t3 · FR-03 | 2 | 1 |
| US-05 | En tant qu'étudiant, je veux suivre le statut de ma demande et son historique. | Statut et étapes visibles ; motif affiché si refus ; accès à ses seules demandes. | t5 · FR-05 | 3 | 1 |
| US-06 | En tant que service des stages, je veux lister et filtrer les demandes. | Filtres statut, filière, campagne, entreprise ; compteurs par statut ; recherche. | FR-08 | 3 | 1 |
| US-07 | En tant que service des stages, je veux valider ou refuser une demande. | Refus impossible sans motif ; auteur et date de décision enregistrés. | t4, g2 · FR-04 | 5 | 2 |
| US-08 | En tant que système, je veux générer la convention pré-remplie dès la validation. | PDF généré à partir d'un modèle ; numéro unique ; une seule convention par demande. | t6 · FR-07 | 8 | 2 |
| US-09 | En tant qu'acteur concerné, je veux être notifié par e-mail à chaque changement de statut. | E-mail à l'étudiant ; convention envoyée au tuteur ; échec d'envoi journalisé. | t6 · FR-06 | 3 | 2 |
| US-10 | En tant que service des stages, je veux déposer la convention signée afin de l'archiver. | Scan PDF déposé → statut CONVENTION_SIGNEE et date d'archivage. | t7, t8 · FR-07 | 3 | 2 |
| US-11 | En tant qu'administrateur, je veux consulter l'historique des actions. | Qui, quoi, quand, ancien et nouveau statut ; historique non modifiable. | FR-09 | 3 | 2 |

Hors MVP (itération 2) : espace entreprise (FR-10), alertes (FR-11), évaluation du stagiaire (FR-12).

## Maquettes (dossier maquettes/)

| Fichier | Écran | Rôle | User stories |
|---|---|---|---|
| wf1_connexion.png | Connexion : e-mail, mot de passe, bouton « Se connecter », redirection selon le rôle | Tous | US-01 |
| wf2_etudiant_demande.png | Nouvelle demande : campagne, entreprise, intitulé, dates, description, 3 pièces (CV, lettre d'acceptation, assurance), boutons « Enregistrer brouillon » et « Soumettre » | Étudiant | US-02, US-03, US-04 |
| wf3_etudiant_suivi.png | Suivi d'une demande : frise des statuts, détails, historique, téléchargement de la convention | Étudiant | US-05 |
| wf4_service_liste.png | Liste des demandes : compteurs par statut, filtres, tableau avec badge de statut et bouton « Ouvrir » | Service des stages | US-06 |
| wf5_service_decision.png | Détail d'une demande : pièces, conformité, décision Valider / Refuser avec motif, bloc convention (télécharger, déposer signée) | Service des stages | US-07, US-08, US-10 |
| wf6_entreprise_mail.png | E-mail reçu par le tuteur avec la convention à signer | Entreprise | US-09 |
