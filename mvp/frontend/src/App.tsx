import { ReactNode } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MODE_DEMO } from './api';
import { accueilDuRole, FournisseurAuth, useAuth } from './auth';
import { Layout } from './components/Layout';
import Historique from './pages/admin/Historique';
import Connexion from './pages/Connexion';
import FormDemande from './pages/etudiant/FormDemande';
import MesDemandes from './pages/etudiant/MesDemandes';
import SuiviDemande from './pages/etudiant/SuiviDemande';
import DetailDemande from './pages/service/DetailDemande';
import ListeDemandes from './pages/service/ListeDemandes';
import { Role } from './types';

/** Protège une page : il faut être connecté avec l'un des rôles autorisés. */
function Protege({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { profil, chargement } = useAuth();
  if (chargement) return <p className="vide" style={{ padding: '2rem' }}>Chargement…</p>;
  if (!profil) return <Navigate to="/connexion" replace />;
  if (!roles.includes(profil.role)) return <Navigate to={accueilDuRole(profil.role)} replace />;
  return <>{children}</>;
}

function Accueil() {
  const { profil, chargement } = useAuth();
  if (chargement) return null;
  return <Navigate to={profil ? accueilDuRole(profil.role) : '/connexion'} replace />;
}

// GitHub Pages ne sait pas rediriger /etudiant vers index.html : la démo utilise des URL en « #/… ».
const Routeur = MODE_DEMO ? HashRouter : BrowserRouter;

export default function App() {
  return (
    <FournisseurAuth>
      <Routeur>
        <Routes>
          <Route path="/connexion" element={<Connexion />} />
          <Route element={<Protege roles={['ETUDIANT', 'SERVICE_STAGES', 'ADMIN']}><Layout /></Protege>}>
            <Route path="/etudiant" element={<Protege roles={['ETUDIANT']}><MesDemandes /></Protege>} />
            <Route path="/etudiant/demandes/nouvelle" element={<Protege roles={['ETUDIANT']}><FormDemande /></Protege>} />
            <Route path="/etudiant/demandes/:id/modifier" element={<Protege roles={['ETUDIANT']}><FormDemande /></Protege>} />
            <Route path="/etudiant/demandes/:id" element={<Protege roles={['ETUDIANT']}><SuiviDemande /></Protege>} />
            <Route path="/service" element={<Protege roles={['SERVICE_STAGES', 'ADMIN']}><ListeDemandes /></Protege>} />
            <Route path="/service/demandes/:id" element={<Protege roles={['SERVICE_STAGES', 'ADMIN']}><DetailDemande /></Protege>} />
            <Route path="/admin/historique" element={<Protege roles={['ADMIN']}><Historique /></Protege>} />
          </Route>
          <Route path="*" element={<Accueil />} />
        </Routes>
      </Routeur>
    </FournisseurAuth>
  );
}
