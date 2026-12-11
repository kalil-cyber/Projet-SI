# PROJET-SI – Système de suivi et de gestion des demandes de stages

Projet individuel réalisé dans le cadre du module de systèmes d'information à l'EIGSI.

**Auteur :** Ibrahima Kalil CONDE

## Objectif

Concevoir un système d'information qui centralise la gestion des demandes de stage, de la soumission par l'étudiant jusqu'à la clôture du stage. Aujourd'hui, le suivi se fait entre e-mails, papier et tableurs. Le futur système doit apporter un canal unique, des statuts visibles par tous et des indicateurs de pilotage fiables.

## Démo en ligne

**Essayer l'application : https://kalil-cyber.github.io/Projet-SI/**

Rien à installer : le lien s'ouvre sur n'importe quel ordinateur ou téléphone. Sur l'écran de connexion, un clic sur *Étudiant*, *Service des stages* ou *Administrateur* suffit (mot de passe des comptes : `1234`).

Cette version en ligne est hébergée sur GitHub Pages, qui ne sert que des pages statiques. L'API NestJS y est donc remplacée par une copie des mêmes règles métier qui tourne dans le navigateur ([mvp/frontend/src/demo/backendDemo.ts](mvp/frontend/src/demo/backendDemo.ts)). Les données de chaque visiteur restent sur son appareil, et un bouton de l'écran de connexion les remet à zéro. Le code complet (backend NestJS + frontend React) est dans le dossier [mvp/](mvp/) ; son [README](mvp/README.md) explique comment le lancer en local.

## Contenu du dépôt

```
Projet-SI/
├── README.md
├── S1_Rapport_SuiviDemandesStages.pdf          ← rapport de la séance 1
├── S1_Processus_TOBE_SuiviDemandesStages.bpmn  ← processus cible (BPMN 2.0)
├── S2_Rapport_SuiviDemandesStages.pdf          ← rapport de la séance 2
├── schema.sql                                  ← script PostgreSQL de la base de données
├── demo/
│   └── CONDE_Ibrahima_Kalil.mp4                ← vidéo de démonstration du MVP
├── docs/                                       ← séances 3-4 : résumé, schéma corrigé, périmètre MVP, journal
├── .github/
│   ├── copilot-instructions.md                 ← règles du projet pour l'agent
│   └── agents/developpeur.agent.md             ← agent « Développeur » (plan avant action)
└── mvp/                                        ← code de l'application (NestJS + React)
```

## Séance 1 : cadrage et analyse des besoins

SWOT du processus actuel, processus cible (TO-BE) en BPMN 2.0, 20 exigences priorisées avec la méthode MoSCoW et 8 indicateurs KPI SMART.

## Séance 2 : conception technique

- **Backlog MVP :** 11 user stories (41 points, 2 sprints), reliées aux tâches du BPMN et aux exigences Must.
- **Maquettes :** 6 écrans clés alignés sur les rôles du BPMN (étudiant, service des stages, entreprise).
- **Stack :** React + TypeScript, NestJS, PostgreSQL 16 + Prisma, JWT, Docker Compose.
- **Base de données :** 10 tables en 3e forme normale, 70 champs ; script testé sur PostgreSQL 16.

```bash
createdb suivi_stages
psql -d suivi_stages -f schema.sql
```

## Séances 3 et 4 : développement du MVP

- **Partie A, analyse :** [résumé du projet](docs/00-resume-projet.md), [relecture critique du schéma](docs/01-schema-corrige.md), [périmètre du MVP](docs/02-mvp.md).
- **Partie B, instructions et agent :** [.github/copilot-instructions.md](.github/copilot-instructions.md) et [agent Développeur](.github/agents/developpeur.agent.md).
- **Partie C, construction :** code dans [mvp/](mvp/), suivi dans [docs/journal.md](docs/journal.md), vidéo dans [demo/](demo/).

## MVP : l'application

Le dossier [mvp/](mvp/) contient l'application qui met en œuvre les 11 user stories du backlog : NestJS 11 et TypeORM (SQLite) côté serveur, React 19 et Vite côté client. Elle couvre la connexion par rôle, le dépôt avec contrôle de complétude, la décision avec motif obligatoire, la convention PDF, les notifications et le journal d'audit.

## Ouvrir le schéma BPMN

Le fichier `.bpmn` s'ouvre avec [bpmn.io](https://demo.bpmn.io) : glisser-déposer le fichier dans la page.
