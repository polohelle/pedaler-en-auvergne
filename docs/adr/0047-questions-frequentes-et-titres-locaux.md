# 0047 — Questions fréquentes et titres locaux

- Statut : acceptée
- Date : 2026-12-22
- Complète : ADR 0041 (référencement) ; s'appuie sur [la stratégie de diffusion](../strategie-gtm.md)

## Contexte

La stratégie de diffusion retient la recherche (Google et assistants conversationnels) comme
premier canal : on cherche un atelier, une sortie ou un parcours au moment précis d'une
crevaison, d'une résolution de janvier ou d'un déménagement. Les recherches les plus fréquentes
sont locales (« réparation vélo Riom ») ou posées en questions (« où trouver une sortie vélo en
groupe ? »). Le site n'avait ni page qui y réponde directement, ni commune dans le titre des
fiches, et les titres des rubriques ne nommaient pas l'Auvergne.

## Décision

- Une page `/questions/` répond aux questions naturelles des deux publics (cyclistes,
  structures). Chaque réponse donne l'essentiel dès la première phrase, s'appuie sur les
  chiffres réels des contenus publiés (`src/lib/questions.ts`) et renvoie vers la rubrique
  utile. Elle porte une donnée structurée `FAQPage` qui reprend mot pour mot le texte affiché.
  Elle est liée depuis le pied de page et l'accueil.
- Les fiches nomment leur commune dans leur titre (`titreLocal`, `src/lib/referencement.ts`) :
  « Cycles X, magasin à Riom », « Bourse aux vélos au Cendre », sauf si le titre la contient
  déjà. Le titre de niveau 1 de la page ne change pas.
- Les titres des rubriques nomment l'Auvergne et leur contenu (« Annuaire vélo en Auvergne :
  réparateurs, magasins et clubs ») ; une page commune s'intitule « Vélo à Riom : réparateurs,
  clubs et sorties ».
- Le bouton principal de l'accueil dit ce que l'on y trouve (« Trouver un réparateur, un
  club ») plutôt que « Trouver un acteur ».

Écarté : générer des pages par mot-clé ou des textes en masse, contraires à la neutralité et
sanctionnés par les moteurs.

## Conséquences

- Une nouvelle question s'ajoute à `questionsFrequentes`, avec son test ; une réponse ne cite
  un chiffre que s'il est compté sur les contenus publiés.
- `tests/e2e/referencement.spec.ts` vérifie que la `FAQPage` reprend les questions affichées.
- La mesure d'audience sans cookie, nécessaire pour juger l'effet de ces changements, reste à
  décider (voir la stratégie de diffusion).
