import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { DOSSIER_FICHIERS } from './config';

/** Enregistre et relit les fichiers (pièces jointes, conventions) sur le disque. */
@Injectable()
export class StockageService {
  constructor() {
    fs.mkdirSync(DOSSIER_FICHIERS, { recursive: true });
  }

  /** Enregistre un contenu et renvoie son chemin relatif (stocké en base). */
  enregistrer(sousDossier: string, nomOrigine: string, contenu: Buffer): string {
    const dossier = path.join(DOSSIER_FICHIERS, sousDossier);
    fs.mkdirSync(dossier, { recursive: true });
    const extension = path.extname(nomOrigine).toLowerCase() || '.pdf';
    const relatif = path.join(sousDossier, `${randomUUID()}${extension}`);
    fs.writeFileSync(path.join(DOSSIER_FICHIERS, relatif), contenu);
    return relatif.split(path.sep).join('/');
  }

  /** Chemin absolu d'un fichier stocké, après vérification qu'il existe. */
  cheminAbsolu(relatif: string): string {
    const absolu = path.resolve(DOSSIER_FICHIERS, relatif);
    // Protection : on ne sort jamais du dossier de stockage.
    if (!absolu.startsWith(path.resolve(DOSSIER_FICHIERS)) || !fs.existsSync(absolu)) {
      throw new NotFoundException('Fichier introuvable.');
    }
    return absolu;
  }
}
