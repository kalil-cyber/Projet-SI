/**
 * Données de test réalistes (npm run seed).
 * Le script repart d'une base vide et passe par les mêmes services que l'application,
 * pour que les statuts, l'historique et les notifications soient cohérents.
 */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import * as fs from 'fs';
import PDFDocument from 'pdfkit';
import { ObjectLiteral, Repository } from 'typeorm';
import { AppModule } from './app.module';
import { DOSSIER_FICHIERS, FICHIER_BASE } from './common/config';
import { DemandesService } from './demandes/demandes.service';
import { Campagne, Entreprise, Etudiant, Filiere, Utilisateur } from './entities';
import { Role } from './entities/enums';

const MOT_DE_PASSE = '1234';

/** Petit PDF factice servant de pièce jointe de démonstration. */
function pdfFactice(titre: string): Promise<Buffer> {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: 'A4', margin: 60 });
    const parts: Buffer[] = [];
    doc.on('data', (p: Buffer) => parts.push(p));
    doc.on('end', () => resolve(Buffer.concat(parts)));
    doc.fontSize(20).text(titre).moveDown().fontSize(11).text('Document de démonstration généré pour le MVP Suivi Stages.');
    doc.end();
  });
}

async function fichier(nom: string, titre: string) {
  const buffer = await pdfFactice(titre);
  return { originalname: nom, size: buffer.length, buffer };
}

async function main() {
  // Repartir de zéro
  fs.rmSync(FICHIER_BASE, { force: true });
  fs.rmSync(DOSSIER_FICHIERS, { recursive: true, force: true });

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const repo = <T extends ObjectLiteral>(e: new () => T) => app.get<Repository<T>>(getRepositoryToken(e));
  const service = app.get(DemandesService);

  const hash = await bcrypt.hash(MOT_DE_PASSE, 10);
  const creerUtilisateur = (email: string, prenom: string, nom: string, role: Role) =>
    repo(Utilisateur).save({ email, prenom, nom, role, motDePasseHash: hash, actif: true });

  // Référentiel
  const [info, energie] = await repo(Filiere).save([
    { code: 'INFO', libelle: 'Informatique et systèmes d\'information', dureeMinSemaines: 8 },
    { code: 'ENER', libelle: 'Énergie et environnement', dureeMinSemaines: 8 },
  ]);
  const [campInfo] = await repo(Campagne).save([
    { filiere: info, libelle: 'Stage ingénieur 4e année – 2027', dateDebut: '2027-06-01', dateFin: '2027-08-31', dateLimiteDepot: '2027-04-30' },
    { filiere: energie, libelle: 'Stage ingénieur 4e année – 2027', dateDebut: '2027-06-01', dateFin: '2027-08-31', dateLimiteDepot: '2027-04-30' },
  ]);
  const [atlas, maghreb, sahara] = await repo(Entreprise).save([
    { raisonSociale: 'Atlas Data SARL', ville: 'Casablanca', emailContact: 'm.alaoui@atlasdata.ma', nomTuteur: 'Mehdi Alaoui', adresse: 'Bd Zerktouni', ice: null },
    { raisonSociale: 'Maghreb Logistique', ville: 'Tanger', emailContact: 's.idrissi@maghreblog.ma', nomTuteur: 'Sara Idrissi', adresse: null, ice: null },
    { raisonSociale: 'Sahara Énergie', ville: 'Rabat', emailContact: 'k.bennani@saharaenergie.ma', nomTuteur: 'Karim Bennani', adresse: null, ice: null },
  ]);

  // Comptes (mot de passe commun : 1234)
  await creerUtilisateur('service@eigsi.ma', 'Nadia', 'Tazi', 'SERVICE_STAGES');
  await creerUtilisateur('admin@eigsi.ma', 'Admin', 'EIGSI', 'ADMIN');
  const agent = (await repo(Utilisateur).findOneBy({ email: 'service@eigsi.ma' }))!;

  const etudiants: Record<string, Utilisateur> = {};
  const profils: [string, string, string, string][] = [
    ['etudiant@eigsi.ma', 'Salma', 'Benali', 'E2023001'],
    ['y.amrani@eigsi.ma', 'Youssef', 'Amrani', 'E2023002'],
    ['i.diallo@eigsi.ma', 'Ibrahim', 'Diallo', 'E2023003'],
    ['a.kone@eigsi.ma', 'Aminata', 'Koné', 'E2023004'],
    ['o.tahiri@eigsi.ma', 'Omar', 'Tahiri', 'E2023005'],
  ];
  for (const [email, prenom, nom, numero] of profils) {
    const u = await creerUtilisateur(email, prenom, nom, 'ETUDIANT');
    await repo(Etudiant).save({ utilisateur: u, filiere: info, numeroEtudiant: numero, anneeEtude: 4 });
    etudiants[email] = u;
  }

  // Une demande complète (avec ses 3 pièces) pour un étudiant donné
  const demande = async (email: string, entrepriseId: number, intitule: string, description: string, pieces = 3) => {
    const u = etudiants[email];
    const d = await service.creer(u, {
      campagneId: campInfo.id, entrepriseId, intituleMission: intitule, descriptionMission: description,
      dateDebut: '2027-06-01', dateFin: '2027-08-31',
    });
    const types = ['CV', 'LETTRE_ACCEPTATION', 'ASSURANCE'].slice(0, pieces);
    for (const t of types) await service.ajouterPiece(u, d.id, t, await fichier(`${t.toLowerCase()}.pdf`, `${t} – ${u.prenom} ${u.nom}`));
    await service.soumettre(u, d.id);
    return d;
  };

  // 4 demandes dans des statuts différents
  await demande('y.amrani@eigsi.ma', atlas.id, 'Développeur web full-stack', 'Développement d\'un portail client en React et Node.js.');
  await demande('i.diallo@eigsi.ma', maghreb.id, 'Analyste de données logistiques', 'Tableaux de bord de suivi des flux de transport.', 2);
  const validee = await demande('a.kone@eigsi.ma', sahara.id, 'Assistante chef de projet SI', 'Suivi du déploiement d\'un ERP et recette fonctionnelle.');
  await service.decider(agent, validee.id, 'VALIDER');
  const refusee = await demande('o.tahiri@eigsi.ma', atlas.id, 'Support informatique', 'Assistance aux utilisateurs et gestion du parc.');
  await service.decider(agent, refusee.id, 'REFUSER', 'Mission trop éloignée des objectifs pédagogiques de la 4e année (niveau technicien).');

  await app.close();
  console.log('Données de test créées.');
  console.log(`Comptes (mot de passe ${MOT_DE_PASSE}) : etudiant@eigsi.ma, service@eigsi.ma, admin@eigsi.ma`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
