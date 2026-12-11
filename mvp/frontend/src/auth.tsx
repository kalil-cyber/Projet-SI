import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api, jeton } from './api';
import { Profil, Role } from './types';

interface ContexteAuth {
  profil: Profil | null;
  chargement: boolean;
  connecter: (email: string, motDePasse: string) => Promise<Profil>;
  deconnecter: () => void;
}

const Ctx = createContext<ContexteAuth>(null!);

/** Garde en mémoire l'utilisateur connecté pour toute l'application. */
export function FournisseurAuth({ children }: { children: ReactNode }) {
  const [profil, setProfil] = useState<Profil | null>(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    if (!jeton.lire()) return setChargement(false);
    api.get<Profil>('/auth/moi').then(setProfil).catch(() => jeton.effacer()).finally(() => setChargement(false));
  }, []);

  const connecter = async (email: string, motDePasse: string) => {
    const rep = await api.post<{ jeton: string; utilisateur: Profil }>('/auth/login', { email, motDePasse });
    jeton.ecrire(rep.jeton);
    setProfil(rep.utilisateur);
    return rep.utilisateur;
  };
  const deconnecter = () => {
    jeton.effacer();
    setProfil(null);
  };
  return <Ctx.Provider value={{ profil, chargement, connecter, deconnecter }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

/** Page d'accueil de chaque rôle (redirection après connexion). */
export const accueilDuRole = (role: Role) =>
  role === 'ETUDIANT' ? '/etudiant' : role === 'ADMIN' ? '/admin/historique' : '/service';

export const LIBELLES_ROLES: Record<Role, string> = {
  ETUDIANT: 'Étudiant', SERVICE_STAGES: 'Service des stages', ENTREPRISE: 'Entreprise', ADMIN: 'Administrateur',
};
