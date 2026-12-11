/**
 * Backend simulé pour la version de démonstration en ligne (GitHub Pages).
 *
 * GitHub Pages n'héberge que des fichiers statiques : l'API NestJS ne peut pas y tourner.
 * Ce module reproduit les mêmes routes REST et les mêmes règles métier
 * (backend/src/demandes/demandes.service.ts) directement dans le navigateur.
 * Les données sont gardées dans le localStorage du visiteur : chacun a sa propre copie,
 * réinitialisable à tout moment depuis l'écran de connexion.
 */
import { genererPdf, LignePdf } from './pdf';

type Statut = 'BROUILLON' | 'SOUMISE' | 'INCOMPLETE' | 'VALIDEE' | 'REFUSEE' | 'CONVENTION_SIGNEE' | 'EN_COURS' | 'CLOTUREE';
type TypePiece = 'CV' | 'LETTRE_ACCEPTATION' | 'ASSURANCE' | 'AUTRE';
type Role = 'ETUDIANT' | 'SERVICE_STAGES' | 'ENTREPRISE' | 'ADMIN';

interface Filiere { id: number; code: string; libelle: string; dureeMinSemaines: number }
interface Campagne { id: number; filiereId: number; libelle: string; dateDebut: string; dateFin: string; dateLimiteDepot: string }
interface Entreprise { id: number; raisonSociale: string; ville: string; emailContact: string; nomTuteur: string | null }
interface Utilisateur { id: number; email: string; nom: string; prenom: string; role: Role; motDePasse: string }
interface Etudiant { id: number; utilisateurId: number; filiereId: number; numeroEtudiant: string; anneeEtude: number }
interface Demande {
  id: number; etudiantId: number; campagneId: number; entrepriseId: number; decideurId: number | null;
  statut: Statut; intituleMission: string; descriptionMission: string; dateDebut: string; dateFin: string;
  motifRefus: string | null; dateSoumission: string | null; dateDecision: string | null; creeLe: string;
}
interface Piece { id: number; demandeId: number; typePiece: TypePiece; nomFichier: string; tailleOctets: number; deposeLe: string; cle: string | null }
interface Convention { id: number; demandeId: number; numero: string; genereLe: string; signeeLe: string | null; fichierSigne: string | null; cleSigne: string | null }
interface Historique { id: number; demandeId: number; utilisateurId: number | null; action: string; ancienStatut: Statut | null; nouveauStatut: Statut | null; horodatage: string }
interface Notification { id: number; demandeId: number; destinataireEmail: string; type: string; message: string; envoyeeLe: string }

interface Base {
  version: number;
  seq: Record<string, number>;
  filieres: Filiere[]; campagnes: Campagne[]; entreprises: Entreprise[]; utilisateurs: Utilisateur[];
  etudiants: Etudiant[]; demandes: Demande[]; pieces: Piece[]; conventions: Convention[];
  historique: Historique[]; notifications: Notification[];
}

const CLE_BASE = 'suivi-stages-demo-base';
const PREFIXE_FICHIER = 'suivi-stages-demo-fichier-';
const VERSION = 1;
const PIECES_REQUISES: TypePiece[] = ['CV', 'LETTRE_ACCEPTATION', 'ASSURANCE'];
const TYPES_PIECE: TypePiece[] = ['CV', 'LETTRE_ACCEPTATION', 'ASSURANCE', 'AUTRE'];
const STATUTS_MODIFIABLES: Statut[] = ['BROUILLON', 'INCOMPLETE'];
const TAILLE_MAX_PIECE = 5 * 1024 * 1024;
const LIBELLES_PIECES: Record<TypePiece, string> = {
  CV: 'CV', LETTRE_ACCEPTATION: "lettre d'acceptation", ASSURANCE: "attestation d'assurance", AUTRE: 'autre pièce',
};

// Fichiers trop gros pour le localStorage : gardés en mémoire le temps de la visite.
const fichiersEnMemoire = new Map<string, Blob>();

class ErreurHttp extends Error {
  constructor(public statut: number, message: string) { super(message); }
}
const requeteInvalide = (m: string) => new ErreurHttp(400, m);
const interdit = (m: string) => new ErreurHttp(403, m);
const introuvable = (m: string) => new ErreurHttp(404, m);

// ------------------------------------------------------------------ stockage

let base: Base | null = null;

function charger(): Base {
  if (base) return base;
  try {
    const brut = localStorage.getItem(CLE_BASE);
    if (brut) {
      const b = JSON.parse(brut) as Base;
      if (b.version === VERSION) return (base = b);
    }
  } catch { /* base illisible : on repart des données de test */ }
  base = creerDonneesDeTest();
  sauver();
  return base;
}

function sauver() {
  if (base) localStorage.setItem(CLE_BASE, JSON.stringify(base));
}

