import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Table entreprise : entreprises d'accueil. */
@Entity('entreprise')
export class Entreprise {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 150 }) raisonSociale: string;
  @Column({ type: 'varchar', length: 15, nullable: true, unique: true }) ice: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) adresse: string | null;
  @Column({ type: 'varchar', length: 80 }) ville: string;
  @Column({ type: 'varchar', length: 150 }) emailContact: string;
  @Column({ type: 'varchar', length: 120, nullable: true }) nomTuteur: string | null;
}
