# Suivi Stages – MVP

Application web de suivi et de gestion des demandes de stages (EIGSI), construite à partir du dossier de conception des séances 1 et 2 (BPMN TO-BE, backlog MVP, maquettes, modèle de données).

**Auteur :** Ibrahima Kalil CONDE

![Liste des demandes côté service des stages](docs/captures/05_liste_service.png)

**Démo en ligne, sans installation :** https://kalil-cyber.github.io/Projet-SI/ (API simulée dans le navigateur ; pour la regénérer : `npm run build:demo -w frontend`).

## Ce que fait le MVP

| Fonctionnalité | User stories | Écran |
|---|---|---|
| Connexion par rôle (étudiant, service des stages, administrateur) | US-01 | Connexion |
| Dépôt d'une demande avec pièces PDF et vérification automatique de complétude | US-02, US-03, US-04 | Nouvelle demande |
| Suivi du statut et de l'historique par l'étudiant | US-05 | Ma demande |
| Liste filtrable des demandes avec compteurs | US-06 | Demandes de stage |
| Décision valider / refuser (motif obligatoire) | US-07 | Détail d'une demande |
| Génération automatique de la convention PDF | US-08 | Détail d'une demande |
| Notifications par e-mail (simulées) | US-09 | Détail d'une demande |
| Dépôt et archivage de la convention signée | US-10 | Détail d'une demande |
| Historique des actions (journal d'audit) | US-11 | Historique (admin) |

Les règles de gestion du S1 sont appliquées : un refus sans motif est impossible, un dossier sans ses 3 pièces passe en « Incomplète », une seule convention par demande, et chaque action est horodatée dans l'historique.

## Stack technique

| Couche | Technologie |
|---|---|
| Frontend | React 19 + TypeScript, Vite, React Router |
| Backend | NestJS 11 (Node.js, TypeScript), API REST, JWT + bcrypt |
| Base de données | SQLite (fichier local) via TypeORM |
| Documents | PDFKit (génération de la convention) |

**Écart par rapport au S2, justifié :** le S2 prévoyait PostgreSQL avec Prisma. Pour le MVP, j'utilise SQLite avec TypeORM (l'alternative étudiée au S2) : aucune installation de serveur de base de données n'est nécessaire, et les 10 tables du modèle S2 sont conservées avec les mêmes noms de colonnes. Passer à PostgreSQL ne demande de changer que la configuration dans `backend/src/app.module.ts`.

## Installation sous Windows (depuis zéro)

1. **Installer Node.js LTS** (version 20 ou plus récente) : https://nodejs.org, ou dans un terminal :
   ```
   winget install OpenJS.NodeJS.LTS
   ```
   Fermez puis rouvrez VS Code, et vérifiez avec `node --version`.
2. **Ouvrir le dossier** `mvp` dans VS Code, puis ouvrir un terminal (menu Terminal > Nouveau terminal).
3. **Installer les dépendances** (environ 1 minute) :
   ```
   npm install
   ```
4. **Créer la base et les données de test :**
   ```
   npm run seed
   ```
5. **Lancer l'application** (backend et frontend ensemble) :
   ```
   npm run dev
   ```
6. Ouvrir **http://localhost:5173** dans le navigateur.

Pour arrêter : `Ctrl + C` dans le terminal. Pour remettre les données de démonstration à zéro : `npm run seed`.

## Comptes de démonstration

Mot de passe commun : **`1234`**

| Rôle | E-mail | Ce qu'on peut faire |
|---|---|---|
| Étudiant | `etudiant@eigsi.ma` | Déposer une demande, suivre son statut |
| Service des stages | `service@eigsi.ma` | Lister, valider ou refuser, gérer les conventions |
| Administrateur | `admin@eigsi.ma` | Consulter l'historique des actions |

Les données de test contiennent déjà 4 demandes dans des statuts différents (soumise, incomplète, validée avec convention, refusée avec motif).

## Scénario de démonstration (3 minutes)

Voir [docs/demo.md](docs/demo.md).

## Structure du projet

```
mvp/
├── backend/                 API NestJS
│   └── src/
│       ├── entities/        10 tables du modèle de données S2
│       ├── auth/            connexion, JWT, contrôle des rôles
│       ├── demandes/        règles métier (BPMN), convention PDF, routes REST
│       ├── common/          historique, notifications, stockage des fichiers
│       └── seed.ts          données de test
├── frontend/                Application React
│   └── src/pages/           écrans étudiant, service des stages, admin
└── docs/                    backlog, traçabilité, scénario de démo, captures
```

## Limites connues (prévues en itération 2)

- Les e-mails sont simulés : ils apparaissent dans le terminal du backend et dans l'écran « E-mails envoyés », sans envoi réel (brancher un serveur SMTP avec Nodemailer).
- Pas encore d'espace entreprise (FR-10), d'alertes automatiques (FR-11) ni d'évaluation du stagiaire (FR-12).
- Les statuts « En cours » et « Clôturée » existent dans le modèle mais ne sont pas encore pilotés par l'application.