const suivant = (table: string) => {
  const b = charger();
  b.seq[table] = (b.seq[table] || 0) + 1;
  return b.seq[table];
};

/** Remet la démonstration dans son état initial (bouton de l'écran de connexion). */
export function reinitialiserDemo() {
  Object.keys(localStorage).filter((k) => k.startsWith(PREFIXE_FICHIER)).forEach((k) => localStorage.removeItem(k));
  localStorage.removeItem(CLE_BASE);
  fichiersEnMemoire.clear();
  base = null;
  charger();
}

async function stockerFichier(fichier: Blob): Promise<string> {
  const cle = PREFIXE_FICHIER + Date.now() + '-' + Math.random().toString(36).slice(2);
  try {
    const dataUrl = await new Promise<string>((ok, ko) => {
      const lecteur = new FileReader();
      lecteur.onload = () => ok(lecteur.result as string);
      lecteur.onerror = ko;
      lecteur.readAsDataURL(fichier);
    });
    localStorage.setItem(cle, dataUrl);
  } catch {
    fichiersEnMemoire.set(cle, fichier); // quota dépassé : conservé seulement pendant la visite
  }
  return cle;
}

async function lireFichier(cle: string): Promise<Blob | null> {
  if (fichiersEnMemoire.has(cle)) return fichiersEnMemoire.get(cle)!;
  const dataUrl = localStorage.getItem(cle);
  if (!dataUrl) return null;
  return (await fetch(dataUrl)).blob();
}

// ------------------------------------------------------------------ outils de lecture

const b = () => charger();
const utilisateurPublic = (u: Utilisateur | undefined | null) =>
  u ? { id: u.id, email: u.email, nom: u.nom, prenom: u.prenom, role: u.role } : null;
const filiere = (id: number) => b().filieres.find((f) => f.id === id)!;
const campagne = (c: Campagne) => ({ id: c.id, libelle: c.libelle, dateDebut: c.dateDebut, dateFin: c.dateFin, dateLimiteDepot: c.dateLimiteDepot, filiere: filiere(c.filiereId) });
const etudiantComplet = (e: Etudiant) => ({
  id: e.id, numeroEtudiant: e.numeroEtudiant, anneeEtude: e.anneeEtude,
  utilisateur: utilisateurPublic(b().utilisateurs.find((u) => u.id === e.utilisateurId)),
  filiere: filiere(e.filiereId),
});
const etudiantDeDemande = (d: Demande) => b().etudiants.find((e) => e.id === d.etudiantId)!;
const utilisateurDeDemande = (d: Demande) => b().utilisateurs.find((u) => u.id === etudiantDeDemande(d).utilisateurId)!;

function demandeResume(d: Demande) {
  const { etudiantId, campagneId, entrepriseId, decideurId, creeLe, ...champs } = d;
  void etudiantId; void decideurId; void creeLe;
  return {
    ...champs,
    entreprise: b().entreprises.find((e) => e.id === entrepriseId)!,
    campagne: campagne(b().campagnes.find((c) => c.id === campagneId)!),
    etudiant: etudiantComplet(etudiantDeDemande(d)),
  };
}

function historiqueLigne(h: Historique) {
  return {
    id: h.id, action: h.action, ancienStatut: h.ancienStatut, nouveauStatut: h.nouveauStatut, horodatage: h.horodatage,
    utilisateur: utilisateurPublic(b().utilisateurs.find((u) => u.id === h.utilisateurId)),
    demande: { id: h.demandeId },
  };
}

function detail(u: Utilisateur, id: number) {
  const d = b().demandes.find((x) => x.id === id);
  if (!d) throw introuvable('Demande introuvable.');
  verifierAcces(u, d);
  const pieces = b().pieces.filter((p) => p.demandeId === id)
    .map(({ id, typePiece, nomFichier, tailleOctets, deposeLe }) => ({ id, typePiece, nomFichier, tailleOctets, deposeLe }));
  const presentes = new Set(pieces.map((p) => p.typePiece));
  const conv = b().conventions.find((c) => c.demandeId === id);
  return {
    ...demandeResume(d),
    decideur: utilisateurPublic(b().utilisateurs.find((x) => x.id === d.decideurId)),
    pieces,
    piecesManquantes: PIECES_REQUISES.filter((t) => !presentes.has(t)),
    convention: conv ? { id: conv.id, numero: conv.numero, genereLe: conv.genereLe, signeeLe: conv.signeeLe, fichierSigne: conv.fichierSigne } : null,
    historique: b().historique.filter((h) => h.demandeId === id).sort((a, c) => a.id - c.id).map(historiqueLigne),
    notifications: u.role === 'ETUDIANT' ? [] : b().notifications.filter((n) => n.demandeId === id)
      .map(({ id, destinataireEmail, type, envoyeeLe }) => ({ id, destinataireEmail, type, envoyeeLe })),
  };
}

