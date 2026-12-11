import * as path from 'path';

// Dossiers de travail (créés automatiquement, ignorés par Git).
export const RACINE = path.resolve(__dirname, '..', '..');
export const DOSSIER_DONNEES = path.join(RACINE, 'data');
export const DOSSIER_FICHIERS = path.join(RACINE, 'uploads');
export const FICHIER_BASE = path.join(DOSSIER_DONNEES, 'suivi_stages.sqlite');

// Secret de signature des jetons JWT : à remplacer en production (variable JWT_SECRET).
export const JWT_SECRET = process.env.JWT_SECRET || 'secret-de-developpement-a-changer';
export const PORT = Number(process.env.PORT || 3000);

// Taille maximale d'une pièce jointe : 5 Mo (critère d'acceptation US-02).
export const TAILLE_MAX_PIECE = 5 * 1024 * 1024;
