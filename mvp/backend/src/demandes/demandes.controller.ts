import {
  Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, Res, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { Roles, UtilisateurCourant } from '../auth/auth.decorators';
import { TAILLE_MAX_PIECE } from '../common/config';
import { HistoriqueService } from '../common/historique.service';
import { Utilisateur } from '../entities';
import { DemandesService, DonneesDemande, FichierRecu } from './demandes.service';

// Le fichier reste en mémoire puis le service l'enregistre (limite : 5 Mo).
const televersement = FileInterceptor('fichier', { limits: { fileSize: TAILLE_MAX_PIECE } });

/** Points d'entrée REST des demandes de stage. Chaque route indique le rôle autorisé. */
@Controller()
export class DemandesController {
  constructor(
    private readonly service: DemandesService,
    private readonly historique: HistoriqueService,
  ) {}

  // ------------------------------------------------------------ étudiant
  @Get('referentiel') @Roles('ETUDIANT')
  referentiel(@UtilisateurCourant() u: Utilisateur) {
    return this.service.referentiel(u);
  }

  @Get('mes-demandes') @Roles('ETUDIANT')
  mesDemandes(@UtilisateurCourant() u: Utilisateur) {
    return this.service.mesDemandes(u);
  }

  @Post('demandes') @Roles('ETUDIANT')
  creer(@UtilisateurCourant() u: Utilisateur, @Body() corps: DonneesDemande) {
    return this.service.creer(u, corps);
  }

  @Put('demandes/:id') @Roles('ETUDIANT')
  modifier(@UtilisateurCourant() u: Utilisateur, @Param('id', ParseIntPipe) id: number, @Body() corps: DonneesDemande) {
    return this.service.modifier(u, id, corps);
  }

  @Post('demandes/:id/pieces') @Roles('ETUDIANT') @UseInterceptors(televersement)
  ajouterPiece(
    @UtilisateurCourant() u: Utilisateur,
    @Param('id', ParseIntPipe) id: number,
    @Body('typePiece') typePiece: string,
    @UploadedFile() fichier: FichierRecu,
  ) {
    return this.service.ajouterPiece(u, id, typePiece, fichier);
  }

  @Post('demandes/:id/soumettre') @Roles('ETUDIANT')
  soumettre(@UtilisateurCourant() u: Utilisateur, @Param('id', ParseIntPipe) id: number) {
    return this.service.soumettre(u, id);
  }

  // --------------------------------------------- service des stages
  @Get('demandes') @Roles('SERVICE_STAGES', 'ADMIN')
  liste(@Query() filtres: { statut?: string; filiereId?: string; campagneId?: string; q?: string }) {
    return this.service.liste(filtres);
  }

  @Get('filtres') @Roles('SERVICE_STAGES', 'ADMIN')
  filtres() {
    return this.service.filtres();
  }

  @Post('demandes/:id/decision') @Roles('SERVICE_STAGES')
  decider(
    @UtilisateurCourant() u: Utilisateur,
    @Param('id', ParseIntPipe) id: number,
    @Body() corps: { decision?: string; motif?: string },
  ) {
    return this.service.decider(u, id, corps.decision || '', corps.motif);
  }

  @Post('demandes/:id/convention-signee') @Roles('SERVICE_STAGES') @UseInterceptors(televersement)
  conventionSignee(
    @UtilisateurCourant() u: Utilisateur,
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() fichier: FichierRecu,
  ) {
    return this.service.deposerConventionSignee(u, id, fichier);
  }

  // ------------------------------------------------- tous les rôles
  @Get('demandes/:id')
  detail(@UtilisateurCourant() u: Utilisateur, @Param('id', ParseIntPipe) id: number) {
    return this.service.detail(u, id);
  }

  @Get('pieces/:id/fichier')
  async piece(@UtilisateurCourant() u: Utilisateur, @Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const { chemin, nom } = await this.service.cheminPiece(u, id);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(nom)}"`);
    res.sendFile(chemin);
  }

  @Get('demandes/:id/convention')
  async convention(
    @UtilisateurCourant() u: Utilisateur,
    @Param('id', ParseIntPipe) id: number,
    @Query('signee') signee: string,
    @Res() res: Response,
  ) {
    const { chemin, nom } = await this.service.cheminConvention(u, id, signee === '1');
    res.setHeader('Content-Disposition', `inline; filename="${nom}"`);
    res.sendFile(chemin);
  }

  // ------------------------------------------------- administrateur
  @Get('historique') @Roles('ADMIN')
  historiqueGlobal() {
    return this.historique.dernieres();
  }
}
