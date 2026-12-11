import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { Message } from '../../components/Commun';
import { dateHeure, LIBELLES_STATUTS, libelleAction } from '../../format';
import { Historique as Ligne } from '../../types';

/** Journal d'audit pour l'administrateur (US-11) : qui, quoi, quand. */
export default function Historique() {
  const [lignes, setLignes] = useState<Ligne[] | null>(null);
  const [erreur, setErreur] = useState('');
  useEffect(() => { api.get<Ligne[]>('/historique').then(setLignes).catch((e) => setErreur(e.message)); }, []);

  return (
    <>
      <h1>Historique des actions</h1>
      <p className="mini">Les 200 dernières actions, toutes demandes confondues. Ce journal ne peut pas être modifié.</p>
      <Message type="erreur">{erreur}</Message>
      {lignes && (
        <table>
          <thead><tr><th>Date</th><th>Demande</th><th>Action</th><th>Statut</th><th>Auteur</th></tr></thead>
          <tbody>
            {lignes.map((h) => (
              <tr key={h.id}>
                <td>{dateHeure(h.horodatage)}</td>
                <td><Link to={`/service/demandes/${h.demande?.id}`}>n° {h.demande?.id}</Link></td>
                <td>{libelleAction(h.action)}</td>
                <td className="mini">
                  {h.ancienStatut && h.nouveauStatut && h.ancienStatut !== h.nouveauStatut
                    ? `${LIBELLES_STATUTS[h.ancienStatut]} → ${LIBELLES_STATUTS[h.nouveauStatut]}`
                    : h.nouveauStatut ? LIBELLES_STATUTS[h.nouveauStatut] : '—'}
                </td>
                <td>{h.utilisateur ? `${h.utilisateur.prenom} ${h.utilisateur.nom}` : 'Système'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
