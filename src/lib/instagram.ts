/**
 * Publications Instagram du site (ADR 0042) : choix des contenus de la semaine, légendes et
 * diapositives HTML carrées de 1080 × 1080 px, capturées en images par `scripts/instagram.ts`.
 * Rien n'est publié automatiquement : l'administrateur relit le lot et le programme lui-même.
 */
import {
  LIBELLES_CATEGORIE_ACTEUR,
  LIBELLES_DISCIPLINE,
  LIBELLES_SERVICE,
  type CategorieActeur,
  type Discipline,
  type Service,
} from '@config/acteurs';
import { DEPARTEMENTS, type CodeDepartement } from '@config/departements';
import {
  LIBELLES_PRATIQUE_EVENEMENT,
  LIBELLES_TYPE_EVENEMENT,
  type PratiqueEvenement,
  type TypeEvenement,
} from '@config/evenements';
import {
  LIBELLES_DIFFICULTE,
  LIBELLES_FORME,
  LIBELLES_PRATIQUE_ITINERAIRE,
  LICENCES,
  type Difficulte,
  type Forme,
  type LicenceTrace,
  type PratiqueItineraire,
} from '@config/itineraires';
import { SITE } from '@config/site';
import type { StatutActeur, StatutActu, StatutEvenement, StatutItineraire } from '@config/statuts';
import {
  formaterDate,
  formaterHeure,
  formaterJourMois,
  formaterPlage,
  formaterSemaine,
  jourCivil,
  pastilleDate,
} from './dates';
import {
  estActeurVisible,
  estActuVisible,
  estEvenementVisible,
  estItineraireVisible,
} from './publication';

/** Format carré, le même sur Instagram et Facebook. */
export const LARGEUR_DIAPOSITIVE = 1080;
export const HAUTEUR_DIAPOSITIVE = 1080;

/** Un carrousel compte au plus 10 images sur les applications : la couverture et 9 événements. */
export const EVENEMENTS_PAR_CARROUSEL = 9;

export interface EvenementInstagram {
  titre: string;
  type: TypeEvenement;
  pratiques?: readonly PratiqueEvenement[] | undefined;
  debut: Date;
  fin?: Date | undefined;
  lieu: string;
  commune: string;
  departement: CodeDepartement;
  organisateur?: string | undefined;
  tarif?: string | undefined;
  image?: { src: string; alt: string; credit: string } | undefined;
  statut: StatutEvenement;
}

export interface Semaine {
  /** Lundi et dimanche, jours civils `AAAA-MM-JJ` à Paris. */
  lundi: string;
  dimanche: string;
}

const JOUR = /^\d{4}-\d{2}-\d{2}$/;

/** Midi UTC d'un jour civil : le même jour à Paris, quelle que soit l'heure d'été. */
function midi(jour: string): Date {
  if (!JOUR.test(jour) || Number.isNaN(Date.parse(`${jour}T12:00:00Z`))) {
    throw new RangeError(`Jour AAAA-MM-JJ attendu : « ${jour} ».`);
  }
  return new Date(`${jour}T12:00:00Z`);
}

function ajouterJours(jour: string, jours: number): string {
  const date = midi(jour);
  date.setUTCDate(date.getUTCDate() + jours);
  return date.toISOString().slice(0, 10);
}

/** Semaine du lundi au dimanche qui contient le jour donné. */
export function semaineDe(jour: string): Semaine {
  const decalage = (midi(jour).getUTCDay() + 6) % 7;
  const lundi = ajouterJours(jour, -decalage);
  return { lundi, dimanche: ajouterJours(lundi, 6) };
}

/**
 * Semaine à préparer : la semaine en cours du lundi au vendredi, la suivante le week-end,
 * quand on prépare le carrousel du lundi.
 */
export function semaineAPreparer(maintenant: Date): Semaine {
  const jour = jourCivil(maintenant);
  const jourSemaine = midi(jour).getUTCDay();
  return semaineDe(jourSemaine === 0 || jourSemaine === 6 ? ajouterJours(jour, 2) : jour);
}

/** Événements visibles sur le site qui ont lieu, au moins en partie, pendant la semaine. */
export function evenementsDeLaSemaine<T extends EvenementInstagram>(
  evenements: readonly T[],
  semaine: Semaine,
  maintenant: Date,
): T[] {
  return evenements
    .filter(
      (evenement) =>
        estEvenementVisible(evenement, maintenant) &&
        jourCivil(evenement.debut) <= semaine.dimanche &&
        jourCivil(evenement.fin ?? evenement.debut) >= semaine.lundi,
    )
    .toSorted((a, b) => a.debut.getTime() - b.debut.getTime());
}

