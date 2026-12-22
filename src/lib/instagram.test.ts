import { describe, expect, it } from 'vitest';
import {
  EVENEMENTS_PAR_CARROUSEL,
  carrouselItineraire,
  carrouselSemaine,
  diapositiveActu,
  diapositivePortrait,
  itineraireDeLaSemaine,
  legendeActu,
  legendeItineraire,
  legendePortrait,
  publicationDuVendredi,
  rangSemaine,
  traceSvg,
  type ActeurInstagram,
  type ActuInstagram,
  type ItineraireInstagram,
  compteInstagram,
  diapositiveEvenement,
  echapperHtml,
  evenementsDeLaSemaine,
  horaire,
  legendeSemaine,
  semaineAPreparer,
  semaineDe,
  type EvenementInstagram,
  type Ressources,
} from './instagram';

const semaine = { lundi: '2026-11-09', dimanche: '2026-11-15' };
const maintenant = new Date('2026-11-08T18:00:00+01:00');

function evenement(champs: Partial<EvenementInstagram> = {}): EvenementInstagram {
  return {
    titre: 'Cyclo-cross de Cournon',
    type: 'course',
    pratiques: ['cyclo-cross'],
    debut: new Date('2026-11-14T10:30:00+01:00'),
    fin: new Date('2026-11-14T16:30:00+01:00'),
    lieu: "Plan d'eau",
    commune: "Cournon-d'Auvergne",
    departement: '63',
    organisateur: 'velo-club-cournon',
    statut: 'publie',
    ...champs,
  };
}

const ressources: Ressources = {
  policeTitres: 'file:///titres.woff2',
  policeTexte: 'file:///texte.woff2',
  logo: '<svg></svg>',
  urlImage: (chemin) => `file:///public${chemin}`,
};

describe('semaineDe', () => {
  it('va du lundi au dimanche de la semaine du jour', () => {
    expect(semaineDe('2026-11-12')).toEqual(semaine);
    expect(semaineDe('2026-11-09')).toEqual(semaine);
    expect(semaineDe('2026-11-15')).toEqual(semaine);
  });

  it('passe les changements de mois et d’année', () => {
    expect(semaineDe('2027-01-01')).toEqual({ lundi: '2026-12-28', dimanche: '2027-01-03' });
  });

  it('refuse un jour mal écrit ou impossible', () => {
    expect(() => semaineDe('12/11/2026')).toThrow(RangeError);
    expect(() => semaineDe('2026-13-40')).toThrow(RangeError);
  });
});

describe('semaineAPreparer', () => {
  it('prend la semaine en cours en semaine', () => {
    expect(semaineAPreparer(new Date('2026-11-13T09:00:00+01:00'))).toEqual(semaine);
  });

  it('prend la semaine suivante le samedi et le dimanche', () => {
    expect(semaineAPreparer(new Date('2026-11-07T09:00:00+01:00'))).toEqual(semaine);
    expect(semaineAPreparer(maintenant)).toEqual(semaine);
  });

  it('raisonne sur le jour de Paris', () => {
    // Dimanche 23 h 30 UTC = lundi 0 h 30 à Paris : semaine en cours.
    expect(semaineAPreparer(new Date('2026-11-08T23:30:00Z'))).toEqual(semaine);
  });
});

describe('evenementsDeLaSemaine', () => {
  it('garde les événements visibles de la semaine, triés par date', () => {
    const samedi = evenement({ titre: 'Samedi' });
    const mardi = evenement({ titre: 'Mardi', debut: new Date('2026-11-10T17:00:00+01:00') });
    const avant = evenement({
      titre: 'Avant',
      debut: new Date('2026-11-08T10:00:00+01:00'),
      fin: undefined,
    });
    const apres = evenement({ titre: 'Après', debut: new Date('2026-11-16T10:00:00+01:00') });
    const aValider = evenement({ titre: 'À valider', statut: 'a_valider' });
    const annule = evenement({ titre: 'Annulé', statut: 'annule' });
    const titres = evenementsDeLaSemaine(
      [samedi, avant, aValider, mardi, apres, annule],
      semaine,
      maintenant,
    ).map((e) => e.titre);
    expect(titres).toEqual(['Mardi', 'Samedi', 'Annulé']);
  });

  it('garde un événement commencé avant le lundi qui dure jusque dans la semaine', () => {
    const stage = evenement({
      debut: new Date('2026-11-07T09:00:00+01:00'),
      fin: new Date('2026-11-09T17:00:00+01:00'),
    });
    expect(evenementsDeLaSemaine([stage], semaine, maintenant)).toHaveLength(1);
  });
});

