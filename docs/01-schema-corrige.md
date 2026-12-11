# 01 – Relecture critique et schéma corrigé

Point de départ : `schema.sql` (PostgreSQL, 10 tables, séance 2).

## 1. Problèmes trouvés (du plus grave au moins grave)

| # | Gravité | Problème | Explication simple |
|---|---|---|---|
| 1 | Élevée | **Le tuteur est rangé dans `entreprise`** (`nom_tuteur`). | Une entreprise peut accueillir plusieurs stagiaires avec des tuteurs différents. Si on change le tuteur pour un étudiant, il change pour tous. Le tuteur doit dépendre de la demande. |
| 2 | Élevée | **Aucun lien entre un compte `ENTREPRISE` et une entreprise.** | Le rôle existe dans `role_utilisateur`, mais on ne peut pas savoir à quelle entreprise appartient un utilisateur. L'espace entreprise (FR-10) est donc impossible sans ce lien. |
| 3 | Moyenne | **Une même pièce peut être déposée plusieurs fois** pour une demande. | Rien n'empêche d'avoir deux CV pour la même demande, ce qui fausse le contrôle de complétude. Il faut une contrainte d'unicité (demande, type de pièce), sauf pour le type AUTRE. |
| 4 | Moyenne | **`notification` ne garde pas le texte de l'e-mail.** | On sait qu'un e-mail est parti, mais pas ce qu'il disait. C'est gênant pour l'audit et pour l'écran « e-mails envoyés ». |
| 5 | Moyenne | **Suppressions incohérentes.** | `piece_jointe` est supprimée avec sa demande (`ON DELETE CASCADE`), mais pas `historique_action`, `notification` ni `convention`. Supprimer une demande provoquerait une erreur. Choix recommandé : ne jamais supprimer une demande (l'historique doit rester) et le documenter. |
| 6 | Faible | **Risque de doublons d'entreprises.** | Chaque étudiant peut créer « Atlas Data » à nouveau. Une unicité sur (raison sociale, ville) limite ce risque. |
| 7 | Faible | **Règle « filière de la campagne = filière de l'étudiant » non garantie par la base.** | Elle est vérifiée dans le code (`DemandesService.appliquer()`), ce qui suffit pour le MVP. |
| 8 | Faible | **`historique_action.demande_id` obligatoire.** | Les actions sans demande (connexion, création de compte) ne peuvent pas être tracées. Hors périmètre du MVP. |

Ce qui est correct et conservé : clés primaires partout, clés étrangères présentes, 3e forme normale, contrainte « refus ⇒ motif », une seule convention par demande (`UNIQUE`), index sur les filtres fréquents.

## 2. Schéma corrigé (PostgreSQL)

Seules les tables modifiées sont reprises ; les autres restent identiques à `schema.sql`.

```sql
-- (1) Le tuteur passe de l'entreprise à la demande
ALTER TABLE entreprise DROP COLUMN nom_tuteur;
ALTER TABLE entreprise ADD CONSTRAINT uq_entreprise UNIQUE (raison_sociale, ville);   -- (6)

ALTER TABLE demande_stage
    ADD COLUMN nom_tuteur   VARCHAR(120),
    ADD COLUMN email_tuteur VARCHAR(150) NOT NULL;

-- (2) Lien compte entreprise ↔ entreprise (itération 2, FR-10)
ALTER TABLE utilisateur ADD COLUMN entreprise_id INTEGER REFERENCES entreprise(id);
ALTER TABLE utilisateur ADD CONSTRAINT ck_entreprise_role
    CHECK ((role = 'ENTREPRISE') = (entreprise_id IS NOT NULL));

-- (3) Une seule pièce de chaque type obligatoire par demande
CREATE UNIQUE INDEX uq_piece_type ON piece_jointe (demande_id, type_piece)
    WHERE type_piece <> 'AUTRE';

-- (4) Contenu des e-mails conservé pour l'audit
ALTER TABLE notification ADD COLUMN message TEXT NOT NULL DEFAULT '';

-- (5) Les demandes ne sont jamais supprimées : on interdit la suppression
--     tant qu'il existe un historique (comportement par défaut RESTRICT, documenté).
```

## 3. Ce qui est appliqué dans le MVP

| Correction | Dans le MVP | Où |
|---|---|---|
| (3) Une pièce par type | Oui, dans le code : un nouveau dépôt remplace l'ancien | `DemandesService.ajouterPiece()` |
| (5) Demandes jamais supprimées | Oui : aucune route de suppression | `demandes.controller.ts` |
| (7) Filière cohérente | Oui, dans le code | `DemandesService.appliquer()` |
| (1), (4), (6) | Reportées à l'itération 2 : elles changent le modèle de données et les écrans | — |
| (2) Compte entreprise | Reporté avec l'espace entreprise (FR-10) | — |
| Base de données | SQLite au lieu de PostgreSQL : mêmes tables et mêmes colonnes | `mvp/backend/src/app.module.ts` |
