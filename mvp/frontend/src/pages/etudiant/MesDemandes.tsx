import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { Message, StatutBadge } from '../../components/Commun';
import { dateFr } from '../../format';
import { Demande } from '../../types';

/** Accueil de l'étudiant : liste de ses demandes. */
export default function MesDemandes() {
  const [demandes, setDemandes] = useState<Demande[] | null>(null);
  const [erreur, setErreur] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get<Demande[]>('/mes-demandes').then(setDemandes).catch((e) => setErreur(e.message));
  }, []);

  const ouvrir = (d: Demande) =>
    navigate(d.statut === 'BROUILLON' ? `/etudiant/demandes/${d.id}/modifier` : `/etudiant/demandes/${d.id}`);

  return (
    <>
      <div className="ligne entre">
        <h1>Mes demandes de stage</h1>
        <Link className="bouton" to="/etudiant/demandes/nouvelle">+ Nouvelle demande</Link>
      </div>
      <Message type="erreur">{erreur}</Message>
      {demandes && demandes.length === 0 && (
        <div className="carte vide">Vous n'avez encore aucune demande. Cliquez sur « Nouvelle demande » pour commencer.</div>
      )}
      {demandes && demandes.length > 0 && (
        <table>
          <thead>
            <tr><th>N°</th><th>Mission</th><th>Entreprise</th><th>Période</th><th>Statut</th></tr>
          </thead>
          <tbody>
            {demandes.map((d) => (
              <tr key={d.id} className="cliquable" onClick={() => ouvrir(d)}>
                <td>{d.id}</td>
                <td>{d.intituleMission}</td>
                <td>{d.entreprise.raisonSociale}</td>
                <td>{dateFr(d.dateDebut)} – {dateFr(d.dateFin)}</td>
                <td><StatutBadge statut={d.statut} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
