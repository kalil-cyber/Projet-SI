import { Statut, TypePiece } from './types';

export const LIBELLES_STATUTS: Record<Statut, string> = {
  BROUILLON: 'Brouillon', SOUMISE: 'Soumise', INCOMPLETE: 'Incomplète', VALIDEE: 'Validée',
  REFUSEE: 'Refusée', CONVENTION_SIGNEE: 'Convention signée', EN_COURS: 'En cours', CLOTUREE: 'Clôturée',
};

export const LIBELLES_PIECES: Record<TypePiece, string> = {
  CV: 'CV', LETTRE_ACCEPTATION: "Lettre d'acceptation", ASSURANCE: "Attestation d'assurance", AUTRE: 'Autre pièce',
};

export const PIECES_REQUISES: TypePiece[] = ['CV', 'LETTRE_ACCEPTATION', 'ASSURANCE'];

const LIBELLES_ACTIONS: Record<string, string> = {
  CREER: 'Demande créée (brouillon)',
  SOUMETTRE: 'Demande soumise',
  VERIFIER_COMPLETUDE: 'Vérification automatique du dossier',
  VALIDER: 'Demande validée',
  REFUSER: 'Demande refusée',
  GENERER_CONVENTION: 'Convention générée automatiquement',
  ARCHIVER_CONVENTION_SIGNEE: 'Convention signée archivée',
};

export function libelleAction(action: string) {
  if (action.startsWith('DEPOSER_PIECE_')) {
    return `Pièce déposée : ${LIBELLES_PIECES[action.replace('DEPOSER_PIECE_', '') as TypePiece] ?? action}`;
  }
  return LIBELLES_ACTIONS[action] ?? action;
}

/** 2027-06-01 → 01/06/2027 */
export const dateFr = (d?: string | null) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '—');

/** Date et heure courtes : 05/03 16:41 */
export const dateHeure = (d?: string | null) => {
  if (!d) return '—';
  const x = new Date(d);
  return `${x.toLocaleDateString('fr-FR')} ${x.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
};
