import { describe, expect, it } from 'vitest';
import { estIndexable, genererPlanDuSite, titreLocal, urlAbsolue } from './referencement';

const SITE = 'https://pedalerenauvergne.fr';

describe('estIndexable', () => {
  it('indexe les pages de contenu', () => {
    for (const chemin of ['/', '/agenda/', '/annuaire/velo-riom/', '/agenda/proposer/']) {
      expect(estIndexable(chemin)).toBe(true);
    }
  });

  it('écarte les retours de formulaire, l’espace organisateur et les pages de secours', () => {
    for (const chemin of [
      '/organisateur/connexion/',
      '/hors-ligne/',
      '/agenda/proposer/merci/',
      '/agenda/proposer/erreur/',
    ]) {
      expect(estIndexable(chemin)).toBe(false);
    }
  });
});

describe('urlAbsolue', () => {
  it('rend absolu un chemin et garde une adresse déjà absolue', () => {
    expect(urlAbsolue('/logos/a.png', SITE)).toBe('https://pedalerenauvergne.fr/logos/a.png');
    expect(urlAbsolue('https://cdn.example/a.png', SITE)).toBe('https://cdn.example/a.png');
  });
});

describe('genererPlanDuSite', () => {
  const xml = genererPlanDuSite(
    ['agenda/', '', 'organisateur/connexion/', 'agenda/', 'annuaire/l-atelier-&-co/', '404/'],
    SITE,
  );

  it('liste les pages indexables, triées et sans doublon', () => {
    expect(xml).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url><loc>https://pedalerenauvergne.fr/</loc></url>',
        '  <url><loc>https://pedalerenauvergne.fr/agenda/</loc></url>',
        '  <url><loc>https://pedalerenauvergne.fr/annuaire/l-atelier-&amp;-co/</loc></url>',
        '</urlset>',
        '',
      ].join('\n'),
    );
  });
});

describe('titreLocal', () => {
  it('ajoute la commune avec sa préposition', () => {
    expect(titreLocal('Vélo Test, réparateur', 'Riom')).toBe('Vélo Test, réparateur à Riom');
    expect(titreLocal('Bourse aux vélos', 'Le Cendre')).toBe('Bourse aux vélos au Cendre');
  });

  it('ne répète pas une commune déjà nommée, accents et casse mis à part', () => {
    expect(titreLocal('Boucle de Volvic', 'Volvic')).toBe('Boucle de Volvic');
    expect(titreLocal('Ronde de chatel-guyon', 'Châtel-Guyon')).toBe('Ronde de chatel-guyon');
  });
});
