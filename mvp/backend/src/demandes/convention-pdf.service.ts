import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { DemandeStage } from '../entities';

/** Génère la convention de stage pré-remplie au format PDF (US-08, tâche t6 du BPMN). */
@Injectable()
export class ConventionPdfService {
  generer(demande: DemandeStage, numero: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 56 });
      const morceaux: Buffer[] = [];
      doc.on('data', (m: Buffer) => morceaux.push(m));
      doc.on('end', () => resolve(Buffer.concat(morceaux)));
      doc.on('error', reject);

      const etu = demande.etudiant;
      const ent = demande.entreprise;
      const fr = (d: string) => d.split('-').reverse().join('/');

      // En-tête
      doc.font('Helvetica-Bold').fontSize(11).text('EIGSI – École d\'ingénieurs', { continued: true })
        .font('Helvetica').text(`   N° ${numero}`, { align: 'right' });
      doc.moveDown(2);
      doc.font('Helvetica-Bold').fontSize(18).text('CONVENTION DE STAGE', { align: 'center' });
      doc.font('Helvetica').fontSize(10).text(`Campagne : ${demande.campagne.libelle}`, { align: 'center' });
      doc.moveDown(1.5);

      const bloc = (titre: string, lignes: string[]) => {
        doc.font('Helvetica-Bold').fontSize(11).text(titre);
        doc.font('Helvetica').fontSize(10.5);
        lignes.forEach((l) => doc.text(l));
        doc.moveDown(0.8);
      };

      doc.fontSize(10.5).text('Entre les soussignés :');
      doc.moveDown(0.6);
      bloc("L'établissement d'enseignement", ['EIGSI – École d\'ingénieurs, représentée par le service des stages.']);
      bloc("L'entreprise d'accueil", [
        `${ent.raisonSociale}, ${ent.ville}`,
        `Tuteur en entreprise : ${ent.nomTuteur || 'à préciser'} (${ent.emailContact})`,
      ]);
      bloc("L'étudiant(e) stagiaire", [
        `${etu.utilisateur.prenom} ${etu.utilisateur.nom}, n° ${etu.numeroEtudiant}`,
        `Filière : ${etu.filiere.libelle}, ${etu.anneeEtude}e année`,
      ]);

      bloc('Article 1 – Objet du stage', [demande.intituleMission, demande.descriptionMission]);
      bloc('Article 2 – Durée', [`Du ${fr(demande.dateDebut)} au ${fr(demande.dateFin)}.`]);
      bloc('Article 3 – Encadrement', [
        "Le tuteur en entreprise accompagne le stagiaire et évalue son travail en fin de stage. " +
          "L'école assure le suivi pédagogique.",
      ]);
      bloc('Article 4 – Signature', [
        "La présente convention doit être signée par l'entreprise puis par l'école avant le début du stage.",
      ]);

      // Zones de signature
      doc.moveDown(1.5);
      const y = doc.y;
      const largeur = (doc.page.width - 112) / 3;
      ["Pour l'entreprise", "Pour l'école", "L'étudiant(e)"].forEach((t, i) => {
        const x = 56 + i * largeur;
        doc.font('Helvetica-Bold').fontSize(10).text(t, x, y, { width: largeur - 10 });
        doc.rect(x, y + 18, largeur - 16, 60).stroke();
      });

      doc.font('Helvetica').fontSize(8).text(
        `Document généré automatiquement le ${new Date().toLocaleDateString('fr-FR')} par l'application Suivi Stages.`,
        56, doc.page.height - 80, { align: 'center', width: doc.page.width - 112 },
      );
      doc.end();
    });
  }
}
