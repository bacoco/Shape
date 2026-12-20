# DESIGN.md · Jardin

Gabarit adapté du thème Garden de Hallmark (github.com/Nutlope/hallmark, commit 04977e1, licence MIT : voir LICENSE-hallmark dans ce dossier). Les couleurs sont converties de ses jetons OKLCH par `essais/choix-design/themes-hallmark.mjs`. Polices : EB Garamond remplace Vollkorn et Inter remplace Hanken Grotesk, absentes de Shape. La version sombre est dérivée par Shape de la bande « encre verte, texte avoine » décrite par Hallmark. Aucune image de Hallmark n’est reprise. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Une voix de producteur : papier avoine, encre vert presque noir, chaque neutre tire vers le vert ou l’avoine, jamais vers le gris.
- Ce n’est ni une page bien-être sauge et ardoise, ni une librairie crème à accent brique.

## Palette
- Clair : fond avoine, texte vert profond, texte secondaire vert-gris, filets vert pâle.
- Une seule couleur d’action : vert feuille, pour le bouton principal, le survol d’un lien et le focus, moins de 5 % de l’écran.
- Sombre : fond vert encre, texte avoine, l’action devient vert tendre.

## Typographie
- Titres : EB Garamond 600, romain, en casse de phrase, interlettrage -0.012em ; jamais en italique.
- Texte : Inter 400 et 500 ; libellés un cran plus petits, sans capitales espacées.

## Formes
- Filets de 1 px entre les lignes et les sections ; arrondi de 4 px sur les cartes et les champs ; aucune ombre.
- Boutons en pilule : un plein vert feuille à côté d’un contour vert pâle.
- Cartes : un fond avoine plus foncé, sans bordure ; jamais de carte dans une carte.

## Ton
- Chaleureux, honnête, sans hâte. Nommer le lieu, la saison, la quantité seulement s’ils sont dans la demande.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Saisonnier : titre à gauche, chapeau, deux boutons, deux cartes avoine, une phrase en exergue, puis l’encart.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "modeles", "exergue", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Tout ce qu’il faut pour votre demande.", "niveau": 1, "alignement": "gauche", "tailleTitre": "geante"},
  {"id": "chapeau", "component": "Texte", "texte": "Préparez vos pièces, déposez votre dossier et suivez la réponse.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "gauche"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "Voir les étapes", "priorite": "secondaire"},
  {"id": "modeles", "component": "Grille", "enfants": ["modeles_col1", "modeles_col2"]},
  {"id": "modeles_col1", "component": "Colonne", "largeur": 6, "enfants": ["modeles_1"]},
  {"id": "modeles_1", "component": "Carte", "titre": "Préparer", "description": "La liste des pièces à réunir.", "lien": "#pieces"},
  {"id": "modeles_col2", "component": "Colonne", "largeur": 6, "enfants": ["modeles_2"]},
  {"id": "modeles_2", "component": "Carte", "titre": "Suivre", "description": "L’état de votre dossier.", "lien": "#suivi"},
  {"id": "exergue", "component": "MiseEnExergue", "texte": "Chaque étape en son temps."},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
