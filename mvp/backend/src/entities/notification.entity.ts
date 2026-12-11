import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DemandeStage } from './demande-stage.entity';
import { StatutEnvoi } from './enums';

/** Table notification : e-mails envoyés (FR-06). */
@Entity('notification')
export class Notification {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => DemandeStage, { nullable: false, onDelete: 'CASCADE' }) demande: DemandeStage;
  @Column({ type: 'varchar', length: 150 }) destinataireEmail: string;
  @Column({ type: 'varchar', length: 40 }) type: string;
  @Column({ type: 'varchar', length: 20, default: 'EN_ATTENTE' }) statutEnvoi: StatutEnvoi;
  @Column({ type: 'datetime', nullable: true }) envoyeeLe: Date | null;
}
