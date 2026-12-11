import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from './enums';

/** Table utilisateur : comptes et rôles (US-01). */
@Entity('utilisateur')
export class Utilisateur {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 150, unique: true }) email: string;
  @Column({ type: 'varchar', length: 255, select: false }) motDePasseHash: string;
  @Column({ type: 'varchar', length: 80 }) nom: string;
  @Column({ type: 'varchar', length: 80 }) prenom: string;
  @Column({ type: 'varchar', length: 20 }) role: Role;
  @Column({ type: 'boolean', default: true }) actif: boolean;
  @CreateDateColumn() creeLe: Date;
}