function verifierAcces(u: Utilisateur, d: Demande) {
  if (u.role === 'SERVICE_STAGES' || u.role === 'ADMIN') return;
  if (u.role === 'ETUDIANT' && utilisateurDeDemande(d).id === u.id) return;
  throw interdit("Vous n'avez pas accès à cette demande.");
}

function etudiantDe(u: Utilisateur) {
  const e = b().etudiants.find((x) => x.utilisateurId === u.id);
  if (!e) throw interdit('Profil étudiant introuvable.');
  return e;
}

function demandeModifiable(u: Utilisateur, id: number) {
  const d = b().demandes.find((x) => x.id === id);
  if (!d) throw introuvable('Demande introuvable.');
  if (utilisateurDeDemande(d).id !== u.id) throw interdit("Cette demande n'est pas la vôtre.");
  if (!STATUTS_MODIFIABLES.includes(d.statut)) throw requeteInvalide('Cette demande a déjà été soumise et ne peut plus être modifiée.');
  return d;
}

// ------------------------------------------------------------------ écriture (règles métier)

const maintenant = () => new Date().toISOString();

function tracer(d: Demande, u: Utilisateur | null, action: string, ancien: Statut | null, nouveau: Statut | null) {
  b().historique.push({ id: suivant('historique'), demandeId: d.id, utilisateurId: u?.id ?? null, action, ancienStatut: ancien, nouveauStatut: nouveau, horodatage: maintenant() });
}

function notifier(d: Demande, destinataire: string, type: string, message: string) {
  console.info(`[e-mail simulé] À : ${destinataire} | ${type} | ${message}`);
  b().notifications.push({ id: suivant('notifications'), demandeId: d.id, destinataireEmail: destinataire, type, message, envoyeeLe: maintenant() });
}

interface DonneesDemande {
  campagneId?: number; entrepriseId?: number | null;
  nouvelleEntreprise?: { raisonSociale?: string; ville?: string; emailContact?: string; nomTuteur?: string } | null;
  intituleMission?: string; descriptionMission?: string; dateDebut?: string; dateFin?: string;
}

function appliquer(d: Partial<Demande>, donnees: DonneesDemande, etudiant: Etudiant) {
  const erreurs: string[] = [];
  const camp = donnees.campagneId ? b().campagnes.find((c) => c.id === Number(donnees.campagneId)) : undefined;
  if (!camp) erreurs.push('choisissez une campagne');
  else if (camp.filiereId !== etudiant.filiereId) erreurs.push('cette campagne ne concerne pas votre filière');

  let entreprise: Entreprise | Omit<Entreprise, 'id'> | undefined;
  if (donnees.entrepriseId) {
    entreprise = b().entreprises.find((e) => e.id === Number(donnees.entrepriseId));
    if (!entreprise) erreurs.push('entreprise introuvable');
  } else {
    const n = donnees.nouvelleEntreprise || {};
    if (!n.raisonSociale?.trim() || !n.ville?.trim() || !n.emailContact?.trim()) {
      erreurs.push("indiquez l'entreprise (raison sociale, ville et e-mail du tuteur)");
    } else if (!/^\S+@\S+\.\S+$/.test(n.emailContact.trim())) {
      erreurs.push("l'e-mail du tuteur n'est pas valide");
    } else {
      entreprise = { raisonSociale: n.raisonSociale.trim(), ville: n.ville.trim(), emailContact: n.emailContact.trim().toLowerCase(), nomTuteur: n.nomTuteur?.trim() || null };
    }
  }
  if (!donnees.intituleMission?.trim()) erreurs.push("l'intitulé de la mission est obligatoire");
  if (!donnees.descriptionMission?.trim()) erreurs.push('la description de la mission est obligatoire');
  const dateOk = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
  if (!dateOk(donnees.dateDebut) || !dateOk(donnees.dateFin)) erreurs.push('indiquez les dates de début et de fin');
  else if (donnees.dateFin! <= donnees.dateDebut!) erreurs.push('la date de fin doit être après la date de début');
  if (erreurs.length) throw requeteInvalide(`Formulaire incomplet : ${erreurs.join(' ; ')}.`);

  if (entreprise && !('id' in entreprise)) {
    const nouvelle: Entreprise = { id: suivant('entreprises'), ...entreprise };
    b().entreprises.push(nouvelle);
    entreprise = nouvelle;
  }
  Object.assign(d, {
    campagneId: camp!.id, entrepriseId: (entreprise as Entreprise).id,
    intituleMission: donnees.intituleMission!.trim(), descriptionMission: donnees.descriptionMission!.trim(),
    dateDebut: donnees.dateDebut, dateFin: donnees.dateFin,
  });
}

