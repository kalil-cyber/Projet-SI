import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HistoriqueService } from '../common/historique.service';
import { NotificationService } from '../common/notification.service';
import { StockageService } from '../common/stockage.service';
import {
  Campagne, Convention, DemandeStage, Entreprise, Etudiant, PieceJointe, Utilisateur,
} from '../entities';
import { PIECES_REQUISES, StatutDemande, TYPES_PIECE, TypePiece } from '../entities/enums';
import { ConventionPdfService } from './convention-pdf.service';

/** Données envoyées par le formulaire « Nouvelle demande » (maquette wf2). */
export interface DonneesDemande {
  campagneId?: number;
  entrepriseId?: number | null;
  nouvelleEntreprise?: { raisonSociale?: string; ville?: string; emailContact?: string; nomTuteur?: string } | null;
  intituleMission?: string;
  descriptionMission?: string;
  dateDebut?: string;
  dateFin?: string;
}

/** Fichier reçu (depuis le formulaire ou depuis le script de données de test). */
export interface FichierRecu {
  originalname: string;
  mimetype?: string;
  size: number;
  buffer: Buffer;
}

// Statuts dans lesquels l'étudiant peut encore modifier son dossier.
const STATUTS_MODIFIABLES: StatutDemande[] = ['BROUILLON', 'INCOMPLETE'];

const LIBELLES_PIECES: Record<TypePiece, string> = {
  CV: 'CV', LETTRE_ACCEPTATION: "lettre d'acceptation", ASSURANCE: "attestation d'assurance", AUTRE: 'autre pièce',
};

/**
 * Règles métier des demandes de stage, dans l'ordre du processus BPMN TO-BE :
 * t1 saisie → t2/g1 contrôle de complétude → t3 complément → t4/g2 décision
 * → t6 génération de la convention → t8 archivage de la convention signée.
 */
@Injectable()
export class DemandesService {
  constructor(
    @InjectRepository(DemandeStage) private readonly demandes: Repository<DemandeStage>,
    @InjectRepository(Etudiant) private readonly etudiants: Repository<Etudiant>,
    @InjectRepository(Campagne) private readonly campagnes: Repository<Campagne>,
    @InjectRepository(Entreprise) private readonly entreprises: Repository<Entreprise>,
    @InjectRepository(PieceJointe) private readonly pieces: Repository<PieceJointe>,
    @InjectRepository(Convention) private readonly conventions: Repository<Convention>,
    private readonly historique: HistoriqueService,
    private readonly notifications: NotificationService,
    private readonly stockage: StockageService,
    private readonly pdf: ConventionPdfService,
  ) {}

  // ---------------------------------------------------------------- lecture

  /** Données utiles au formulaire : campagnes de la filière de l'étudiant et entreprises connues. */
  async referentiel(utilisateur: Utilisateur) {
    const etudiant = await this.etudiantDe(utilisateur);
    const campagnes = await this.campagnes.find({ where: { filiere: { id: etudiant.filiere.id } }, order: { dateDebut: 'ASC' } });
    const entreprises = await this.entreprises.find({ order: { raisonSociale: 'ASC' } });
    return { campagnes, entreprises };
  }

  /** Options des filtres de la liste du service : campagnes et filières. */
  async filtres() {
    const campagnes = await this.campagnes.find({ order: { id: 'ASC' } });
    const filieres = [...new Map(campagnes.map((c) => [c.filiere.id, c.filiere])).values()];
    return { campagnes, filieres };
  }

  /** Les demandes de l'étudiant connecté (il ne voit que les siennes). */
  async mesDemandes(utilisateur: Utilisateur) {
    const etudiant = await this.etudiantDe(utilisateur);
    return this.demandes.find({
      where: { etudiant: { id: etudiant.id } },
      relations: { entreprise: true, campagne: true },
      order: { id: 'DESC' },
    });
  }

