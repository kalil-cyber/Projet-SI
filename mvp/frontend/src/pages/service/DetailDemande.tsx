import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { Message, StatutBadge } from '../../components/Commun';
import { dateFr, dateHeure, LIBELLES_PIECES, libelleAction } from '../../format';
import { DemandeDetail } from '../../types';

const semaines = (debut: string, fin: string) =>
  Math.floor((new Date(fin).getTime() - new Date(debut).getTime()) / (7 * 24 * 3600 * 1000));

/**
 * Examen d'une demande par le service des stages (maquette wf5) :
 * conformité (t4), décision valider / refuser (g2, US-07), convention (t6, t8 : US-08, US-10).
 */
export default function DetailDemande() {
  const { id } = useParams();
  const { profil } = useAuth();
  const [d, setD] = useState<DemandeDetail | null>(null);
  const [decision, setDecision] = useState<'VALIDER' | 'REFUSER'>('VALIDER');
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const fichierSigne = useRef<HTMLInputElement>(null);

  const charger = () => api.get<DemandeDetail>(`/demandes/${id}`).then(setD).catch((e) => setErreur(e.message));
  useEffect(() => { charger(); }, [id]);

  if (!d) return erreur ? <Message type="erreur">{erreur}</Message> : <p className="vide">Chargement…</p>;

  const etu = d.etudiant!;
  const duree = semaines(d.dateDebut, d.dateFin);
  const controles = [
    { ok: duree >= etu.filiere.dureeMinSemaines, texte: `Durée : ${duree} semaines (minimum ${etu.filiere.dureeMinSemaines})` },
    { ok: d.dateDebut >= d.campagne.dateDebut && d.dateFin <= d.campagne.dateFin, texte: 'Période comprise dans la campagne' },
    { ok: d.piecesManquantes.length === 0, texte: 'Dossier complet (3 pièces)' },
  ];
  const estService = profil?.role === 'SERVICE_STAGES';

  const action = async (fn: () => Promise<DemandeDetail>, message: string) => {
    setErreur(''); setSucces(''); setEnvoi(true);
    try {
      setD(await fn());
      setSucces(message);
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setEnvoi(false);
    }
  };

  const enregistrerDecision = () =>
    action(() => api.post<DemandeDetail>(`/demandes/${d.id}/decision`, { decision, motif }),
      decision === 'VALIDER' ? 'Demande validée : la convention a été générée et envoyée au tuteur.' : 'Demande refusée, l\'étudiant a été notifié.');

  const deposerSignee = (f?: File) => {
    if (!f) return;
    const donnees = new FormData();
    donnees.append('fichier', f);
    action(() => api.post<DemandeDetail>(`/demandes/${d.id}/convention-signee`, donnees), 'Convention signée archivée.');
  };

  const ouvrir = (url: string) => api.ouvrirFichier(url).catch((e) => setErreur(e.message));

  return (
    <>
      <p className="mini"><Link to="/service">← Retour à la liste</Link></p>
      <div className="ligne entre">
        <h1>Demande n° {d.id} – {etu.utilisateur.prenom} {etu.utilisateur.nom} ({etu.filiere.code}, {etu.anneeEtude}A)</h1>
        <StatutBadge statut={d.statut} />
      </div>
      <Message type="erreur">{erreur}</Message>
      <Message type="succes">{succes}</Message>

      <div className="grille-2">
        <div className="carte">
          <h2>Le stage</h2>
          <dl className="details">
            <dt>Mission</dt><dd><b>{d.intituleMission}</b><br /><span className="mini">{d.descriptionMission}</span></dd>
            <dt>Entreprise</dt><dd>{d.entreprise.raisonSociale}, {d.entreprise.ville}</dd>
            <dt>Tuteur</dt><dd>{d.entreprise.nomTuteur || '—'} · {d.entreprise.emailContact}</dd>
            <dt>Période</dt><dd>{dateFr(d.dateDebut)} – {dateFr(d.dateFin)}</dd>
            <dt>Soumise le</dt><dd>{dateHeure(d.dateSoumission)}</dd>
          </dl>
          <h2 style={{ marginTop: '1rem' }}>Pièces du dossier</h2>
          {d.pieces.map((p) => (
            <div className="piece" key={p.id}>
              <span className="nom">{LIBELLES_PIECES[p.typePiece]} <span className="mini">– {p.nomFichier}</span></span>
              <button type="button" className="secondaire petit" onClick={() => ouvrir(`/pieces/${p.id}/fichier`)}>Voir</button>
            </div>
          ))}
          {d.piecesManquantes.map((t) => (
            <div className="piece" key={t}><span className="nom">{LIBELLES_PIECES[t]}</span><span className="etat-manquant">✖ manquant</span></div>
          ))}
        </div>

        <div>
          <div className="carte">
            <h2>Conformité pédagogique</h2>
            {controles.map((c) => (
              <div key={c.texte} className={c.ok ? 'check-ok' : 'check-ko'}>{c.ok ? '✔' : '✖'} {c.texte}</div>
            ))}
          </div>

          <div className="carte">
            <h2>Décision</h2>
            {d.statut === 'SOUMISE' && estService ? (
              <>
                <div className="ligne" style={{ marginBottom: '.75rem' }}>
                  <label className="ligne" style={{ margin: 0 }}>
                    <input type="radio" style={{ width: 'auto' }} checked={decision === 'VALIDER'} onChange={() => setDecision('VALIDER')} /> Valider
                  </label>
                  <label className="ligne" style={{ margin: 0 }}>
                    <input type="radio" style={{ width: 'auto' }} checked={decision === 'REFUSER'} onChange={() => setDecision('REFUSER')} /> Refuser
                  </label>
                </div>
                <div className="champ">
                  <label htmlFor="motif">Motif (obligatoire en cas de refus)</label>
                  <textarea id="motif" value={motif} onChange={(e) => setMotif(e.target.value)} />
                </div>
                <button disabled={envoi} onClick={enregistrerDecision} style={{ width: '100%' }}>Enregistrer la décision</button>
              </>
            ) : d.dateDecision ? (
              <p>
                {d.statut === 'REFUSEE' ? 'Refusée' : 'Validée'} le {dateHeure(d.dateDecision)}
                {d.decideur ? ` par ${d.decideur.prenom} ${d.decideur.nom}` : ''}.
                {d.motifRefus && <><br />Motif : {d.motifRefus}</>}
              </p>
            ) : (
              <p className="vide">La décision sera possible quand le dossier sera complet et soumis.</p>
            )}
          </div>
        </div>
      </div>

      {d.convention && (
        <div className="carte">
          <h2>Convention de stage</h2>
          <p>
            <b>{d.convention.numero}</b> générée automatiquement le {dateHeure(d.convention.genereLe)}.<br />
            <span className="mini">
              {d.convention.signeeLe ? `Version signée archivée le ${dateHeure(d.convention.signeeLe)}.` : 'Version signée : non déposée.'}
            </span>
          </p>
          <div className="ligne">
            <button className="secondaire" onClick={() => ouvrir(`/demandes/${d.id}/convention`)}>Télécharger le PDF</button>
            {d.convention.signeeLe && (
              <button className="secondaire" onClick={() => ouvrir(`/demandes/${d.id}/convention?signee=1`)}>Voir la version signée</button>
            )}
            {d.statut === 'VALIDEE' && estService && (
              <>
                <button disabled={envoi} onClick={() => fichierSigne.current?.click()}>Déposer la convention signée</button>
                <input ref={fichierSigne} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => deposerSignee(e.target.files?.[0])} />
              </>
            )}
          </div>
        </div>
      )}

      <div className="grille-2">
        <div className="carte">
          <h2>Historique</h2>
          <ul className="historique">
            {d.historique.map((h) => (
              <li key={h.id}>
                <span className="quand">{dateHeure(h.horodatage)}</span>
                <span>{libelleAction(h.action)}</span>
                <span className="qui">{h.utilisateur ? `${h.utilisateur.prenom} ${h.utilisateur.nom}` : 'Système'}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="carte">
          <h2>E-mails envoyés</h2>
          {d.notifications.length === 0 && <p className="vide">Aucun e-mail.</p>}
          <ul className="historique">
            {d.notifications.map((n) => (
              <li key={n.id}><span className="quand">{dateHeure(n.envoyeeLe)}</span><span>{n.destinataireEmail}</span><span className="qui">{n.type}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