describe('compteInstagram', () => {
  it('lit le compte dans un lien de profil', () => {
    expect(compteInstagram(['https://www.instagram.com/becycles.clermont/'])).toBe(
      '@becycles.clermont',
    );
    expect(compteInstagram(['https://facebook.com/x', 'https://instagram.com/vcca63?hl=fr'])).toBe(
      '@vcca63',
    );
  });

  it('ignore les liens qui ne sont pas des profils', () => {
    expect(compteInstagram(['https://www.instagram.com/p/AbC123/'])).toBeUndefined();
    expect(compteInstagram(['https://www.instagram.com/reel/AbC123'])).toBeUndefined();
    expect(compteInstagram(['https://example.com/instagram.com/x'])).toBeUndefined();
    expect(compteInstagram(undefined)).toBeUndefined();
  });
});

describe('horaire', () => {
  it('donne les heures sur une journée', () => {
    expect(horaire(evenement())).toBe('10 h 30 – 16 h 30');
    expect(horaire({ debut: new Date('2026-11-15T09:00:00+01:00') })).toBe('9 h');
  });

  it('donne la plage complète sur plusieurs jours', () => {
    expect(
      horaire({
        debut: new Date('2026-11-14T14:00:00+01:00'),
        fin: new Date('2026-11-15T18:00:00+01:00'),
      }),
    ).toBe('du samedi 14 novembre 2026 à 14 h au dimanche 15 novembre 2026 à 18 h');
  });
});

describe('legendeSemaine', () => {
  it('liste les événements, tague les organisateurs et finit par les hashtags', () => {
    const legende = legendeSemaine(
      [
        evenement(),
        evenement({
          titre: 'Coupe de BMX',
          departement: '03',
          commune: 'Yzeure',
          organisateur: undefined,
          pratiques: undefined,
          statut: 'annule',
          debut: new Date('2026-11-15T09:00:00+01:00'),
          fin: undefined,
        }),
      ],
      semaine,
      new Map([['velo-club-cournon', '@vcca63']]),
    );
    expect(legende).toBe(
      [
        "Cette semaine à vélo dans le Puy-de-Dôme et dans l'Allier, du lundi 9 au dimanche 15 novembre 2026 :",
        '',
        "• sam. 14 nov. · Cyclo-cross de Cournon, Cournon-d'Auvergne @vcca63",
        '• ANNULÉ · dim. 15 nov. · Coupe de BMX, Yzeure',
        '',
        'Horaires, tarifs et inscriptions sur le site : lien en bio.',
        'Un événement à ajouter ? Proposez-le sur pedalerenauvergne.fr.',
        '',
        '#Velo #PuyDeDome #Auvergne #CycloCross',
      ].join('\n'),
    );
  });

  it('dit « en Haute-Loire »', () => {
    expect(legendeSemaine([evenement({ departement: '43' })], semaine, new Map())).toMatch(
      /^Cette semaine à vélo en Haute-Loire,/,
    );
  });

  it('refuse une semaine vide', () => {
    expect(() => legendeSemaine([], semaine, new Map())).toThrow(RangeError);
  });
});

describe('echapperHtml', () => {
  it('échappe les caractères du balisage', () => {
    expect(echapperHtml(`<b>"Vélo" & l'atelier</b>`)).toBe(
      '&lt;b&gt;&quot;Vélo&quot; &amp; l&#39;atelier&lt;/b&gt;',
    );
  });
});