  /** Détail complet d'une demande, avec contrôle d'accès (US-05). */
  async detail(utilisateur: Utilisateur, id: number) {
    const demande = await this.demandes.findOne({
      where: { id },
      relations: { etudiant: true, entreprise: true, campagne: true, decideur: true, pieces: true, convention: true },
    });
    if (!demande) throw new NotFoundException('Demande introuvable.');
    await this.verifierAcces(utilisateur, demande);
    const [historique, notifications] = await Promise.all([
      this.historique.pourDemande(id),
      this.notifications.pourDemande(id),
    ]);
    const presentes = new Set(demande.pieces.map((p) => p.typePiece));
    return {
      ...demande,
      piecesManquantes: PIECES_REQUISES.filter((t) => !presentes.has(t)),
      historique,
      notifications: utilisateur.role === 'ETUDIANT' ? [] : notifications,
    };
  }

  /** Liste filtrable pour le service des stages, avec compteurs par statut (US-06). */
  async liste(filtres: { statut?: string; filiereId?: string; campagneId?: string; q?: string }) {
    const qb = this.demandes
      .createQueryBuilder('d')
      .leftJoinAndSelect('d.etudiant', 'e')
      .leftJoinAndSelect('e.utilisateur', 'u')
      .leftJoinAndSelect('e.filiere', 'f')
      .leftJoinAndSelect('d.entreprise', 'ent')
      .leftJoinAndSelect('d.campagne', 'c')
      // Les brouillons restent privés : le service ne voit que les demandes soumises.
      .where('d.statut <> :brouillon', { brouillon: 'BROUILLON' });
    if (filtres.statut) qb.andWhere('d.statut = :statut', { statut: filtres.statut });
    if (filtres.filiereId) qb.andWhere('f.id = :filiereId', { filiereId: Number(filtres.filiereId) });
    if (filtres.campagneId) qb.andWhere('c.id = :campagneId', { campagneId: Number(filtres.campagneId) });
    if (filtres.q) {
      qb.andWhere('(LOWER(u.nom) LIKE :q OR LOWER(u.prenom) LIKE :q)', { q: `%${filtres.q.toLowerCase()}%` });
    }
    const demandes = await qb.orderBy('d.dateSoumission', 'DESC').addOrderBy('d.id', 'DESC').getMany();

    const lignes = await this.demandes
      .createQueryBuilder('d')
      .select('d.statut', 'statut')
      .addSelect('COUNT(*)', 'total')
      .where('d.statut <> :brouillon', { brouillon: 'BROUILLON' })
      .groupBy('d.statut')
      .getRawMany<{ statut: string; total: number }>();
    const compteurs: Record<string, number> = {};
    lignes.forEach((l) => (compteurs[l.statut] = Number(l.total)));
    return { demandes, compteurs };
  }

  // ------------------------------------------------- étudiant : t1, t2, t3

  /** t1 – Saisir la demande (créée en brouillon). */
  async creer(utilisateur: Utilisateur, donnees: DonneesDemande) {
    const etudiant = await this.etudiantDe(utilisateur);
    const demande = this.demandes.create({ etudiant, statut: 'BROUILLON' });
    await this.appliquer(demande, donnees, etudiant);
    const enregistree = await this.demandes.save(demande);
    await this.historique.tracer(enregistree, utilisateur, 'CREER', null, 'BROUILLON');
    return enregistree;
  }

  /** Modifier une demande encore en brouillon ou incomplète. */
  async modifier(utilisateur: Utilisateur, id: number, donnees: DonneesDemande) {
    const demande = await this.demandeModifiable(utilisateur, id);
    await this.appliquer(demande, donnees, demande.etudiant);
    return this.demandes.save(demande);
  }

