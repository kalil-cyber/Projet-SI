-- Schéma PostgreSQL – Système de suivi des demandes de stages (MVP, séance 2)
-- Généré à partir du modèle de données du rapport S2.

CREATE TYPE role_utilisateur AS ENUM ('ETUDIANT', 'SERVICE_STAGES', 'ENTREPRISE', 'ADMIN');
CREATE TYPE statut_demande AS ENUM ('BROUILLON', 'SOUMISE', 'INCOMPLETE', 'VALIDEE', 'REFUSEE',
                                    'CONVENTION_SIGNEE', 'EN_COURS', 'CLOTUREE');
CREATE TYPE type_piece AS ENUM ('CV', 'LETTRE_ACCEPTATION', 'ASSURANCE', 'AUTRE');
CREATE TYPE statut_envoi AS ENUM ('EN_ATTENTE', 'ENVOYEE', 'ECHEC');

CREATE TABLE utilisateur (
    id SERIAL PRIMARY KEY,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe_hash VARCHAR(255) NOT NULL,
    nom VARCHAR(80) NOT NULL,
    prenom VARCHAR(80) NOT NULL,
    role role_utilisateur NOT NULL,
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    cree_le TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE filiere (
    id SERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    libelle VARCHAR(120) NOT NULL,
    duree_min_semaines SMALLINT NOT NULL CHECK (duree_min_semaines > 0)
);

CREATE TABLE etudiant (
    id SERIAL PRIMARY KEY,
    utilisateur_id INTEGER NOT NULL UNIQUE REFERENCES utilisateur(id),
    filiere_id INTEGER NOT NULL REFERENCES filiere(id),
    numero_etudiant VARCHAR(20) NOT NULL UNIQUE,
    annee_etude SMALLINT NOT NULL CHECK (annee_etude BETWEEN 1 AND 5)
);

CREATE TABLE campagne (
    id SERIAL PRIMARY KEY,
    filiere_id INTEGER NOT NULL REFERENCES filiere(id),
    libelle VARCHAR(120) NOT NULL,
    date_debut DATE NOT NULL,
    date_fin DATE NOT NULL,
    date_limite_depot DATE NOT NULL,
    CHECK (date_fin > date_debut)
);

CREATE TABLE entreprise (
    id SERIAL PRIMARY KEY,
    raison_sociale VARCHAR(150) NOT NULL,
    ice CHAR(15) UNIQUE,
    adresse VARCHAR(255),
    ville VARCHAR(80) NOT NULL,
    email_contact VARCHAR(150) NOT NULL,
    nom_tuteur VARCHAR(120)
);

CREATE TABLE demande_stage (
    id SERIAL PRIMARY KEY,
    etudiant_id INTEGER NOT NULL REFERENCES etudiant(id),
    campagne_id INTEGER NOT NULL REFERENCES campagne(id),
    entreprise_id INTEGER NOT NULL REFERENCES entreprise(id),
    decideur_id INTEGER REFERENCES utilisateur(id),
    intitule_mission VARCHAR(200) NOT NULL,
    description_mission TEXT NOT NULL,
    date_debut DATE NOT NULL,
    date_fin DATE NOT NULL,
    statut statut_demande NOT NULL DEFAULT 'BROUILLON',
    motif_refus TEXT,
    date_soumission TIMESTAMP,
    date_decision TIMESTAMP,
    CHECK (date_fin > date_debut),
    CHECK (statut <> 'REFUSEE' OR motif_refus IS NOT NULL)
);

CREATE TABLE piece_jointe (
    id SERIAL PRIMARY KEY,
    demande_id INTEGER NOT NULL REFERENCES demande_stage(id) ON DELETE CASCADE,
    type_piece type_piece NOT NULL,
    nom_fichier VARCHAR(255) NOT NULL,
    chemin_stockage VARCHAR(500) NOT NULL,
    taille_octets INTEGER NOT NULL CHECK (taille_octets <= 5242880),
    depose_le TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE convention (
    id SERIAL PRIMARY KEY,
    demande_id INTEGER NOT NULL UNIQUE REFERENCES demande_stage(id),
    numero VARCHAR(30) NOT NULL UNIQUE,
    fichier_genere VARCHAR(500) NOT NULL,
    fichier_signe VARCHAR(500),
    genere_le TIMESTAMP NOT NULL DEFAULT now(),
    signee_le TIMESTAMP
);

CREATE TABLE historique_action (
    id BIGSERIAL PRIMARY KEY,
    utilisateur_id INTEGER REFERENCES utilisateur(id),
    demande_id INTEGER NOT NULL REFERENCES demande_stage(id),
    action VARCHAR(50) NOT NULL,
    ancien_statut statut_demande,
    nouveau_statut statut_demande,
    horodatage TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE notification (
    id SERIAL PRIMARY KEY,
    demande_id INTEGER NOT NULL REFERENCES demande_stage(id),
    destinataire_email VARCHAR(150) NOT NULL,
    type VARCHAR(40) NOT NULL,
    statut_envoi statut_envoi NOT NULL DEFAULT 'EN_ATTENTE',
    envoyee_le TIMESTAMP
);

-- Index sur les clés étrangères et les filtres fréquents (FR-08)
CREATE INDEX idx_demande_etudiant ON demande_stage(etudiant_id);
CREATE INDEX idx_demande_statut ON demande_stage(statut);
CREATE INDEX idx_demande_campagne ON demande_stage(campagne_id);
CREATE INDEX idx_piece_demande ON piece_jointe(demande_id);
CREATE INDEX idx_historique_demande ON historique_action(demande_id);
CREATE INDEX idx_notification_demande ON notification(demande_id);
