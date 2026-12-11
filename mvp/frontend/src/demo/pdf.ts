// Mini générateur PDF (texte seul, police Helvetica) pour la version de démonstration en ligne.
// Il remplace PDFKit, qui ne tourne que côté serveur.

export interface LignePdf {
  texte: string;
  taille?: number;
  gras?: boolean;
  centre?: boolean;
  espaceAvant?: number;
}

// Caractères hors Latin-1 présents dans nos textes, convertis en WinAnsiEncoding.
const WIN_ANSI: Record<string, number> = { '–': 0x96, '—': 0x97, '’': 0x92, '‘': 0x91, '“': 0x93, '”': 0x94, '…': 0x85, '€': 0x80 };

function octets(s: string): number[] {
  const r: number[] = [];
  for (const c of s) {
    const code = c.charCodeAt(0);
    if (WIN_ANSI[c]) r.push(WIN_ANSI[c]);
    else if (code < 256) r.push(code);
    else r.push(0x3f); // « ? »
  }
  return r;
}

function echapper(s: string): string {
  return String.fromCharCode(...octets(s)).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/** Coupe un texte en lignes d'une largeur approximative (Helvetica ≈ 0,5 em par caractère). */
function couper(texte: string, taille: number, largeur: number): string[] {
  const max = Math.max(10, Math.floor(largeur / (taille * 0.5)));
  const lignes: string[] = [];
  let courante = '';
  for (const mot of texte.split(/\s+/)) {
    if ((courante + ' ' + mot).trim().length > max && courante) {
      lignes.push(courante);
      courante = mot;
    } else courante = (courante + ' ' + mot).trim();
  }
  if (courante) lignes.push(courante);
  return lignes.length ? lignes : [''];
}

/** Produit un PDF A4 d'une page (ou plus si le texte déborde). */
export function genererPdf(contenu: LignePdf[], piedDePage?: string): Blob {
  const L = 595, H = 842, MARGE = 56;
  const pages: string[] = [];
  let flux = '';
  let y = H - MARGE;
  const nouvellePage = () => {
    if (flux) pages.push(flux);
    flux = '';
    y = H - MARGE;
  };
  for (const l of contenu) {
    const taille = l.taille ?? 10.5;
    y -= l.espaceAvant ?? 0;
    for (const morceau of couper(l.texte, taille, L - 2 * MARGE)) {
      if (y < MARGE + 40) nouvellePage();
      y -= taille * 1.35;
      const largeurTexte = morceau.length * taille * 0.5;
      const x = l.centre ? Math.max(MARGE, (L - largeurTexte) / 2) : MARGE;
      flux += `BT /${l.gras ? 'F2' : 'F1'} ${taille} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${echapper(morceau)}) Tj ET\n`;
    }
  }
  if (piedDePage) {
    const x = Math.max(MARGE, (L - piedDePage.length * 4) / 2);
    flux += `BT /F1 8 Tf ${x.toFixed(1)} 40 Td (${echapper(piedDePage)}) Tj ET\n`;
  }
  pages.push(flux);

  // Assemblage des objets PDF
  const objets: string[] = [];
  objets[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objets[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objets[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  const kids: string[] = [];
  pages.forEach((f, i) => {
    const pageId = 5 + i * 2;
    const fluxId = pageId + 1;
    kids.push(`${pageId} 0 R`);
    objets[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${L} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${fluxId} 0 R >>`;
    objets[fluxId] = `<< /Length ${octets(f).length} >>\nstream\n${f}endstream`;
  });
  objets[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} >>`;

  let sortie = '%PDF-1.4\n';
  const positions: number[] = [];
  for (let i = 1; i < objets.length; i++) {
    positions[i] = octets(sortie).length;
    sortie += `${i} 0 obj\n${objets[i]}\nendobj\n`;
  }
  const xref = octets(sortie).length;
  sortie += `xref\n0 ${objets.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < objets.length; i++) sortie += `${String(positions[i]).padStart(10, '0')} 00000 n \n`;
  sortie += `trailer\n<< /Size ${objets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([new Uint8Array(octets(sortie))], { type: 'application/pdf' });
}
