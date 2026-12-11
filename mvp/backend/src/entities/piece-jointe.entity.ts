import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DemandeStage } from './demande-stage.entity';
import { TypePiece } from './enums';

/** Table piece_jointe : pièces du dossier (PDF, 5 Mo maximum). */
@Entity('piece_jointe')
export class PieceJointe {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => DemandeStage, (d) => d.pieces, { nullable: false, onDelete: 'CASCADE' }) demande: DemandeStage;
  @Column({ type: 'varchar', length: 30 }) typePiece: TypePiece;
  @Column({ type: 'varchar', length: 255 }) nomFichier: string;
  @Column({ type: 'varchar', length: 500 }) cheminStockage: string;
  @Column({ type: 'integer' }) tailleOctets: number;
  @CreateDateColumn() deposeLe: Date;
}
