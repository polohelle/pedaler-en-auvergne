/**
 * Questions fréquentes (ADR 0047) : les questions que l'on pose à un moteur de recherche ou à
 * un assistant au moment où l'on cherche un atelier, une sortie ou un parcours. Chaque réponse
 * commence par l'essentiel, s'appuie sur les chiffres réels des contenus publiés et renvoie
 * vers la rubrique utile. Rien n'est écrit en dur qui puisse vieillir.
 */
import type { CategorieActeur } from '@config/acteurs';
import type { TypeEvenement } from '@config/evenements';

/** Nombres comptés sur les contenus publiés à la construction. */
export interface ComptesQuestions {
  /** Magasins, réparateurs et ateliers participatifs. */
  reparation: number;
  ateliersParticipatifs: number;
  velosEcoles: number;
  clubs: number;
  rendezVous: number;
  /** Bourses aux vélos à venir. */
  bourses: number;
  parcours: number;
}

/** Catégories d'acteurs chez qui l'on peut faire réparer un vélo. */
const CATEGORIES_REPARATION: readonly CategorieActeur[] = [
  'magasin',
  'reparateur',
  'atelier-participatif',
];

/** Compte, sur les contenus publiés, ce dont les réponses ont besoin. */
export function comptesQuestions(contenus: {
  acteurs: readonly { categories: readonly CategorieActeur[] }[];
  evenementsAVenir: readonly { type: TypeEvenement }[];
  parcours: number;
}): ComptesQuestions {
  const nombre = (categorie: CategorieActeur) =>
    contenus.acteurs.filter((a) => a.categories.includes(categorie)).length;
  return {
    reparation: contenus.acteurs.filter((a) =>
      a.categories.some((c) => CATEGORIES_REPARATION.includes(c)),
    ).length,
    ateliersParticipatifs: nombre('atelier-participatif'),
    velosEcoles: nombre('velo-ecole'),
    clubs: nombre('club-sportif'),
    rendezVous: contenus.evenementsAVenir.length,
    bourses: contenus.evenementsAVenir.filter((e) => e.type === 'bourse').length,
    parcours: contenus.parcours,
  };
}

/** Un lien de la réponse vers la rubrique qui la complète. */
export interface LienReponse {
  texte: string;
  href: string;
}

export interface QuestionFrequente {
  /** Ancre de la question dans la page. */
  id: string;
  question: string;
  /** Réponse en texte brut : la première phrase répond directement. */
  reponse: string;
  liens: LienReponse[];
}

/** « 1 club », « 3 clubs », « aucun club » : nombre et nom accordés. */
export function compter(n: number, singulier: string, pluriel: string): string {
  if (n === 0) return `aucun ${singulier}`;
  return `${String(n)} ${n > 1 ? pluriel : singulier}`;
}

