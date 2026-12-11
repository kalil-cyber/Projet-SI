import { Campagne } from './campagne.entity';
import { Convention } from './convention.entity';
import { DemandeStage } from './demande-stage.entity';
import { Entreprise } from './entreprise.entity';
import { Etudiant } from './etudiant.entity';
import { Filiere } from './filiere.entity';
import { HistoriqueAction } from './historique-action.entity';
import { Notification } from './notification.entity';
import { PieceJointe } from './piece-jointe.entity';
import { Utilisateur } from './utilisateur.entity';

export {
  Campagne, Convention, DemandeStage, Entreprise, Etudiant, Filiere,
  HistoriqueAction, Notification, PieceJointe, Utilisateur,
};

/** Les 10 tables du modèle de données S2. */
export const ENTITIES = [
  Utilisateur, Filiere, Etudiant, Campagne, Entreprise,
  DemandeStage, PieceJointe, Convention, HistoriqueAction, Notification,
];
