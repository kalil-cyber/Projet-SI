import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Filiere } from './filiere.entity';

/** Table campagne : période de stage ouverte pour une filière. */
@Entity('campagne')
export class Campagne {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => Filiere, { nullable: false, eager: true }) filiere: Filiere;
  @Column({ type: 'varchar', length: 120 }) libelle: string;
  @Column({ type: 'date' }) dateDebut: string;
  @Column({ type: 'date' }) dateFin: string;
  @Column({ type: 'date' }) dateLimiteDepot: string;
}
