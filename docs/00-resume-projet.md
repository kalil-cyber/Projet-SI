# 00 – Résumé du projet

## 1. L'application en 10 lignes

**Suivi Stages** centralise la gestion des demandes de stage de l'EIGSI, de la saisie par l'étudiant jusqu'à l'archivage de la convention signée.

1. L'étudiant se connecte, saisit sa demande (entreprise, mission, dates) et dépose 3 pièces PDF : CV, lettre d'acceptation, attestation d'assurance.
2. Le système vérifie automatiquement la complétude : dossier complet → **Soumise**, sinon → **Incomplète** avec la liste des pièces manquantes.
3. Le service des stages liste et filtre les demandes, puis valide ou refuse ; un refus exige un motif.
4. À la validation, la convention PDF est générée automatiquement et envoyée par e-mail au tuteur.
5. Le service dépose ensuite la convention signée, qui est archivée.
6. Chaque action est tracée (qui, quoi, quand) et l'administrateur consulte ce journal d'audit.
7. Rôles : étudiant, service des stages, administrateur (l'entreprise reçoit seulement des e-mails dans le MVP).

## 2. Inventaire des fichiers

| Fichier | Contenu | Séance |
|---|---|---|
| `S1_Rapport_SuiviDemandesStages.pdf` | SWOT, processus TO-BE, 20 exigences MoSCoW, 8 KPI SMART | S1 |
| `S1_Processus_TOBE_SuiviDemandesStages.bpmn` | Processus cible en BPMN 2.0 (tâches t1 à t11) | S1 |
| `S2_Rapport_SuiviDemandesStages.pdf` | Backlog MVP (11 user stories), maquettes, stack, modèle de données | S2 |
| `schema.sql` | Script PostgreSQL : 10 tables, 4 types énumérés | S2 |
| `mvp/docs/backlog_MVP.md` | Backlog MVP et liste des maquettes, au format texte | S2 → S3 |
| `mvp/` | Code de l'application (backend NestJS, frontend React) | S3-S4 |

**Ce qui manque :**
- Les images des maquettes (`wf1_connexion.png` à `wf6_entreprise_mail.png`) sont citées dans le backlog mais ne sont pas dans le dépôt. Elles figurent seulement dans le rapport S2 (PDF).
- Il n'y a pas de fichier séparé pour les 20 exigences : elles sont dans le rapport S1 (PDF).

## 3. Incohérences relevées

| # | Incohérence | Conséquence / choix retenu |
|---|---|---|
| 1 | Le S2 prévoit **PostgreSQL + Prisma**, mais le MVP utilise **SQLite + TypeORM**. | Choix assumé pour un MVP sans serveur de base à installer ; les 10 tables et les noms de colonnes sont conservés (voir `02-mvp.md`). |
| 2 | Le rôle **ENTREPRISE** existe dans le schéma et le backlog, mais aucune table ne relie un compte utilisateur à une entreprise. | Pas d'espace entreprise dans le MVP (FR-10 reporté) ; le tuteur est informé par e-mail. |
| 3 | La maquette wf6 montre un e-mail avec la convention, mais la table `notification` ne stocke pas le contenu du message. | Correction proposée dans `01-schema-corrige.md` (colonne `message`). |
| 4 | Les statuts **EN_COURS** et **CLOTUREE** sont dans le schéma, mais aucune user story du MVP ne les pilote. | Gardés dans le modèle et prévus en itération 2 (tâches t9 à t11 du BPMN). |
| 5 | US-06 demande aussi un filtre **par entreprise**. | Le MVP propose les filtres statut, filière et campagne, plus une recherche par nom d'étudiant ; le filtre par entreprise reste à faire. |
| 6 | Le tuteur (nom, e-mail) est rangé dans `entreprise`, alors qu'une entreprise peut avoir plusieurs tuteurs. | Correction proposée dans `01-schema-corrige.md`. |

## 4. Questions ouvertes

1. Faut-il un vrai compte entreprise pour signer la convention en ligne, ou l'e-mail suffit-il ?
2. Quel serveur d'envoi d'e-mails l'école utilise-t-elle (SMTP, Office 365) ?
3. Qui crée les campagnes de stage chaque année : le service des stages ou l'administrateur ?
4. Combien de temps faut-il conserver les pièces jointes et les conventions (RGPD) ?
5. Une demande refusée peut-elle être corrigée et redéposée, ou faut-il en créer une nouvelle ?
