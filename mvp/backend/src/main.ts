import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PORT } from './common/config';

async function demarrer() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api'); // toutes les routes commencent par /api
  app.enableCors();
  await app.listen(PORT);
  console.log(`API Suivi Stages démarrée : http://localhost:${PORT}/api`);
}
demarrer();
