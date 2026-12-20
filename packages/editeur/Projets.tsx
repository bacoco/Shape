import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {appeler} from '../rendu/direct'
import {aArchiver,creerProjet} from './creation'
import {initial} from './projet'
import {Icone,Signature} from './Icone'
import type {Archive,Projet} from './projet'
import type {PaletteModele} from './Style'

type Action='sans-design'|'aide'|'nouveau'|'renommer'|Archive
type Props={projet:Projet,liste:boolean,accueil:()=>void,projets:()=>void,canevas:()=>void,chat:()=>void,continuer:()=>void,
  creation:boolean,acquitter:()=>void,designs?:PaletteModele}
const site='https://bacoco.github.io/Shape/'
const date=(a:Archive)=>new Date(a.date).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'})
function compte(pages:number,esquisses?:number){
  const n=(v:number,nom:string)=>v+' '+nom+(v!==1?'s':'')
  if(!pages)return 'Aucune page'
  if(esquisses===undefined||!esquisses)return n(pages,'page')
  const reste=pages-esquisses
  return n(esquisses,'esquisse')+(reste?' · '+reste+(reste===1?' autre page':' autres pages'):'')
}

// Le menu, les cartes et le grand aperçu partagent les mêmes valeurs du catalogue.
type Design=NonNullable<PaletteModele['gabarits']>[number]
export function styleDesign(designs:PaletteModele,g?:Pick<Design,'apercu'>){
  const v=(g?g.apercu:designs.apercu)??designs.light
  return Object.fromEntries(Object.entries(v).map(([nom,valeur])=>['--'+nom,valeur])) as CSSProperties
}

const normaliser=(texte:string)=>texte.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
function GalerieDesign({designs,valeur,choisir,retour}:{designs:PaletteModele,valeur:string,choisir:(v:string)=>void,retour:()=>void}){
  const [recherche,chercher]=useState('')
  const liste=useRef<HTMLDivElement>(null)
  const tous=[{cle:'',nom:designs.nom+' · par défaut',apercu:designs.apercu},...designs.gabarits??[]]
  const visibles=tous.filter(g=>normaliser(g.nom+' '+(g.source??'')).includes(normaliser(recherche)))
  useEffect(()=>{
    liste.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
  },[])
  return <section className="galerie-design">
    <header>
      <h2 id="titre-galerie">Choisir un design</h2>
      <button type="button" onClick={retour}>Retour</button>
    </header>
    <input type="search" autoFocus aria-label="Rechercher un design" placeholder="Rechercher un design"
      value={recherche} onChange={e=>{chercher(e.target.value);liste.current?.scrollTo(0,0)}}/>
    <div className="cartes-design" ref={liste}>
      {visibles.map(g=><button key={g.cle} type="button" aria-label={g.nom} aria-pressed={valeur===g.cle} onClick={()=>choisir(g.cle)}>
        <span className="apercu-design" aria-hidden="true" style={styleDesign(designs,g)}>
          <b>Atelier du port</b>
          <span>Dessin et peinture</span>
          <span className="exemple-action">Voir les ateliers</span>
        </span>
        <span className="nom-design">{g.nom}{valeur===g.cle&&<span>✓</span>}</span>
      </button>)}
      {!visibles.length&&<p role="status">Aucun design trouvé.</p>}
    </div>
  </section>
}

function ChoixDesign({designs,valeur,choisir,desactive,ouvrir}:{designs:PaletteModele,valeur:string,choisir:(v:string)=>void,desactive:boolean,ouvrir:()=>void}){
  const gabarits=designs.gabarits??[]
  const g=gabarits.find(x=>x.cle===valeur)
  const sources=[...new Set(gabarits.map(x=>x.source??''))]
  return <section className="choix-design">
    <label>Design du projet
      <select name="design" aria-describedby="description-design" value={valeur} disabled={desactive} onChange={e=>choisir(e.target.value)}>
        <option value="">{designs.nom} · par défaut</option>
        {sources.map(s=><optgroup key={s} label={s?'Inspirés de '+s:'Designs de Shape'}>
          {gabarits.filter(x=>(x.source??'')===s).map(x=><option key={x.cle} value={x.cle}>{x.nom}</option>)}
        </optgroup>)}
      </select>
    </label>
    <div className="libelle-apercu">Aperçu
      <button className="voir-designs" type="button" disabled={desactive} onClick={ouvrir}>Voir les {gabarits.length+1} designs</button>
    </div>
    <figure className="apercu-design" style={styleDesign(designs,g)} aria-label={'Aperçu du design '+(g?.nom??designs.nom)}>
      <div><b>Atelier du port</b><span>Des cours de dessin et de peinture.</span></div>
      <span className="exemple-action">Voir les ateliers</span>
    </figure>
    <p id="description-design" aria-live="polite">{g?g.description:designs.avertissement}</p>
  </section>
}