  /** Joindre une pièce (PDF, 5 Mo max.). Une nouvelle pièce du même type remplace l'ancienne. */
  async ajouterPiece(utilisateur: Utilisateur, id: number, typePiece: string, fichier?: FichierRecu) {
    const demande = await this.demandeModifiable(utilisateur, id);
    if (!TYPES_PIECE.includes(typePiece as TypePiece)) throw new BadRequestException('Type de pièce inconnu.');
    if (!fichier) throw new BadRequestException('Aucun fichier reçu.');
    const estPdf = fichier.originalname.toLowerCase().endsWith('.pdf') && fichier.buffer.subarray(0, 4).toString() === '%PDF';
    if (!estPdf) throw new BadRequestException('Seuls les fichiers PDF sont acceptés.');

    const ancienne = await this.pieces.findOneBy({ demande: { id }, typePiece: typePiece as TypePiece });
    if (ancienne) await this.pieces.remove(ancienne);
    const chemin = this.stockage.enregistrer(`demande-${id}`, fichier.originalname, fichier.buffer);
    const piece = await this.pieces.save(
      this.pieces.create({
        demande, typePiece: typePiece as TypePiece, nomFichier: fichier.originalname,
        cheminStockage: chemin, tailleOctets: fichier.size,
      }),
    );
    await this.historique.tracer(demande, utilisateur, `DEPOSER_PIECE_${typePiece}`, demande.statut, demande.statut);
    return piece;
  }

  /**
   * t2 / g1 – Soumettre puis vérifier automatiquement la complétude (US-03, US-04).
   * Complet → SOUMISE ; sinon → INCOMPLETE avec la liste des pièces manquantes.
   */
  async soumettre(utilisateur: Utilisateur, id: number) {
    const demande = await this.demandeModifiable(utilisateur, id);
    const ancien = demande.statut;
    await this.historique.tracer(demande, utilisateur, 'SOUMETTRE', ancien, ancien);

    const presentes = new Set((await this.pieces.findBy({ demande: { id } })).map((p) => p.typePiece));
    const manquantes = PIECES_REQUISES.filter((t) => !presentes.has(t));
    demande.statut = manquantes.length ? 'INCOMPLETE' : 'SOUMISE';
    demande.dateSoumission = new Date();
    await this.demandes.save(demande);
    // Action du système (utilisateur = null), comme dans le couloir « Système d'information » du BPMN.
    await this.historique.tracer(demande, null, 'VERIFIER_COMPLETUDE', ancien, demande.statut);

    const etu = demande.etudiant.utilisateur;
    const message = manquantes.length
      ? `Dossier n° ${id} incomplet. Pièces manquantes : ${manquantes.map((m) => LIBELLES_PIECES[m]).join(', ')}.`
      : `Votre demande n° ${id} a bien été soumise au service des stages.`;
    await this.notifications.envoyer(demande, etu.email, 'CHANGEMENT_STATUT', message);
    return { statut: demande.statut, piecesManquantes: manquantes };
  }

  // ---------------------------------------------- service : t4, g2, t6, t8

  /** t4 / g2 – Décision du service des stages (US-07). Un refus exige un motif. */
  async decider(agent: Utilisateur, id: number, decision: string, motif?: string) {
    const demande = await this.chargerComplete(id);
    if (demande.statut !== 'SOUMISE') {
      throw new BadRequestException('Seule une demande au statut SOUMISE peut faire l\'objet d\'une décision.');
    }
    const ancien = demande.statut;
    const etu = demande.etudiant.utilisateur;

    if (decision === 'REFUSER') {
      const texte = (motif || '').trim();
      if (!texte) throw new BadRequestException('Le motif est obligatoire pour refuser une demande.');
      Object.assign(demande, { statut: 'REFUSEE', motifRefus: texte, decideur: agent, dateDecision: new Date() });
      await this.demandes.save(demande);
      await this.historique.tracer(demande, agent, 'REFUSER', ancien, 'REFUSEE');
      await this.notifications.envoyer(demande, etu.email, 'CHANGEMENT_STATUT', `Demande n° ${id} refusée. Motif : ${texte}`);
      return this.detail(agent, id);
    }

    if (decision !== 'VALIDER') throw new BadRequestException('Décision inconnue (VALIDER ou REFUSER).');
    Object.assign(demande, { statut: 'VALIDEE', motifRefus: null, decideur: agent, dateDecision: new Date() });
    await this.demandes.save(demande);
    await this.historique.tracer(demande, agent, 'VALIDER', ancien, 'VALIDEE');
    await this.genererConvention(demande);
    return this.detail(agent, id);
  }

