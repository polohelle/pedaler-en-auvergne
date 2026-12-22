# Stratégie de diffusion (go-to-market)

Application à Pédaler en Auvergne de la méthode « Playbook GTM » (checklist en 10 étapes,
persona et moment déclencheur, messaging en 4 blocs, parcours client, AARRR, SEO et GEO, plan
à 90 jours). Le site est gratuit et non commercial (ADR 0035) : « vendre », ici, veut dire
**être trouvé au bon moment, être cru, et donner envie de revenir et d'en parler**.

Chiffres de départ (contenus publiés au 22 décembre 2026) : 102 acteurs, 119 événements,
54 itinéraires, 24 actualités, comptes Instagram et Facebook ouverts.

## 1. Personas

Le site a deux publics, qui s'alimentent l'un l'autre : sans fiches et sans dates, pas de
visiteurs ; sans visiteurs, pas de raison pour une structure d'envoyer ses dates.

**Camille, cycliste du quotidien (public principal, B2C).** 25-45 ans, vit à
Clermont-Ferrand ou dans une ville moyenne (Riom, Vichy, Aurillac, Le Puy). Va au travail ou
promène ses enfants à vélo, roule le week-end. Frustration : l'information vélo est éparpillée
entre sites de clubs, groupes Facebook, Instagram et presse locale ; elle ne sait pas qui
ouvre le samedi ni où aller rouler en groupe sans niveau « club ». Cherche sur Google ou
demande à un assistant, sur son téléphone, au moment où elle en a besoin.

**Karim, bénévole d'un club ou gérant d'un atelier (public relais, B2B).** Organise des
sorties, une bourse aux vélos ou tient un atelier. Peu de temps, pas de budget de
communication, déjà présent sur Facebook. Veut remplir ses sorties et être trouvé, sans un
outil de plus à apprendre.

## 2. Moments déclencheurs

Être visible au moment où la personne passe de « j'y pense » à « je cherche » :

| Déclencheur                             | Recherche typique                           | Réponse du site                     |
| --------------------------------------- | ------------------------------------------- | ----------------------------------- |
| Crevaison, panne, révision avant saison | « réparation vélo Riom », « atelier vélo »  | Annuaire, pages par commune         |
| Résolution de janvier, reprise du sport | « sortie vélo groupe Clermont »             | Agenda, clubs, social rides         |
| Déménagement, nouveau travail           | « vélo Clermont-Ferrand », « vélo-école »   | Pages par commune, vélo-écoles      |
| Achat d'un vélo (rentrée, aides)        | « bourse aux vélos », « vélo d'occasion »   | Agenda des bourses, actus des aides |
| Beau week-end, vacances                 | « parcours gravel Auvergne », « trace GPX » | Itinéraires                         |
| Mai à vélo, Fête du vélo                | « mai à vélo Puy-de-Dôme »                  | Agenda, actus                       |

Pour Karim, le déclencheur est une date à remplir : une bourse, une sortie ouverte, un
atelier qui démarre.

## 3. Messaging en 4 blocs

**One-liner.** J'aide les cyclistes d'Auvergne à trouver un atelier, une sortie ou un parcours
près de chez eux, sans fouiller dix sites ni réseaux sociaux.

| 3 bénéfices                                         | 3 objections                                                                                            | 3 preuves                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Tout au même endroit, sur le téléphone              | « C'est sûrement à jour une fois par an » → agenda relevé deux fois par semaine, dates passées retirées | Chiffres réels recomptés à chaque build (accueil, FAQ)   |
| Les rendez-vous arrivent tout seuls (iCal, réseaux) | « Encore un annuaire payant » → gratuit, sans pub, aucune mise en avant vendue                          | Source citée sur chaque événement et chaque actu         |
| Des parcours libres à emporter (GPX)                | « Qui est derrière ? » → une personne bénévole, règles du jeu publiques                                 | Données sous ODbL, code ouvert, corrections sous 7 jours |

Ce message est le même partout : accueil, À propos, FAQ, bio Instagram et Facebook, courriels
aux structures.

## 4. Objectifs

Mesurables et atteignables pour une personne bénévole, sur 90 jours (janvier à mars 2027) :

- **Acquisition** : pages indexées dans Google Search Console ≥ 90 % du plan du site ;
  premières impressions sur les requêtes locales « réparation vélo + commune ».
- **Activation** : un visiteur sur trois va au-delà de la page d'arrivée (fiche → annuaire,
  événement → agenda).
- **Rétention** : 50 abonnés au calendrier iCal ou au flux RSS ; 300 abonnés Instagram.
- **Recommandation** : 10 structures qui envoient elles-mêmes leurs dates (formulaire ou
  espace organisateur).

## 5. Canaux de distribution et de communication

Modèle **marketing-lead + partner-lead** : le contenu (SEO, réseaux) crée la demande, les
structures relaient. Deux canaux prioritaires, testés à fond avant d'en ouvrir un troisième :

1. **Recherche (SEO et GEO)** — c'est là que Camille cherche au moment du déclencheur. Le site
   a déjà le plan du site, les données structurées et les pages par commune (ADR 0027, 0041) ;
   la page « Questions fréquentes » (ADR 0047) répond aux questions conversationnelles.
