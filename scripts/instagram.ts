/**
 * Prépare les publications Instagram de la semaine (ADR 0042), sans rien publier :
 * le carrousel « Cette semaine à vélo » du lundi, l'itinéraire de la semaine du mercredi et,
 * le vendredi, une actu ou un portrait d'acteur.
 *
 *   pnpm instagram                        semaine en cours (la suivante le week-end)
 *   pnpm instagram --semaine 2026-11-09   semaine qui contient ce jour
 *   pnpm instagram --sortie <dossier>     autre dossier que instagram/<lundi>/
 *
 * Écrit dans un sous-dossier par jour (`1-lundi-agenda/`, `2-mercredi-itineraire/`,
 * `3-vendredi-actu/` ou `3-vendredi-portrait/`) une image PNG carrée de 1080 × 1080 px par
 * diapositive et la légende (`legende.txt`), à relire puis à programmer dans Meta Business
 * Suite. La logique est dans src/lib/instagram.ts ; ce script ne fait que lire les contenus,
 * capturer les diapositives et écrire les fichiers.
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, type Page } from '@playwright/test';
import { TOLERANCE_SIMPLIFICATION_M } from '@config/itineraires';
import { lireMarkdown } from '@lib/frontmatter';
import { lireGpx, mesurerTrace, simplifier } from '@lib/gpx';
import {
  HAUTEUR_DIAPOSITIVE,
  LARGEUR_DIAPOSITIVE,
  carrouselItineraire,
  carrouselSemaine,
  compteInstagram,
  diapositiveActu,
  diapositivePortrait,
  evenementsDeLaSemaine,
  itineraireDeLaSemaine,
  legendeActu,
  legendeItineraire,
  legendePortrait,
  legendeSemaine,
  publicationDuVendredi,
  semaineAPreparer,
  semaineDe,
  type ActeurInstagram,
  type ActuInstagram,
  type ItineraireInstagram,
  type Ressources,
} from '@lib/instagram';
import { schemaActeur } from '@schemas/acteur';
import { schemaActu } from '@schemas/actu';
import { schemaEvenement, type Evenement } from '@schemas/evenement';
import { schemaItineraire } from '@schemas/itineraire';

const RACINE = join(import.meta.dirname, '..');
const CONTENUS = join(RACINE, 'src/content');
const POLICES = join(RACINE, 'node_modules/@fontsource-variable');

async function lireDossier(dossier: string): Promise<{ fichier: string; source: string }[]> {
  const fichiers = (await readdir(dossier)).filter((fichier) => fichier.endsWith('.md')).sort();
  return Promise.all(
    fichiers.map(async (fichier) => ({
      fichier,
      source: await readFile(join(dossier, fichier), 'utf8'),
    })),
  );
}

async function lireEvenements(): Promise<Evenement[]> {
  const fichiers = await lireDossier(join(CONTENUS, 'evenements'));
  return fichiers.map(({ fichier, source }) => {
    const resultat = schemaEvenement.safeParse(lireMarkdown(source).donnees);
    if (!resultat.success) {
      throw new Error(`${fichier} : fiche invalide, lancer pnpm test. ${resultat.error.message}`);
    }
    return resultat.data;
  });
}

function valider<T>(
  fichier: string,
  resultat: { success: true; data: T } | { success: false; error: { message: string } },
): T {
  if (!resultat.success) {
    throw new Error(`${fichier} : fiche invalide, lancer pnpm test. ${resultat.error.message}`);
  }
  return resultat.data;
}

const sansExtension = (fichier: string): string => fichier.replace(/\.md$/, '');

/** Acteurs de l'annuaire, avec leur compte Instagram d'après le champ `reseaux` de leur fiche. */
async function lireActeurs(): Promise<ActeurInstagram[]> {
  const fichiers = await lireDossier(join(CONTENUS, 'acteurs'));
  return fichiers.map(({ fichier, source }) => {
    const acteur = valider(fichier, schemaActeur.safeParse(lireMarkdown(source).donnees));
    return {
      slug: sansExtension(fichier),
      nom: acteur.nom,
      categories: acteur.categories,
      commune: acteur.commune,
      departement: acteur.departement,
      services: acteur.services,
      disciplines: acteur.disciplines,
      statut: acteur.statut,
      compte: compteInstagram(acteur.reseaux),
    };
  });
}

async function lireActus(): Promise<ActuInstagram[]> {
  const fichiers = await lireDossier(join(CONTENUS, 'actus'));
  return fichiers.map(({ fichier, source }) => {
    const actu = valider(fichier, schemaActu.safeParse(lireMarkdown(source).donnees));
    return {
      slug: sansExtension(fichier),
      titre: actu.titre,
      date: actu.date,
      resume: actu.resume,
      departement: actu.departement,
      source_nom: actu.source_nom,
      statut: actu.statut,
    };
  });
}