  /** t6 – Générer la convention pré-remplie et notifier l'étudiant et l'entreprise (US-08, US-09). */
  private async genererConvention(demande: DemandeStage) {
    if (await this.conventions.findOneBy({ demande: { id: demande.id } })) return; // une seule convention par demande
    const annee = demande.dateDebut.slice(0, 4);
    const numero = `CONV-${annee}-${String(demande.id).padStart(4, '0')}`;
    const contenu = await this.pdf.generer(demande, numero);
    const chemin = this.stockage.enregistrer('conventions', `${numero}.pdf`, contenu);
    await this.conventions.save(this.conventions.create({ demande, numero, fichierGenere: chemin }));
    await this.historique.tracer(demande, null, 'GENERER_CONVENTION', demande.statut, demande.statut);

    const etu = demande.etudiant.utilisateur;
    await this.notifications.envoyer(demande, etu.email, 'CHANGEMENT_STATUT',
      `Votre demande n° ${demande.id} est validée. La convention ${numero} est disponible.`);
    await this.notifications.envoyer(demande, demande.entreprise.emailContact, 'CONVENTION_A_SIGNER',
      `Convention ${numero} à signer pour le stage de ${etu.prenom} ${etu.nom}.`);
  }

  /** t8 – Déposer la convention signée et l'archiver (US-10). */
  async deposerConventionSignee(agent: Utilisateur, id: number, fichier?: FichierRecu) {
    const demande = await this.chargerComplete(id);
    if (demande.statut !== 'VALIDEE' || !demande.convention) {
      throw new BadRequestException('La convention signée ne peut être déposée que pour une demande validée.');
    }
    if (!fichier || !fichier.buffer.subarray(0, 4).toString().startsWith('%PDF')) {
      throw new BadRequestException('Merci de déposer le scan de la convention signée au format PDF.');
    }
    const convention = demande.convention;
    convention.fichierSigne = this.stockage.enregistrer('conventions', fichier.originalname, fichier.buffer);
    convention.signeeLe = new Date();
    await this.conventions.save(convention);
    demande.statut = 'CONVENTION_SIGNEE';
    await this.demandes.save(demande);
    await this.historique.tracer(demande, agent, 'ARCHIVER_CONVENTION_SIGNEE', 'VALIDEE', 'CONVENTION_SIGNEE');
    await this.notifications.envoyer(demande, demande.etudiant.utilisateur.email, 'CHANGEMENT_STATUT',
      `La convention ${convention.numero} signée est archivée.`);
    return this.detail(agent, id);
  }

  // ------------------------------------------------------------ fichiers

  async cheminPiece(utilisateur: Utilisateur, pieceId: number) {
    const piece = await this.pieces.findOne({ where: { id: pieceId }, relations: { demande: { etudiant: true } } });
    if (!piece) throw new NotFoundException('Pièce introuvable.');
    await this.verifierAcces(utilisateur, piece.demande);
    return { chemin: this.stockage.cheminAbsolu(piece.cheminStockage), nom: piece.nomFichier };
  }

  async cheminConvention(utilisateur: Utilisateur, demandeId: number, signee: boolean) {
    const demande = await this.chargerComplete(demandeId);
    await this.verifierAcces(utilisateur, demande);
    const conv = demande.convention;
    const relatif = conv && (signee ? conv.fichierSigne : conv.fichierGenere);
    if (!conv || !relatif) throw new NotFoundException('Convention non disponible.');
    return { chemin: this.stockage.cheminAbsolu(relatif), nom: `${conv.numero}${signee ? '-signee' : ''}.pdf` };
  }

  // ------------------------------------------------------------ outils

