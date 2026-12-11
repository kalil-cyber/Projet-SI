import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LIBELLES_ROLES, useAuth } from '../auth';

/** Bandeau commun : le menu change selon le rôle de l'utilisateur connecté. */
export function Layout() {
  const { profil, deconnecter } = useAuth();
  const navigate = useNavigate();
  if (!profil) return null;

  const liens =
    profil.role === 'ETUDIANT'
      ? [{ to: '/etudiant', label: 'Mes demandes' }, { to: '/etudiant/demandes/nouvelle', label: 'Nouvelle demande' }]
      : profil.role === 'ADMIN'
        ? [{ to: '/admin/historique', label: 'Historique' }, { to: '/service', label: 'Demandes' }]
        : [{ to: '/service', label: 'Demandes de stage' }];

  return (
    <>
      <header className="entete">
        <NavLink to="/" className="marque">
          <img src={`${import.meta.env.BASE_URL}logo-eigsi.png`} alt="EIGSI" />
          Suivi Stages
        </NavLink>
        <nav>
          {liens.map((l) => (
            <NavLink key={l.to} to={l.to} end>{l.label}</NavLink>
          ))}
        </nav>
        <span className="utilisateur">{profil.prenom} {profil.nom} · {LIBELLES_ROLES[profil.role]}</span>
        <button className="petit" onClick={() => { deconnecter(); navigate('/connexion'); }}>Déconnexion</button>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
