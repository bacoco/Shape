import {Lot} from './Lot'
import {AccesDesigns} from './Designs'
import {diffuser} from './canal'
import {Icone} from './Icone'
import {useEffect,useRef,useState,type ComponentType} from 'react'
import {appeler} from '../rendu/direct'
import {useTheme,type Variables} from '../themes/suivre'
import presets from '../themes/palettes.json'
import communaute from '../themes/communaute.json'
import polices from '../themes/polices.json'
// @ts-expect-error culori est livré sans déclarations TypeScript.
import {formatHex,wcagContrast} from 'culori'

import nomsPresets from '../themes/noms.json'

// Les palettes les plus aimées de la galerie tweakcn viennent en tête, dans l’ordre du classement.
const palettes:Record<string,{light:Variables,dark:Variables}>={...communaute,...presets}
const noms:Record<string,string>={...Object.fromEntries(Object.entries(communaute).map(([k,c])=>[k,c.nom])),...nomsPresets}
const credits:Record<string,string>=Object.fromEntries(Object.entries(communaute).map(([k,c])=>[k,c.nom+' · '+c.auteur+' · '+c.jaime+' j’aime sur tweakcn']))
const groupesPolices=[['sans','Polices de Shape · sans empattement'],['serif','Polices de Shape · à empattements']] as const
// Valeurs par défaut de tweakcn quand l’ombre n’est pas encore réglée.
const ombreDefaut:Variables={'shadow-color':'#000000','shadow-opacity':'0.1','shadow-blur':'3px','shadow-spread':'0px','shadow-offset-x':'0px','shadow-offset-y':'1px'}
// Valeur affichée tant que le réglage n’est pas posé : celle de tweakcn.
const neutres:Variables={radius:'0px',spacing:'4px','letter-spacing':'0em'}
const curseurs:[string,string,number,number,number,string][]=[
  ['radius','Arrondis',0,24,1,'px'],['spacing','Espacement des encadrés',0,16,1,'px'],['letter-spacing','Interlettrage',-0.05,0.1,0.005,'em']]
const reglagesOmbre:[string,string,number,number,number,string][]=[
  ['shadow-opacity','Opacité',0,1,0.01,''],['shadow-blur','Flou',0,48,1,'px'],['shadow-spread','Étalement',-12,12,1,'px'],
  ['shadow-offset-x','Décalage horizontal',-24,24,1,'px'],['shadow-offset-y','Décalage vertical',-24,24,1,'px']]
/** Une réglette envoie sa valeur quand on s’arrête de la bouger : la page suit sans une requête par cran. */
function Reglette({nom,libelle,min,max,pas,unite,valeur,envoyer}:{nom:string,libelle:string,min:number,max:number,pas:number,unite:string,valeur?:string,envoyer:(k:string,v:string)=>void}){
  const lu=parseFloat(valeur??'')
  const [local,suivre]=useState<number>()
  const attente=useRef(0)
  const v=local??(Number.isFinite(lu)?(unite==='px'&&valeur?.endsWith('rem')?lu*16:lu):min)
  function bouger(n:number){
    suivre(n)
    clearTimeout(attente.current)
    attente.current=window.setTimeout(()=>{envoyer(nom,+n.toFixed(3)+unite);suivre(undefined)},350)
  }
  useEffect(()=>()=>clearTimeout(attente.current),[])
  return <label className="curseur">{libelle}<output>{+v.toFixed(3)+unite}</output>
    <input type="range" min={min} max={max} step={pas} value={v} onChange={e=>bouger(+e.target.value)}/></label>
}
const libelles={primary:'Action principale','primary-foreground':'Libellé du bouton',background:'Fond de page',foreground:'Corps de texte','muted-foreground':'Mentions et légendes',secondary:'Fond secondaire','secondary-foreground':'Écriture sur fond secondaire',accent:'Accent','accent-foreground':'Écriture sur accent',card:'Fond des cartes','card-foreground':'Écriture des cartes',border:'Bordure',ring:'Contour de focus',destructive:'Erreur'}
// apercu : couleurs, typographie et formes du thème, pour la fenêtre « Nouveau projet ».
export type PaletteModele={nom:string,police:string,light:Variables,dark:Variables,avertissement?:string,apercu?:Variables,revision?:number,
  actif?:{cle?:string,nom:string,apercu:Variables},
  ActionOrigine?:ComponentType<{libelle:string,action:()=>void,retour?:boolean}>,
  gabarits?:{cle:string,nom:string,description?:string,source?:string,apercu?:Variables}[]}
