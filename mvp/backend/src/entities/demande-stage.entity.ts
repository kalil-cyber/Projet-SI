import { Column, Entity, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Campagne } from './campagne.entity';
import { Convention } from './convention.entity';
import { Entreprise } from './entreprise.entity';
import { StatutDemande } from './enums';
import { Etudiant } from './etudiant.entity';
import { PieceJointe } from './piece-jointe.entity';
import { Utilisateur } from './utilisateur.entity';

/** Table demande_stage : table centrale, son statut suit le processus BPMN. */
@Entity('demande_stage')
export class DemandeStage {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => Etudiant, { nullable: false }) etudiant: Etudiant;
  @ManyToOne(() => Campagne, { nullable: false }) campagne: Campagne;
  @ManyToOne(() => Entreprise, { nullable: false }) entreprise: Entreprise;
  /** Agent du service des stages qui a pris la décision. */
  @ManyToOne(() => Utilisateur, { nullable: true }) decideur: Utilisateur | null;
  @Column({ type: 'varchar', length: 200 }) intituleMission: string;
  @Column({ type: 'text' }) descriptionMission: string;
  @Column({ type: 'date' }) dateDebut: string;
  @Column({ type: 'date' }) dateFin: string;
  @Column({ type: 'varchar', length: 20, default: 'BROUILLON' }) statut: StatutDemande;
  /** Obligatoire quand le statut est REFUSEE (règle de gestion du S1). */
  @Column({ type: 'text', nullable: true }) motifRefus: string | null;
  @Column({ type: 'datetime', nullable: true }) dateSoumission: Date | null;
  @Column({ type: 'datetime', nullable: true }) dateDecision: Date | null;
  @OneToMany(() => PieceJointe, (p) => p.demande) pieces: PieceJointe[];
  @OneToOne(() => Convention, (c) => c.demande) convention: Convention | null;
}
