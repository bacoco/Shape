import type {Catalog} from '@a2ui/web_core'
import {Comparateur} from './Comparateur'
import {Canevas,type Memoire} from './Canevas'
import {canalLocal} from '../adresse'
import {useEffect,useRef,useState} from 'react'
import type {Projet} from './projet'
import {AccesDesigns,styleDesign} from './Designs'
import {Projets} from './Projets'
import {diffuser,useCanal} from './canal'
import type {PaletteModele} from './Style'

const cle=canalLocal('shape-bienvenue')
const hote=window.frameElement?.matches('iframe[title="Maquette"]')?window.parent:window
const estCanevas=()=>hote.location.hash==='#canevas'||hote.location.search==='?canevas'
const mesProjets=()=>hote.location.hash==='#projets'
export function Bienvenue({projet,catalogue,designs,ouvrirDesigns}:{ouvrirDesigns:()=>void,projet:Projet,catalogue:Catalog<any,any>,designs?:PaletteModele}){
  const {demarrage,pages,active,accueil}=projet.etat
  const [vu,voir]=useState(()=>estCanevas()||mesProjets()?null:sessionStorage.getItem(cle))
  const [galerie,montrer]=useState(estCanevas)
  const memoire=useRef<Memoire>({})
  const session=useRef(projet.etat.espace)
  if(session.current!==projet.etat.espace){session.current=projet.etat.espace;memoire.current={}}
  const nombre=pages.length===1&&pages[0].id===accueil?0:pages.length
  const [liste,lister]=useState(mesProjets)
  const [creation,creer]=useState(false)
  const retourListe=useRef(false)
  const ouvert=!!demarrage&&vu!==String(demarrage)
  function naviguer(vue:'accueil'|'canevas'|'projets'|'page',historique=true){
    if(historique){
      const cible=new URL(hote.location.href)
      if(cible.search==='?canevas')cible.search=''
      cible.hash=vue==='canevas'?'canevas':vue==='projets'?'projets':''
      if(cible.href!==hote.location.href)hote.history.pushState({shape:vue},'',cible)
      else hote.history.replaceState({shape:vue},'',cible)
    }
    if(vue==='page')sessionStorage.setItem(cle,String(demarrage))
    else sessionStorage.removeItem(cle)
    voir(vue==='page'?String(demarrage):null);montrer(vue==='canevas');lister(vue==='projets');creer(false)
  }
  const fermer=()=>naviguer('page')
  const ouvrir=()=>{
    if(ouvert&&!galerie)retourListe.current=liste
    naviguer('canevas')
  }
  useEffect(()=>{
    const suivre=()=>naviguer(estCanevas()?'canevas':mesProjets()?'projets':hote.history.state?.shape==='page'?'page':'accueil',false)
    hote.addEventListener('popstate',suivre)
    return ()=>hote.removeEventListener('popstate',suivre)
  },[demarrage])
  useCanal(m=>{
    if(m.type==='vignettes'&&m.liens!==false&&!(ouvert&&galerie)){
      if(!ouvert)retourListe.current=false
      memoire.current.liens=m.liens
      ouvrir()
    }
    if(m.type==='mes-projets')naviguer('projets')
    if(m.type==='nouveau-projet'){
      if(!ouvert||galerie)naviguer('accueil')
      creer(true)
    }
    if(m.type==='accueil')naviguer('accueil')
    if(ouvert&&['dessiner','voir-page','editer-page'].includes(m.type))fermer()
  })
  useEffect(()=>{
    if(!ouvert)return
    const touche=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('dialog[open]'))return
      const annuler=document.querySelector<HTMLButtonElement>('.liaison-canevas button[aria-label="Annuler le lien"]')
      if(annuler)annuler.click()
      else if(liste)naviguer('accueil')
      else fermer()
    }
    window.addEventListener('keydown',touche)
    return ()=>window.removeEventListener('keydown',touche)
  },[ouvert,galerie,liste])
  const Action=designs?.ActionOrigine
  const acces=designs?.gabarits?.length?<AccesDesigns designs={designs} actif={designs.actif} ouvrir={ouvrirDesigns}/>:null
  const projets=()=>naviguer('projets')
  const ecrire=()=>diffuser({type:'ouvrir-chat'})
  const nom=pages.find(p=>p.id===active)?.nom
  // Le comparateur appartient à la maquette. Afficher le canevas suspend la comparaison sans perdre le lot.
  if(!ouvert&&demarrage&&accueil&&active===accueil&&(projet.etat.mode??'Utiliser')==='Utiliser')return <div className="bienvenue debut-projet"
    data-design={designs?.actif?.nom} data-origine={Action?true:undefined} style={designs?.actif&&styleDesign(designs,designs.actif)}>
    <header>
      {Action?<Action retour libelle="← Mes projets" action={projets}/>:<button className="retour-projets" onClick={projets}>← Mes projets</button>}
      {acces}
    </header>
    <div>
      <h1>{projet.etat.nomProjet||'Nouveau projet'}</h1>
      <p>Décrivez les pages que vous voulez créer dans le chat de la télécommande.</p>
      <blockquote>« Crée un site de réservation avec un accueil, un calendrier et une page de confirmation. »</blockquote>
      {Action?<Action libelle="Écrire dans le chat" action={ecrire}/>:<button onClick={ecrire}>Écrire dans le chat →</button>}
    </div>
  </div>
  if(!ouvert)return <>
    <Comparateur page={active}/>
    {demarrage&&nombre>0?<nav className="retour-canevas" aria-label="Navigation du projet">
      <button onClick={ouvrir}>← Retour au canevas</button>
      <span>{nom}</span>
      {acces}
    </nav>:null}
  </>
  if(galerie)return <div className="bienvenue bienvenue-galerie" role="dialog" aria-modal="true" aria-label="Canevas des pages">
    <Canevas design={acces} memoire={memoire.current} catalogue={catalogue} retourProjets={retourListe.current} retour={()=>naviguer(retourListe.current?'projets':'accueil')} selection={async(active,mode)=>{
      if(!await projet.piloter({active,mode}))throw Error('Écran indisponible.')
      fermer()
    }}/>
  </div>
  return <Projets projet={projet} liste={liste} accueil={()=>naviguer('accueil')} projets={()=>naviguer('projets')}
    canevas={ouvrir} continuer={fermer} chat={()=>{fermer();diffuser({type:'ouvrir-chat'})}}
    creation={creation} acquitter={()=>creer(false)} designs={designs}/>
}
