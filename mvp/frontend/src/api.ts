// Petit client HTTP : ajoute le jeton JWT et transforme les erreurs de l'API en messages lisibles.

const CLE_JETON = 'suivi-stages-jeton';

/** Version de démonstration en ligne (GitHub Pages) : l'API est simulée dans le navigateur. */
export const MODE_DEMO = import.meta.env.VITE_DEMO === '1';

async function appeler(url: string, init: { method?: string; headers?: Record<string, string>; body?: BodyInit }) {
  if (MODE_DEMO) return (await import('./demo/backendDemo')).fetchDemo(url, init);
  return fetch(url, init);
}

export const jeton = {
  lire: () => localStorage.getItem(CLE_JETON),
  ecrire: (j: string) => localStorage.setItem(CLE_JETON, j),
  effacer: () => localStorage.removeItem(CLE_JETON),
};

async function requete<T>(methode: string, url: string, corps?: unknown): Promise<T> {
  const entetes: Record<string, string> = {};
  const j = jeton.lire();
  if (j) entetes.Authorization = `Bearer ${j}`;
  let body: BodyInit | undefined;
  if (corps instanceof FormData) body = corps;
  else if (corps !== undefined) {
    entetes['Content-Type'] = 'application/json';
    body = JSON.stringify(corps);
  }
  const rep = await appeler(`/api${url}`, { method: methode, headers: entetes, body });
  const texte = await rep.text();
  const donnees = texte ? JSON.parse(texte) : null;
  if (!rep.ok) {
    if (rep.status === 401 && url !== '/auth/login') {
      jeton.effacer();
      if (MODE_DEMO) window.location.hash = '#/connexion';
      else window.location.href = '/connexion';
    }
    if (rep.status === 413) throw new Error('Fichier trop volumineux (5 Mo maximum).');
    const msg = donnees?.message;
    throw new Error(Array.isArray(msg) ? msg.join(' ') : msg || 'Une erreur est survenue.');
  }
  return donnees as T;
}

export const api = {
  get: <T>(url: string) => requete<T>('GET', url),
  post: <T>(url: string, corps?: unknown) => requete<T>('POST', url, corps),
  put: <T>(url: string, corps?: unknown) => requete<T>('PUT', url, corps),

  /** Ouvre un fichier protégé (PDF) dans un nouvel onglet. */
  async ouvrirFichier(url: string) {
    const onglet = window.open('', '_blank');
    const rep = await appeler(`/api${url}`, { headers: { Authorization: `Bearer ${jeton.lire()}` } });
    if (!rep.ok) {
      onglet?.close();
      throw new Error('Fichier indisponible.');
    }
    const lien = URL.createObjectURL(await rep.blob());
    if (onglet) onglet.location.href = lien;
    else window.location.href = lien;
  },
};
