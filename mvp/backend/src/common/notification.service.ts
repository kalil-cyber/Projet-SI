import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DemandeStage, Notification } from '../entities';

/**
 * Notifications par e-mail (US-09, FR-06).
 * Dans le MVP, l'envoi est simulé : le message est écrit dans la console du serveur
 * et enregistré dans la table notification. Brancher un serveur SMTP (Nodemailer)
 * ne demandera de modifier que la méthode envoyer().
 */
@Injectable()
export class NotificationService {
  private readonly logger = new Logger('E-mail');

  constructor(@InjectRepository(Notification) private readonly repo: Repository<Notification>) {}

  async envoyer(demande: DemandeStage, destinataire: string, type: string, message: string) {
    this.logger.log(`[envoi simulé] À : ${destinataire} | ${type} | ${message}`);
    return this.repo.save(
      this.repo.create({ demande, destinataireEmail: destinataire, type, statutEnvoi: 'ENVOYEE', envoyeeLe: new Date() }),
    );
  }

  pourDemande(demandeId: number) {
    return this.repo.find({ where: { demande: { id: demandeId } }, order: { id: 'ASC' } });
  }
}
