import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as fs from 'fs';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { AuthController } from './auth/auth.controller';
import { AuthGuard } from './auth/auth.guard';
import { DOSSIER_DONNEES, FICHIER_BASE, JWT_SECRET } from './common/config';
import { HistoriqueService } from './common/historique.service';
import { NotificationService } from './common/notification.service';
import { StockageService } from './common/stockage.service';
import { ConventionPdfService } from './demandes/convention-pdf.service';
import { DemandesController } from './demandes/demandes.controller';
import { DemandesService } from './demandes/demandes.service';
import { ENTITIES } from './entities';

fs.mkdirSync(DOSSIER_DONNEES, { recursive: true });

@Module({
  imports: [
    // Base SQLite locale (fichier data/suivi_stages.sqlite), sans installation.
    // Pour passer à PostgreSQL : type 'postgres' + url, les entités ne changent pas.
    TypeOrmModule.forRoot({
      type: 'sqljs',
      location: FICHIER_BASE,
      autoSave: true,
      entities: ENTITIES,
      synchronize: true, // crée les tables à partir des entités (pratique pour un MVP)
      namingStrategy: new SnakeNamingStrategy(), // noms de colonnes identiques au dictionnaire S2
    }),
    TypeOrmModule.forFeature(ENTITIES),
    JwtModule.register({ global: true, secret: JWT_SECRET, signOptions: { expiresIn: '8h' } }),
  ],
  controllers: [AuthController, DemandesController],
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard },
    DemandesService, ConventionPdfService, HistoriqueService, NotificationService, StockageService,
  ],
})
export class AppModule {}
