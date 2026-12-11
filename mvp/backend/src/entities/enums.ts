// Valeurs autorisées, reprises du dictionnaire de données du rapport S2.

export const ROLES = ['ETUDIANT', 'SERVICE_STAGES', 'ENTREPRISE', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

// Cycle de vie d'une demande, aligné sur le processus BPMN TO-BE.
export const STATUTS = [
  'BROUILLON', 'SOUMISE', 'INCOMPLETE', 'VALIDEE', 'REFUSEE',
  'CONVENTION_SIGNEE', 'EN_COURS', 'CLOTUREE',
] as const;
export type StatutDemande = (typeof STATUTS)[number];

export const TYPES_PIECE = ['CV', 'LETTRE_ACCEPTATION', 'ASSURANCE', 'AUTRE'] as const;
export type TypePiece = (typeof TYPES_PIECE)[number];

// Pièces obligatoires pour qu'un dossier soit complet (US-03).
export const PIECES_REQUISES: TypePiece[] = ['CV', 'LETTRE_ACCEPTATION', 'ASSURANCE'];

export type StatutEnvoi = 'EN_ATTENTE' | 'ENVOYEE' | 'ECHEC';
