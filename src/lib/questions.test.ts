import { describe, expect, it } from 'vitest';
import { compter, comptesQuestions, questionsFrequentes, type ComptesQuestions } from './questions';

const COMPTES: ComptesQuestions = {
  reparation: 42,
  ateliersParticipatifs: 3,
  velosEcoles: 2,
  clubs: 18,
  rendezVous: 26,
  bourses: 2,
  parcours: 54,
};

const VIDE: ComptesQuestions = {
  reparation: 0,
  ateliersParticipatifs: 0,
  velosEcoles: 0,
  clubs: 0,
  rendezVous: 0,
  bourses: 0,
  parcours: 0,
};

function reponse(comptes: ComptesQuestions, id: string): string {
  const question = questionsFrequentes(comptes).find((q) => q.id === id);
  if (question === undefined) throw new Error(`question ${id} absente`);
  return question.reponse;
}

describe('compter', () => {
  it('accorde au singulier, au pluriel et à zéro', () => {
    expect(compter(1, 'club', 'clubs')).toBe('1 club');
    expect(compter(3, 'club', 'clubs')).toBe('3 clubs');
    expect(compter(0, 'club', 'clubs')).toBe('aucun club');
  });
});

describe('questionsFrequentes', () => {
  it('a des ancres uniques et des questions qui finissent par un point d’interrogation', () => {
    const questions = questionsFrequentes(COMPTES);
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    for (const q of questions) {
      expect(q.question).toMatch(/ \?$/);
      expect(q.liens.length).toBeGreaterThan(0);
      for (const lien of q.liens) expect(lien.href).toMatch(/^\//);
    }
  });

  it('répond avec les chiffres réels des contenus', () => {
    expect(reponse(COMPTES, 'reparer')).toContain('42 magasins, réparateurs et ateliers');
    expect(reponse(COMPTES, 'reparer')).toContain('3 ateliers participatifs');
    expect(reponse(COMPTES, 'rouler-en-groupe')).toContain('26 rendez-vous à venir');
    expect(reponse(COMPTES, 'rouler-en-groupe')).toContain('18 clubs sportifs');
    expect(reponse(COMPTES, 'apprendre')).toContain('en recense 2');
    expect(reponse(COMPTES, 'occasion')).toContain('2 bourses aux vélos à venir');
    expect(reponse(COMPTES, 'parcours')).toContain('54 parcours');
  });

  it('ne promet rien de faux quand une rubrique est vide', () => {
    const textes = questionsFrequentes(VIDE).map((q) => q.reponse);
    for (const texte of textes) expect(texte).not.toMatch(/\b0 /);
    expect(reponse(VIDE, 'reparer')).not.toContain('ateliers participatifs');
    expect(reponse(VIDE, 'apprendre')).toContain("dès qu'elles sont connues");
    expect(reponse(VIDE, 'occasion')).toContain('dès qu');
    expect(reponse(VIDE, 'parcours')).toContain('arrivent');
  });
});

describe('comptesQuestions', () => {
  it('compte une structure une seule fois même avec plusieurs catégories', () => {
    expect(
      comptesQuestions({
        acteurs: [
          { categories: ['magasin', 'reparateur'] },
          { categories: ['atelier-participatif', 'velo-ecole'] },
          { categories: ['club-sportif'] },
        ],
        evenementsAVenir: [{ type: 'bourse' }, { type: 'sortie' }],
        parcours: 4,
      }),
    ).toEqual({
      reparation: 2,
      ateliersParticipatifs: 1,
      velosEcoles: 1,
      clubs: 1,
      rendezVous: 2,
      bourses: 1,
      parcours: 4,
    });
  });
});
