# DESIGN.md · Ruban

Gabarit adapté du thème Ribbon de Hallmark (github.com/Nutlope/hallmark, commit 04977e1, licence MIT : voir LICENSE-hallmark dans ce dossier). Les couleurs sont converties de ses jetons OKLCH par `essais/choix-design/themes-hallmark.mjs`. Shape utilise Inter pour les titres et le texte. La version sombre reprend le coloris « two-in-the-morning » de Hallmark. Aucune image de Hallmark n’est reprise. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Calme et feutré : titres légers et serrés, texte gris doux, filets plutôt que boîtes.
- Ce n’est ni une application de bien-être brillante, ni un ciel d’étoiles et de lunes.

## Palette
- Clair : fond blanc cassé chaud, texte presque noir, texte secondaire gris chaud, filets très clairs.
- Une seule couleur d’action : bleu-vert profond, pour le bouton principal, le focus et un repère.
- Sombre : bleu nuit, texte ivoire, l’action devient ambre comme une fenêtre allumée.

## Typographie
- Titres : Inter 400, droit, interlettrage -0.035em, interligne 1,04, en casse de phrase.
- Texte : Inter 400, interligne 1,6 ; libellés un cran plus petits, sans capitales espacées.

## Formes
- Boutons en pilule, 52 px de haut ; un bouton principal et au plus un secondaire par section.
- Cartes : arrondi de 20 px, un filet clair, pas d’ombre ; champs arrondis de 12 px.

## Ton
- Calme et précis : dire l’heure, le lieu, la quantité seulement s’ils sont dans la demande.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Apaisé : titre à gauche sur une ligne, chapeau, un bouton, trois cartes, puis l’encart bleu-vert pâle.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "modeles", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, au calme.", "niveau": 1, "alignement": "gauche", "tailleTitre": "geante"},
  {"id": "chapeau", "component": "Texte", "texte": "Un seul endroit pour suivre vos demandes et répondre quand vous le souhaitez.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer"], "alignement": "gauche"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer", "priorite": "primaire"},
  {"id": "modeles", "component": "Grille", "enfants": ["modeles_col1", "modeles_col2", "modeles_col3"]},
  {"id": "modeles_col1", "component": "Colonne", "largeur": 4, "enfants": ["modeles_1"]},
  {"id": "modeles_1", "component": "Carte", "titre": "Suivre", "description": "L’état de chaque demande.", "lien": "#suivi"},
  {"id": "modeles_col2", "component": "Colonne", "largeur": 4, "enfants": ["modeles_2"]},
  {"id": "modeles_2", "component": "Carte", "titre": "Déposer", "description": "Une pièce depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "modeles_col3", "component": "Colonne", "largeur": 4, "enfants": ["modeles_3"]},
  {"id": "modeles_3", "component": "Carte", "titre": "Répondre", "description": "Un message au service.", "lien": "#messages"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Quand vous voulez", "texte": "La démarche reste ouverte, vous la reprenez où vous l’avez laissée."},
  {"id": "pied", "component": "PiedPage"}
]
```
