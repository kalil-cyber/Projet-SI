import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DemandeStage, HistoriqueAction, Utilisateur } from '../entities';
import { StatutDemande } from '../entities/enums';

/** Trace chaque action sur une demande : qui, quoi, quand (US-11, FR-09). */
@Injectable()
export class HistoriqueService {
  constructor(@InjectRepository(HistoriqueAction) private readonly repo: Repository<HistoriqueAction>) {}

  /** utilisateur = null signifie que l'action a été faite par le système. */
  tracer(
    demande: DemandeStage,
    utilisateur: Utilisateur | null,
    action: string,
    ancienStatut: StatutDemande | null,
    nouveauStatut: StatutDemande | null,
  ) {
    return this.repo.save(this.repo.create({ demande, utilisateur, action, ancienStatut, nouveauStatut }));
  }

  pourDemande(demandeId: number) {
    return this.repo.find({ where: { demande: { id: demandeId } }, order: { horodatage: 'ASC', id: 'ASC' } });
  }

  /** Vue administrateur : dernières actions, toutes demandes confondues. */
  dernieres(limite = 200) {
    return this.repo.find({ relations: { demande: true }, order: { horodatage: 'DESC', id: 'DESC' }, take: limite });
  }
}