export function Projets({projet,liste,accueil,projets,canevas,chat,continuer,creation,acquitter,designs}:Props){
  const {etat}=projet
  const pages=etat.pages.filter(p=>p.id!==etat.accueil)
  const vide=!pages.length,archives=etat.archives??[]
  const titre=etat.nomProjet||'Projet en cours'
  const [dialogue,choisir]=useState<{action:Action,revision:number}>()
  const [erreur,dire]=useState('')
  const [envoi,patienter]=useState(false)
  const [galerie,montrerGalerie]=useState(false)
  const [design,choisirDesign]=useState('')
  const modal=useRef<HTMLDialogElement>(null)
  const premier=useRef<HTMLButtonElement>(null)
  const action=dialogue?.action
  const archive=typeof action==='object'?action:undefined
  const renommer=action==='renommer'
  const choix=action==='nouveau'&&designs?.gabarits?.length?designs:undefined
  function ouvrir(action:Action){
    if(envoi)return
    dire('');choisirDesign('');montrerGalerie(false)
    choisir({action,revision:etat.revision})
  }
  useEffect(()=>{premier.current?.focus({preventScroll:true})},[liste])
  useEffect(()=>{if(creation){ouvrir('nouveau');acquitter()}},[creation])
  function retourDesign(){
    montrerGalerie(false)
    requestAnimationFrame(()=>modal.current?.querySelector<HTMLButtonElement>('.voir-designs')?.focus())
  }
  function annuler(){
    if(galerie){retourDesign();return}
    if(envoi)return
    modal.current?.close()
    choisir(undefined)
    if(action==='nouveau')premier.current?.focus({preventScroll:true})
  }
  useEffect(()=>{
    const fenetre=modal.current
    if(!dialogue||!fenetre)return
    fenetre.showModal()
    if(action==='sans-design')fenetre.querySelector('button')?.focus()
  },[dialogue])
  async function valider(form:HTMLFormElement){
    if(envoi||!dialogue)return
    const nomProjet=String(new FormData(form).get('nom')??'').trim()
    if(renommer&&!nomProjet){dire('Saisissez un nom pour ce projet.');return}
    const {revision}=dialogue
    if(revision!==etat.revision){dire('Le projet a changé. Fermez cette fenêtre et recommencez.');return}
    dire('');patienter(true)
    try{
      if(renommer){
        await appeler('valider_plan',{nomProjet,revision,pages:[],liens:etat.liens})
      }else if(archive){
        await appeler('reinitialiser_projet',{revision,action:'archive',archive:archive.id,surfaceId:etat.active,confirmer:true})
      }else if(!await creerProjet(appeler,etat,initial,nomProjet,design)){
        await projet.piloter()
        choisir({action:'sans-design',revision})
        return
      }
      const apres=await projet.piloter()
      choisir(undefined)
      if(!renommer){
        if(archive&&apres?.pages.some(p=>p.id!==apres.accueil))canevas()
        else chat()
      }
    }catch{dire('Impossible d’enregistrer ce changement. Vérifiez la connexion puis réessayez.')}
    finally{patienter(false)}
  }
  const aide=<button className="aide-projets" onClick={()=>ouvrir('aide')}>Aide</button>
  const nouveau=<button ref={premier} className="principal" onClick={()=>ouvrir('nouveau')}><Icone nom="Plus"/>Nouveau projet</button>
  const archiver=aArchiver(etat)
  return <div key={liste?'projets':'accueil'} className="bienvenue" role="dialog" aria-modal="true" aria-labelledby="bienvenue-titre">
    <div className={'bienvenue-paysage'+(liste?' liste-projets':'')}>
      <div className="bienvenue-entete">
        {liste?<button className="aide-projets" onClick={accueil}><Icone nom="Gauche"/>Accueil</button>:<span className="bienvenue-marque"><Signature/>Shape</span>}
        {aide}
      </div>
      <h1 id="bienvenue-titre">{liste?<>Mes <em>projets.</em></>:<>De l’idée à la <em>maquette.</em></>}</h1>
      {!liste&&<p>Décrivez votre idée dans le chat. Shape crée les pages de votre projet.</p>}
      <div className="bienvenue-actions">
        {nouveau}
        {!liste&&<button onClick={projets}><Icone nom="Structure"/>Mes projets</button>}
      </div>
    </div>
    <div className="bienvenue-corps">
      {projet.erreur&&<p role="alert">{projet.erreur}</p>}
      <div className="ligne-projet">
        <button className="ouvrir-projet" onClick={vide?chat:canevas}>
          <span className="symbole-projet"><Icone nom="Structure"/></span>
          <span><b>{titre}</b><span>{compte(pages.length,pages.filter(p=>p.id.startsWith('esquisse_')).length)}</span></span>
          <strong>{vide?'Ouvrir le chat':'Ouvrir le canevas'} <Icone nom="Droite"/></strong>
        </button>
        {etat.nomProjet!==undefined&&<button className="renommer-projet" onClick={()=>ouvrir('renommer')}>Renommer</button>}
      </div>
      {!liste&&!vide&&<div className="suite-projet">
        <button onClick={continuer}>Continuer la dernière page</button>
        <button onClick={chat}><Icone nom="Discussion"/>Ouvrir le chat</button>
      </div>}
      {liste&&<section className="archives-projets">
        <h2>Projets archivés</h2>
        {!archives.length&&<p>Quand vous commencerez un autre projet, vous retrouverez le précédent ici.</p>}
        {archives.map(a=><div key={a.id} className="ligne-projet">
          <button className="ouvrir-projet" onClick={()=>ouvrir(a)}>
            <span className="symbole-projet"><Icone nom="Structure"/></span>
            <span><b>{a.nomProjet||'Projet du '+date(a)}</b><span>{compte(a.pages??a.total,a.esquisses)}{a.nomProjet?' · '+date(a):''}</span></span>
            <strong>Ouvrir l’archive <Icone nom="Droite"/></strong>
          </button>
        </div>)}
      </section>}
    </div>
    {dialogue&&<dialog ref={modal} aria-labelledby={galerie?'titre-galerie':'titre-action'} className={'dialogue-projet'+(galerie?' avec-galerie':choix?' avec-design':'')}
      onCancel={e=>{e.preventDefault();annuler()}}>
      {action==='sans-design'?<>
        <h2 id="titre-action">Projet créé</h2>
        <p role="alert">Le projet a été créé en {designs?.nom}. Le design {designs?.gabarits?.find(g=>g.cle===design)?.nom} n’a pas été appliqué. Vous pouvez réessayer dans « Style ».</p>
        <button className="principal" onClick={chat}>Ouvrir le projet</button>
      </>:action==='aide'?<>
        <h2 id="titre-action">Aide</h2>
        <p>Choisissez « Nouveau projet » pour créer vos premières pages dans le chat. Dans « Mes projets », cliquez sur le nombre d’esquisses pour ouvrir le canevas.</p>
        <a href={site+'videos/'} target="_blank" rel="noreferrer">Voir les démonstrations ↗</a>
        <a href={site+'canevas/'} target="_blank" rel="noreferrer">Utiliser le canevas ↗</a>
        <a href="https://github.com/bacoco/Shape/blob/main/docs/mcp.md" target="_blank" rel="noreferrer">Piloter Shape par MCP ↗</a>
        <button onClick={annuler}>Fermer</button>
      </>:<>
      {galerie&&choix&&<GalerieDesign designs={choix} valeur={design} retour={retourDesign}
        choisir={v=>{choisirDesign(v);retourDesign()}}/>}
      <form hidden={galerie} onSubmit={e=>{e.preventDefault();void valider(e.currentTarget)}}>
        <h2 id="titre-action">{archive?'Ouvrir ce projet ?':renommer?'Renommer le projet':'Nouveau projet'}</h2>
        {archive?<p>{archive.nomProjet||'Projet du '+date(archive)} · {compte(archive.pages??archive.total,archive.esquisses)}</p>:
          etat.nomProjet!==undefined&&<label>Nom du projet{!renommer&&' (facultatif)'}
            <input name="nom" maxLength={120} required={renommer} autoFocus disabled={envoi} defaultValue={renommer?etat.nomProjet:''} placeholder="Ex. Atelier du port"/>
          </label>}
        {choix&&<ChoixDesign designs={choix} valeur={design} choisir={choisirDesign} desactive={envoi} ouvrir={()=>montrerGalerie(true)}/>}
        {!renommer&&<p>{(archive||archiver)&&<>Le projet actuel sera archivé dans « Mes projets ». </>}{!archive&&'Vous pourrez décrire votre projet dans le chat.'}</p>}
        {erreur&&<p role="alert">{erreur}</p>}
        <div><button type="button" disabled={envoi} onClick={annuler}>Annuler</button>
          <button type="submit" className="principal" disabled={envoi}>{envoi?'Enregistrement…':archive?'Ouvrir ce projet':renommer?'Enregistrer':archiver?'Archiver et commencer':'Commencer'}</button>
        </div>
      </form></>}
    </dialog>}
  </div>
}
