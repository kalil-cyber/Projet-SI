import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api';
import { Frise, Message, StatutBadge } from '../../components/Commun';
import { dateFr, dateHeure, LIBELLES_PIECES, LIBELLES_STATUTS, libelleAction } from '../../format';
import { DemandeDetail } from '../../types';

/** Suivi d'une demande par l'étudiant (maquette wf3, US-05, tâche t5 du BPMN). */
export default function SuiviDemande() {
  const { id } = useParams();
  const [d, setD] = useState<DemandeDetail | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    api.get<DemandeDetail>(`/demandes/${id}`).then(setD).catch((e) => setErreur(e.message));
  }, [id]);

  if (erreur) return <Message type="erreur">{erreur}</Message>;
  if (!d) return <p className="vide">Chargement…</p>;

  return (
    <>
      <h1>Ma demande n° {d.id} – {d.intituleMission}, {d.entreprise.raisonSociale}</h1>
      <Frise statut={d.statut} />

      {d.statut === 'SOUMISE' && <Message type="succes">Votre dossier est complet et a été transmis au service des stages.</Message>}
      {d.statut === 'INCOMPLETE' && (
        <Message type="alerte">
          Dossier incomplet. Pièces manquantes : {d.piecesManquantes.map((t) => LIBELLES_PIECES[t]).join(', ')}.{' '}
          <Link to={`/etudiant/demandes/${d.id}/modifier`}>Compléter le dossier</Link>
        </Message>
      )}
      {d.statut === 'REFUSEE' && <Message type="erreur"><b>Demande refusée.</b> Motif : {d.motifRefus}</Message>}

      <div className="grille-2">
        <div className="carte">
          <h2>Détails</h2>
          <dl className="details">
            <dt>Entreprise</dt><dd>{d.entreprise.raisonSociale}, {d.entreprise.ville}</dd>
            <dt>Tuteur</dt><dd>{d.entreprise.nomTuteur || '—'}</dd>
            <dt>Période</dt><dd>{dateFr(d.dateDebut)} – {dateFr(d.dateFin)}</dd>
            <dt>Campagne</dt><dd>{d.campagne.libelle}</dd>
            <dt>Statut</dt><dd><StatutBadge statut={d.statut} /></dd>
          </dl>
        </div>
        <div className="carte">
          <h2>Historique</h2>
          <ul className="historique">
            {d.historique.map((h) => (
              <li key={h.id}>
                <span className="quand">{dateHeure(h.horodatage)}</span>
                <span>{libelleAction(h.action)}</span>
                {h.nouveauStatut && h.ancienStatut !== h.nouveauStatut && (
                  <span className="qui">→ {LIBELLES_STATUTS[h.nouveauStatut]}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {d.convention && (
        <div className="carte ligne entre">
          <span>Convention <b>{d.convention.numero}</b> disponible{d.convention.signeeLe ? ' (version signée archivée)' : ''}.</span>
          <span className="ligne">
            <button className="secondaire" onClick={() => api.ouvrirFichier(`/demandes/${d.id}/convention`).catch((e) => setErreur(e.message))}>
              Télécharger
            </button>
            {d.convention.signeeLe && (
              <button className="secondaire" onClick={() => api.ouvrirFichier(`/demandes/${d.id}/convention?signee=1`).catch((e) => setErreur(e.message))}>
                Version signée
              </button>
            )}
          </span>
        </div>
      )}
    </>
  );
}
