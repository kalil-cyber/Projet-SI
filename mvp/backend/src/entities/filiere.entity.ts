import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Table filiere : filières de l'école. */
@Entity('filiere')
export class Filiere {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 20, unique: true }) code: string;
  @Column({ type: 'varchar', length: 120 }) libelle: string;
  @Column({ type: 'smallint' }) dureeMinSemaines: number;
}
