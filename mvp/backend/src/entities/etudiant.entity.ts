import { Column, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Filiere } from './filiere.entity';
import { Utilisateur } from './utilisateur.entity';

/** Table etudiant : profil étudiant, lié 1–1 à un compte utilisateur. */
@Entity('etudiant')
export class Etudiant {
  @PrimaryGeneratedColumn() id: number;
  @OneToOne(() => Utilisateur, { nullable: false, eager: true }) @JoinColumn() utilisateur: Utilisateur;
  @ManyToOne(() => Filiere, { nullable: false, eager: true }) filiere: Filiere;
  @Column({ type: 'varchar', length: 20, unique: true }) numeroEtudiant: string;
  @Column({ type: 'smallint' }) anneeEtude: number;
}