function creer(u: Utilisateur, donnees: DonneesDemande) {
  const etudiant = etudiantDe(u);
  const d = { etudiantId: etudiant.id, statut: 'BROUILLON', decideurId: null, motifRefus: null, dateSoumission: null, dateDecision: null, creeLe: maintenant() } as Partial<Demande>;
  appliquer(d, donnees, etudiant);
  d.id = suivant('demandes');
  b().demandes.push(d as Demande);
  tracer(d as Demande, u, 'CREER', null, 'BROUILLON');
  return demandeResume(d as Demande);
}

function modifier(u: Utilisateur, id: number, donnees: DonneesDemande) {
  const d = demandeModifiable(u, id);
  appliquer(d, donnees, etudiantDeDemande(d));
  return demandeResume(d);
}

async function estPdf(f: File) {
  const debut = new Uint8Array(await f.slice(0, 4).arrayBuffer());
  return String.fromCharCode(...debut) === '%PDF';
}

async function ajouterPiece(u: Utilisateur, id: number, typePiece: string, fichier: File | null) {
  const d = demandeModifiable(u, id);
  if (!TYPES_PIECE.includes(typePiece as TypePiece)) throw requeteInvalide('Type de pièce inconnu.');
  if (!fichier) throw requeteInvalide('Aucun fichier reçu.');
  if (fichier.size > TAILLE_MAX_PIECE) throw new ErreurHttp(413, 'Fichier trop volumineux (5 Mo maximum).');
  if (!fichier.name.toLowerCase().endsWith('.pdf') || !(await estPdf(fichier))) throw requeteInvalide('Seuls les fichiers PDF sont acceptés.');

  const base = b();
  const ancienne = base.pieces.find((p) => p.demandeId === id && p.typePiece === typePiece);
  if (ancienne) {
    if (ancienne.cle) localStorage.removeItem(ancienne.cle);
    base.pieces = base.pieces.filter((p) => p !== ancienne);
  }
  const piece: Piece = {
    id: suivant('pieces'), demandeId: id, typePiece: typePiece as TypePiece, nomFichier: fichier.name,
    tailleOctets: fichier.size, deposeLe: maintenant(), cle: await stockerFichier(fichier),
  };
  base.pieces.push(piece);
  tracer(d, u, `DEPOSER_PIECE_${typePiece}`, d.statut, d.statut);
  const { cle, demandeId, ...publique } = piece;
  void cle; void demandeId;
  return publique;
}

function soumettre(u: Utilisateur | null, id: number, utilisateurForce?: Utilisateur) {
  const auteur = utilisateurForce ?? u!;
  const d = demandeModifiable(auteur, id);
  const ancien = d.statut;
  tracer(d, auteur, 'SOUMETTRE', ancien, ancien);
  const presentes = new Set(b().pieces.filter((p) => p.demandeId === id).map((p) => p.typePiece));
  const manquantes = PIECES_REQUISES.filter((t) => !presentes.has(t));
  d.statut = manquantes.length ? 'INCOMPLETE' : 'SOUMISE';
  d.dateSoumission = maintenant();
  tracer(d, null, 'VERIFIER_COMPLETUDE', ancien, d.statut);
  const message = manquantes.length
    ? `Dossier n° ${id} incomplet. Pièces manquantes : ${manquantes.map((m) => LIBELLES_PIECES[m]).join(', ')}.`
    : `Votre demande n° ${id} a bien été soumise au service des stages.`;
  notifier(d, utilisateurDeDemande(d).email, 'CHANGEMENT_STATUT', message);
  return { statut: d.statut, piecesManquantes: manquantes };
}

function decider(agent: Utilisateur, id: number, decision: string, motif?: string) {
  const d = b().demandes.find((x) => x.id === id);
  if (!d) throw introuvable('Demande introuvable.');
  if (d.statut !== 'SOUMISE') throw requeteInvalide("Seule une demande au statut SOUMISE peut faire l'objet d'une décision.");
  const ancien = d.statut;
  const etu = utilisateurDeDemande(d);
  if (decision === 'REFUSER') {
    const texte = (motif || '').trim();
    if (!texte) throw requeteInvalide('Le motif est obligatoire pour refuser une demande.');
    Object.assign(d, { statut: 'REFUSEE', motifRefus: texte, decideurId: agent.id, dateDecision: maintenant() });
    tracer(d, agent, 'REFUSER', ancien, 'REFUSEE');
    notifier(d, etu.email, 'CHANGEMENT_STATUT', `Demande n° ${id} refusée. Motif : ${texte}`);
    return detail(agent, id);
  }
  if (decision !== 'VALIDER') throw requeteInvalide('Décision inconnue (VALIDER ou REFUSER).');
  Object.assign(d, { statut: 'VALIDEE', motifRefus: null, decideurId: agent.id, dateDecision: maintenant() });
  tracer(d, agent, 'VALIDER', ancien, 'VALIDEE');
  genererConvention(d);
  return detail(agent, id);
}

