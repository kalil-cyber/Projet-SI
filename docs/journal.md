# Journal de développement – MVP Suivi Stages

Une entrée par étape : date, ce qui a été fait, ce qui reste à faire.

---

## 22/11/2026 – Construction du MVP

**Fait**
- Squelette : backend NestJS (`mvp/backend`) et frontend React + Vite (`mvp/frontend`), lancés ensemble par `npm run dev`.
- Base de données : les 10 tables du modèle S2 dans `backend/src/entities/`, sous SQLite ; jeu de données de test (`npm run seed`) avec 5 étudiants, 3 entreprises et 4 demandes dans des statuts différents.
- Fonctionnalités US-01 à US-11 : connexion par rôle, dépôt avec contrôle de complétude, suivi étudiant, liste filtrable, décision avec motif obligatoire, convention PDF, e-mails simulés, convention signée, historique.
- Tests du parcours complet dans le navigateur ; les résultats sont dans `mvp/docs/tracabilite.md`.
- Documentation : `mvp/README.md`, scénario de démonstration (`mvp/docs/demo.md`), captures d'écran, vidéo `demo_sans_voix.mp4` et texte de la voix off.

**Reste à faire**
- Ajouter la voix off à la vidéo et la déposer dans `demo/`.
- Publier une démo accessible sans installation.

---

## 11/12/2026 – Démo en ligne et livrables des séances 3 et 4

**Fait**
- Mode démonstration statique (`npm run build:demo -w frontend`) : les règles métier tournent dans le navigateur (`frontend/src/demo/backendDemo.ts`), et le PDF de la convention est généré côté client (`demo/pdf.ts`).
- Publication sur GitHub Pages (branche `gh-pages`) : https://kalil-cyber.github.io/Projet-SI/
- Écran de connexion : boutons de connexion rapide par rôle et remise à zéro des données de démo.
- Vérification automatique du parcours étudiant → service → administrateur sur la version démo.
- Documents des parties A et B : `docs/00-resume-projet.md`, `docs/01-schema-corrige.md`, `docs/02-mvp.md`, `.github/copilot-instructions.md`, `.github/agents/developpeur.agent.md`.
- Vidéo déplacée dans `demo/` à la racine du dépôt, au nom demandé.

**Reste à faire (itération 2)**
- Corrections du schéma reportées : tuteur rattaché à la demande, contenu des e-mails, unicité des entreprises (voir `01-schema-corrige.md`).
- Filtre par entreprise dans la liste du service (US-06).
- Espace entreprise (FR-10), alertes (FR-11), évaluation du stagiaire (FR-12), statuts EN_COURS et CLOTUREE.
- Envoi réel des e-mails (SMTP).
