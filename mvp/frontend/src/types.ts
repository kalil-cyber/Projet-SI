// Types partagés, alignés sur les entités du backend (modèle de données S2).

export type Role = 'ETUDIANT' | 'SERVICE_STAGES' | 'ENTREPRISE' | 'ADMIN';
export type Statut =
  | 'BROUILLON' | 'SOUMISE' | 'INCOMPLETE' | 'VALIDEE' | 'REFUSEE'
  | 'CONVENTION_SIGNEE' | 'EN_COURS' | 'CLOTUREE';
export type TypePiece = 'CV' | 'LETTRE_ACCEPTATION' | 'ASSURANCE' | 'AUTRE';

export interface Filiere { id: number; code: string; libelle: string; dureeMinSemaines: number }
export interface Profil {
  id: number; email: string; nom: string; prenom: string; role: Role;
  etudiant: { id: number; numeroEtudiant: string; anneeEtude: number; filiere: Filiere } | null;
}
export interface Utilisateur { id: number; email: string; nom: string; prenom: string; role: Role }
export interface Campagne { id: number; libelle: string; dateDebut: string; dateFin: string; dateLimiteDepot: string; filiere: Filiere }
export interface Entreprise { id: number; raisonSociale: string; ville: string; emailContact: string; nomTuteur: string | null }
export interface Piece { id: number; typePiece: TypePiece; nomFichier: string; tailleOctets: number; deposeLe: string }
export interface Convention { id: number; numero: string; genereLe: string; signeeLe: string | null; fichierSigne: string | null }
export interface Historique {
  id: number; action: string; ancienStatut: Statut | null; nouveauStatut: Statut | null;
  horodatage: string; utilisateur: Utilisateur | null; demande?: { id: number };
}
export interface NotificationEnvoyee { id: number; destinataireEmail: string; type: string; envoyeeLe: string }
export interface Demande {
  id: number; statut: Statut; intituleMission: string; descriptionMission: string;
  dateDebut: string; dateFin: string; motifRefus: string | null;
  dateSoumission: string | null; dateDecision: string | null;
  entreprise: Entreprise; campagne: Campagne;
  etudiant?: { id: number; numeroEtudiant: string; anneeEtude: number; utilisateur: Utilisateur; filiere: Filiere };
}
export interface DemandeDetail extends Demande {
  pieces: Piece[]; piecesManquantes: TypePiece[]; convention: Convention | null;
  decideur: Utilisateur | null; historique: Historique[]; notifications: NotificationEnvoyee[];
}
