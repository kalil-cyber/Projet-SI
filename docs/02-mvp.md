# 02 – Périmètre du MVP

## 1. Classement des fonctionnalités du backlog

| Fonctionnalité | User stories | Classement |
|---|---|---|
| Connexion par rôle | US-01 | Indispensable |
| Dépôt d'une demande avec pièces et contrôle de complétude | US-02, US-03, US-04 | Indispensable |
| Liste filtrable des demandes (service des stages) | US-06 | Indispensable |
| Décision valider / refuser avec motif obligatoire | US-07 | Indispensable |
| Génération de la convention PDF | US-08 | Indispensable |
| Suivi du statut par l'étudiant | US-05 | Utile |
| Notifications par e-mail (simulées) | US-09 | Utile |
| Dépôt de la convention signée | US-10 | Utile |
| Historique des actions (administrateur) | US-11 | Utile |
| Espace entreprise, alertes, évaluation du stagiaire | FR-10, FR-11, FR-12 | Plus tard |
| Statuts EN_COURS et CLOTUREE (t9 à t11) | — | Plus tard |

## 2. Les 5 fonctionnalités indispensables, de bout en bout

1. **Connexion** : un compte par rôle, mot de passe haché, redirection vers l'espace du rôle.
2. **Dépôt de la demande** : formulaire, 3 pièces PDF de 5 Mo maximum, puis Soumettre → SOUMISE ou INCOMPLETE.
3. **Liste du service des stages** : compteurs par statut, filtres et recherche.
4. **Décision** : Valider ou Refuser ; refus impossible sans motif.
5. **Convention** : PDF généré automatiquement à la validation, avec un numéro unique.

## 3. Ordre de construction (du plus simple au plus complexe)

1. Squelette : backend et frontend qui démarrent, page « Hello ».
2. Base de données : les 10 tables et des données de test (`npm run seed`).
3. Connexion et protection des pages par rôle.
4. Formulaire de demande (brouillon), puis dépôt des pièces PDF.
5. Soumission et contrôle de complétude (SOUMISE / INCOMPLETE).
6. Liste du service des stages avec filtres et compteurs.
7. Écran de détail et décision Valider / Refuser.
8. Génération de la convention PDF.
9. Fonctions utiles : suivi étudiant, e-mails simulés, convention signée, historique.

## 4. Stack technique

| Couche | Prévue au S2 | Retenue pour le MVP | Pourquoi |
|---|---|---|---|
| Frontend | React + TypeScript | React 19 + TypeScript + Vite | Identique au S2 ; Vite démarre vite et se configure simplement. |
| Backend | NestJS | NestJS 11 | Identique au S2. |
| Base de données | PostgreSQL 16 + Prisma | **SQLite** (fichier local) + **TypeORM** | Aucun serveur de base à installer : `npm install` suffit sur n'importe quel PC. Les tables et colonnes du S2 sont conservées, et passer à PostgreSQL ne demande que de changer la configuration. |
| Authentification | JWT | JWT + bcrypt | Identique au S2. |
| Déploiement | Docker Compose | Lancement local (`npm run dev`) et démo statique sur GitHub Pages | Docker est inutile pour une démonstration ; la démo en ligne s'ouvre sur n'importe quel ordinateur. |

## 5. Critère de fin du MVP

Le scénario de `mvp/docs/demo.md` se déroule sans erreur. Une demande passe par les statuts BROUILLON → INCOMPLETE → SOUMISE → VALIDEE → CONVENTION_SIGNEE, et l'historique de l'administrateur montre toutes les étapes.