2. **Les structures elles-mêmes (prescripteurs)** — chaque club, atelier ou magasin qui
   partage sa fiche ou son événement apporte une audience déjà qualifiée et un lien entrant.

Instagram et Facebook (ADR 0042) restent le canal de fidélisation : un rendez-vous par
semaine, sans viser le volume.

## 6. Notoriété

Personal branding assumé et sobre, cohérent avec ADR 0035 : « une personne bénévole qui a fait
le site qu'elle aurait aimé trouver ». Documenter plutôt que raconter : un post par semaine
qui montre le travail (le nombre de rendez-vous de la semaine, un parcours testé, une
correction apportée grâce à une structure).

Autorité externe (backlinks, mentions) : demander un lien aux structures référencées, aux
associations d'usagers, aux offices de tourisme et aux communes ; proposer une brève à la presse
locale (La Montagne, radios locales) au lancement.

## 7. Parcours client

| Étape         | Question                             | Ce que le site fait                                           | Ce qui manque                                      |
| ------------- | ------------------------------------ | ------------------------------------------------------------- | -------------------------------------------------- |
| Awareness     | Me trouve-t-on ?                     | Plan du site, JSON-LD, pages par commune, FAQ, réseaux        | Search Console à vérifier chaque mois              |
| Intérêt       | Comprend-on en 10 secondes ?         | Titre et accroche de l'accueil, tuiles par besoin             | —                                                  |
| Considération | Me croit-on ?                        | Chiffres réels, sources citées, règles du jeu, photos de gens | Témoignages de structures                          |
| Décision      | La prochaine étape est-elle claire ? | Boutons orientés besoin, iCal, GPX, formulaire                | —                                                  |
| Fidélisation  | Revient-on ?                         | iCal, RSS, Instagram, Facebook                                | Newsletter mensuelle (cahier des charges, phase 4) |

Appels à l'action : préférer des CTA de niveau 3, qui disent ce que l'on obtient
(« Trouver un réparateur, un club », « S'abonner à l'agenda », « Proposer un rendez-vous »),
à des CTA génériques (« Découvrir », « En savoir plus »).

## 8. Mesurer (AARRR) et trancher

| Étape          | Indicateur                                                                                                           | Source                                    |
| -------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Acquisition    | Impressions et clics sur les requêtes locales                                                                        | Google Search Console, Bing Webmaster     |
| Activation     | Pages vues par visite, clics vers une fiche                                                                          | Mesure d'audience sans cookie (à choisir) |
| Rétention      | Abonnés iCal et RSS, abonnés Instagram                                                                               | Journaux Cloudflare, Instagram            |
| Recommandation | Propositions reçues par formulaire et espace organisateur, liens entrants                                            | Issues GitHub, Search Console             |
| « Revenu »     | Sans objet : le site est non commercial ; l'équivalent est le temps de relecture gagné par les propositions directes | —                                         |

La mesure d'audience sans cookie prévue au cahier des charges (Plausible ou Matomo) n'est pas
encore en place : c'est la condition pour piloter l'activation. À trancher par un ADR (un
script de mesure demande une exception à la CSP, ou une mesure côté serveur via Cloudflare).

## 9. Prioriser : impact × effort

- **Quick wins (fait ou à faire tout de suite)** : page « Questions fréquentes » avec
  `FAQPage` ; bouton de l'accueil orienté besoin ; déclarer le plan du site dans Search Console
  et Bing ; harmoniser la bio Instagram et Facebook sur le one-liner.
- **Stratégique (planifier)** : mesure d'audience sans cookie ; courriel aux structures
  référencées pour leur proposer un lien et l'espace organisateur ; newsletter mensuelle.
- **Fill-ins** : pages par commune enrichies d'un paragraphe local ; textes alternatifs des
  images avec le mot-clé de la page.
- **Pièges (ne pas faire)** : publicité payante, multiplication des réseaux (TikTok,
  LinkedIn), contenu généré en masse.

## 10. Plan à 90 jours

| Période             | Objectif  | Actions clés                                                                                                                                                             | Canal prioritaire | KPI visé                                    |
| ------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- | ------------------------------------------- |
| J1 → J30 (janvier)  | Tester    | Search Console et Bing ; FAQ en ligne ; 10 échanges avec des cyclistes et des structures pour valider le one-liner ; 4 posts Instagram « Résolution : rouler en groupe » | SEO               | Plan du site indexé ; 10 retours terrain    |
| J31 → J60 (février) | Ajuster   | Courriel aux 102 structures (lien vers leur fiche, espace organisateur) ; mesure d'audience décidée ; corriger les pages qui ont des impressions sans clics              | Structures        | 5 structures qui envoient leurs dates       |
| J61 → J90 (mars)    | Accélérer | Préparer Mai à vélo (agenda, actus, posts) ; recueillir 2 témoignages de structures pour l'À propos ; garder ce qui marche, couper le reste                              | SEO + structures  | 10 structures actives ; 50 abonnés iCal/RSS |

Trois engagements dès demain : déclarer le plan du site dans Search Console, aligner la bio
des réseaux sur le one-liner, écrire aux cinq structures les plus actives de l'agenda.

Tester, mesurer, trancher : ce document se relit à la fin de chaque période de 30 jours.
