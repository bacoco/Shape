// node essais/choix-design/import-hallmark.mjs /chemin/vers/skills/hallmark/references/themes
// Nutlope/hallmark 04977e15f3dfd6ee4b74c887dac3eb52665d6c92, MIT. Seules les fiches texte sont lues.
// Les quatre premières adaptations ont leur propre dossier et leur script themes-hallmark.mjs.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {formatHex,interpolate,oklch,wcagContrast} from 'culori'
import polices from '../../packages/themes/polices.json' with {type:'json'}

// Police de titre et de texte disponibles localement, structure de page et, pour les caractères
// étroits ou décoratifs, graisse de remplacement. Garder les noms des thèmes pour les retrouver.
const adaptations={
  almanac:['Inter','Source Serif 4','specimen','Papier gris bleuté, texte à empattements et boutons framboise.'],
  arcade:['Outfit','DM Sans','ultraviolet','Fond aubergine, grandes capitales et orange vif.',900],
  atelier:['Source Serif 4','Inter','specimen','Fond crème, titres fins et bleu ardoise.'],
  bloom:['Plus Jakarta Sans','DM Sans','ruban','Fond ivoire, boutons terre cuite et cartes arrondies.'],
  blueprint:['JetBrains Mono','Open Sans','specimen','Lettres blanches sur bleu profond, comme un plan imprimé.'],
  broadside:['Roboto','Open Sans','specimen','Papier sable, capitales noires et rouge brique.',900],
  brutal:['Inter','Inter','specimen','Titres noirs très épais, angles droits et touches de jaune.'],
  carnival:['Montserrat','DM Sans','ultraviolet','Papier pêche, grandes capitales brunes et touches de jaune.'],
  cobalt:['Outfit','Open Sans','ruban','Fond blanc froid et boutons arrondis bleu cobalt.'],
  console:['Geist','Geist','ruban','Fond anthracite, titres clairs et boutons ambre.'],
  coral:['DM Sans','DM Sans','ruban','Fond coquillage, boutons ronds et nuances de corail.'],
  darkroom:['Roboto','Lato','specimen','Fond noir chaud, capitales fines et orange lumineux.'],
  dose:['Plus Jakarta Sans','Inter','jardin','Papier crème, encre vert sombre et boutons vert forêt.'],
  dusk:['DM Sans','Inter','ruban','Fond bleu nuit, texte ivoire et boutons bleu pervenche.'],
  editorial:['Outfit','Source Serif 4','specimen','Titres épais, texte à empattements et vert profond.'],
  formwork:['Roboto','Inter','specimen','Gris béton, titres en capitales et détails orange.'],
  furrow:['Plus Jakarta Sans','DM Sans','jardin','Fond lin, titres serrés et nuances orangées.'],
  grid:['Geist','Geist','specimen','Fond blanc chaud, bleu franc et angles droits.'],
  halftone:['Merriweather','DM Sans','jardin','Papier vanille, titres massifs et rouge vermillon.',900],
  hedgerow:['Playfair Display','Plus Jakarta Sans','jardin','Fond vert sapin, titres crème et boutons citron vert.'],
  hum:['Outfit','Outfit','ultraviolet','Papier ivoire, formes très arrondies et touches de jaune.'],
  ink:['DM Sans','DM Sans','ruban','Titres noirs sur blanc, boutons bleu pétrole.'],
  kiln:['Playfair Display','Geist','jardin','Fond brun noir, titres ivoire et orange incandescent.'],
  loom:['EB Garamond','Inter','specimen','Papier écru, titres classiques et boutons bleu marine.'],
  lumen:['EB Garamond','Geist','ultraviolet','Titres en minuscules sur fond nuit et boutons abricot.'],
  manifesto:['Montserrat','Open Sans','specimen','Grandes capitales claires sur noir et rouge vif.',900],
  midnight:['Inter','Inter','ruban','Bleu nuit, titres fins et boutons bleu ciel.'],
  newsprint:['Merriweather','Source Serif 4','specimen','Papier journal, titres à empattements et brun rouge.'],
  overprint:['Geist','Inter','specimen','Papier gris chaud, capitales épaisses et touches de cyan.'],
  pasteup:['Roboto','Source Serif 4','specimen','Fond kraft, capitales noires et touches de jaune citron.',800],
  piste:['Roboto','Lato','specimen','Titres noirs en capitales, boutons carrés bleu vif.'],
  refract:['Outfit','DM Sans','ruban','Fond ivoire, titres légers et boutons arrondis bleu lac.'],
  rim:['Geist','Geist','specimen','Encre claire sur noir, titres serrés et orange cuivré.'],
  riso:['Plus Jakarta Sans','Lora','jardin','Papier blanc cassé, texte bleu et nuances de rose vif.'],
  solstice:['Playfair Display','Inter','jardin','Titres bruns sur papier sable, boutons rouges arrondis.'],
  spore:['Lora','Inter','jardin','Brun profond, titres crème et rose poudré.'],
  sport:['Montserrat','DM Sans','ultraviolet','Fond blanc froid, capitales marine et touches de vert citron.'],
  squeeze:['Outfit','Plus Jakarta Sans','ultraviolet','Titres blancs sur vert dense et boutons pêche.'],
  sticker:['Outfit','Open Sans','ultraviolet','Fond crème, capitales épaisses et boutons rose vif.',900],
  studio:['Libre Baskerville','Geist','specimen','Papier bleu pâle, titres à empattements et orange.'],
  terminal:['JetBrains Mono','JetBrains Mono','specimen','Lettres de largeur fixe, vert lumineux sur fond presque noir.'],
  terrazzo:['Montserrat','DM Sans','specimen','Papier minéral, titres larges et boutons terre cuite.'],
  vantage:['Outfit','Outfit','ruban','Fond noir bleuté, titres fins et boutons vert anis.'],
  vellum:['EB Garamond','Inter','jardin','Fond parchemin, encre brune et boutons bleu outremer.'],
  wayfind:['Geist Mono','Geist Mono','ruban','Lettres de largeur fixe sur gris clair, boutons bleu vif.'],
  werkstatt:['Outfit','Lato','specimen','Fond beige grisé, capitales géométriques et bleu roi.']
}
const capitales='arcade blueprint broadside brutal carnival darkroom formwork manifesto overprint pasteup piste sport sticker werkstatt'.split(' ')
const pile=nom=>polices.google.find(p=>p.nom===nom).pile
const melange=(a,b,t)=>formatHex(interpolate([a,b],'oklab')(t))
function lisible(fond,...couleurs){
  return [...couleurs,'#000000','#ffffff'].find(c=>wcagContrast(fond,c)>=4.5)
}
function fiche([origine,[titre,corps,structure,description,poids]]){
  const texte=readFileSync(join(process.argv[2],origine+'.md'),'utf8')
  const nom=texte.match(/^name: (.+)$/m)[1]+(['atelier','piste'].includes(origine)?' · Hallmark':'')
  const css=texte.match(/:root\s*\{([^}]+)\}/)[1]
  const v=Object.fromEntries([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([,k,val])=>[k,val.trim()]))
  const couleur=cle=>formatHex(v['color-'+cle])
  const aspect=oklch(couleur('paper')).l<0.5?'dark':'light'
  const radius=v['radius-card']
  function palette(mode){
    // Variante complémentaire dérivée en inversant papier et encre. Conserver l’accent
    // d’origine, mais garantir la lisibilité de l’action principale et des liens.
    const original=mode===aspect
    const background=couleur(original?'paper':'ink'),foreground=couleur(original?'ink':'paper')
    const nuance=t=>melange(background,foreground,t)
    const card=original?couleur('paper-2'):nuance(.06)
    const accent=couleur('accent')
    const primary=lisible(background,accent,foreground)
    const destructive=mode==='light'?'#a92321':'#f47c70'
    return {background,foreground,card,'card-foreground':foreground,popover:background,'popover-foreground':foreground,
      primary,'primary-foreground':lisible(primary,background,foreground),secondary:card,'secondary-foreground':foreground,
      muted:card,'muted-foreground':lisible(background,couleur('muted'),nuance(.75),foreground),
      accent,'accent-foreground':lisible(accent,couleur('accent-ink'),foreground,background),
      destructive,'destructive-foreground':lisible(destructive,background,foreground),
      border:original?couleur('rule'):nuance(.24),input:nuance(.48),ring:primary,radius,'font-sans':pile(corps)}
  }
  const regles={'titre-police':pile(titre),'titre-casse':capitales.includes(origine)?'uppercase':origine==='lumen'?'lowercase':'none',
    'titre-poids':String(poids??v['display-weight']),'titre-interlettre':v['tracking-display'],'bouton-rayon':v['radius-pill'],
    'carte-titre-police':pile(titre),'champ-rayon':v['radius-inner']??radius,'encart-fond':'var(--accent)','encart-texte':'var(--accent-foreground)'}
  return {origine,nom,description,structure,aspect,regles,theme:{light:palette('light'),dark:palette('dark')}}
}
const fiches=Object.entries(adaptations).map(fiche)
writeFileSync(new URL('../../catalogues/dsfr/gabarits/hallmark/fiches.json',import.meta.url), '[\n'+fiches.map(({regles,theme,...meta})=>
  '  '+JSON.stringify(meta).slice(0,-1)+',\n    "regles":'+JSON.stringify(regles)+',\n    "theme":{\n      "light":'+JSON.stringify(theme.light)+',\n      "dark":'+JSON.stringify(theme.dark)+'\n    }\n  }').join(',\n')+'\n]\n')
