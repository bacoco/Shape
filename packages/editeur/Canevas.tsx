import {Planche,type Cadre} from './Planche'
import {diffuser} from './canal'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import type {Catalog} from '@a2ui/web_core'
import {appeler} from '../rendu/direct'
import {creerMoteur} from '../rendu/moteur'
import {Surfaces} from '../rendu/Surfaces'
import {Signature} from './Icone'
import {useLiensCanevas,type Connexions} from './LiensCanevas'
import {PointsLiens} from './PointsLiens'
import {Fils} from './Fils'
import {intitule,tr} from './langue'
import './canevas.css'

type Catalogue=Catalog<any,any>
type Intervention={intervention:string,auteur:string,id:string,champ:string,annulation?:boolean,version?:number,conflit?:boolean}
export type Ecran={position?:{x:number,y:number},surface?:any,origine?:string,id:string,nom:string,version:number,enCours:Intervention[],activite:Intervention[]}
export type Vue={revision:number,liens:{source:string,element:string,destination:string}[],demarrage:string,session:number,active?:string,pages:Ecran[]}

// Une seule connexion de thème pour toutes les vignettes. Chaque document conserve
// sa propre largeur de fenêtre, ses identifiants HTML et ses styles de catalogue.
function habiller(doc:Document){
  for(const style of document.head.querySelectorAll('link[rel="stylesheet"],style'))doc.head.append(style.cloneNode(true))
  const theme=document.getElementById('theme-canevas')!
  const copier=()=>{
    for(const nom of doc.documentElement.getAttributeNames())doc.documentElement.removeAttribute(nom)
    for(const a of document.documentElement.attributes)doc.documentElement.setAttribute(a.name,a.value)
    doc.body.querySelector('style[data-theme-prototype]')?.remove()
    const style=theme.querySelector('style')
    if(style)doc.body.append(style.cloneNode(true))
  }
  copier()
  const suivi=new MutationObserver(copier)
  suivi.observe(document.documentElement,{attributes:true})
  suivi.observe(theme,{childList:true,subtree:true,characterData:true})
  return ()=>suivi.disconnect()
}
function Miniature({catalogue,id,surface}:{catalogue:Catalogue,id:string,surface?:Ecran['surface']}){
  const cadre=useRef<HTMLIFrameElement>(null)
  const [moteur,charger]=useState<ReturnType<typeof creerMoteur>>()
  const [erreur,signaler]=useState(false)
  useEffect(()=>{
    let actif=true,timer:number,premier=true
    const retirer=habiller(cadre.current!.contentDocument!)
    async function lire(){
      try{
        const createSurface=surface??await appeler('lire_surface',{surfaceId:id})
        if(!actif)return
        const composants=createSurface.components.map((c:any)=>typeof c.source==='string'&&/^\/images\/[a-f0-9]{16}\.png$/.test(c.source)
          ?{...c,source:c.source+'?miniature'}:c)
        const local=creerMoteur([catalogue],()=>{})
        local.processMessages({version:'1.0',createSurface:{...createSurface,components:composants}})
        if(!local.getSurfaces().has(id))throw Error()
        charger(local);signaler(false)
      }catch{
        if(actif){signaler(true);timer=window.setTimeout(lire,3000)}
      }
    }
    void lire()
    return ()=>{actif=false;retirer();clearTimeout(timer)}
  },[catalogue,id])
  return <>
    <iframe ref={cadre} sandbox="allow-same-origin" title={id} tabIndex={-1} inert/>
    {moteur?createPortal(<Surfaces processor={moteur}/>,cadre.current!.contentDocument!.body):
      <span>{erreur?tr('Nouvel essai dans 3 s…','Retrying in 3 s…'):tr('Chargement…','Loading…')}</span>}
  </>
}
function Vignette({catalogue,page,liens}:{catalogue:Catalogue,page:Ecran,liens:Connexions}){
  const cadre=useRef<HTMLDivElement>(null)
  const [visible,montrer]=useState(false)
  useEffect(()=>{
    const element=cadre.current!
    const taille=new ResizeObserver(([e])=>element.style.setProperty('--echelle',String(e.contentRect.width/1120)))
    const vue=new IntersectionObserver(([e])=>montrer(e.isIntersecting))
    taille.observe(element);vue.observe(element)
    return ()=>{taille.disconnect();vue.disconnect()}
  },[])
  return <div ref={cadre} className="cadre-canevas" aria-hidden={!liens.mode}>
    {visible&&<Miniature catalogue={catalogue} id={page.id} surface={page.surface} key={page.version}/>}
    {visible&&liens.mode&&liens.graphe&&<PointsLiens key={page.version} liens={liens} page={page}/>}
  </div>
}
function Attribution({action}:{action:Intervention}){
  return <><b>{action.auteur}</b> · {action.annulation?tr('annulation','undo'):action.champ==='libelle'?tr('libellé','label'):action.champ==='titre'?tr('titre','title'):tr('texte','text')} · {action.id} <small>#{action.intervention.slice(0,8)}</small></>
}
export type Memoire={liens?:boolean,cadre?:Cadre,grille?:boolean,vue?:Vue}
export function Canevas({catalogue,retour,selection,memoire,retourProjets,design}:{design?:ReactNode,catalogue:Catalogue,retourProjets?:boolean,memoire?:Memoire,retour?:()=>void,selection?:(page:string,mode:'Utiliser'|'Montrer')=>Promise<void>}){
  const [vue,recevoir]=useState<Vue|undefined>(memoire?.vue)
  const [grille,basculer]=useState(memoire?.grille??new URLSearchParams(location.search).has('suivi'))
  const bascule=(active:boolean)=>{if(memoire)memoire.grille=active;basculer(active)}
  useEffect(()=>{if(memoire)memoire.vue=vue},[vue])
  const [horsLigne,signaler]=useState(false)
  const [attente,patienter]=useState('')
  const [erreur,dire]=useState('')
  const [grand,agrandir]=useState(false)
  useEffect(()=>{
    let actif=true,timer:number,premier=true
    async function lire(){
      try{
        const r:Vue=await appeler('lire_canevas',premier?{apercus:true}:{})
        premier=false
        if(actif){
          recevoir(avant=>{
            if(avant&&avant.demarrage===r.demarrage&&avant.session===r.session){
              if(avant.revision>r.revision)return avant
              for(const p of r.pages){
                const ancienne=avant.pages.find(v=>v.id===p.id&&v.origine===p.origine&&v.version===p.version)
                if(ancienne&&!p.surface)p.surface=ancienne.surface
              }
            }
            return r
          })
          signaler(false)
        }
      }catch{if(actif)signaler(true)}
      if(actif)timer=window.setTimeout(lire,1000)
    }
    void lire()
    return ()=>{actif=false;clearTimeout(timer)}
  },[])
  async function ouvrir(active:string,modifier=false){
    patienter(active);dire('')
    try{
      const mode=modifier?'Montrer':'Utiliser'
      if(selection)await selection(active,mode)
      else await appeler('piloter_page',{active,mode})
      diffuser({type:modifier?'editer-page':'voir-page'})
    }
    catch{dire(tr('Écran indisponible. Vérifiez le projet et réessayez.','Screen unavailable. Check the project and try again.'))}
    finally{patienter('')}
  }
  const pages=vue?.pages??[]
  const enCours=pages.reduce((n,p)=>n+p.enCours.length,0)
  const liens=useLiensCanevas(vue,horsLigne||!!attente,memoire?.liens)
  const entete=<div className="navigation-canevas">
    {retour?<button onClick={retour}>← {retourProjets?'Mes projets':'Accueil'}</button>:<Signature/>}
    <h1>{tr('Canevas','Canvas')}</h1>
    {pages.length>0&&<div role="group" aria-label={tr('Affichage du canevas','Canvas view')}>
      <button aria-pressed={!grille} onClick={()=>bascule(false)}>{intitule('vue libre','freeform')}</button>
      <button aria-pressed={grille} onClick={()=>bascule(true)}>{intitule('grille','grid')}</button>
    </div>}
    {design}
  </div>
  if(!grille&&vue&&pages.length)return <>
    {erreur&&<p role="alert">{erreur}</p>}
    <Planche key={vue.demarrage+'/'+vue.session} vue={vue} entete={entete} connexions={liens}
      depart={memoire?.cadre} memoriser={c=>{if(memoire)memoire.cadre=c}} horsLigne={horsLigne}
      publier={(id,position,revision)=>recevoir(v=>!v||v.revision>revision?v:{...v,revision,pages:v.pages.map(p=>p.id===id?{...p,position}:p)})}
      dessiner={p=><>
        <Vignette page={p} catalogue={catalogue} liens={liens}/>
        {liens.cible(p)??<button className="ouvrir-plan" disabled={horsLigne||!!attente} onClick={()=>void ouvrir(p.id)}
          aria-label={'Afficher dans la maquette · '+p.nom}/>}
        <div className="actions-plan">
          <span>{attente===p.id?'Ouverture…':p.enCours[0]?.auteur??(vue.active===p.id?'À l’écran':'')}</span>
          <button disabled={horsLigne||!!attente} onClick={()=>void ouvrir(p.id,true)} aria-label={'Modifier · '+p.nom}>Modifier →</button>
        </div>
      </>}/>
  </>
  return <main className="pupitre canevas">
    <div className="barre-canevas">
      {entete}
      {liens.commande}
      <span role="status">{horsLigne?tr('Hors ligne · reconnexion…','Offline · reconnecting…'):
        !vue?tr('Chargement…','Loading…'):retour?'':tr('Écrans','Screens')+' · '+pages.length+'   /   '+tr('En cours','In progress')+' · '+enCours}</span>
      <button aria-pressed={grand} onClick={()=>agrandir(!grand)}>{tr('Grands aperçus','Large previews')}</button>
    </div>
    {erreur&&<p role="alert">{erreur}</p>}
    {liens.panneau}
    {vue&&!pages.length&&<p>{tr('Ajoutez un écran dans l’onglet Pages de la télécommande.','Add a screen in the remote’s Pages tab.')}</p>}
    <div className="panneau-grille">
    <div className="grille-canevas" data-grand={grand}>
      {pages.map(p=>{
        const derniere=p.activite[0]
        const actif=vue?.active===p.id
        return <article data-ecran={p.id} key={vue?.demarrage+'/'+vue?.session+'/'+p.id+'/'+p.origine} aria-current={actif?'page':undefined}>
          <div className="apercu-canevas">
            {liens.mode&&<strong className="nom-liaison">{p.nom}</strong>}
            {liens.cible(p)??<button disabled={horsLigne||!!attente} onClick={()=>void ouvrir(p.id)} aria-label={tr('Afficher dans la maquette','Show in preview')+' · '+p.nom}>
              <strong>{p.nom}</strong>
              <span>{attente===p.id?tr('Ouverture…','Opening…'):actif?tr('À l’écran','On screen'):tr('Afficher','Show')}</span>
            </button>}
            <Vignette page={p} catalogue={catalogue} liens={liens}/>
          </div>
          <div className="actions-grille">
          <button className="editer-page" disabled={horsLigne||!!attente} onClick={()=>void ouvrir(p.id,true)}
            aria-label={tr('Modifier','Edit')+' · '+p.nom}>{tr('Modifier','Edit')} →</button></div>
          {p.enCours.map(a=><div className="en-cours" key={a.intervention}>
            {a.conflit?tr('Conflit','Conflict'):tr('En cours','In progress')} · <Attribution action={a}/>
          </div>)}
          {(!retour||derniere)&&<div className="auteur-canevas">v{p.version} · {derniere?.version===p.version?<Attribution action={derniere}/>:tr('Auteur non renseigné','Author unknown')}</div>}
          {!!p.activite.length&&<details>
            <summary>{tr('Dernières interventions','Recent edits')}</summary>
            {p.activite.map(a=><div key={a.version}>v{a.version} · <Attribution action={a}/></div>)}
          </details>}
        </article>
      })}
    </div>
    {liens.mode&&<Fils liens={liens}/>}
    </div>
  </main>
}