const CHEMINS_RESERVES = new Set(['p', 'reel', 'reels', 'explore', 'stories', 'tv']);

/** Compte Instagram d'une structure, d'après les liens de sa fiche : « @becycles.clermont ». */
export function compteInstagram(reseaux: readonly string[] | undefined): string | undefined {
  for (const lien of reseaux ?? []) {
    const compte = /^https?:\/\/(?:www\.)?instagram\.com\/([A-Za-z0-9._]+)\/?(?:[?#].*)?$/.exec(
      lien,
    )?.[1];
    if (compte !== undefined && !CHEMINS_RESERVES.has(compte.toLowerCase())) {
      return `@${compte}`;
    }
  }
  return undefined;
}

const DANS_DEPARTEMENT = {
  '63': 'dans le Puy-de-Dôme',
  '03': "dans l'Allier",
  '15': 'dans le Cantal',
  '43': 'en Haute-Loire',
} as const satisfies Record<CodeDepartement, string>;

/** « dans le Puy-de-Dôme », « dans le Puy-de-Dôme et dans l'Allier », dans l'ordre de la config. */
function lieuDesEvenements(evenements: readonly EvenementInstagram[]): string {
  const codes = new Set(evenements.map((evenement) => evenement.departement));
  const lieux = (Object.keys(DEPARTEMENTS) as CodeDepartement[])
    .filter((code) => codes.has(code))
    .map((code) => DANS_DEPARTEMENT[code]);
  const dernier = lieux.pop() ?? DANS_DEPARTEMENT['63'];
  return lieux.length === 0 ? dernier : `${lieux.join(', ')} et ${dernier}`;
}

/** « sam. 14 nov. » */
function dateCourte(date: Date): string {
  const { jourSemaine, jour, mois } = pastilleDate(date);
  return `${jourSemaine} ${jour} ${mois}`;
}

/** Horaire d'une diapositive : « 10 h 30 – 16 h 30 », ou la plage complète sur plusieurs jours. */
export function horaire(evenement: Pick<EvenementInstagram, 'debut' | 'fin'>): string {
  const { debut, fin } = evenement;
  if (fin === undefined) {
    return formaterHeure(debut);
  }
  if (jourCivil(debut) === jourCivil(fin)) {
    return `${formaterHeure(debut)} – ${formaterHeure(fin)}`;
  }
  return formaterPlage(debut, fin);
}

const HASHTAGS_PRATIQUE = {
  route: '#VeloRoute',
  gravel: '#Gravel',
  vtt: '#VTT',
  'cyclo-cross': '#CycloCross',
} as const satisfies Record<PratiqueEvenement, string>;

/** Hashtags : 3 locaux, puis ceux des pratiques de la semaine, sans doublon. */
function hashtags(evenements: readonly EvenementInstagram[]): string {
  const pratiques = new Set(evenements.flatMap((evenement) => evenement.pratiques ?? []));
  return [
    '#Velo',
    '#PuyDeDome',
    '#Auvergne',
    ...[...pratiques].map((pratique) => HASHTAGS_PRATIQUE[pratique]),
  ].join(' ');
}

/**
 * Légende du carrousel « Cette semaine à vélo » : une ligne par événement, l'organisateur
 * tagué quand sa fiche donne son compte Instagram, puis le renvoi au site et les hashtags.
 * `comptes` associe le slug d'un acteur à son compte (« @… »).
 */
export function legendeSemaine(
  evenements: readonly EvenementInstagram[],
  semaine: Semaine,
  comptes: ReadonlyMap<string, string>,
): string {
  const periode = formaterSemaine(midi(semaine.lundi), midi(semaine.dimanche));
  if (evenements.length === 0) {
    throw new RangeError(`Aucun événement ${periode} : pas de carrousel cette semaine.`);
  }
  const lignes = evenements.map((evenement) => {
    const compte =
      evenement.organisateur === undefined ? undefined : comptes.get(evenement.organisateur);
    const annule = evenement.statut === 'annule' ? 'ANNULÉ · ' : '';
    return `• ${annule}${dateCourte(evenement.debut)} · ${evenement.titre}, ${evenement.commune}${
      compte === undefined ? '' : ` ${compte}`
    }`;
  });
  return [
    `Cette semaine à vélo ${lieuDesEvenements(evenements)}, ${periode} :`,
    '',
    ...lignes,
    '',
    'Horaires, tarifs et inscriptions sur le site : lien en bio.',
    `Un événement à ajouter ? Proposez-le sur ${new URL(SITE.url).host}.`,
    '',
    hashtags(evenements),
  ].join('\n');
}

const ENTITES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function echapperHtml(texte: string): string {
  return texte.replace(/[&<>"']/g, (caractere) => ENTITES[caractere] ?? caractere);
}

/** Ressources des diapositives, fournies par le script : polices, logo et images du site. */
export interface Ressources {
  /** URL des fichiers woff2 des deux polices du site. */
  policeTitres: string;
  policeTexte: string;
  /** Balisage SVG du logo (`public/favicon.svg`). */
  logo: string;
  /** URL d'une image du site à partir de son chemin public (« /evenements/….webp »). */
  urlImage: (chemin: string) => string;
}

/** Couleurs des types d'événement (ADR 0039), reprises de `src/styles/tokens.css`. */
const COULEURS_TYPE = {
  sortie: '#2d6a3e',
  randonnee: '#0f6b70',
  'social-ride': '#a3285a',
  course: '#b3261e',
  velorution: '#5b3f9b',
  bourse: '#e8b04a',
  'fete-du-velo': '#1d5e8a',
  'atelier-reparation': '#7a4a26',
  formation: '#475867',
  conference: '#475867',
  'reunion-publique': '#475867',
} as const satisfies Record<TypeEvenement, string>;

function contrasteType(type: TypeEvenement): string {
  return type === 'bourse' ? '#22303a' : '#ffffff';
}

const RELIEF =
  '<svg class="relief" viewBox="0 0 320 24" preserveAspectRatio="none" aria-hidden="true">' +
  '<path d="M0 24V16c30-4 50-9 80-8s50 8 80 5 50-10 80-9 50 6 80 8v12Z"/></svg>';

function page(ressources: Ressources, classe: string, corps: string): string {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<style>
@font-face { font-family: 'Titres'; font-weight: 200 800; src: url('${ressources.policeTitres}') format('woff2-variations'); }
@font-face { font-family: 'Texte'; font-weight: 200 900; src: url('${ressources.policeTexte}') format('woff2-variations'); }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${String(LARGEUR_DIAPOSITIVE)}px; height: ${String(HAUTEUR_DIAPOSITIVE)}px; }
body { position: relative; overflow: hidden; font-family: 'Texte', sans-serif; font-size: 40px; line-height: 1.3; color: #22303a; background: #f4f6f5; }
.diapo { position: absolute; inset: 0; display: flex; flex-direction: column; padding: 64px 80px; }
.marque { display: flex; align-items: center; gap: 24px; font-family: 'Titres', sans-serif; font-weight: 700; font-size: 40px; }
.marque svg { width: 76px; height: 76px; flex: none; }
.titre { font-family: 'Titres', sans-serif; font-weight: 800; line-height: 1.05; letter-spacing: -0.01em; }
.pied { margin-top: auto; display: flex; justify-content: space-between; align-items: flex-end; font-weight: 600; font-size: 34px; }
.relief { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 120px; fill: #a9cdb2; }
.couverture { background: #22303a; color: #ffffff; }
.couverture .relief { fill: #2d6a3e; }
.couverture .surtitre { margin-top: 70px; font-size: 40px; font-weight: 600; color: #e8b04a; text-transform: uppercase; letter-spacing: 0.08em; }
.couverture .titre { margin-top: 16px; font-size: 112px; }
.couverture .periode { margin-top: 32px; font-size: 44px; font-weight: 600; }
.couverture .compte { margin-top: 16px; font-size: 40px; color: #d6dee3; }
.couverture .pied { position: relative; z-index: 1; padding-top: 24px; padding-bottom: 96px; }
.evenement .bandeau { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 40px; }
.etiquette { display: inline-block; padding: 10px 26px; border-radius: 12px; font-weight: 700; font-size: 34px; background: #22303a; color: #ffffff; }
.etiquette.annule { background: #a3201a; }
.evenement .date { margin-top: 32px; font-family: 'Titres', sans-serif; font-weight: 800; font-size: 56px; line-height: 1.1; color: #a8401a; }
.evenement .titre { margin-top: 16px; font-size: 60px; }
.evenement .titre.long { font-size: 48px; }
.evenement .titre.barre { text-decoration: line-through; }
.evenement .infos { margin-top: 24px; display: grid; gap: 6px; font-size: 38px; }
.evenement .infos .doux { color: #56626c; }
.evenement .image { margin-top: 24px; flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
.evenement .image img { flex: 1 1 0; min-height: 0; width: 100%; object-fit: contain; object-position: left center; border-radius: 16px; }
.evenement .image p { font-size: 26px; color: #56626c; }
.evenement .pied { position: relative; z-index: 1; padding-top: 24px; padding-bottom: 72px; }
.surtitre { margin-top: 56px; font-size: 36px; font-weight: 700; color: #a8401a; text-transform: uppercase; letter-spacing: 0.08em; }
.itineraire .titre, .actu .titre, .portrait .titre { margin-top: 12px; font-size: 72px; }
.itineraire .titre.long, .actu .titre.long, .portrait .titre.long { font-size: 56px; }
.itineraire .bandeau, .portrait .bandeau { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 28px; }
.carte { margin-top: 24px; flex: 1 1 0; min-height: 0; display: flex; align-items: center; justify-content: center; border-radius: 16px; background: #ffffff; }
.trace { width: 100%; height: 100%; }
.trace polyline { fill: none; stroke: #2d6a3e; stroke-width: 10; stroke-linecap: round; stroke-linejoin: round; }
.trace circle { fill: #a8401a; stroke: #ffffff; stroke-width: 6; }
.fiche { margin-top: 40px; display: grid; gap: 18px; font-size: 42px; }
.fiche div { display: flex; justify-content: space-between; gap: 32px; border-bottom: 2px solid #d6dee3; padding-bottom: 14px; }
.fiche dt { color: #56626c; }
.fiche dd { margin: 0; font-weight: 700; text-align: right; }
.resume { margin-top: 36px; font-size: 40px; line-height: 1.4; }
.resume.long { font-size: 34px; }
.commune { margin-top: 16px; font-size: 44px; font-weight: 600; color: #56626c; }
.offre { margin-top: 36px; padding-left: 1.1em; display: grid; gap: 8px; font-size: 40px; }
.itineraire .pied, .actu .pied, .portrait .pied { position: relative; z-index: 1; padding-top: 24px; padding-bottom: 72px; gap: 24px; }
.itineraire .pied span:first-child, .actu .pied span:first-child { font-size: 28px; font-weight: 400; color: #56626c; }
</style>
</head>
<body><div class="diapo ${classe}">${corps}</div>${RELIEF}</body>
</html>
`;
}

function marque(ressources: Ressources): string {
  return `<div class="marque">${ressources.logo}<span>${echapperHtml(SITE.nom)}</span></div>`;
}

const SITE_AFFICHE = new URL(SITE.url).host;

/** Diapositive de couverture du carrousel « Cette semaine à vélo ». */
export function diapositiveCouverture(
  evenements: readonly EvenementInstagram[],
  semaine: Semaine,
  ressources: Ressources,
): string {
  const periode = formaterSemaine(midi(semaine.lundi), midi(semaine.dimanche));
  const nombre = evenements.length;
  const enPlus = nombre - EVENEMENTS_PAR_CARROUSEL;
  const compte = `${String(nombre)} rendez-vous ${lieuDesEvenements(evenements)}${
    enPlus > 0 ? `, dont ${String(enPlus)} à retrouver sur le site` : ''
  }`;
  return page(
    ressources,
    'couverture',
    `${marque(ressources)}
<p class="surtitre">L'agenda vélo</p>
<h1 class="titre">Cette semaine à vélo</h1>
<p class="periode">${echapperHtml(periode.charAt(0).toUpperCase() + periode.slice(1))}</p>
<p class="compte">${echapperHtml(compte)}</p>
<div class="pied"><span>${SITE_AFFICHE}</span><span>Faites défiler →</span></div>`,
  );
}

/** Diapositive d'un événement : type, date, titre, lieu, horaire, tarif et affiche créditée. */
export function diapositiveEvenement(
  evenement: EvenementInstagram,
  position: { rang: number; total: number },
  ressources: Ressources,
): string {
  const date = formaterJourMois(evenement.debut);
  const annule = evenement.statut === 'annule';
  const etiquettes = [
    `<span class="etiquette" style="background:${COULEURS_TYPE[evenement.type]};color:${contrasteType(evenement.type)}">${echapperHtml(LIBELLES_TYPE_EVENEMENT[evenement.type])}</span>`,
    ...(evenement.pratiques ?? []).map(
      (pratique) =>
        `<span class="etiquette">${echapperHtml(LIBELLES_PRATIQUE_EVENEMENT[pratique])}</span>`,
    ),
    ...(annule ? ['<span class="etiquette annule">Annulé</span>'] : []),
  ];
  const classesTitre = [
    'titre',
    ...(evenement.titre.length > 55 ? ['long'] : []),
    ...(annule ? ['barre'] : []),
  ].join(' ');
  const image =
    evenement.image === undefined
      ? ''
      : `<div class="image"><img src="${echapperHtml(ressources.urlImage(evenement.image.src))}" alt="${echapperHtml(evenement.image.alt)}"><p>Image : ${echapperHtml(evenement.image.credit)}</p></div>`;
  return page(
    ressources,
    'evenement',
    `${marque(ressources)}
<div class="bandeau">${etiquettes.join('')}</div>
<p class="date">${echapperHtml(date.charAt(0).toUpperCase() + date.slice(1))}</p>
<h1 class="${classesTitre}">${echapperHtml(evenement.titre)}</h1>
<div class="infos">
<p>${echapperHtml(`${evenement.lieu}, ${evenement.commune}`)}</p>
<p class="doux">${echapperHtml(horaire(evenement))}${evenement.tarif === undefined ? '' : ` · ${echapperHtml(evenement.tarif)}`}</p>
</div>
${image}
<div class="pied"><span>Détails sur ${SITE_AFFICHE}</span><span>${String(position.rang)}/${String(position.total)}</span></div>`,
  );
}

/** Carrousel complet : la couverture, puis un événement par diapositive, 9 au plus. */
export function carrouselSemaine(
  evenements: readonly EvenementInstagram[],
  semaine: Semaine,
  ressources: Ressources,
): string[] {
  if (evenements.length === 0) {
    throw new RangeError('Aucun événement cette semaine : pas de carrousel.');
  }
  const retenus = evenements.slice(0, EVENEMENTS_PAR_CARROUSEL);
  const total = retenus.length + 1;
  return [
    diapositiveCouverture(evenements, semaine, ressources),
    ...retenus.map((evenement, index) =>
      diapositiveEvenement(evenement, { rang: index + 2, total }, ressources),
    ),
  ];
}

/* Formats du mercredi et du vendredi (stratégie Instagram) : l'itinéraire de la semaine, puis
 * une actu ou un portrait d'acteur. Les contenus tournent d'une semaine à l'autre, sans état :
 * le rang de la semaine suffit à savoir lequel présenter. */

/** Lundi de référence des rotations : la semaine du 5 janvier 2026 porte le rang 0. */
const LUNDI_REFERENCE = '2026-01-05';
const SEMAINE_MS = 7 * 24 * 60 * 60 * 1000;

/** Rang de la semaine depuis la référence (négatif avant), pour faire tourner les contenus. */
export function rangSemaine(semaine: Semaine): number {
  return Math.round((midi(semaine.lundi).getTime() - midi(LUNDI_REFERENCE).getTime()) / SEMAINE_MS);
}

function modulo(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/** Jour de la semaine à préparer : 0 pour le lundi, 2 pour le mercredi, 4 pour le vendredi. */
export function jourDeLaSemaine(semaine: Semaine, decalage: number): string {
  return ajouterJours(semaine.lundi, decalage);
}

const HASHTAG_DEPARTEMENT = {
  '63': '#PuyDeDome',
  '03': '#Allier',
  '15': '#Cantal',
  '43': '#HauteLoire',
} as const satisfies Record<CodeDepartement, string>;

function hashtagsLocaux(
  departement: CodeDepartement | undefined,
  autres: readonly string[] = [],
): string {
  return ['#Velo', HASHTAG_DEPARTEMENT[departement ?? '63'], '#Auvergne', ...autres].join(' ');
}

const nombre = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export interface PointCarte {
  lat: number;
  lon: number;
}

export interface ItineraireInstagram {
  slug: string;
  titre: string;
  pratique: PratiqueItineraire;
  difficulte: Difficulte;
  forme: Forme;
  balise: boolean;
  commune: string;
  departement: CodeDepartement;
  depart?: string | undefined;
  auteur: string;
  licence: LicenceTrace;
  statut: StatutItineraire;
  distanceKm: number;
  deniveleM?: number | undefined;
  /** Trace simplifiée, un tableau de points par segment. */
  trace: readonly (readonly PointCarte[])[];
}

/** Itinéraire de la semaine : les parcours publiés, par ordre de slug, un par semaine à tour de rôle. */
export function itineraireDeLaSemaine<T extends Pick<ItineraireInstagram, 'slug' | 'statut'>>(
  itineraires: readonly T[],
  semaine: Semaine,
): T | undefined {
  const visibles = itineraires
    .filter((itineraire) => estItineraireVisible(itineraire.statut))
    .toSorted((a, b) => a.slug.localeCompare(b.slug));
  if (visibles.length === 0) {
    return undefined;
  }
  return visibles[modulo(rangSemaine(semaine), visibles.length)];
}

/**
 * Tracé SVG d'une trace, ajusté à la boîte donnée, en projection équirectangulaire autour de
 * son centre (suffisant à l'échelle d'une balade), avec un point au départ.
 */
export function traceSvg(
  trace: readonly (readonly PointCarte[])[],
  largeur: number,
  hauteur: number,
): string {
  const points = trace.flat();
  const premier = points[0];
  if (premier === undefined) {
    return '';
  }
  const lats = points.map((point) => point.lat);
  const lons = points.map((point) => point.lon);
  const k = Math.cos((((Math.min(...lats) + Math.max(...lats)) / 2) * Math.PI) / 180);
  const xs = lons.map((lon) => lon * k);
  const ys = lats.map((lat) => -lat);
  const [xMin, xMax, yMin, yMax] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const marge = 24;
  const echelle = Math.min(
    (largeur - 2 * marge) / Math.max(xMax - xMin, 1e-9),
    (hauteur - 2 * marge) / Math.max(yMax - yMin, 1e-9),
  );
  const dx = (largeur - (xMax - xMin) * echelle) / 2;
  const dy = (hauteur - (yMax - yMin) * echelle) / 2;
  const projeter = (point: PointCarte): string =>
    `${String(Math.round(((point.lon * k - xMin) * echelle + dx) * 10) / 10)},${String(
      Math.round(((-point.lat - yMin) * echelle + dy) * 10) / 10,
    )}`;
  const lignes = trace
    .filter((segment) => segment.length > 1)
    .map((segment) => `<polyline points="${segment.map(projeter).join(' ')}"/>`)
    .join('');
  const [x, y] = projeter(premier).split(',');
  return `<svg class="trace" viewBox="0 0 ${String(largeur)} ${String(hauteur)}" aria-hidden="true">${lignes}<circle cx="${String(x)}" cy="${String(y)}" r="14"/></svg>`;
}

function phraseParcours(itineraire: ItineraireInstagram): string {
  const denivele =
    itineraire.deniveleM === undefined
      ? ''
      : ` et ${nombre.format(itineraire.deniveleM)} m de dénivelé positif`;
  return `${LIBELLES_PRATIQUE_ITINERAIRE[itineraire.pratique]}, ${LIBELLES_FORME[itineraire.forme].toLowerCase()} de ${nombre.format(itineraire.distanceKm)} km${denivele}, au départ de ${itineraire.commune}.`;
}

function creditTrace(itineraire: ItineraireInstagram): string {
  return `Trace : ${itineraire.auteur}, ${LICENCES[itineraire.licence].libelle}`;
}

/** Légende de l'itinéraire de la semaine. */
export function legendeItineraire(itineraire: ItineraireInstagram): string {
  return [
    `L'itinéraire de la semaine : ${itineraire.titre}.`,
    '',
    `${phraseParcours(itineraire)} ${
      itineraire.balise ? 'Balisé sur le terrain.' : 'Non balisé : suivez la trace GPX.'
    } Difficulté : ${LIBELLES_DIFFICULTE[itineraire.difficulte].toLowerCase()}.`,
    `${creditTrace(itineraire)}.`,
    '',
    'Carte et trace GPX sur le site : lien en bio.',
    '',
    hashtagsLocaux(itineraire.departement, [HASHTAGS_PRATIQUE[itineraire.pratique]]),
  ].join('\n');
}

/** Carrousel de l'itinéraire : la carte de la trace, puis la fiche du parcours. */
export function carrouselItineraire(
  itineraire: ItineraireInstagram,
  ressources: Ressources,
): string[] {
  const etiquettes = [
    LIBELLES_PRATIQUE_ITINERAIRE[itineraire.pratique],
    LIBELLES_DIFFICULTE[itineraire.difficulte],
  ]
    .map((libelle) => `<span class="etiquette">${echapperHtml(libelle)}</span>`)
    .join('');
  const classesTitre = ['titre', ...(itineraire.titre.length > 40 ? ['long'] : [])].join(' ');
  const carte = page(
    ressources,
    'itineraire',
    `${marque(ressources)}
<p class="surtitre">L'itinéraire de la semaine</p>
<h1 class="${classesTitre}">${echapperHtml(itineraire.titre)}</h1>
<div class="bandeau">${etiquettes}</div>
<div class="carte">${traceSvg(itineraire.trace, 920, 520)}</div>
<div class="pied"><span>${echapperHtml(creditTrace(itineraire))}</span><span>1/2</span></div>`,
  );
  const lignes: [string, string][] = [
    ['Distance', `${nombre.format(itineraire.distanceKm)} km`],
    ...(itineraire.deniveleM === undefined
      ? []
      : ([['Dénivelé positif', `${nombre.format(itineraire.deniveleM)} m`]] as [string, string][])),
    ['Forme', LIBELLES_FORME[itineraire.forme]],
    [
      'Départ',
      itineraire.depart === undefined
        ? itineraire.commune
        : `${itineraire.depart}, ${itineraire.commune}`,
    ],
    ['Balisage', itineraire.balise ? 'Balisé sur le terrain' : 'Non balisé, suivre la trace'],
  ];
  const fiche = page(
    ressources,
    'itineraire',
    `${marque(ressources)}
<p class="surtitre">L'itinéraire de la semaine</p>
<h1 class="${classesTitre}">${echapperHtml(itineraire.titre)}</h1>
<dl class="fiche">${lignes
      .map(
        ([terme, valeur]) =>
          `<div><dt>${echapperHtml(terme)}</dt><dd>${echapperHtml(valeur)}</dd></div>`,
      )
      .join('')}</dl>
<div class="pied"><span>Trace GPX sur ${SITE_AFFICHE}</span><span>2/2</span></div>`,
  );
  return [carte, fiche];
}

export interface ActuInstagram {
  slug: string;
  titre: string;
  /** Jour civil `AAAA-MM-JJ`. */
  date: string;
  resume: string;
  departement?: CodeDepartement | undefined;
  source_nom?: string | undefined;
  statut: StatutActu;
}

export interface ActeurInstagram {
  slug: string;
  nom: string;
  categories: readonly CategorieActeur[];
  commune: string;
  departement: CodeDepartement;
  services?: readonly Service[] | undefined;
  disciplines?: readonly Discipline[] | undefined;
  statut: StatutActeur;
  /** Compte Instagram de la structure (« @… »), d'après sa fiche. */
  compte?: string | undefined;
}

export type PublicationVendredi =
  { format: 'actu'; actu: ActuInstagram } | { format: 'portrait'; acteur: ActeurInstagram };

/** Une actu est reprise le vendredi si elle a paru dans les 14 jours qui le précèdent. */
export const FRAICHEUR_ACTU_JOURS = 14;

/** Empreinte FNV-1a d'un slug : un ordre mêlé mais stable, pour varier catégories et communes. */
function empreinte(texte: string): number {
  let valeur = 0x811c9dc5;
  for (const caractere of texte) {
    valeur ^= caractere.codePointAt(0) ?? 0;
    valeur = Math.imul(valeur, 0x01000193) >>> 0;
  }
  return valeur;
}

/**
 * Publication du vendredi : une semaine sur deux l'actu la plus récente des 14 derniers jours,
 * l'autre un portrait d'acteur. Sans actu récente, c'est un portrait ; sans acteur, l'actu.
 * Les portraits suivent un ordre mêlé et stable, pour tourner entre catégories et communes.
 */
export function publicationDuVendredi(
  actus: readonly ActuInstagram[],
  acteurs: readonly ActeurInstagram[],
  semaine: Semaine,
): PublicationVendredi | undefined {
  const vendredi = jourDeLaSemaine(semaine, 4);
  const depuis = ajouterJours(vendredi, -FRAICHEUR_ACTU_JOURS);
  const actu = actus
    .filter((a) => estActuVisible(a.statut) && a.date > depuis && a.date <= vendredi)
    .toSorted((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))[0];
  const visibles = acteurs
    .filter((a) => estActeurVisible(a.statut))
    .toSorted((a, b) => empreinte(a.slug) - empreinte(b.slug) || a.slug.localeCompare(b.slug));
  const rang = rangSemaine(semaine);
  const acteur =
    visibles.length === 0 ? undefined : visibles[modulo(Math.floor(rang / 2), visibles.length)];
  if (actu !== undefined && (modulo(rang, 2) === 0 || acteur === undefined)) {
    return { format: 'actu', actu };
  }
  return acteur === undefined ? undefined : { format: 'portrait', acteur };
}

/** Légende de l'actu du vendredi : titre, résumé, source, renvoi au site. */
export function legendeActu(actu: ActuInstagram): string {
  return [
    actu.titre,
    '',
    actu.resume.replace(/\s+/g, ' ').trim(),
    ...(actu.source_nom === undefined ? [] : ['', `Source : ${actu.source_nom}.`]),
    '',
    'Détails sur le site : lien en bio.',
    '',
    hashtagsLocaux(actu.departement),
  ].join('\n');
}

/** Post de l'actu du vendredi : une seule image. */
export function diapositiveActu(actu: ActuInstagram, ressources: Ressources): string {
  const date = formaterDate(midi(actu.date));
  const resume = actu.resume.replace(/\s+/g, ' ').trim();
  const classesTitre = ['titre', ...(actu.titre.length > 60 ? ['long'] : [])].join(' ');
  return page(
    ressources,
    'actu',
    `${marque(ressources)}
<p class="surtitre">L'actu vélo · ${echapperHtml(date)}</p>
<h1 class="${classesTitre}">${echapperHtml(actu.titre)}</h1>
<p class="resume${resume.length > 280 ? ' long' : ''}">${echapperHtml(resume)}</p>
<div class="pied"><span>${actu.source_nom === undefined ? '' : `Source : ${echapperHtml(actu.source_nom)}`}</span><span>${SITE_AFFICHE}</span></div>`,
  );
}

function listeMinuscule(libelles: readonly string[]): string {
  const elements = libelles.map((libelle, index) =>
    index === 0 ? libelle : libelle.toLowerCase(),
  );
  const dernier = elements.pop();
  return elements.length === 0 ? (dernier ?? '') : `${elements.join(', ')} et ${String(dernier)}`;
}

/** Légende du portrait : ce qu'est la structure, ce qu'on y trouve, renvoi à sa fiche. */
export function legendePortrait(acteur: ActeurInstagram): string {
  const categories = listeMinuscule(acteur.categories.map((c) => LIBELLES_CATEGORIE_ACTEUR[c]));
  const offre =
    acteur.services !== undefined && acteur.services.length > 0
      ? `On y trouve : ${listeMinuscule(acteur.services.map((s) => LIBELLES_SERVICE[s])).toLowerCase()}.`
      : acteur.disciplines !== undefined && acteur.disciplines.length > 0
        ? `Disciplines : ${acteur.disciplines.map((d) => LIBELLES_DISCIPLINE[d]).join(', ')}.`
        : undefined;
  return [
    `Les acteurs du vélo : ${acteur.nom}${acteur.compte === undefined ? '' : ` ${acteur.compte}`}, à ${acteur.commune}.`,
    '',
    `${categories}.${offre === undefined ? '' : ` ${offre}`}`,
    'Adresse, horaires et contact sur sa fiche : lien en bio.',
    '',
    hashtagsLocaux(acteur.departement),
  ].join('\n');
}

/** Post du portrait d'acteur : une seule image, sans logo (son usage sur Instagram n'est pas couvert). */
export function diapositivePortrait(acteur: ActeurInstagram, ressources: Ressources): string {
  const etiquettes = acteur.categories
    .map((c) => `<span class="etiquette">${echapperHtml(LIBELLES_CATEGORIE_ACTEUR[c])}</span>`)
    .join('');
  const offre = [
    ...(acteur.services ?? []).map((s) => LIBELLES_SERVICE[s]),
    ...(acteur.disciplines ?? []).map((d) => LIBELLES_DISCIPLINE[d]),
  ].slice(0, 6);
  const classesTitre = ['titre', ...(acteur.nom.length > 40 ? ['long'] : [])].join(' ');
  return page(
    ressources,
    'portrait',
    `${marque(ressources)}
<p class="surtitre">Les acteurs du vélo</p>
<h1 class="${classesTitre}">${echapperHtml(acteur.nom)}</h1>
<p class="commune">${echapperHtml(acteur.commune)}</p>
<div class="bandeau">${etiquettes}</div>
${offre.length === 0 ? '' : `<ul class="offre">${offre.map((o) => `<li>${echapperHtml(o)}</li>`).join('')}</ul>`}
<div class="pied"><span>Sa fiche sur ${SITE_AFFICHE}</span></div>`,
  );
}
