import { FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import { Message } from '../../components/Commun';
import { LIBELLES_PIECES, PIECES_REQUISES } from '../../format';
import { Campagne, DemandeDetail, Entreprise, TypePiece } from '../../types';

const NOUVELLE = 'nouvelle';
const TAILLE_MAX = 5 * 1024 * 1024;

/**
 * Saisie d'une demande et dépôt des pièces (maquette wf2, US-02 à US-04, tâches t1 et t3 du BPMN).
 * Les fichiers choisis sont envoyés au moment d'enregistrer ou de soumettre.
 */
export default function FormDemande() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [demandeId, setDemandeId] = useState<number | null>(id ? Number(id) : null);
  const [campagnes, setCampagnes] = useState<Campagne[]>([]);
  const [entreprises, setEntreprises] = useState<Entreprise[]>([]);
  const [form, setForm] = useState({
    campagneId: '', entrepriseId: '', intituleMission: '', descriptionMission: '', dateDebut: '', dateFin: '',
    raisonSociale: '', ville: '', emailContact: '', nomTuteur: '',
  });
  const [deposees, setDeposees] = useState<Partial<Record<TypePiece, string>>>({});
  const [choisies, setChoisies] = useState<Partial<Record<TypePiece, File>>>({});
  const [erreur, setErreur] = useState('');
  const [info, setInfo] = useState<string>((location.state as { info?: string } | null)?.info ?? '');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    api.get<{ campagnes: Campagne[]; entreprises: Entreprise[] }>('/referentiel').then((r) => {
      setCampagnes(r.campagnes);
      setEntreprises(r.entreprises);
      if (!id && r.campagnes.length === 1) setForm((f) => ({ ...f, campagneId: String(r.campagnes[0].id) }));
    }).catch((e) => setErreur(e.message));
    if (id) {
      api.get<DemandeDetail>(`/demandes/${id}`).then((d) => {
        setForm((f) => ({
          ...f, campagneId: String(d.campagne.id), entrepriseId: String(d.entreprise.id),
          intituleMission: d.intituleMission, descriptionMission: d.descriptionMission,
          dateDebut: d.dateDebut, dateFin: d.dateFin,
        }));
        setDeposees(Object.fromEntries(d.pieces.map((p) => [p.typePiece, p.nomFichier])));
        if (d.statut === 'INCOMPLETE') {
          setInfo(`Dossier incomplet : ajoutez ${d.piecesManquantes.map((t) => LIBELLES_PIECES[t].toLowerCase()).join(', ')} puis soumettez à nouveau.`);
        }
      }).catch((e) => setErreur(e.message));
    }
  }, [id]);

  const maj = (champ: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [champ]: e.target.value });

  const choisirFichier = (type: TypePiece, f?: File) => {
    setErreur('');
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.pdf')) return setErreur('Seuls les fichiers PDF sont acceptés.');
    if (f.size > TAILLE_MAX) return setErreur('Fichier trop volumineux : 5 Mo maximum.');
    setChoisies({ ...choisies, [type]: f });
  };

  /** Enregistre les informations, envoie les fichiers choisis, puis soumet si demandé. */
  const enregistrer = async (soumettre: boolean) => {
    setErreur('');
    setEnvoi(true);
    try {
      const corps = {
        campagneId: Number(form.campagneId) || undefined,
        entrepriseId: form.entrepriseId && form.entrepriseId !== NOUVELLE ? Number(form.entrepriseId) : null,
        nouvelleEntreprise: form.entrepriseId === NOUVELLE
          ? { raisonSociale: form.raisonSociale, ville: form.ville, emailContact: form.emailContact, nomTuteur: form.nomTuteur }
          : null,
        intituleMission: form.intituleMission, descriptionMission: form.descriptionMission,
        dateDebut: form.dateDebut, dateFin: form.dateFin,
      };
      let idCourant = demandeId;
      if (idCourant) await api.put(`/demandes/${idCourant}`, corps);
      else {
        idCourant = (await api.post<{ id: number }>('/demandes', corps)).id;
        setDemandeId(idCourant);
      }
      for (const [type, fichier] of Object.entries(choisies)) {
        const donnees = new FormData();
        donnees.append('typePiece', type);
        donnees.append('fichier', fichier as File);
        await api.post(`/demandes/${idCourant}/pieces`, donnees);
        setDeposees((d) => ({ ...d, [type]: (fichier as File).name }));
      }
      setChoisies({});
      if (soumettre) {
        await api.post(`/demandes/${idCourant}/soumettre`);
        navigate(`/etudiant/demandes/${idCourant}`);
      } else {
        const message = 'Brouillon enregistré. Vous pourrez le compléter et le soumettre plus tard.';
        setInfo(message);
        navigate(`/etudiant/demandes/${idCourant}/modifier`, { replace: true, state: { info: message } });
      }
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setEnvoi(false);
    }
  };

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    enregistrer(true);
  };

  return (
    <form onSubmit={soumettre} noValidate>
      <h1>{demandeId ? `Demande n° ${demandeId}` : 'Nouvelle demande de stage'}</h1>
      <Message type="erreur">{erreur}</Message>
      <Message type="alerte">{info}</Message>

      <div className="carte">
        <h2>Le stage</h2>
        <div className="grille-2">
          <div className="champ">
            <label htmlFor="campagne">Campagne</label>
            <select id="campagne" value={form.campagneId} onChange={maj('campagneId')}>
              <option value="">— Choisir —</option>
              {campagnes.map((c) => <option key={c.id} value={c.id}>{c.libelle}</option>)}
            </select>
          </div>
          <div className="champ">
            <label htmlFor="entreprise">Entreprise d'accueil</label>
            <select id="entreprise" value={form.entrepriseId} onChange={maj('entrepriseId')}>
              <option value="">— Choisir —</option>
              {entreprises.map((e) => <option key={e.id} value={e.id}>{e.raisonSociale} ({e.ville})</option>)}
              <option value={NOUVELLE}>Autre entreprise…</option>
            </select>
          </div>
        </div>
        {form.entrepriseId === NOUVELLE && (
          <div className="grille-2">
            <div className="champ"><label>Raison sociale</label><input value={form.raisonSociale} onChange={maj('raisonSociale')} /></div>
            <div className="champ"><label>Ville</label><input value={form.ville} onChange={maj('ville')} /></div>
            <div className="champ"><label>Nom du tuteur</label><input value={form.nomTuteur} onChange={maj('nomTuteur')} /></div>
            <div className="champ"><label>E-mail du tuteur</label><input type="email" value={form.emailContact} onChange={maj('emailContact')} /></div>
          </div>
        )}
        <div className="grille-3">
          <div className="champ"><label htmlFor="intitule">Intitulé de la mission</label><input id="intitule" value={form.intituleMission} onChange={maj('intituleMission')} /></div>
          <div className="champ"><label htmlFor="debut">Date de début</label><input id="debut" type="date" value={form.dateDebut} onChange={maj('dateDebut')} /></div>
          <div className="champ"><label htmlFor="fin">Date de fin</label><input id="fin" type="date" value={form.dateFin} onChange={maj('dateFin')} /></div>
        </div>
        <div className="champ">
          <label htmlFor="description">Description de la mission</label>
          <textarea id="description" value={form.descriptionMission} onChange={maj('descriptionMission')} />
        </div>
      </div>

      <div className="carte">
        <h2>Pièces justificatives <span className="mini">(PDF, 5 Mo maximum)</span></h2>
        {PIECES_REQUISES.map((type) => {
          const choisi = choisies[type];
          const depose = deposees[type];
          return (
            <div className="piece" key={type}>
              <span className="nom">{LIBELLES_PIECES[type]}</span>
              {choisi ? <span className="mini">{choisi.name} (à envoyer)</span>
                : depose ? <span className="etat-ok">✔ déposé</span>
                  : <span className="etat-manquant">✖ manquant</span>}
              <input type="file" accept="application/pdf,.pdf" aria-label={`Déposer ${LIBELLES_PIECES[type]}`}
                onChange={(e) => choisirFichier(type, e.target.files?.[0])} />
            </div>
          );
        })}
        <p className="mini">Les 3 pièces sont obligatoires : un dossier soumis sans elles sera marqué « incomplet ».</p>
      </div>

      <div className="ligne droite">
        <button type="button" className="secondaire" disabled={envoi} onClick={() => enregistrer(false)}>Enregistrer le brouillon</button>
        <button type="submit" disabled={envoi}>{envoi ? 'Envoi…' : 'Soumettre la demande'}</button>
      </div>
    </form>
  );
}
