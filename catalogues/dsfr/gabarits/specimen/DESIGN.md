# DESIGN.md · Spécimen

Gabarit adapté du thème Specimen de Hallmark (github.com/Nutlope/hallmark, commit 04977e1, licence MIT : voir LICENSE-hallmark dans ce dossier). Les couleurs sont converties de ses jetons OKLCH par `essais/choix-design/themes-hallmark.mjs`. Polices : Playfair Display remplace Bodoni Moda, absente de Shape ; Geist est celle de Hallmark. La version sombre est dérivée par Shape, Hallmark n’en donne pas. Aucune image de Hallmark n’est reprise. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- La matière d’une fonderie : papier avoine, encre presque noire, tout le contraste est dans les lettres, rien dans la couleur ni la profondeur.
- Ce n’est ni une page de luxe crème à accent brique, ni une couverture de mode en Didone grasse.

## Palette
- Clair : fond avoine, texte encre presque noire, texte secondaire brun-gris, filets beige.
- Bouton principal rempli d’encre, texte avoine ; un seul bleu d’encre pour les liens au survol et l’anneau de focus, moins de 5 % de l’écran.
- Sombre : encre et papier inversés, bleu éclairci.

## Typographie
- Titres : Playfair Display 400, à fort contraste, interlettrage -0.02em, en casse de phrase, jamais en italique.
- Texte : Geist 400, interligne 1,55 ; libellés en Geist 500 un cran plus petit.

## Formes
- Filets de 1 px entre les sections et les lignes ; angles droits partout ; aucune ombre.
- Boutons : un plein d’encre à côté d’un contour d’encre de 1 px, rectangulaires.
- Cartes : pas de fond, un filet ; jamais de carte dans une carte.

## Ton
- Éditorial, précis, légèrement littéraire. Des verbes plutôt que des adjectifs.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Éditorial : grand titre à gauche, chapeau, deux boutons, deux cartes à filet, une phrase en exergue, puis l’encart.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "modeles", "exergue", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Chaque démarche, lisible d’un coup d’œil.", "niveau": 1, "alignement": "gauche", "tailleTitre": "geante"},
  {"id": "chapeau", "component": "Texte", "texte": "Retrouvez vos dossiers, vos pièces et les réponses au même endroit.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "gauche"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "En savoir plus", "priorite": "secondaire"},
  {"id": "modeles", "component": "Grille", "enfants": ["modeles_col1", "modeles_col2"]},
  {"id": "modeles_col1", "component": "Colonne", "largeur": 6, "enfants": ["modeles_1"]},
  {"id": "modeles_1", "component": "Carte", "titre": "Suivre un dossier", "description": "L’état de chaque demande, au même endroit.", "lien": "#suivi"},
  {"id": "modeles_col2", "component": "Colonne", "largeur": 6, "enfants": ["modeles_2"]},
  {"id": "modeles_2", "component": "Carte", "titre": "Déposer une pièce", "description": "Un justificatif ajouté depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "exergue", "component": "MiseEnExergue", "texte": "Ce qui compte tient en une phrase."},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