/** Fiche de l'itinéraire, complétée par les mesures et le tracé simplifié de sa trace GPX. */
async function lireItineraire(slug: string): Promise<ItineraireInstagram> {
  const dossier = join(CONTENUS, 'itineraires');
  const fiche = valider(
    `${slug}.md`,
    schemaItineraire.safeParse(
      lireMarkdown(await readFile(join(dossier, `${slug}.md`), 'utf8')).donnees,
    ),
  );
  const trace = lireGpx(await readFile(join(dossier, `${slug}.gpx`), 'utf8'));
  const mesures = mesurerTrace(trace);
  return {
    slug,
    ...fiche,
    distanceKm: mesures.distanceKm,
    deniveleM: mesures.deniveleM,
    trace: trace.map((segment) => simplifier(segment, TOLERANCE_SIMPLIFICATION_M * 2)),
  };
}

/** Slugs et statuts des itinéraires, sans lire les traces. */
async function lireStatutsItineraires(): Promise<
  { slug: string; statut: ItineraireInstagram['statut'] }[]
> {
  const fichiers = await lireDossier(join(CONTENUS, 'itineraires'));
  return fichiers.map(({ fichier, source }) => ({
    slug: sansExtension(fichier),
    statut: valider(fichier, schemaItineraire.safeParse(lireMarkdown(source).donnees)).statut,
  }));
}

/** Capture chaque diapositive en PNG et écrit la légende dans le dossier donné. */
async function ecrireLot(
  onglet: Page,
  dossier: string,
  diapositives: readonly string[],
  legende: string,
): Promise<void> {
  await mkdir(dossier, { recursive: true });
  for (const [index, html] of diapositives.entries()) {
    // Écrite sur disque pour que les polices et images locales (file://) se chargent.
    const fichierHtml = join(dossier, `.${String(index + 1).padStart(2, '0')}.html`);
    await writeFile(fichierHtml, html);
    await onglet.goto(pathToFileURL(fichierHtml).href);
    await onglet.evaluate(() => document.fonts.ready.then(() => undefined));
    await onglet.screenshot({ path: join(dossier, `${String(index + 1).padStart(2, '0')}.png`) });
    await rm(fichierHtml);
  }
  await writeFile(join(dossier, 'legende.txt'), `${legende}\n`);
  console.log(
    `${String(diapositives.length)} image${diapositives.length > 1 ? 's' : ''} et la légende dans ${
      relative(process.cwd(), dossier) || '.'
    }/`,
  );
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { semaine: { type: 'string' }, sortie: { type: 'string' } },
  });
  const maintenant = new Date();
  const semaine =
    values.semaine === undefined ? semaineAPreparer(maintenant) : semaineDe(values.semaine);
  const sortie = values.sortie ?? join(RACINE, 'instagram', semaine.lundi);

  const ressources: Ressources = {
    policeTitres: pathToFileURL(
      join(POLICES, 'bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2'),
    ).href,
    policeTexte: pathToFileURL(
      join(POLICES, 'source-sans-3/files/source-sans-3-latin-wght-normal.woff2'),
    ).href,
    logo: (await readFile(join(RACINE, 'public/favicon.svg'), 'utf8')).replace(
      /<svg /,
      '<svg aria-hidden="true" ',
    ),
    urlImage: (chemin) => pathToFileURL(join(RACINE, 'public', chemin)).href,
  };

  const acteurs = await lireActeurs();
  const comptes = new Map(
    acteurs.flatMap((acteur) =>
      acteur.compte === undefined ? [] : [[acteur.slug, acteur.compte] as const],
    ),
  );
  const evenements = evenementsDeLaSemaine(await lireEvenements(), semaine, maintenant);
  const choisi = itineraireDeLaSemaine(await lireStatutsItineraires(), semaine);
  const itineraire = choisi === undefined ? undefined : await lireItineraire(choisi.slug);
  const vendredi = publicationDuVendredi(await lireActus(), acteurs, semaine);

  const navigateur = await chromium.launch();
  try {
    const onglet = await navigateur.newPage({
      viewport: { width: LARGEUR_DIAPOSITIVE, height: HAUTEUR_DIAPOSITIVE },
    });
    if (evenements.length === 0) {
      console.log(
        `Lundi : aucun événement du ${semaine.lundi} au ${semaine.dimanche}, pas de carrousel.`,
      );
    } else {
      await ecrireLot(
        onglet,
        join(sortie, '1-lundi-agenda'),
        carrouselSemaine(evenements, semaine, ressources),
        legendeSemaine(evenements, semaine, comptes),
      );
    }
    if (itineraire === undefined) {
      console.log('Mercredi : aucun itinéraire publié.');
    } else {
      await ecrireLot(
        onglet,
        join(sortie, '2-mercredi-itineraire'),
        carrouselItineraire(itineraire, ressources),
        legendeItineraire(itineraire),
      );
    }
    if (vendredi === undefined) {
      console.log('Vendredi : ni actu récente ni acteur publié.');
    } else if (vendredi.format === 'actu') {
      await ecrireLot(
        onglet,
        join(sortie, '3-vendredi-actu'),
        [diapositiveActu(vendredi.actu, ressources)],
        legendeActu(vendredi.actu),
      );
    } else {
      await ecrireLot(
        onglet,
        join(sortie, '3-vendredi-portrait'),
        [diapositivePortrait(vendredi.acteur, ressources)],
        legendePortrait(vendredi.acteur),
      );
    }
  } finally {
    await navigateur.close();
  }
}

await main();