function genererConvention(d: Demande) {
  if (b().conventions.some((c) => c.demandeId === d.id)) return; // une seule convention par demande
  const numero = `CONV-${d.dateDebut.slice(0, 4)}-${String(d.id).padStart(4, '0')}`;
  b().conventions.push({ id: suivant('conventions'), demandeId: d.id, numero, genereLe: maintenant(), signeeLe: null, fichierSigne: null, cleSigne: null });
  tracer(d, null, 'GENERER_CONVENTION', d.statut, d.statut);
  const etu = utilisateurDeDemande(d);
  const ent = b().entreprises.find((e) => e.id === d.entrepriseId)!;
  notifier(d, etu.email, 'CHANGEMENT_STATUT', `Votre demande n° ${d.id} est validée. La convention ${numero} est disponible.`);
  notifier(d, ent.emailContact, 'CONVENTION_A_SIGNER', `Convention ${numero} à signer pour le stage de ${etu.prenom} ${etu.nom}.`);
}

async function deposerConventionSignee(agent: Utilisateur, id: number, fichier: File | null) {
  const d = b().demandes.find((x) => x.id === id);
  if (!d) throw introuvable('Demande introuvable.');
  const conv = b().conventions.find((c) => c.demandeId === id);
  if (d.statut !== 'VALIDEE' || !conv) throw requeteInvalide('La convention signée ne peut être déposée que pour une demande validée.');
  if (fichier && fichier.size > TAILLE_MAX_PIECE) throw new ErreurHttp(413, 'Fichier trop volumineux (5 Mo maximum).');
  if (!fichier || !(await estPdf(fichier))) throw requeteInvalide('Merci de déposer le scan de la convention signée au format PDF.');
  conv.cleSigne = await stockerFichier(fichier);
  conv.fichierSigne = fichier.name;
  conv.signeeLe = maintenant();
  d.statut = 'CONVENTION_SIGNEE';
  tracer(d, agent, 'ARCHIVER_CONVENTION_SIGNEE', 'VALIDEE', 'CONVENTION_SIGNEE');
  notifier(d, utilisateurDeDemande(d).email, 'CHANGEMENT_STATUT', `La convention ${conv.numero} signée est archivée.`);
  return detail(agent, id);
}

function liste(params: URLSearchParams) {
  const statut = params.get('statut'), filiereId = params.get('filiereId'), campagneId = params.get('campagneId');
  const q = (params.get('q') || '').toLowerCase();
  const visibles = b().demandes.filter((d) => d.statut !== 'BROUILLON');
  const demandes = visibles
    .map(demandeResume)
    .filter((d) => !statut || d.statut === statut)
    .filter((d) => !filiereId || d.etudiant.filiere.id === Number(filiereId))
    .filter((d) => !campagneId || d.campagne.id === Number(campagneId))
    .filter((d) => !q || d.etudiant.utilisateur!.nom.toLowerCase().includes(q) || d.etudiant.utilisateur!.prenom.toLowerCase().includes(q))
    .sort((a, c) => (c.dateSoumission || '').localeCompare(a.dateSoumission || '') || c.id - a.id);
  const compteurs: Record<string, number> = {};
  visibles.forEach((d) => (compteurs[d.statut] = (compteurs[d.statut] || 0) + 1));
  return { demandes, compteurs };
}

// ------------------------------------------------------------------ documents PDF

