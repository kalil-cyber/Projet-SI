# Instructions du projet – Suivi Stages (EIGSI)

## L'application
Suivi Stages centralise les demandes de stage de l'EIGSI. L'étudiant dépose sa demande et ses 3 pièces PDF, et le système vérifie la complétude.
Le service des stages filtre les demandes, puis valide ou refuse (motif obligatoire en cas de refus).
La validation génère la convention PDF et prévient le tuteur par e-mail (envoi simulé dans le MVP).
La convention signée est ensuite archivée, et chaque action est tracée dans un historique consulté par l'administrateur.
Rôles : ETUDIANT, SERVICE_STAGES, ADMIN (l'entreprise reçoit uniquement des e-mails).

## Stack et structure
- Frontend : React 19 + TypeScript + Vite + React Router (`mvp/frontend/`)
- Backend : NestJS 11 + TypeORM, API REST sous `/api`, JWT + bcrypt (`mvp/backend/`)
- Base : SQLite locale `mvp/backend/data/suivi_stages.sqlite`, avec les 10 tables du modèle S2
- PDF : PDFKit côté serveur ; mini-générateur dans `mvp/frontend/src/demo/pdf.ts` pour la démo en ligne
- Démo statique (GitHub Pages) : `npm run build:demo -w frontend`, API simulée dans `mvp/frontend/src/demo/backendDemo.ts`

```
mvp/
├── backend/src/   entities/ (10 tables) · auth/ · demandes/ (règles métier) · common/ · seed.ts
├── frontend/src/  pages/ (etudiant, service, admin) · components/ · demo/
└── docs/          backlog, traçabilité, scénario de démo, captures
docs/              résumé, schéma corrigé, périmètre MVP, journal
```
Commandes (dans `mvp/`) : `npm install`, `npm run seed`, `npm run dev`, puis ouvrir http://localhost:5173.

## Règles de travail
- Toujours proposer d'abord un **PLAN court et numéroté**, puis **attendre mon « OK »** avant de modifier un fichier.
- Avancer par petites étapes, et tester après chaque étape.
- Ne jamais supprimer un fichier ni installer un outil sans me le demander.
- Avant de modifier en profondeur un fichier existant, en garder une copie dans `_sauvegardes/`.
- M'expliquer les erreurs en langage simple, en français.
- Écrire des commentaires clairs dans le code, en français.
- Respecter les règles de gestion du S1 : refus toujours motivé, 3 pièces obligatoires, une seule convention par demande, toute action horodatée dans `historique_action`.

## Journal obligatoire
Après chaque étape, mettre à jour `docs/journal.md` : date, ce qui a été fait, ce qui reste à faire.

## Documents de référence
- [Résumé du projet](../docs/00-resume-projet.md)
- [Schéma corrigé](../docs/01-schema-corrige.md)
- [Périmètre du MVP](../docs/02-mvp.md)
- [Journal](../docs/journal.md)
