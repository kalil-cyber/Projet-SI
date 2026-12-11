import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Utilisateur } from '../entities';
import { Role } from '../entities/enums';
import { CLE_PUBLIC, CLE_ROLES } from './auth.decorators';

/**
 * Garde appliquée à toutes les routes :
 * 1) vérifie le jeton JWT envoyé dans l'en-tête Authorization ;
 * 2) vérifie que le rôle de l'utilisateur est autorisé pour la route.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    @InjectRepository(Utilisateur) private readonly utilisateurs: Repository<Utilisateur>,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const cibles = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(CLE_PUBLIC, cibles)) return true;

    const requete = ctx.switchToHttp().getRequest();
    const entete: string = requete.headers.authorization || '';
    const jeton = entete.startsWith('Bearer ') ? entete.slice(7) : null;
    if (!jeton) throw new UnauthorizedException('Veuillez vous connecter.');

    let charge: { sub: number };
    try {
      charge = await this.jwt.verifyAsync(jeton);
    } catch {
      throw new UnauthorizedException('Session expirée, veuillez vous reconnecter.');
    }
    const utilisateur = await this.utilisateurs.findOneBy({ id: charge.sub, actif: true });
    if (!utilisateur) throw new UnauthorizedException('Compte introuvable ou désactivé.');
    requete.utilisateur = utilisateur;

    const roles = this.reflector.getAllAndOverride<Role[]>(CLE_ROLES, cibles);
    if (roles && !roles.includes(utilisateur.role)) {
      throw new ForbiddenException("Vous n'avez pas accès à cette fonctionnalité.");
    }
    return true;
  }
}