/** Questions fréquentes, dans l'ordre d'affichage : d'abord le cycliste, puis la structure. */
export function questionsFrequentes(c: ComptesQuestions): QuestionFrequente[] {
  const ateliers =
    c.ateliersParticipatifs > 0
      ? ` Pour apprendre à réparer soi-même, l'annuaire recense ${compter(c.ateliersParticipatifs, 'atelier participatif', 'ateliers participatifs')}, où l'on répare son vélo avec des bénévoles et des outils partagés.`
      : '';
  const bourses =
    c.bourses > 0
      ? `L'agenda annonce ${compter(c.bourses, 'bourse aux vélos', 'bourses aux vélos')} à venir : c'est le moyen le plus sûr d'acheter un vélo d'occasion vérifié, à petit prix.`
      : "Les bourses aux vélos, annoncées dans l'agenda dès qu'elles sont connues, sont le moyen le plus sûr d'acheter un vélo d'occasion vérifié, à petit prix.";

  return [
    {
      id: 'reparer',
      question: 'Où faire réparer son vélo en Auvergne ?',
      reponse: `L'annuaire réunit ${compter(c.reparation, 'magasin, réparateur ou atelier', 'magasins, réparateurs et ateliers')} du Puy-de-Dôme, de l'Allier, du Cantal et de la Haute-Loire, avec leurs coordonnées et leur position sur la carte.${ateliers} Certains réparateurs se déplacent à domicile : leur fiche ne donne alors que leur commune.`,
      liens: [
        { texte: "Chercher un réparateur dans l'annuaire", href: '/annuaire/' },
        { texte: 'Le vélo commune par commune', href: '/communes/' },
      ],
    },
    {
      id: 'rouler-en-groupe',
      question: 'Où trouver une sortie vélo en groupe ?',
      reponse: `L'agenda compte ${compter(c.rendezVous, 'rendez-vous à venir', 'rendez-vous à venir')} : balades, social rides, randonnées, sorties de clubs et vélorutions, ouverts à tous sauf mention contraire. Pour rouler toute l'année, l'annuaire présente aussi ${compter(c.clubs, 'club sportif', 'clubs sportifs')}, avec la ou les disciplines pratiquées.`,
      liens: [
        { texte: 'Voir les prochains rendez-vous', href: '/agenda/' },
        { texte: 'Trouver un club', href: '/annuaire/#club-sportif' },
      ],
    },
    {
      id: 'apprendre',
      question: 'Où apprendre à faire du vélo, enfant ou adulte ?',
      reponse:
        c.velosEcoles > 0
          ? `Les vélo-écoles apprennent à pédaler et à circuler en ville, à tout âge : l'annuaire en recense ${String(c.velosEcoles)}. Débuter, reprendre après des années ou se sentir à l'aise dans la circulation, tout s'apprend.`
          : "Les vélo-écoles apprennent à pédaler et à circuler en ville, à tout âge ; l'annuaire les ajoute dès qu'elles sont connues. Les associations d'usagers peuvent aussi vous orienter.",
      liens: [{ texte: 'Les vélo-écoles', href: '/annuaire/#velo-ecole' }],
    },
    {
      id: 'occasion',
      question: "Où acheter un vélo d'occasion ?",
      reponse: `${bourses} Des ateliers participatifs et des magasins vendent aussi des vélos reconditionnés.`,
      liens: [
        { texte: "L'agenda des bourses et ateliers", href: '/agenda/' },
        { texte: 'Les ateliers participatifs', href: '/annuaire/#atelier-participatif' },
      ],
    },
    {
      id: 'parcours',
      question: 'Quels parcours vélo faire en Auvergne ?',
      reponse:
        c.parcours > 0
          ? `Le site propose ${compter(c.parcours, 'parcours', 'parcours')} route, gravel et VTT, classés par difficulté, avec leur trace GPX à télécharger. Seules les traces publiées sous licence libre sont reprises, avec leur auteur et leur source.`
          : 'Les parcours route, gravel et VTT arrivent : chacun aura sa difficulté et sa trace GPX à télécharger, reprise seulement sous licence libre, avec son auteur et sa source.',
      liens: [{ texte: 'Choisir un parcours', href: '/itineraires/' }],
    },
    {
      id: 'suivre',
      question: 'Comment ne rater aucun rendez-vous vélo près de chez soi ?',
      reponse:
        "Abonnez votre agenda (Google, Apple, Outlook) au calendrier du site : les nouveaux rendez-vous s'y ajoutent tout seuls. Les flux RSS de l'agenda et des actus, et les comptes Instagram et Facebook du site, relaient aussi chaque semaine les prochaines sorties.",
      liens: [{ texte: "S'abonner à l'agenda", href: '/agenda/#titre-abonnement' }],
    },
    {
      id: 'referencer',
      question: 'Comment faire figurer mon club, mon atelier ou mon événement ?',
      reponse:
        "C'est gratuit et ça le restera : proposez votre rendez-vous par le formulaire de l'agenda, ou écrivez pour ajouter ou corriger une fiche. Chaque proposition est relue avant publication, et une fiche est corrigée ou retirée sous 7 jours au plus sur demande de la structure.",
      liens: [
        { texte: 'Proposer un rendez-vous', href: '/agenda/proposer/' },
        { texte: 'Écrire pour une fiche', href: '/a-propos/#contact' },
      ],
    },
    {
      id: 'qui',
      question: 'Qui tient ce site, et est-il vraiment gratuit ?',
      reponse:
        "Une seule personne, bénévole, qui ne vend rien : pas de publicité, pas de mise en avant payante, et l'annuaire liste indépendants, franchises et chaînes au même titre. Chaque information reprise cite sa source, et les données de l'annuaire sont libres de réutilisation.",
      liens: [{ texte: 'Les règles du jeu', href: '/a-propos/' }],
    },
  ];
}
