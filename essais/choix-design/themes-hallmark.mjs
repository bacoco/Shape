// Convertit en hexadécimal les jetons OKLCH de quatre thèmes de Hallmark (MIT, voir catalogues/dsfr/gabarits/*/LICENSE-hallmark)
// et écrit le theme.json de chaque gabarit. Source : Nutlope/hallmark, commit 04977e15, skills/hallmark/references/themes/<slug>.md.
// Les valeurs marquées « Shape » ne viennent pas de Hallmark : variante sombre dérivée, couleur d’erreur, rôles du DSFR sans équivalent.
// Lancer : node essais/choix-design/themes-hallmark.mjs
import {writeFileSync} from 'node:fs'
import {formatHex,wcagContrast} from 'culori'

const o=(l,c,h)=>formatHex({mode:'oklch',l:l/100,c,h})
const theme=(v,{radius,sans,serif})=>({
  background:v.paper,foreground:v.ink,card:v.paper2,'card-foreground':v.ink,popover:v.paper,'popover-foreground':v.ink,
  primary:v.primary,'primary-foreground':v.primaryInk,secondary:v.paper2,'secondary-foreground':v.ink,
  muted:v.paper2,'muted-foreground':v.muted,accent:v.accentFond,'accent-foreground':v.accentTexte,
  destructive:v.erreur,'destructive-foreground':v.erreurTexte,border:v.rule,input:v.rule2,ring:v.focus,
  radius,'font-sans':sans,'font-serif':serif
})
const themes={
  specimen:{
    polices:{radius:'0',sans:"'Geist', system-ui, sans-serif",serif:"'Playfair Display', Georgia, serif"},
    light:{paper:o(96.5,.016,82),paper2:o(93.5,.02,80),ink:o(17,.012,60),muted:o(49,.014,65),rule:o(80,.018,75),rule2:o(66,.02,72),
      primary:o(17,.012,60),primaryInk:o(96.5,.016,82),accentFond:o(89,.024,78),accentTexte:o(45,.18,262),focus:o(50,.18,262),
      erreur:o(48,.17,27),erreurTexte:o(97,.012,82)},
    // Shape : Hallmark ne donne pas de version sombre ; encre et papier inversés, bleu éclairci.
    dark:{paper:o(17,.012,60),paper2:o(22,.014,60),ink:o(94,.016,82),muted:o(74,.014,65),rule:o(32,.014,65),rule2:o(46,.016,70),
      primary:o(94,.016,82),primaryInk:o(17,.012,60),accentFond:o(26,.03,262),accentTexte:o(78,.11,262),focus:o(72,.13,262),
      erreur:o(72,.15,27),erreurTexte:o(17,.012,60)}
  },
  ruban:{
    polices:{radius:'20px',sans:"'Inter', system-ui, sans-serif",serif:"Georgia, 'Times New Roman', serif"},
    light:{paper:o(98.2,.008,82),paper2:o(95.8,.011,82),ink:o(18,.006,80),muted:o(47,.012,80),rule:o(89.5,.011,82),rule2:o(80,.012,82),
      primary:o(44,.075,190),primaryInk:o(98,.006,85),accentFond:o(92,.028,190),accentTexte:o(36,.07,190),focus:o(52,.09,190),
      erreur:o(48,.17,27),erreurTexte:o(98,.006,85)},
    // Coloris « two-in-the-morning » de Hallmark (bleu nuit, ambre) ; bordures de champ et erreur : Shape.
    dark:{paper:o(13.2,.022,258),paper2:o(16.4,.022,258),ink:o(93.5,.012,85),muted:o(72,.02,255),rule:o(27,.022,258),rule2:o(40,.02,258),
      primary:o(82,.095,68),primaryInk:o(20,.03,62),accentFond:o(22,.03,258),accentTexte:o(82,.095,68),focus:o(82,.095,68),
      erreur:o(72,.15,27),erreurTexte:o(13.2,.022,258)}
  },
  jardin:{
    polices:{radius:'4px',sans:"'Inter', system-ui, sans-serif",serif:"'EB Garamond', Georgia, serif"},
    light:{paper:o(95.8,.024,90),paper2:o(92.6,.030,90),ink:o(23,.05,152),muted:o(46,.034,142),rule:o(83,.024,112),rule2:o(68,.042,138),
      primary:o(46,.135,142),primaryInk:o(97,.015,95),accentFond:o(89,.034,90),accentTexte:o(33,.048,150),focus:o(46,.135,142),
      erreur:o(48,.15,40),erreurTexte:o(97,.015,95)},
    // Shape, d’après la bande de Hallmark « encre verte, texte avoine, vert pâle à la place de l’accent ».
    dark:{paper:o(23,.05,152),paper2:o(27,.05,152),ink:o(95.8,.024,90),muted:o(80,.03,112),rule:o(36,.045,150),rule2:o(50,.045,140),
      primary:o(86,.075,128),primaryInk:o(23,.05,152),accentFond:o(31,.05,150),accentTexte:o(86,.075,128),focus:o(86,.075,128),
      erreur:o(74,.14,40),erreurTexte:o(23,.05,152)}
  },
  ultraviolet:{
    polices:{radius:'16px',sans:"'DM Sans', system-ui, sans-serif",serif:"Georgia, 'Times New Roman', serif"},
    light:{paper:o(95,.02,300),paper2:o(92,.03,300),ink:o(18,.02,300),muted:o(46,.05,300),rule:o(84,.04,300),rule2:o(70,.08,295),
      primary:o(50,.25,290),primaryInk:o(97,.01,300),accentFond:o(86,.08,295),accentTexte:o(28,.03,300),focus:o(50,.25,290),
      erreur:o(48,.17,27),erreurTexte:o(97,.01,300)},
    // Coloris « night » de Hallmark ; texte du bouton et erreur : Shape.
    dark:{paper:o(14,.02,290),paper2:o(17.5,.025,290),ink:o(92,.04,300),muted:o(68,.06,300),rule:o(28,.04,290),rule2:o(44,.07,292),
      primary:o(62,.22,290),primaryInk:o(14,.02,290),accentFond:o(36,.09,293),accentTexte:o(92,.04,300),focus:o(62,.22,290),
      erreur:o(72,.15,27),erreurTexte:o(14,.02,290)}
  }
}
for(const [cle,{polices,light,dark}] of Object.entries(themes)){
  const t={light:theme(light,polices),dark:theme(dark,polices)}
  for(const [mode,v] of Object.entries(t))for(const [a,b] of [['foreground','background'],['muted-foreground','background'],['primary-foreground','primary'],['accent-foreground','accent'],['destructive-foreground','destructive']])
    console.log(cle,mode,a+'/'+b,wcagContrast(v[a],v[b]).toFixed(2))
  writeFileSync(new URL(`../../catalogues/dsfr/gabarits/${cle}/theme.json`,import.meta.url),JSON.stringify(t,null,2)+'\n')
}
