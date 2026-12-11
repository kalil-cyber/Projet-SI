# PROJET-SI – Système de suivi et de gestion des demandes de stages

Projet individuel réalisé dans le cadre du module de systèmes d'information à l'EIGSI.

**Auteur :** Ibrahima Kalil CONDE

| Livrable | Lien |
|---|---|
| **Rapport final (séance 5)** | [Rapport_Final_MVP_CONDE_Ibrahima_Kalil.pdf](Rapport_Final_MVP_CONDE_Ibrahima_Kalil.pdf) |
| **Application en ligne** | https://kalil-cyber.github.io/Projet-SI/ |
| **Vidéo de démonstration** | [demo/CONDE_Ibrahima_Kalil.mp4](demo/CONDE_Ibrahima_Kalil.mp4) |
| **Code source** | [mvp/](mvp/) |

## Sommaire
1. [Objectif](#objectif)
2. [Fonctionnalités du MVP](#fonctionnalités-du-mvp)
3. [Structure du dépôt](#structure-du-dépôt)
4. [Architecture et stack technique](#architecture-et-stack-technique)
5. [Prérequis](#prérequis)
6. [Installer et lancer l'application](#installer-et-lancer-lapplication)
7. [Démo en ligne (GitHub Pages)](#démo-en-ligne-github-pages)
8. [Déploiement en production](#déploiement-en-production)
9. [Déroulé du projet, séance par séance](#déroulé-du-projet-séance-par-séance)
10. [Limites connues](#limites-connues)

## Objectif

Centraliser la gestion des demandes de stage, de la soumission par l'étudiant jusqu'à l'archivage de la convention signée. Aujourd'hui, le suivi se fait entre e-mails, papier et tableurs. Le système apporte un canal unique, des statuts visibles par tous, des contrôles automatiques et une traçabilité complète.

## Fonctionnalités du MVP

| Fonctionnalité | User stories | Rôle |
|---|---|---|
| Connexion par rôle (mot de passe haché, jeton JWT) | US-01 | Tous |
| Dépôt d'une demande avec 3 pièces PDF (5 Mo max.) et brouillon | US-02 | Étudiant |
| Contrôle automatique de complétude : *Soumise* ou *Incomplète* | US-03, US-04 | Système |
| Suivi du statut (frise) et de l'historique | US-05 | Étudiant |
| Liste filtrable avec compteurs par statut et recherche | US-06 | Service des stages |
| Décision valider / refuser, motif obligatoire en cas de refus | US-07 | Service des stages |
| Génération automatique de la convention PDF (numéro unique) | US-08 | Système |
| Notifications par e-mail (simulées) | US-09 | Système |
| Dépôt et archivage de la convention signée | US-10 | Service des stages |
| Journal d'audit (qui, quoi, quand) | US-11 | Administrateur |

## Structure du dépôt

```
Projet-SI/
├── README.md                                   ← ce fichier
├── Rapport_Final_MVP_CONDE_Ibrahima_Kalil.pdf  ← rapport final (séance 5)
├── S1_Rapport_SuiviDemandesStages.pdf          ← séance 1 : SWOT, BPMN, exigences, KPI
├── S1_Processus_TOBE_SuiviDemandesStages.bpmn  ← processus cible (BPMN 2.0)
├── S2_Rapport_SuiviDemandesStages.pdf          ← séance 2 : backlog, maquettes, modèle de données
├── schema.sql                                  ← script PostgreSQL du modèle de données
├── demo/
│   ├── CONDE_Ibrahima_Kalil.mp4                ← vidéo de démonstration commentée
│   └── voix_off.md                             ← texte de la voix off
├── docs/                                       ← séances 3-4
│   ├── 00-resume-projet.md                     ← résumé, inventaire, incohérences
│   ├── 01-schema-corrige.md                    ← relecture critique du schéma
│   ├── 02-mvp.md                               ← périmètre du MVP et stack
│   └── journal.md                              ← journal de développement
├── .github/
│   ├── copilot-instructions.md                 ← règles du projet pour l'agent IA
│   └── agents/developpeur.agent.md             ← agent « Développeur » (plan avant action)
└── mvp/                                        ← code source de l'application
    ├── package.json                            ← espace de travail npm (backend + frontend)
    ├── backend/                                ← API NestJS
    │   └── src/
    │       ├── main.ts, app.module.ts          ← démarrage et configuration
    │       ├── entities/                       ← les 10 tables du modèle de données
    │       ├── auth/                           ← connexion, JWT, contrôle des rôles
    │       ├── demandes/                       ← règles métier (BPMN), routes REST, convention PDF
    │       ├── common/                         ← historique, notifications, stockage des fichiers
    │       └── seed.ts                         ← données de test
    ├── frontend/                               ← application React
    │   └── src/
    │       ├── pages/                          ← écrans étudiant, service des stages, admin
    │       ├── components/                     ← mise en page commune
    │       ├── demo/                           ← API simulée pour la version en ligne
    │       └── api.ts, auth.tsx, App.tsx       ← client HTTP, session, routes
    └── docs/                                   ← backlog, traçabilité, scénario de démo, captures
```

## Architecture et stack technique

```
Navigateur (React)  ──HTTP/JSON + jeton JWT──▶  API NestJS (/api)  ──TypeORM──▶  Base SQLite
                                                   │
                                                   ├──▶ uploads/ (pièces et conventions PDF)
                                                   └──▶ notifications (e-mails simulés)
```

| Couche | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router |
| Backend | NestJS 11, JWT, bcrypt, Multer, PDFKit |
| Base de données | SQLite (sql.js) via TypeORM, mêmes tables et colonnes que `schema.sql` |
| Démo en ligne | Build statique Vite + GitHub Pages |

Les règles de gestion sont appliquées côté serveur dans `mvp/backend/src/demandes/demandes.service.ts` : refus toujours motivé, 3 pièces obligatoires, une seule convention par demande, toute action horodatée. Le lien entre chaque tâche du BPMN et le code est décrit dans [mvp/docs/tracabilite.md](mvp/docs/tracabilite.md).

## Prérequis

| Outil | Version | Vérification |
|---|---|---|
| Node.js (inclut npm) | 20 LTS ou plus récent | `node --version` |
| Git | toute version récente | `git --version` |
| Navigateur | Chrome, Edge ou Firefox récent | — |

Aucune base de données à installer : SQLite est un simple fichier créé automatiquement.

Sous Windows, Node.js s'installe avec `winget install OpenJS.NodeJS.LTS`, ou depuis https://nodejs.org. Fermez puis rouvrez le terminal après l'installation.

## Installer et lancer l'application

```bash
git clone https://github.com/kalil-cyber/Projet-SI.git
cd Projet-SI/mvp
npm install        # installe le backend et le frontend (environ 1 minute)
npm run seed       # crée la base SQLite et les données de test
npm run dev        # lance l'API (port 3000) et le site (port 5173)
```

Ouvrez ensuite **http://localhost:5173**. Pour arrêter : `Ctrl + C`. Pour remettre les données à zéro : `npm run seed`.

**Comptes de démonstration** (mot de passe commun : `1234`) :

| E-mail | Rôle | Ce qu'on peut faire |
|---|---|---|
| `etudiant@eigsi.ma` | Étudiant | Déposer une demande, suivre son statut |
| `service@eigsi.ma` | Service des stages | Lister, valider ou refuser, gérer les conventions |
| `admin@eigsi.ma` | Administrateur | Consulter l'historique des actions |

Les données de test contiennent déjà 4 demandes dans des statuts différents. Le scénario de démonstration de 3 minutes est décrit dans [mvp/docs/demo.md](mvp/docs/demo.md).

**Autres commandes** (dans `mvp/`) :

| Commande | Effet |
|---|---|
| `npm run build` | Compile le backend (`backend/dist`) et le frontend (`frontend/dist`) |
| `npm start -w backend` | Lance l'API compilée |
| `npm run build:demo -w frontend` | Produit la version statique de démonstration (`frontend/dist-demo`) |

## Démo en ligne (GitHub Pages)

**https://kalil-cyber.github.io/Projet-SI/** : rien à installer. Sur l'écran de connexion, un clic sur *Étudiant*, *Service des stages* ou *Administrateur* suffit.

GitHub Pages ne sert que des pages statiques. Dans cette version, l'API NestJS est donc remplacée par une copie des mêmes règles métier qui tourne dans le navigateur ([backendDemo.ts](mvp/frontend/src/demo/backendDemo.ts)). Les données de chaque visiteur restent sur son appareil, et un bouton de l'écran de connexion les remet à zéro.

Pour la mettre à jour :
```bash
cd mvp
npm run build:demo -w frontend
# puis publier le contenu de frontend/dist-demo sur la branche gh-pages
```

## Déploiement en production

1. **Base de données** : dans `mvp/backend/src/app.module.ts`, remplacer `type: 'sqljs'` par `type: 'postgres'` avec l'URL du serveur. Les entités ne changent pas. Remplacer `synchronize: true` par des migrations.
2. **Configuration** : définir les variables d'environnement `JWT_SECRET` (secret long et aléatoire) et `PORT`.
3. **E-mails** : brancher un serveur SMTP (Nodemailer) dans `common/notification.service.ts` ; seule la méthode `envoyer()` change.
4. **Build et lancement** : `npm run build`, puis `npm start -w backend`, derrière un reverse proxy HTTPS (Nginx). Ce proxy sert `frontend/dist` et redirige `/api` vers le port 3000.
5. **Fichiers** : placer `backend/uploads/` sur un stockage persistant et sauvegarder la base chaque jour.

## Déroulé du projet, séance par séance

| Séance | Contenu | Où le trouver |
|---|---|---|
| 1 – Cadrage | SWOT, processus TO-BE en BPMN 2.0, 20 exigences MoSCoW, 8 KPI SMART | `S1_Rapport_…pdf`, `S1_Processus_…bpmn` |
| 2 – Conception | Backlog (11 user stories), 6 maquettes, stack, modèle de données (10 tables) | `S2_Rapport_…pdf`, `schema.sql` |
| 3-4 – Développement | Analyse, schéma corrigé, périmètre, instructions et agent, MVP, vidéo | `docs/`, `.github/`, `mvp/`, `demo/` |
| 5 – Évaluation | Démonstration, gap analysis, KPI avant / après, RETEX, TO-BE augmenté par l'IA, architecture | `Rapport_Final_MVP_CONDE_Ibrahima_Kalil.pdf` |

Le fichier `.bpmn` s'ouvre avec [bpmn.io](https://demo.bpmn.io) : glissez-déposez le fichier dans la page.

## Limites connues

- Les e-mails sont simulés : ils sont enregistrés et visibles dans l'application, mais ne sont pas envoyés.
- Pas encore d'espace entreprise (FR-10), d'alertes automatiques (FR-11) ni d'évaluation du stagiaire (FR-12).
- Les statuts « En cours » et « Clôturée » existent dans le modèle, mais l'application ne les pilote pas encore.
- La liste du service n'a pas encore de filtres par entreprise et par période.

Le détail des écarts et des améliorations prioritaires figure dans la partie 1 du rapport final.