describe('diapositiveEvenement', () => {
  it('affiche type, pratiques, date, lieu, horaire, tarif et position', () => {
    const html = diapositiveEvenement(
      evenement({ tarif: 'Gratuit' }),
      { rang: 2, total: 4 },
      ressources,
    );
    expect(html).toContain('>Course</span>');
    expect(html).toContain('>Cyclo-cross</span>');
    expect(html).toContain('Samedi 14 novembre');
    expect(html).toContain('Plan d&#39;eau, Cournon-d&#39;Auvergne');
    expect(html).toContain('10 h 30 – 16 h 30 · Gratuit');
    expect(html).toContain('<span>2/4</span>');
    expect(html).not.toContain('<img');
  });

  it("montre l'affiche avec son crédit, et barre un événement annulé", () => {
    const html = diapositiveEvenement(
      evenement({
        statut: 'annule',
        titre: 'Un titre vraiment très long pour un événement vélo du Puy-de-Dôme',
        image: { src: '/evenements/affiche.webp', alt: 'Affiche', credit: 'VCCA' },
      }),
      { rang: 3, total: 4 },
      ressources,
    );
    expect(html).toContain('src="file:///public/evenements/affiche.webp" alt="Affiche"');
    expect(html).toContain('Image : VCCA');
    expect(html).toContain('class="titre long barre"');
    expect(html).toContain('etiquette annule');
  });

  it('écrit la bourse en texte sombre sur genêt', () => {
    expect(
      diapositiveEvenement(evenement({ type: 'bourse' }), { rang: 2, total: 2 }, ressources),
    ).toContain('background:#e8b04a;color:#22303a');
  });
});

describe('carrouselSemaine', () => {
  it('commence par la couverture puis une diapositive par événement', () => {
    const diapositives = carrouselSemaine([evenement(), evenement()], semaine, ressources);
    expect(diapositives).toHaveLength(3);
    expect(diapositives[0]).toContain('Cette semaine à vélo');
    expect(diapositives[0]).toContain('Du lundi 9 au dimanche 15 novembre 2026');
    expect(diapositives[0]).toContain('2 rendez-vous dans le Puy-de-Dôme');
    expect(diapositives[2]).toContain('<span>3/3</span>');
  });

  it('s’arrête à 9 événements et renvoie les autres au site', () => {
    const evenements = Array.from({ length: EVENEMENTS_PAR_CARROUSEL + 2 }, () => evenement());
    const diapositives = carrouselSemaine(evenements, semaine, ressources);
    expect(diapositives).toHaveLength(EVENEMENTS_PAR_CARROUSEL + 1);
    expect(diapositives[0]).toContain(
      '11 rendez-vous dans le Puy-de-Dôme, dont 2 à retrouver sur le site',
    );
  });

  it('refuse une semaine vide', () => {
    expect(() => carrouselSemaine([], semaine, ressources)).toThrow(RangeError);
  });
});

describe('rangSemaine', () => {
  it('compte les semaines depuis le lundi 5 janvier 2026', () => {
    expect(rangSemaine({ lundi: '2026-01-05', dimanche: '2026-01-11' })).toBe(0);
    expect(rangSemaine(semaine)).toBe(44);
    expect(rangSemaine({ lundi: '2025-12-29', dimanche: '2026-01-04' })).toBe(-1);
  });

  it('ne dépend pas de l’heure d’été', () => {
    expect(rangSemaine(semaineDe('2026-03-30'))).toBe(12);
  });
});

function itineraire(champs: Partial<ItineraireInstagram> = {}): ItineraireInstagram {
  return {
    slug: 'boucle-des-domes',
    titre: 'La boucle des Dômes',
    pratique: 'route',
    difficulte: 'difficile',
    forme: 'boucle',
    balise: false,
    commune: 'Chapdes-Beaufort',
    departement: '63',
    auteur: 'contributeurs OpenStreetMap',
    licence: 'odbl',
    statut: 'publie',
    distanceKm: 62.4,
    deniveleM: 1150,
    trace: [
      [
        { lat: 45.8, lon: 2.9 },
        { lat: 45.85, lon: 2.95 },
        { lat: 45.8, lon: 3.0 },
      ],
    ],
    ...champs,
  };
}