function pdfConvention(d: Demande, numero: string): Blob {
  const etu = etudiantDeDemande(d);
  const u = utilisateurDeDemande(d);
  const ent = b().entreprises.find((e) => e.id === d.entrepriseId)!;
  const camp = b().campagnes.find((c) => c.id === d.campagneId)!;
  const fr = (s: string) => s.split('-').reverse().join('/');
  const bloc = (titre: string, lignes: string[]): LignePdf[] => [
    { texte: titre, gras: true, taille: 11, espaceAvant: 8 },
    ...lignes.map((t) => ({ texte: t })),
  ];
  return genererPdf([
    { texte: `EIGSI – École d'ingénieurs          N° ${numero}`, gras: true, taille: 11 },
    { texte: 'CONVENTION DE STAGE', gras: true, taille: 18, centre: true, espaceAvant: 24 },
    { texte: `Campagne : ${camp.libelle}`, taille: 10, centre: true },
    { texte: 'Entre les soussignés :', espaceAvant: 18 },
    ...bloc("L'établissement d'enseignement", ["EIGSI – École d'ingénieurs, représentée par le service des stages."]),
    ...bloc("L'entreprise d'accueil", [`${ent.raisonSociale}, ${ent.ville}`, `Tuteur en entreprise : ${ent.nomTuteur || 'à préciser'} (${ent.emailContact})`]),
    ...bloc("L'étudiant(e) stagiaire", [`${u.prenom} ${u.nom}, n° ${etu.numeroEtudiant}`, `Filière : ${filiere(etu.filiereId).libelle}, ${etu.anneeEtude}e année`]),
    ...bloc('Article 1 – Objet du stage', [d.intituleMission, d.descriptionMission]),
    ...bloc('Article 2 – Durée', [`Du ${fr(d.dateDebut)} au ${fr(d.dateFin)}.`]),
    ...bloc('Article 3 – Encadrement', ["Le tuteur en entreprise accompagne le stagiaire et évalue son travail en fin de stage. L'école assure le suivi pédagogique."]),
    ...bloc('Article 4 – Signature', ["La présente convention doit être signée par l'entreprise puis par l'école avant le début du stage."]),
    { texte: 'Signatures', gras: true, taille: 11, espaceAvant: 24 },
    { texte: "Pour l'entreprise : ________________________________", espaceAvant: 22 },
    { texte: "Pour l'école : ____________________________________", espaceAvant: 22 },
    { texte: "L'étudiant(e) : ___________________________________", espaceAvant: 22 },
  ], `Document généré automatiquement le ${new Date().toLocaleDateString('fr-FR')} par l'application Suivi Stages (démonstration).`);
}

const pdfFactice = (titre: string) =>
  genererPdf([{ texte: titre, taille: 20, gras: true }, { texte: 'Document de démonstration généré pour le MVP Suivi Stages.', espaceAvant: 12 }]);

// ------------------------------------------------------------------ données de test (équivalent de seed.ts)

function creerDonneesDeTest(): Base {
  base = {
    version: VERSION, seq: {},
    filieres: [], campagnes: [], entreprises: [], utilisateurs: [], etudiants: [],
    demandes: [], pieces: [], conventions: [], historique: [], notifications: [],
  };
  const B = base;
  const ajout = <T extends { id: number }>(table: keyof Base, o: Omit<T, 'id'>): T => {
    const obj = { id: suivant(table), ...o } as T;
    (B[table] as unknown as T[]).push(obj);
    return obj;
  };
  const info = ajout<Filiere>('filieres', { code: 'INFO', libelle: "Informatique et systèmes d'information", dureeMinSemaines: 8 });
  const energie = ajout<Filiere>('filieres', { code: 'ENER', libelle: 'Énergie et environnement', dureeMinSemaines: 8 });
  const campInfo = ajout<Campagne>('campagnes', { filiereId: info.id, libelle: 'Stage ingénieur 4e année – 2027', dateDebut: '2027-06-01', dateFin: '2027-08-31', dateLimiteDepot: '2027-04-30' });
  ajout<Campagne>('campagnes', { filiereId: energie.id, libelle: 'Stage ingénieur 4e année – 2027', dateDebut: '2027-06-01', dateFin: '2027-08-31', dateLimiteDepot: '2027-04-30' });
  const atlas = ajout<Entreprise>('entreprises', { raisonSociale: 'Atlas Data SARL', ville: 'Casablanca', emailContact: 'm.alaoui@atlasdata.ma', nomTuteur: 'Mehdi Alaoui' });
  const maghreb = ajout<Entreprise>('entreprises', { raisonSociale: 'Maghreb Logistique', ville: 'Tanger', emailContact: 's.idrissi@maghreblog.ma', nomTuteur: 'Sara Idrissi' });
  const sahara = ajout<Entreprise>('entreprises', { raisonSociale: 'Sahara Énergie', ville: 'Rabat', emailContact: 'k.bennani@saharaenergie.ma', nomTuteur: 'Karim Bennani' });

  const user = (email: string, prenom: string, nom: string, role: Role) => ajout<Utilisateur>('utilisateurs', { email, prenom, nom, role, motDePasse: '1234' });
  const agent = user('service@eigsi.ma', 'Nadia', 'Tazi', 'SERVICE_STAGES');
  user('admin@eigsi.ma', 'Admin', 'EIGSI', 'ADMIN');
  const etudiants: Record<string, Utilisateur> = {};
  for (const [email, prenom, nom, numero] of [
    ['etudiant@eigsi.ma', 'Salma', 'Benali', 'E2023001'],
    ['y.amrani@eigsi.ma', 'Youssef', 'Amrani', 'E2023002'],
    ['i.diallo@eigsi.ma', 'Ibrahim', 'Diallo', 'E2023003'],
    ['a.kone@eigsi.ma', 'Aminata', 'Koné', 'E2023004'],
    ['o.tahiri@eigsi.ma', 'Omar', 'Tahiri', 'E2023005'],
  ]) {
    const u = user(email, prenom, nom, 'ETUDIANT');
    ajout<Etudiant>('etudiants', { utilisateurId: u.id, filiereId: info.id, numeroEtudiant: numero, anneeEtude: 4 });
    etudiants[email] = u;
  }

  const demande = (email: string, entrepriseId: number, intitule: string, description: string, nbPieces = 3) => {
    const u = etudiants[email];
    const d = creer(u, { campagneId: campInfo.id, entrepriseId, intituleMission: intitule, descriptionMission: description, dateDebut: '2027-06-01', dateFin: '2027-08-31' });
    const dem = B.demandes.find((x) => x.id === d.id)!;
    for (const t of PIECES_REQUISES.slice(0, nbPieces)) {
      // Fichier généré à la demande (cle = null) pour ne pas remplir le stockage du navigateur.
      B.pieces.push({ id: suivant('pieces'), demandeId: dem.id, typePiece: t, nomFichier: `${t.toLowerCase()}.pdf`, tailleOctets: 1200, deposeLe: maintenant(), cle: null });
      tracer(dem, u, `DEPOSER_PIECE_${t}`, dem.statut, dem.statut);
    }
    soumettre(null, dem.id, u);
    return dem;
  };
  demande('y.amrani@eigsi.ma', atlas.id, 'Développeur web full-stack', "Développement d'un portail client en React et Node.js.");
  demande('i.diallo@eigsi.ma', maghreb.id, 'Analyste de données logistiques', 'Tableaux de bord de suivi des flux de transport.', 2);
  const validee = demande('a.kone@eigsi.ma', sahara.id, 'Assistante chef de projet SI', "Suivi du déploiement d'un ERP et recette fonctionnelle.");
  decider(agent, validee.id, 'VALIDER');
  const refusee = demande('o.tahiri@eigsi.ma', atlas.id, 'Support informatique', 'Assistance aux utilisateurs et gestion du parc.');
  decider(agent, refusee.id, 'REFUSER', 'Mission trop éloignée des objectifs pédagogiques de la 4e année (niveau technicien).');
  return B;
}

