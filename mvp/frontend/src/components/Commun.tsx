import { ReactNode } from 'react';
import { LIBELLES_STATUTS } from '../format';
import { Statut } from '../types';

/** Badge de statut (toujours visible, choix d'ergonomie du S2). */
export function StatutBadge({ statut }: { statut: Statut }) {
  return <span className={`badge ${statut}`}>{LIBELLES_STATUTS[statut]}</span>;
}

export function Message({ type, children }: { type: 'erreur' | 'succes' | 'alerte'; children: ReactNode }) {
  if (!children) return null;
  return <div className={`message ${type}`} role={type === 'erreur' ? 'alert' : 'status'}>{children}</div>;
}

/** Frise du cycle de vie d'une demande (maquette wf3). */
export function Frise({ statut }: { statut: Statut }) {
  const etapes: { cle: string; libelle: string }[] = [
    { cle: 'SOUMISE', libelle: statut === 'INCOMPLETE' ? 'Incomplète' : statut === 'BROUILLON' ? 'Brouillon' : 'Soumise' },
    { cle: 'DECISION', libelle: statut === 'REFUSEE' ? 'Refusée' : 'Validée' },
    { cle: 'CONVENTION_SIGNEE', libelle: 'Convention signée' },
    { cle: 'EN_COURS', libelle: 'En cours' },
    { cle: 'CLOTUREE', libelle: 'Clôturée' },
  ];
  // Indice de la dernière étape atteinte
  const rang: Record<Statut, number> = {
    BROUILLON: -1, INCOMPLETE: 0, SOUMISE: 0, VALIDEE: 1, REFUSEE: 1, CONVENTION_SIGNEE: 2, EN_COURS: 3, CLOTUREE: 4,
  };
  const atteint = rang[statut];
  return (
    <div className="frise" aria-label="Avancement de la demande">
      {etapes.map((e, i) => {
        const echec = (i === 0 && statut === 'INCOMPLETE') || (i === 1 && statut === 'REFUSEE');
        const classes = ['etape', i <= atteint ? 'faite' : '', i === atteint ? 'courante' : '', echec ? 'echec' : ''].join(' ');
        return (
          <div key={e.cle} className={classes}>
            <div className="rond" />
            {e.libelle}
          </div>
        );
      })}
    </div>
  );
}
