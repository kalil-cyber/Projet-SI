import { Body, Controller, Get, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Etudiant, Utilisateur } from '../entities';
import { Public, UtilisateurCourant } from './auth.decorators';

/** Connexion par e-mail et mot de passe (US-01). */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(Utilisateur) private readonly utilisateurs: Repository<Utilisateur>,
    @InjectRepository(Etudiant) private readonly etudiants: Repository<Etudiant>,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body() corps: { email?: string; motDePasse?: string }) {
    const email = (corps.email || '').trim().toLowerCase();
    const utilisateur = await this.utilisateurs
      .createQueryBuilder('u')
      .addSelect('u.motDePasseHash')
      .where('u.email = :email AND u.actif = :actif', { email, actif: true })
      .getOne();
    // Message volontairement neutre : on ne révèle pas si l'e-mail existe.
    const ok = utilisateur && (await bcrypt.compare(corps.motDePasse || '', utilisateur.motDePasseHash));
    if (!utilisateur || !ok) throw new UnauthorizedException('E-mail ou mot de passe incorrect.');

    const jeton = await this.jwt.signAsync({ sub: utilisateur.id, role: utilisateur.role });
    return { jeton, utilisateur: await this.profil(utilisateur) };
  }

  @Get('moi')
  moi(@UtilisateurCourant() utilisateur: Utilisateur) {
    return this.profil(utilisateur);
  }

  private async profil(u: Utilisateur) {
    const etudiant = u.role === 'ETUDIANT' ? await this.etudiants.findOneBy({ utilisateur: { id: u.id } }) : null;
    return {
      id: u.id, email: u.email, nom: u.nom, prenom: u.prenom, role: u.role,
      etudiant: etudiant
        ? { id: etudiant.id, numeroEtudiant: etudiant.numeroEtudiant, anneeEtude: etudiant.anneeEtude, filiere: etudiant.filiere }
        : null,
    };
  }
}
