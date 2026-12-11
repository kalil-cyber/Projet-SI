import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Role } from '../entities/enums';

export const CLE_PUBLIC = 'public';
export const CLE_ROLES = 'roles';

/** Route accessible sans être connecté (ex. connexion). */
export const Public = () => SetMetadata(CLE_PUBLIC, true);

/** Restreint une route à certains rôles (contrôle d'accès, FR-01). */
export const Roles = (...roles: Role[]) => SetMetadata(CLE_ROLES, roles);

/** Injecte l'utilisateur connecté dans un paramètre de méthode. */
export const UtilisateurCourant = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest().utilisateur;
});
