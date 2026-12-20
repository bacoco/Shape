// @ts-expect-error culori est livré sans déclarations TypeScript.
import {wcagContrast} from 'culori'
import {useEffect} from 'react'
import {useIsDark} from '@codegouvfr/react-dsfr/useIsDark'
import {useTheme,type Theme,type Variables} from '../../packages/themes/suivre'
import {hallmark} from './gabarits/hallmark/index.mjs'
import './gabarits/epure/epure.css'
import './gabarits/commun.css'
import '../../packages/themes/polices.css'
import.meta.glob('./gabarits/*/style.css',{eager:true})

// Les propriétés proviennent uniquement des fiches locales du catalogue.
const stylesHallmark=new Map(hallmark.map(({cle,regles})=>[cle,
  ':root[data-gabarit='+cle+'] [data-surface] [data-noeud=root]{'+
  Object.entries(regles).map(([k,v])=>'--g-'+k+':'+v).join(';')+'}']))

const alias:Record<string,string[]>={
  background:['background-default-grey','background-raised-grey'],
  foreground:['text-default-grey','text-title-grey','text-label-grey'],
  primary:['background-action-high-blue-france','text-action-high-blue-france','text-active-blue-france','border-action-high-blue-france','border-active-blue-france','background-active-blue-france'],
  'primary-foreground':['text-inverted-blue-france'],
  border:['border-default-grey','border-plain-grey'],
  secondary:['background-alt-grey','background-contrast-grey'],
  card:['background-lifted-grey'],
  accent:['background-action-low-blue-france','border-default-blue-france'],
  destructive:['text-default-error','border-plain-error']
}
function lisible(fond:string,encre?:string,repli?:string){
  return [encre,repli,'#101318','#000'].find(c=>c&&wcagContrast(c,fond)>=4.5)??'#fff'
}
// Ombres décrites par leurs composantes : calcul repris de tweakcn (public/live-preview.js, licence Apache 2.0),
// une couche principale et une seconde, plus courte, de même couleur.
function ombres(v:Variables):Variables{
  const couleur=v['shadow-color']
  if(!couleur)return {}
  const x=v['shadow-offset-x']??'0px',y=v['shadow-offset-y']??'1px',flou=v['shadow-blur']??'3px',etale=v['shadow-spread']??'0px'
  const opacite=parseFloat(v['shadow-opacity']??'0.1')
  const teinte=(m:number)=>'color-mix(in srgb, '+couleur+' calc('+opacite*m+' * 100%), transparent)'
  const seconde=(dy:string,b:string)=>x+' '+dy+' '+b+' '+(parseFloat(etale)-1)+'px '+teinte(1)
  const base=x+' '+y+' '+flou+' '+etale+' '+teinte(1)
  return {'shadow-sm':base+', '+seconde('1px','2px'),'shadow-md':base+', '+seconde('2px','4px'),'shadow-lg':base+', '+seconde('4px','6px')}
}
function traduire(sel:string,source:Variables,libre:boolean,cible:boolean){
  const v:Variables={...source,...ombres(source)}
  if(v.background&&v.foreground)v.foreground=lisible(v.background,v.foreground)
  for(const nom of ['primary','secondary','card','accent']){
    if(v[nom])v[nom+'-foreground']=lisible(v[nom],v[nom+'-foreground'],v.foreground)
  }
  const regles=Object.entries(v).flatMap(([k,val])=>[k,...alias[k]??[]].map(n=>'--'+n+':'+val))
  if(v.background)regles.push('background-color:var(--background)!important')
  if(v.foreground)regles.push('color:var(--foreground)')
  if(v.background&&v.foreground)regles.push('--text-mention-grey:'+lisible(v.background,v['muted-foreground'],v.foreground))
  // Une couleur principale trop claire pour écrire sur le fond (fond de bouton seulement) laisse les liens à la couleur du texte.
  if(v.primary&&v.background){
    const texte=lisible(v.background,v.primary,v.foreground)
    regles.push('--primary-texte:'+texte,'--text-action-high-blue-france:'+texte,'--text-active-blue-france:'+texte)
  }
  const blocs=[]
  if(v.primary){
    for(const etat of ['hover','active'])regles.push('--background-action-high-blue-france-'+etat+':color-mix(in srgb,var(--primary) '+(etat==='hover'?85:70)+'%,var(--primary-foreground,white))')
    blocs.push(sel+' .fr-btn:not(.fr-btn--secondary,.fr-btn--tertiary,.fr-btn--tertiary-no-outline){background-color:var(--primary);color:var(--primary-foreground,white)}',
      sel+' .fr-btn:not(:disabled):hover{background-color:var(--background-action-high-blue-france-hover)}')
  }
  // Le catalogue rend certains enfants directement sur un bouton, sans enveloppe.
  if(cible&&v.primary){
    const enfant=sel.replace(' [data-noeud=', ' [data-noeud] button[data-enfant=')
    blocs.push(enfant+':not(.fr-btn--secondary,.fr-btn--tertiary,.fr-btn--tertiary-no-outline){background-color:'+v.primary+';color:'+(v['primary-foreground']??'white')+'}')
  }
  if(v.secondary)blocs.push(sel+' .fr-callout{background-color:var(--secondary);color:var(--secondary-foreground);--text-title-grey:var(--secondary-foreground);--text-default-grey:var(--secondary-foreground);--text-mention-grey:var(--secondary-foreground);--text-label-grey:var(--secondary-foreground)}')
  if(v.card)blocs.push(sel+' .fr-card{background-color:var(--card);color:var(--card-foreground);--text-title-grey:var(--card-foreground);--text-default-grey:var(--card-foreground);--text-mention-grey:var(--card-foreground);--text-label-grey:var(--card-foreground)}')
  if(v.accent)blocs.push(sel+' .fr-accordion__btn[aria-expanded=true]{background-color:var(--accent);color:var(--accent-foreground,inherit)}')
  if(libre){
    if(v['taille-corps'])blocs.push(sel+' main p{font-size:var(--taille-corps);line-height:1.5}')
    if(v['taille-titre'])blocs.push(sel+' main h1{font-size:min(var(--taille-titre),max(28px,8vw));line-height:1.15}')
    if(v['font-sans'])blocs.push(sel+','+sel+' :is(h1,h2,h3,h4,p,button,input,label,select,textarea){font-family:var(--font-sans)}')
    if(v.spacing)blocs.push(sel+' :is(.fr-callout,.fr-card__body){padding:calc(4 * var(--spacing))}')
    if(v['letter-spacing'])blocs.push(sel+'{letter-spacing:var(--letter-spacing)}')
    if(v['font-mono'])blocs.push(sel+' :is(code,pre,kbd,samp){font-family:var(--font-mono)}')
  }
  if(libre||cible){
    const formes=sel+' :is(.fr-btn,.fr-input,.fr-card,.fr-callout,.fr-select)'
    if(v.radius)blocs.push(formes+'{border-radius:var(--radius)}')
    if(v['shadow-sm'])blocs.push(formes+'{box-shadow:var(--shadow-sm)}')
    // Avec un gabarit, ses cartes suivent l’arrondi et l’ombre réglés ici ; l’ombre remplace alors leur filet.
    if(v.radius)regles.push('--g-carte-rayon:var(--radius)!important')
    if(v['shadow-sm'])regles.push('--g-carte-ombre:var(--shadow-sm)!important','--g-carte-bord:transparent!important')
  }
  return sel+'{'+regles.join(';')+'}'+blocs.join('')
}
export function ThemePrototype(){
  return <ThemeRendu theme={useTheme()}/>
}
export function ThemeRendu({theme:t}:{theme?:Theme}){
  const {isDark,setIsDark}=useIsDark()
  useEffect(()=>{
    if(t?.aspect)setIsDark(t.aspect==='system'?'system':t.aspect==='dark')
  },[t?.aspect,t?.revision])
  // La feuille du gabarit s'applique sous [data-gabarit] ; elle ne vise que les pages ([data-surface]).
  useEffect(()=>{
    if(t?.gabarit)document.documentElement.dataset.gabarit=t.gabarit
    else delete document.documentElement.dataset.gabarit
  },[t?.gabarit])
  if(!t)return null
  const aspect=isDark?'dark':'light'
  if(t.mode==='officiel')return <style data-theme-prototype="" data-aspect={aspect}/>
  const css=Object.entries(t.styles).sort(([a],[b])=>a.split('/').length-b.split('/').length||a.localeCompare(b)).map(([cle,v])=>{
    const [page,id]=cle.split('/')
    const sel=(page==='*'?'[data-surface]':'[data-surface="'+page+'"]')+' [data-noeud="'+(id??'root')+'"]'
    const vars={...(!(isDark&&v.darkIndependant)&&v.light),...(isDark?v.dark:{})}
    // Le bouton groupé est rendu par son parent. Son exception doit primer sur le rayon du groupe et de la page.
    const enfant=id&&vars.radius?'[data-surface="'+page+'"] [data-noeud] button[data-enfant="'+id+'"]{border-radius:'+vars.radius+'}':''
    return enfant+(!id&&vars.background?sel.split(' ')[0]+'{background:'+vars.background+';min-height:100dvh}':'')+traduire(sel,vars,t.mode==='libre',!!id)
  }).join('\n')
  return <style data-theme-prototype="" data-aspect={aspect}>{(stylesHallmark.get(t.gabarit??'')??'')+css}</style>
}