const famille=(pile:string)=>pile.split(',')[0].replace(/["']/g,'').trim()
export function Style({surfaceId,cible,modele,importer}:{importer?:()=>void,surfaceId:string,cible?:string,modele:PaletteModele}){
  const t=useTheme()
  const [portee,viser]=useState('projet')
  const [filtre,filtrer]=useState('')
  const [css,saisir]=useState('')
  const [erreur,dire]=useState('')
  const [occupe,attendre]=useState(false)
  const [rubrique,ouvrir]=useState('design')
  // Le panneau se désactive pendant un envoi : le contrôle utilisé retrouve ensuite le focus clavier.
  const retour=useRef<HTMLElement|null>(null)
  useEffect(()=>{
    if(occupe||!retour.current)return
    if(retour.current.isConnected&&retour.current!==document.body)retour.current.focus()
    retour.current=null
  },[occupe])
  const [media,changer]=useState(matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(()=>{
    const m=matchMedia('(prefers-color-scheme: dark)')
    const maj=()=>changer(m.matches)
    m.addEventListener('change',maj)
    return ()=>m.removeEventListener('change',maj)
  },[])
  useEffect(()=>viser('projet'),[surfaceId,cible])
  if(!t)return <p role="status">Ouverture de la palette…</p>
  const id=portee==='objet'?cible:undefined
  const ref=portee==='projet'?{}:{surfaceId,id}
  const cle=portee==='projet'?'*':id?surfaceId+'/'+id:surfaceId
  const aspect=t.aspect??'light'
  const ton=aspect==='system'?media?'dark':'light':aspect
  const origine=ton==='dark'?modele.dark:modele.light
  const valeurs:Variables={...origine}
  for(const k of new Set(['*',...portee==='projet'?[]:[surfaceId,cle]])){
    const s=t.styles[k]
    if(s)Object.assign(valeurs,s.light,ton==='dark'?s.dark:{})
  }
  async function agir(args:object,nom='modifier_theme'){
    retour.current=document.activeElement as HTMLElement|null
    attendre(true);dire('')
    try{
      const r=await appeler(nom,{revision:t?.revision,...args})
      if(nom==='exporter_theme'){
        if(!r.css)throw Error('Choisissez une palette à exporter.')
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob([r.css],{type:'text/css'}))
        a.download='theme.css';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
      }
      if(nom==='importer_theme')saisir('')
      if((nom==='restaurer_theme'||'mode' in args)&&r.mode==='officiel'){filtrer('');viser('projet')}
    }catch(e){dire(String(e).replace(/^Error: /,''))}
    finally{attendre(false)}
  }
  const gabarits=modele.gabarits??[]
  const selection=gabarits.find(g=>g.cle===t.gabarit)
  const actif={nom:selection?.nom??(t.mode==='officiel'?modele.nom:'Personnalisé'),
    apercu:{...modele.apercu,...selection?.apercu,...origine,...t.styles['*']?.light,...ton==='dark'&&t.styles['*']?.dark}}
  const restaurer=()=>agir({mode:'officiel',aspect:'light'})
  function parcourir(pas:number){
    const nombre=gabarits.length+1
    const index=gabarits.findIndex(g=>g===selection)+1
    const suivant=gabarits[(index+pas+nombre)%nombre-1]
    if(suivant)agir({gabarit:suivant.cle},'appliquer_gabarit')
    else restaurer()
  }
  const modifier=(k:string,v:string)=>agir({...ref,[ton]:{[k]:v}})
  // Une police est reconnue par sa première famille, quelle que soit sa liste de secours.
  const police=valeurs['font-sans']??modele.police
  const reconnue=famille(police)===famille(modele.police)?modele.police:[...polices.google,...polices.systeme].find(p=>famille(p.pile)===famille(police))?.pile
  const policeChoisie=reconnue??police,connue=!!reconnue
  const contraste=Math.min(wcagContrast(valeurs.foreground,valeurs.background),wcagContrast(valeurs.primary,valeurs['primary-foreground']))
  // Sous-onglets : un sujet à la fois. Couleurs et formes n'existent qu'hors charte officielle.
  const rubriques=([['design','Design'],['palettes','Palettes'],['couleurs','Couleurs'],['formes','Formes'],['css','CSS'],['lot','Lots']] as const)
    .filter(([k])=>k==='couleurs'?t.mode!=='officiel':k==='formes'?t.mode==='libre':true)
  const vue=rubriques.some(([k])=>k===rubrique)?rubrique:'design'
  return <section className="style-projet">
    <nav className="segments rubriques" aria-label="Rubriques du style">{rubriques.map(([k,n])=>
      <button key={k} aria-pressed={vue===k} onClick={()=>ouvrir(k)}>{n}</button>)}
      {(()=>{
        // L'apparence tient dans une icône : un clic passe de clair à sombre, puis à automatique.
        const suite:Record<string,[string,string,'Soleil'|'Lune'|'Auto']>={light:['dark','Clair','Soleil'],dark:['system','Sombre','Lune'],system:['light','Automatique','Auto']}
        const [prochain,nom,icone]=suite[aspect]??suite.light
        return <button className="apparence" disabled={occupe} aria-label={'Apparence : '+nom} title={'Apparence : '+nom+' · cliquer pour changer'}
          onClick={()=>agir({aspect:prochain})}><Icone nom={icone}/></button>
      })()}</nav>
    <fieldset disabled={occupe}>
      {vue==='lot'&&<Lot key={[surfaceId,cible,ton].join('/')} surfaceId={surfaceId} cible={cible} aspect={ton}/>}
      {vue==='design'&&<>
      {gabarits.length>0&&<>
        <h3>Design du projet</h3>
        <div className="parcourir-designs">
          <AccesDesigns designs={modele} actif={actif} ouvrir={()=>diffuser({type:'choisir-design'})} parcourir={parcourir}/>
          <button type="button" aria-label="Design précédent" title="Design précédent" onClick={()=>parcourir(-1)}><Icone nom="Monter"/></button>
          <button type="button" aria-label="Design suivant" title="Design suivant" onClick={()=>parcourir(1)}><Icone nom="Descendre"/></button>
        </div>
        <small>Le design s’applique à toutes les pages et remplace les couleurs personnalisées.</small>
      </>}
      <button className="origine" aria-label={'Rétablir le design '+modele.nom+' sur toutes les pages'}
        onClick={restaurer}>
        <span className="echantillon" aria-hidden="true">{[modele.light.primary,modele.light.background,modele.light.accent,modele.light.destructive].map((c,i)=><i key={i} style={{background:c}}/>)}</span>
        <span>{modele.nom} · Par défaut<small>Rétablir les couleurs et le mode clair sur toutes les pages</small></span>
        <b aria-hidden="true">↺</b>
      </button>
      <label>Cadre du projet<select aria-label="Cadre du projet" value={t.gabarit?'gabarit:'+t.gabarit:t.mode} onChange={e=>{const v=e.target.value
          // Une simple palette ne change pas l’apparence choisie à la main.
          if(v==='officiel'&&!t.gabarit)agir({complet:true},'restaurer_theme')
          else if(v==='officiel')restaurer()
          else agir({mode:v})}}>
        <option value="officiel">{modele.nom} d’origine</option><option value="personnalise">{modele.nom} personnalisé</option><option value="libre">Personnalisation libre</option>
        {selection&&<option value={'gabarit:'+selection.cle}>{selection.nom}</option>}
      </select></label>
      <label>Appliquer à<select value={portee} onChange={e=>viser(e.target.value)}>
        <option value="projet">Toutes les pages</option><option value="page">Cette page</option>{cible&&<option value="objet">Sélection · {cible}</option>}
      </select></label>
      {importer&&<button className="primaire" onClick={importer}>Importer un design</button>}
      </>}
      {vue==='palettes'&&<>
      <h3>Palettes tweakcn</h3>
      <input type="search" aria-label="Rechercher une palette" placeholder={'Rechercher parmi les '+Object.keys(palettes).length+' palettes'} value={filtre} onChange={e=>filtrer(e.target.value)}/>
      {[['communaute','Les plus aimées de la communauté'],['presets','Intégrées à tweakcn']].map(([groupe,titre])=>{
        const liste=Object.keys(groupe==='communaute'?communaute:presets).filter(k=>noms[k].toLowerCase().includes(filtre.toLowerCase()))
        return liste.length?<div key={groupe}><small className="groupe">{titre}</small><div className={groupe==='communaute'?'nuanciers entiers':'nuanciers'}>{liste.map(k=>{
          const p=palettes[k],v:Variables={...p.light,...ton==='dark'?p.dark:{}}
          return <button key={k} title={credits[k]} aria-label={credits[k]} aria-pressed={t.mode!=='officiel'&&Object.entries(v).every(([nom,val])=>valeurs[nom]===val)} onClick={()=>agir({...ref,palette:k})}>
            <span>{[v.primary,v.accent,v.secondary,v.background,v.foreground].map((c,i)=><i key={i} style={{background:c}}/>)}</span>{noms[k]}
            {k in communaute&&<small>{communaute[k as keyof typeof communaute].jaime} j’aime</small>}</button>
        })}</div></div>:null
      })}
      {!Object.values(noms).some(n=>n.toLowerCase().includes(filtre.toLowerCase()))&&<p>Aucune palette tweakcn trouvée.</p>}
      {t.mode==='officiel'&&<small>Choisir une palette active les couleurs personnalisées.</small>}
      </>}
      {vue==='couleurs'&&<>
        <small>Personnalisation hors charte officielle</small>
        <h3>Couleurs · {ton==='dark'?'sombre':'clair'}</h3>
        {Object.entries(libelles).map(([k,n])=><label key={k} className="nuance">{n}<code>{formatHex(valeurs[k])}</code>
          <input type="color" aria-label={n} value={formatHex(valeurs[k])} onChange={e=>modifier(k,e.target.value)}/></label>)}
        <p className={contraste<4.5?'attention':''}>Contraste minimal du texte et du bouton · {contraste.toFixed(2)}:1{contraste<4.5?' · à renforcer':''}</p>
      </>}
      {vue==='formes'&&<>
          <h3>Typographie et formes</h3>
          <label>Police du texte<select value={policeChoisie} onChange={e=>modifier('font-sans',e.target.value)}>
            {!connue&&<option value={policeChoisie}>{famille(policeChoisie)} · actuelle</option>}
            <option value={modele.police}>{modele.nom} · {famille(modele.police)}</option>
            {groupesPolices.map(([c,titre])=><optgroup key={c} label={titre}>{polices.google.filter(p=>p.categorie===c).map(p=><option key={p.nom} value={p.pile}>{p.nom}</option>)}</optgroup>)}
            <optgroup label="Polices du système">{polices.systeme.filter(p=>p.categorie!=='mono').map(p=><option key={p.nom} value={p.pile}>{p.nom}</option>)}</optgroup>
          </select></label>
          {curseurs.map(([k,n,min,max,pas,u])=><Reglette key={k+ton} nom={k} libelle={n} min={min} max={max} pas={pas} unite={u} valeur={valeurs[k]??neutres[k]} envoyer={modifier}/>)}
          <h3>Ombre</h3>
          <label className="nuance">Couleur de l’ombre<code>{formatHex(valeurs['shadow-color']??ombreDefaut['shadow-color'])}</code>
            <input type="color" aria-label="Couleur de l’ombre" value={formatHex(valeurs['shadow-color']??ombreDefaut['shadow-color'])} onChange={e=>agir({...ref,[ton]:{...ombreDefaut,...Object.fromEntries(Object.keys(ombreDefaut).filter(k=>valeurs[k]).map(k=>[k,valeurs[k]])),'shadow-color':e.target.value}})}/></label>
          {reglagesOmbre.map(([k,n,min,max,pas,u])=><Reglette key={k+ton} nom={k} libelle={n} min={min} max={max} pas={pas} unite={u} valeur={valeurs[k]??ombreDefaut[k]}
            envoyer={(k,v)=>agir({...ref,[ton]:{...ombreDefaut,...Object.fromEntries(Object.keys(ombreDefaut).filter(x=>valeurs[x]).map(x=>[x,valeurs[x]])),[k]:v}})}/>)}
      </>}
      {vue==='css'&&<>
        <h3>Importer ou exporter le CSS</h3>
        <textarea aria-label="CSS tweakcn" placeholder="Collez :root et .dark depuis tweakcn" value={css} onChange={e=>saisir(e.target.value)}/>
        <button className="primaire" disabled={!css.trim()} onClick={()=>agir({...ref,css},'importer_theme')}>Importer</button>
        <button onClick={()=>agir({},'exporter_theme')}>Exporter theme.css</button>
      </>}
      {vue!=='lot'&&portee!=='projet'&&<button onClick={()=>agir(ref,'restaurer_theme')}>Retirer cette exception</button>}
    </fieldset>
    {erreur&&<p role="alert">{erreur}</p>}
  </section>
}