describe('itineraireDeLaSemaine', () => {
  const liste = [
    itineraire({ slug: 'c' }),
    itineraire({ slug: 'a' }),
    itineraire({ slug: 'brouillon', statut: 'brouillon' }),
    itineraire({ slug: 'b' }),
  ];

  it('fait tourner les itinéraires publiés, par ordre de slug', () => {
    const slugs = [0, 1, 2, 3].map(
      (decalage) =>
        itineraireDeLaSemaine(
          liste,
          semaineDe(`2026-01-${String(5 + 7 * decalage).padStart(2, '0')}`),
        )?.slug,
    );
    expect(slugs).toEqual(['a', 'b', 'c', 'a']);
  });

  it('ne retient rien sans itinéraire publié', () => {
    expect(itineraireDeLaSemaine([itineraire({ statut: 'brouillon' })], semaine)).toBeUndefined();
  });
});

describe('traceSvg', () => {
  it('trace chaque segment dans la boîte et marque le départ', () => {
    const svg = traceSvg(itineraire().trace, 900, 500);
    expect(svg).toContain('viewBox="0 0 900 500"');
    expect(svg.match(/<polyline/g)).toHaveLength(1);
    expect(svg).toContain('<circle');
    const nombres = [...svg.matchAll(/points="([^"]+)"/g)]
      .flatMap((m) => (m[1] ?? '').split(/[ ,]/))
      .map(Number);
    expect(Math.min(...nombres)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...nombres)).toBeLessThanOrEqual(900);
  });

  it('ne dessine rien sans point', () => {
    expect(traceSvg([], 900, 500)).toBe('');
  });
});

describe('légende et carrousel de l’itinéraire', () => {
  it('donne le parcours, le balisage, le crédit de la trace et les hashtags', () => {
    const legende = legendeItineraire(itineraire());
    expect(legende).toContain("L'itinéraire de la semaine : La boucle des Dômes.");
    expect(legende).toContain('Route, boucle de 62,4 km et 1\u202f150 m de dénivelé positif');
    expect(legende).toContain('Non balisé : suivez la trace GPX.');
    expect(legende).toContain('Trace : contributeurs OpenStreetMap, ODbL 1.0.');
    expect(legende).toContain('#Velo #PuyDeDome #Auvergne #VeloRoute');
  });

  it('omet le dénivelé inconnu et suit le département', () => {
    const legende = legendeItineraire(
      itineraire({ deniveleM: undefined, balise: true, departement: '15' }),
    );
    expect(legende).not.toContain('dénivelé');
    expect(legende).toContain('Balisé sur le terrain.');
    expect(legende).toContain('#Cantal');
  });

  it('fait deux diapositives : la carte puis la fiche', () => {
    const [carte, fiche] = carrouselItineraire(
      itineraire({ titre: 'Une <boucle> au nom bien trop long pour tenir', depart: 'Place' }),
      ressources,
    );
    expect(carte).toContain('<svg class="trace"');
    expect(carte).toContain('&lt;boucle&gt;');
    expect(carte).toContain('titre long');
    expect(fiche).toContain('Place, Chapdes-Beaufort');
    expect(fiche).toContain('2/2');
  });
});

function actu(champs: Partial<ActuInstagram> = {}): ActuInstagram {
  return {
    slug: '2026-11-10-piste',
    titre: 'Une piste livrée',
    date: '2026-11-10',
    resume: 'Le Département a livré\n  une piste cyclable.',
    departement: '63',
    source_nom: 'Vélo-Cité 63',
    statut: 'publie',
    ...champs,
  };
}

function acteur(champs: Partial<ActeurInstagram> = {}): ActeurInstagram {
  return {
    slug: 'atelier',
    nom: "L'atelier",
    categories: ['atelier-participatif', 'reparateur'],
    commune: 'Clermont-Ferrand',
    departement: '63',
    services: ['auto-reparation', 'occasion'],
    statut: 'publie',
    ...champs,
  };
}