// ------------------------------------------------------------------ routeur REST

function profil(u: Utilisateur) {
  const e = u.role === 'ETUDIANT' ? b().etudiants.find((x) => x.utilisateurId === u.id) : undefined;
  return {
    ...utilisateurPublic(u),
    etudiant: e ? { id: e.id, numeroEtudiant: e.numeroEtudiant, anneeEtude: e.anneeEtude, filiere: filiere(e.filiereId) } : null,
  };
}

function exigerRole(u: Utilisateur, ...roles: Role[]) {
  if (!roles.includes(u.role)) throw interdit("Vous n'avez pas les droits pour cette action.");
}

const json = (donnees: unknown, statut = 200) =>
  new Response(JSON.stringify(donnees), { status: statut, headers: { 'Content-Type': 'application/json' } });

async function traiter(methode: string, chemin: string, params: URLSearchParams, entetes: Record<string, string>, corps: unknown): Promise<Response> {
  if (methode === 'POST' && chemin === '/auth/login') {
    const { email = '', motDePasse = '' } = (corps || {}) as { email?: string; motDePasse?: string };
    const u = b().utilisateurs.find((x) => x.email === email.trim().toLowerCase());
    if (!u || u.motDePasse !== motDePasse) throw new ErreurHttp(401, 'E-mail ou mot de passe incorrect.');
    return json({ jeton: `demo.${u.id}`, utilisateur: profil(u) });
  }

  // Authentification : jeton « demo.<id> »
  const id = Number((entetes.Authorization || '').replace('Bearer demo.', ''));
  const u = b().utilisateurs.find((x) => x.id === id);
  if (!u) throw new ErreurHttp(401, 'Session expirée, merci de vous reconnecter.');

  const m = (motif: RegExp) => chemin.match(motif);
  let r: RegExpMatchArray | null;
  const fd = corps instanceof FormData ? corps : null;

  if (methode === 'GET') {
    if (chemin === '/auth/moi') return json(profil(u));
    if (chemin === '/referentiel') {
      exigerRole(u, 'ETUDIANT');
      const e = etudiantDe(u);
      return json({
        campagnes: b().campagnes.filter((c) => c.filiereId === e.filiereId).sort((a, c) => a.dateDebut.localeCompare(c.dateDebut)).map(campagne),
        entreprises: [...b().entreprises].sort((a, c) => a.raisonSociale.localeCompare(c.raisonSociale)),
      });
    }
    if (chemin === '/mes-demandes') {
      exigerRole(u, 'ETUDIANT');
      const e = etudiantDe(u);
      return json(b().demandes.filter((d) => d.etudiantId === e.id).sort((a, c) => c.id - a.id).map(demandeResume));
    }
    if (chemin === '/filtres') {
      exigerRole(u, 'SERVICE_STAGES', 'ADMIN');
      const campagnes = b().campagnes.map(campagne);
      return json({ campagnes, filieres: [...new Map(campagnes.map((c) => [c.filiere.id, c.filiere])).values()] });
    }
    if (chemin === '/demandes') {
      exigerRole(u, 'SERVICE_STAGES', 'ADMIN');
      return json(liste(params));
    }
    if (chemin === '/historique') {
      exigerRole(u, 'ADMIN');
      return json([...b().historique].sort((a, c) => c.id - a.id).slice(0, 200).map(historiqueLigne));
    }
    if ((r = m(/^\/demandes\/(\d+)$/))) return json(detail(u, Number(r[1])));
    if ((r = m(/^\/demandes\/(\d+)\/convention$/))) {
      const d = b().demandes.find((x) => x.id === Number(r![1]));
      if (!d) throw introuvable('Demande introuvable.');
      verifierAcces(u, d);
      const conv = b().conventions.find((c) => c.demandeId === d.id);
      const signee = params.get('signee') === '1';
      if (!conv || (signee && !conv.cleSigne)) throw introuvable('Convention non disponible.');
      const blob = signee ? await lireFichier(conv.cleSigne!) : pdfConvention(d, conv.numero);
      if (!blob) throw introuvable('Fichier indisponible (il a été déposé lors d\'une visite précédente et était trop volumineux pour être conservé).');
      return new Response(blob, { headers: { 'Content-Type': 'application/pdf' } });
    }
    if ((r = m(/^\/pieces\/(\d+)\/fichier$/))) {
      const p = b().pieces.find((x) => x.id === Number(r![1]));
      if (!p) throw introuvable('Pièce introuvable.');
      const d = b().demandes.find((x) => x.id === p.demandeId)!;
      verifierAcces(u, d);
      const etu = utilisateurDeDemande(d);
      const blob = p.cle ? await lireFichier(p.cle) : pdfFactice(`${p.typePiece} – ${etu.prenom} ${etu.nom}`);
      if (!blob) throw introuvable('Fichier indisponible (trop volumineux pour être conservé entre deux visites).');
      return new Response(blob, { headers: { 'Content-Type': 'application/pdf' } });
    }
  }

  if (methode === 'POST' && chemin === '/demandes') {
    exigerRole(u, 'ETUDIANT');
    return json(creer(u, corps as DonneesDemande), 201);
  }
  if (methode === 'PUT' && (r = m(/^\/demandes\/(\d+)$/))) {
    exigerRole(u, 'ETUDIANT');
    return json(modifier(u, Number(r[1]), corps as DonneesDemande));
  }
  if (methode === 'POST' && (r = m(/^\/demandes\/(\d+)\/pieces$/))) {
    exigerRole(u, 'ETUDIANT');
    return json(await ajouterPiece(u, Number(r[1]), String(fd?.get('typePiece') || ''), (fd?.get('fichier') as File) || null), 201);
  }
  if (methode === 'POST' && (r = m(/^\/demandes\/(\d+)\/soumettre$/))) {
    exigerRole(u, 'ETUDIANT');
    return json(soumettre(u, Number(r[1])), 201);
  }
  if (methode === 'POST' && (r = m(/^\/demandes\/(\d+)\/decision$/))) {
    exigerRole(u, 'SERVICE_STAGES');
    const { decision = '', motif } = (corps || {}) as { decision?: string; motif?: string };
    return json(decider(u, Number(r[1]), decision, motif), 201);
  }
  if (methode === 'POST' && (r = m(/^\/demandes\/(\d+)\/convention-signee$/))) {
    exigerRole(u, 'SERVICE_STAGES');
    return json(await deposerConventionSignee(u, Number(r[1]), (fd?.get('fichier') as File) || null), 201);
  }
  throw introuvable(`Route inconnue : ${methode} ${chemin}`);
}

/** Remplace fetch('/api/...') dans la version de démonstration. */
export async function fetchDemo(url: string, init: { method?: string; headers?: Record<string, string>; body?: BodyInit } = {}): Promise<Response> {
  const adresse = new URL(url.replace(/^\/api/, ''), 'http://demo.local');
  const methode = (init.method || 'GET').toUpperCase();
  let corps: unknown = init.body;
  if (typeof corps === 'string') corps = JSON.parse(corps);
  try {
    const rep = await traiter(methode, adresse.pathname, adresse.searchParams, init.headers || {}, corps);
    sauver();
    return rep;
  } catch (e) {
    // Comme une transaction : en cas d'erreur, on recharge l'état enregistré.
    base = null;
    if (e instanceof ErreurHttp) return json({ statusCode: e.statut, message: e.message }, e.statut);
    console.error(e);
    return json({ statusCode: 500, message: 'Erreur interne de la démonstration.' }, 500);
  }
}
