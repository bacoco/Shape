import {hallmark} from './hallmark/index.mjs'
import {readFileSync,readdirSync,existsSync} from 'node:fs'

// Les gabarits du catalogue : un dossier chacun, avec thème, DESIGN.md, réglages des composants communs (objets A2UI) et feuille de style.
const lire=(cle,f)=>readFileSync(new URL(`./${cle}/${f}`,import.meta.url),'utf8')
export const gabarits=Object.fromEntries(readdirSync(new URL('.',import.meta.url),{withFileTypes:true})
  .filter(d=>d.isDirectory()&&existsSync(new URL(`./${d.name}/gabarit.json`,import.meta.url)))
  .map(d=>[d.name,{...JSON.parse(lire(d.name,'gabarit.json')),theme:JSON.parse(lire(d.name,'theme.json')),design:lire(d.name,'DESIGN.md')}])
  .sort(([,a],[,b])=>a.ordre-b.ordre))

// Les fiches Hallmark reprennent une des quatre structures de page déjà validées.
for(const {cle,origine,source,nom,description,structure,aspect,theme,regles} of hallmark){
  const modele=gabarits[structure]
  // Emprunter uniquement l’arbre. Les couleurs et la casse du modèle peuvent être différentes.
  const page=modele.design.match(/```json[\s\S]*?```/)[0]
  const casse={uppercase:'en capitales',lowercase:'en minuscules',none:'en casse de phrase'}[regles['titre-casse']]
  const v=theme[aspect]
  const design=`# DESIGN.md · ${nom}

Adaptation du thème ${origine} de Hallmark sous licence MIT (voir hallmark/LICENSE-hallmark).
${description}

## Direction
Utiliser le fond ${v.background} et le texte ${v.foreground}. Réserver ${v.primary} à l’action principale.
Composer les titres ${casse} en ${regles['titre-police'].split(',')[0]} de graisse ${regles['titre-poids']} et les textes en ${v['font-sans'].split(',')[0]}.
Conserver les arrondis du thème pour les cartes (${v.radius}) et les boutons (${regles['bouton-rayon']}).

## Structure de page
Pour une page de présentation, reprendre cet ordre, ces alignements et ces largeurs de colonnes.
Adapter les textes au projet sans inventer de chiffres ni de promesses. Conserver l’en-tête et le pied de page communs.
Ajouter les sections dans l’ordre avec composer, sans position.

${page}`
  gabarits[cle]={origine,source,nom,description,aspect,theme,design,communs:structuredClone(modele.communs)}
}