describe('publicationDuVendredi', () => {
  const paire = semaineDe('2026-11-16'); // rang 45, impair
  const impaire = semaine; // rang 44, pair

  it('publie l’actu récente les semaines paires, un portrait les autres', () => {
    expect(publicationDuVendredi([actu()], [acteur()], impaire)).toEqual({
      format: 'actu',
      actu: actu(),
    });
    expect(publicationDuVendredi([actu({ date: '2026-11-16' })], [acteur()], paire)).toEqual({
      format: 'portrait',
      acteur: acteur(),
    });
  });

  it('prend l’actu la plus récente des 14 jours avant le vendredi', () => {
    const resultat = publicationDuVendredi(
      [
        actu({ slug: 'vieille', date: '2026-10-30' }),
        actu({ slug: 'recente', date: '2026-11-12' }),
        actu({ slug: 'future', date: '2026-11-14' }),
        actu({ slug: 'brouillon', date: '2026-11-13', statut: 'brouillon' }),
      ],
      [],
      impaire,
    );
    expect(resultat?.format === 'actu' && resultat.actu.slug).toBe('recente');
  });

  it('se rabat sur un portrait sans actu récente, et sur l’actu sans acteur', () => {
    expect(publicationDuVendredi([actu({ date: '2026-10-01' })], [acteur()], impaire)?.format).toBe(
      'portrait',
    );
    expect(publicationDuVendredi([actu({ date: '2026-11-11' })], [], paire)?.format).toBe('actu');
    expect(publicationDuVendredi([], [acteur({ statut: 'brouillon' })], paire)).toBeUndefined();
  });

  it('fait tourner tous les acteurs publiés, une semaine de portrait sur deux', () => {
    const acteurs = ['a', 'b', 'c'].map((slug) => acteur({ slug }));
    const vus = new Set(
      [0, 2, 4].map((rang) => {
        const lundi = new Date(Date.UTC(2026, 0, 5 + 7 * (rang + 1)));
        const resultat = publicationDuVendredi(
          [],
          acteurs,
          semaineDe(lundi.toISOString().slice(0, 10)),
        );
        return resultat?.format === 'portrait' ? resultat.acteur.slug : undefined;
      }),
    );
    expect(vus).toEqual(new Set(['a', 'b', 'c']));
  });
});

describe('actu et portrait du vendredi', () => {
  it('légende l’actu avec son résumé et sa source', () => {
    const legende = legendeActu(actu());
    expect(legende).toContain('Une piste livrée\n\nLe Département a livré une piste cyclable.');
    expect(legende).toContain('Source : Vélo-Cité 63.');
    expect(legendeActu(actu({ source_nom: undefined, departement: undefined }))).not.toContain(
      'Source',
    );
  });

  it('met l’actu en image, date et source comprises', () => {
    const html = diapositiveActu(actu({ resume: 'x'.repeat(300) }), ressources);
    expect(html).toContain('mardi 10 novembre 2026');
    expect(html).toContain('resume long');
    expect(html).toContain('Source : Vélo-Cité 63');
  });

  it('légende le portrait avec ses catégories, son offre et son compte', () => {
    const legende = legendePortrait(acteur({ compte: '@atelier' }));
    expect(legende).toContain("Les acteurs du vélo : L'atelier @atelier, à Clermont-Ferrand.");
    expect(legende).toContain(
      "Atelier participatif et réparateur. On y trouve : atelier d'auto-réparation et vélos d'occasion.",
    );
    expect(
      legendePortrait(
        acteur({
          categories: ['club-sportif'],
          services: undefined,
          disciplines: ['vtt', 'route'],
        }),
      ),
    ).toContain('Club sportif. Disciplines : VTT, Route.');
    expect(legendePortrait(acteur({ services: [] }))).not.toContain('On y trouve');
  });

  it('met le portrait en image, sans logo', () => {
    const html = diapositivePortrait(acteur({ disciplines: ['bmx'] }), ressources);
    expect(html).toContain('Atelier participatif');
    expect(html).toContain('<ul class="offre">');
    expect(html).not.toContain('<img');
    expect(diapositivePortrait(acteur({ services: undefined }), ressources)).not.toContain(
      '<ul class="offre">',
    );
  });
});
