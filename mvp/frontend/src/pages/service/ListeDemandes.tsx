import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { Message, StatutBadge } from '../../components/Commun';
import { dateFr, LIBELLES_STATUTS } from '../../format';
import { Campagne, Demande, Filiere, Statut } from '../../types';

const COMPTEURS: { statut: Statut; libelle: string }[] = [
  { statut: 'SOUMISE', libelle: 'À examiner' },
  { statut: 'INCOMPLETE', libelle: 'Incomplètes' },
  { statut: 'VALIDEE', libelle: 'Conventions à signer' },
  { statut: 'CONVENTION_SIGNEE', libelle: 'Conventions signées' },
  { statut: 'REFUSEE', libelle: 'Refusées' },
];

/** Liste filtrable des demandes pour le service des stages (maquette wf4, US-06). */
export default function ListeDemandes() {
  const navigate = useNavigate();
  const [filtres, setFiltres] = useState({ statut: '', filiereId: '', campagneId: '', q: '' });
  const [options, setOptions] = useState<{ campagnes: Campagne[]; filieres: Filiere[] }>({ campagnes: [], filieres: [] });
  const [donnees, setDonnees] = useState<{ demandes: Demande[]; compteurs: Record<string, number> } | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    api.get<{ campagnes: Campagne[]; filieres: Filiere[] }>('/filtres').then(setOptions).catch((e) => setErreur(e.message));
  }, []);

  useEffect(() => {
    // Petite attente pour ne pas interroger l'API à chaque lettre tapée.
    const minuteur = setTimeout(() => {
      const params = new URLSearchParams(Object.entries(filtres).filter(([, v]) => v));
      api.get<{ demandes: Demande[]; compteurs: Record<string, number> }>(`/demandes?${params}`)
        .then(setDonnees).catch((e) => setErreur(e.message));
    }, 250);
    return () => clearTimeout(minuteur);
  }, [filtres]);

  const maj = (champ: keyof typeof filtres) => (e: { target: { value: string } }) => setFiltres({ ...filtres, [champ]: e.target.value });

  return (
    <>
      <h1>Demandes de stage</h1>
      <Message type="erreur">{erreur}</Message>

      <div className="ligne" style={{ marginBottom: '1rem' }}>
        {COMPTEURS.map((c) => (
          <div key={c.statut} className={`compteur ${filtres.statut === c.statut ? 'actif' : ''}`}
            onClick={() => setFiltres({ ...filtres, statut: filtres.statut === c.statut ? '' : c.statut })}>
            <strong>{donnees?.compteurs[c.statut] ?? 0}</strong><span>{c.libelle}</span>
          </div>
        ))}
      </div>

      <div className="ligne" style={{ marginBottom: '1rem' }}>
        <select aria-label="Statut" value={filtres.statut} onChange={maj('statut')} style={{ width: 180 }}>
          <option value="">Tous les statuts</option>
          {Object.entries(LIBELLES_STATUTS).filter(([s]) => s !== 'BROUILLON').map(([s, l]) => <option key={s} value={s}>{l}</option>)}
        </select>
        <select aria-label="Filière" value={filtres.filiereId} onChange={maj('filiereId')} style={{ width: 230 }}>
          <option value="">Toutes les filières</option>
          {options.filieres.map((f) => <option key={f.id} value={f.id}>{f.libelle}</option>)}
        </select>
        <select aria-label="Campagne" value={filtres.campagneId} onChange={maj('campagneId')} style={{ width: 260 }}>
          <option value="">Toutes les campagnes</option>
          {options.campagnes.map((c) => <option key={c.id} value={c.id}>{c.libelle} ({c.filiere.code})</option>)}
        </select>
        <input aria-label="Rechercher" placeholder="Rechercher un étudiant…" value={filtres.q} onChange={maj('q')} style={{ flex: 1, minWidth: 180 }} />
      </div>

      {donnees && donnees.demandes.length === 0 && <div className="carte vide">Aucune demande ne correspond à ces filtres.</div>}
      {donnees && donnees.demandes.length > 0 && (
        <table>
          <thead>
            <tr><th>N°</th><th>Étudiant</th><th>Filière</th><th>Entreprise</th><th>Période</th><th>Statut</th><th>Soumise le</th></tr>
          </thead>
          <tbody>
            {donnees.demandes.map((d) => (
              <tr key={d.id} className="cliquable" onClick={() => navigate(`/service/demandes/${d.id}`)}>
                <td>{d.id}</td>
                <td>{d.etudiant?.utilisateur.prenom} {d.etudiant?.utilisateur.nom}</td>
                <td>{d.etudiant?.filiere.code}</td>
                <td>{d.entreprise.raisonSociale}</td>
                <td>{dateFr(d.dateDebut)} – {dateFr(d.dateFin)}</td>
                <td><StatutBadge statut={d.statut} /></td>
                <td>{dateFr(d.dateSoumission)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
