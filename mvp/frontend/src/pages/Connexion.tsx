import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { MODE_DEMO } from '../api';
import { accueilDuRole, useAuth } from '../auth';
import { Message } from '../components/Commun';

/** Connexion commune à tous les rôles (maquette wf1, US-01). */
export default function Connexion() {
  const { profil, connecter } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  if (profil) return <Navigate to={accueilDuRole(profil.role)} replace />;

  const valider = async (e: FormEvent) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const p = await connecter(email, motDePasse);
      navigate(accueilDuRole(p.role)); // redirection selon le rôle
    } catch (err) {
      setErreur((err as Error).message);
    } finally {
      setEnvoi(false);
    }
  };

  const connexionRapide = async (mail: string) => {
    setErreur('');
    setEnvoi(true);
    try {
      const p = await connecter(mail, '1234');
      navigate(accueilDuRole(p.role));
    } catch (err) {
      setErreur((err as Error).message);
      setEnvoi(false);
    }
  };

  const reinitialiser = async () => {
    if (!window.confirm('Effacer vos actions et revenir aux données de démonstration ?')) return;
    (await import('../demo/backendDemo')).reinitialiserDemo();
    setErreur('');
    window.alert('Données de démonstration réinitialisées.');
  };

  return (
    <div className="connexion">
      <div className="carte">
        <div className="logo"><img src={`${import.meta.env.BASE_URL}logo-eigsi.png`} alt="EIGSI – École d'ingénieurs" /></div>
        <div className="sous-titre">Suivi des demandes de stages</div>
        <h1 style={{ textAlign: 'center' }}>Connexion</h1>
        <Message type="erreur">{erreur}</Message>
        <form onSubmit={valider}>
          <div className="champ">
            <label htmlFor="email">Adresse e-mail</label>
            <input id="email" type="email" autoComplete="username" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="prenom.nom@eigsi.ma" required />
          </div>
          <div className="champ">
            <label htmlFor="mdp">Mot de passe</label>
            <input id="mdp" type="password" autoComplete="current-password" value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)} required />
          </div>
          <button type="submit" disabled={envoi} style={{ width: '100%' }}>{envoi ? 'Connexion…' : 'Se connecter'}</button>
        </form>
        <p className="aide">
          Comptes de démonstration (mot de passe <b>1234</b>) :<br />
          etudiant@eigsi.ma · service@eigsi.ma · admin@eigsi.ma
        </p>
        {MODE_DEMO && (
          <div className="aide" style={{ marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
            <b>Version de démonstration en ligne.</b> L'API est simulée dans votre navigateur :
            vos actions sont enregistrées sur cet appareil uniquement.
            <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '.75rem' }}>
              {[['Étudiant', 'etudiant@eigsi.ma'], ['Service des stages', 'service@eigsi.ma'], ['Administrateur', 'admin@eigsi.ma']].map(([libelle, mail]) => (
                <button key={mail} type="button" className="secondaire petit" disabled={envoi}
                  onClick={() => connexionRapide(mail)}>{libelle}</button>
              ))}
            </div>
            <button type="button" className="petit" style={{ marginTop: '.75rem', background: 'transparent', color: 'inherit', textDecoration: 'underline', border: 'none' }}
              onClick={reinitialiser}>Remettre les données de démonstration à zéro</button>
          </div>
        )}
      </div>
    </div>
  );
}