  private async etudiantDe(utilisateur: Utilisateur) {
    const etudiant = await this.etudiants.findOneBy({ utilisateur: { id: utilisateur.id } });
    if (!etudiant) throw new ForbiddenException('Profil étudiant introuvable.');
    return etudiant;
  }

  private async chargerComplete(id: number) {
    const demande = await this.demandes.findOne({
      where: { id },
      relations: { etudiant: true, entreprise: true, campagne: true, convention: true },
    });
    if (!demande) throw new NotFoundException('Demande introuvable.');
    return demande;
  }

  /** L'étudiant n'accède qu'à ses demandes ; le service et l'administrateur à toutes. */
  private async verifierAcces(utilisateur: Utilisateur, demande: DemandeStage) {
    if (utilisateur.role === 'SERVICE_STAGES' || utilisateur.role === 'ADMIN') return;
    if (utilisateur.role === 'ETUDIANT' && demande.etudiant?.utilisateur?.id === utilisateur.id) return;
    throw new ForbiddenException("Vous n'avez pas accès à cette demande.");
  }

  private async demandeModifiable(utilisateur: Utilisateur, id: number) {
    const demande = await this.chargerComplete(id);
    if (demande.etudiant.utilisateur.id !== utilisateur.id) throw new ForbiddenException("Cette demande n'est pas la vôtre.");
    if (!STATUTS_MODIFIABLES.includes(demande.statut)) {
      throw new BadRequestException('Cette demande a déjà été soumise et ne peut plus être modifiée.');
    }
    return demande;
  }

  /** Contrôle et recopie les champs du formulaire (critères d'acceptation US-02). */
  private async appliquer(demande: DemandeStage, d: DonneesDemande, etudiant: Etudiant) {
    const erreurs: string[] = [];
    const campagne = d.campagneId ? await this.campagnes.findOneBy({ id: Number(d.campagneId) }) : null;
    if (!campagne) erreurs.push('choisissez une campagne');
    else if (campagne.filiere.id !== etudiant.filiere.id) erreurs.push("cette campagne ne concerne pas votre filière");

    let entreprise: Entreprise | null = null;
    if (d.entrepriseId) {
      entreprise = await this.entreprises.findOneBy({ id: Number(d.entrepriseId) });
      if (!entreprise) erreurs.push('entreprise introuvable');
    } else {
      const n = d.nouvelleEntreprise || {};
      if (!n.raisonSociale?.trim() || !n.ville?.trim() || !n.emailContact?.trim()) {
        erreurs.push("indiquez l'entreprise (raison sociale, ville et e-mail du tuteur)");
      } else if (!/^\S+@\S+\.\S+$/.test(n.emailContact.trim())) {
        erreurs.push("l'e-mail du tuteur n'est pas valide");
      } else {
        entreprise = this.entreprises.create({
          raisonSociale: n.raisonSociale.trim(), ville: n.ville.trim(),
          emailContact: n.emailContact.trim().toLowerCase(), nomTuteur: n.nomTuteur?.trim() || null,
        });
      }
    }
    if (!d.intituleMission?.trim()) erreurs.push("l'intitulé de la mission est obligatoire");
    if (!d.descriptionMission?.trim()) erreurs.push('la description de la mission est obligatoire');
    const dateOk = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
    if (!dateOk(d.dateDebut) || !dateOk(d.dateFin)) erreurs.push('indiquez les dates de début et de fin');
    else if (d.dateFin! <= d.dateDebut!) erreurs.push('la date de fin doit être après la date de début');

    if (erreurs.length) throw new BadRequestException(`Formulaire incomplet : ${erreurs.join(' ; ')}.`);
    if (entreprise && !entreprise.id) entreprise = await this.entreprises.save(entreprise);

    Object.assign(demande, {
      campagne, entreprise,
      intituleMission: d.intituleMission!.trim(),
      descriptionMission: d.descriptionMission!.trim(),
      dateDebut: d.dateDebut, dateFin: d.dateFin,
    });
  }
}
