import { Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DemandeStage } from './demande-stage.entity';

/** Table convention : une seule convention par demande validée (demande_id unique). */
@Entity('convention')
export class Convention {
  @PrimaryGeneratedColumn() id: number;
  @OneToOne(() => DemandeStage, (d) => d.convention, { nullable: false }) @JoinColumn() demande: DemandeStage;
  @Column({ type: 'varchar', length: 30, unique: true }) numero: string;
  @Column({ type: 'varchar', length: 500 }) fichierGenere: string;
  @Column({ type: 'varchar', length: 500, nullable: true }) fichierSigne: string | null;
  @CreateDateColumn() genereLe: Date;
  @Column({ type: 'datetime', nullable: true }) signeeLe: Date | null;
}
