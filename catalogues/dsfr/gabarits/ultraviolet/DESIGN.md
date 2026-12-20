# DESIGN.md · Ultraviolet

Gabarit adapté du thème Ultraviolet de Hallmark (github.com/Nutlope/hallmark, commit 04977e1, licence MIT : voir LICENSE-hallmark dans ce dossier). Les couleurs sont converties de ses jetons OKLCH par `essais/choix-design/themes-hallmark.mjs`. Polices : Outfit pour les titres et les boutons, comme dans Hallmark ; DM Sans remplace Onest, absente de Shape. La version sombre reprend le coloris « night » de Hallmark. Aucune image de Hallmark n’est reprise. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Un outil en un seul pigment : papier teinté de la même couleur que l’encre, un violet saturé en deux forces, des pilules partout.
- Ce n’est ni une page de start-up en dégradé violet, ni une affiche de club au néon.

## Palette
- Clair : fond lavande, texte violet presque noir, texte secondaire violet grisé, filets lavande.
- Une seule couleur d’action : violet saturé, pour un bouton plein, le focus et une progression.
- Sombre : nuit violette, texte lavande clair, violet éclairci.

## Typographie
- Titres : Outfit 500, en minuscules, interlettrage -0.03em, interligne 1. Boutons et menu en minuscules aussi.
- Texte : DM Sans 400, en casse de phrase : c’est le seul endroit où paraît une capitale.

## Formes
- Pilules sur chaque bouton et chaque étiquette ; arrondi de 16 px sur les cartes et les champs ; rien d’anguleux.
- Cartes sans bordure, une ombre à peine visible ; jamais de flou, de halo ni de dégradé.

## Ton
- Court, exact, en minuscules dans les titres et les boutons.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Direct : titre à gauche en minuscules, chapeau, deux pilules, deux cartes, puis l’encart.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "modeles", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, sans détour.", "niveau": 1, "alignement": "gauche", "tailleTitre": "geante"},
  {"id": "chapeau", "component": "Texte", "texte": "Déposez, suivez et répondez depuis le même écran.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "gauche"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "Découvrir", "priorite": "secondaire"},
  {"id": "modeles", "component": "Grille", "enfants": ["modeles_col1", "modeles_col2"]},
  {"id": "modeles_col1", "component": "Colonne", "largeur": 6, "enfants": ["modeles_1"]},
  {"id": "modeles_1", "component": "Carte", "titre": "Suivre un dossier", "description": "L’état de chaque demande.", "lien": "#suivi"},
  {"id": "modeles_col2", "component": "Colonne", "largeur": 6, "enfants": ["modeles_2"]},
  {"id": "modeles_2", "component": "Carte", "titre": "Déposer une pièce", "description": "Un justificatif depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
