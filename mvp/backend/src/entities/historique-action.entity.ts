import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DemandeStage } from './demande-stage.entity';
import { StatutDemande } from './enums';
import { Utilisateur } from './utilisateur.entity';

/** Table historique_action : journal d'audit. utilisateur NULL = action du système. */
@Entity('historique_action')
export class HistoriqueAction {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => Utilisateur, { nullable: true, eager: true }) utilisateur: Utilisateur | null;
  @ManyToOne(() => DemandeStage, { nullable: false, onDelete: 'CASCADE' }) demande: DemandeStage;
  @Column({ type: 'varchar', length: 50 }) action: string;
  @Column({ type: 'varchar', length: 20, nullable: true }) ancienStatut: StatutDemande | null;
  @Column({ type: 'varchar', length: 20, nullable: true }) nouveauStatut: StatutDemande | null;
  @CreateDateColumn() horodatage: Date;
}
