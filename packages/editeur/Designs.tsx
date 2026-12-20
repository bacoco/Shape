import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type KeyboardEvent} from 'react'
import {appeler} from '../rendu/direct'
import type {PaletteModele} from './Style'
import {Icone} from './Icone'

// Le menu, les cartes et le grand aperçu partagent les mêmes valeurs du catalogue.
type Design=NonNullable<PaletteModele['gabarits']>[number]
export function styleDesign(designs:PaletteModele,g?:Pick<Design,'apercu'>){
  const v=(g?g.apercu:designs.apercu)??designs.light
  return Object.fromEntries(Object.entries(v).map(([nom,valeur])=>['--'+nom,valeur])) as CSSProperties
}

const normaliser=(texte:string)=>texte.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
export function GalerieDesign({designs,valeur,choisir,retour,immediat=false,occupe,erreur}:{designs:PaletteModele,valeur?:string,choisir:(v:string)=>void,retour:()=>void,immediat?:boolean,occupe?:boolean,erreur?:string}){
  const [recherche,chercher]=useState('')
  const liste=useRef<HTMLDivElement>(null)
  const tous=[{cle:'',nom:designs.nom+' · par défaut',apercu:designs.apercu},...designs.gabarits??[]]
  const visibles=tous.filter(g=>normaliser(g.nom+' '+(g.source??'')).includes(normaliser(recherche)))
  useEffect(()=>{
    liste.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
  },[])
  function parcourir(e:KeyboardEvent<HTMLElement>){
    if(occupe||!['ArrowDown','ArrowUp'].includes(e.key))return
    const boutons=Array.from(liste.current?.querySelectorAll('button')??[])
    if(!boutons.length)return
    e.preventDefault()
    const rang=boutons.findIndex(b=>b===e.target)
    const suivant=rang<0?(e.key==='ArrowDown'?0:boutons.length-1):rang+(e.key==='ArrowDown'?1:-1)
    boutons[(suivant+boutons.length)%boutons.length].focus()
  }
  return <section className="galerie-design" onKeyDown={parcourir} aria-busy={occupe}>
    <header>
      <h2 id="titre-galerie">Choisir un design</h2>
      <button type="button" disabled={occupe} onClick={retour}>Retour</button>
    </header>
    <div>
      {immediat&&<small>Le choix s’applique à toutes les pages et remplace les couleurs personnalisées.</small>}
      <input type="search" autoFocus aria-label="Rechercher un design" placeholder="Rechercher un design"
        value={recherche} onChange={e=>{chercher(e.target.value);liste.current?.scrollTo(0,0)}}/>
      {erreur&&<p role="alert">{erreur}</p>}
      {occupe&&<p role="status">Application du design…</p>}
    </div>
    <div className="cartes-design" ref={liste}>
      {visibles.map(g=><button key={g.cle} type="button" disabled={occupe} aria-label={g.nom} aria-pressed={valeur===g.cle} onClick={()=>choisir(g.cle)}>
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

export function AccesDesigns({designs,actif,ouvrir,parcourir}:{designs:PaletteModele,actif?:PaletteModele['actif'],ouvrir:()=>void,parcourir?:(pas:number)=>void}){
  const libelle='Voir les '+((designs.gabarits?.length??0)+1)+' designs'
  return <button type="button" className="acces-designs" aria-haspopup="dialog" aria-label={libelle} title={(actif?.nom??designs.nom)+' · '+libelle} onClick={ouvrir}
    onKeyDown={e=>{
      if(!parcourir||!['ArrowUp','ArrowDown'].includes(e.key))return
      e.preventDefault()
      parcourir(e.key==='ArrowUp'?-1:1)
    }}>
    <span className="echantillon-design" style={styleDesign(designs,actif)} aria-hidden="true">Aa</span>
    <span><b role="status">{actif?.nom??designs.nom}</b><small>{libelle}</small></span>
    <Icone nom="Structure"/>
  </button>
}

// Une seule galerie dans la maquette, y compris quand la télécommande est détachée.
export function GalerieProjet({designs,fermer}:{designs:PaletteModele,fermer:()=>void}){
  const modal=useRef<HTMLDialogElement>(null)
  const [occupe,attendre]=useState(false)
  const [erreur,dire]=useState('')
  useLayoutEffect(()=>{
    const d=modal.current!
    d.showModal()
    d.querySelector('input')?.focus()
    return ()=>d.close()
  },[])
  function retour(){
    modal.current?.close()
    fermer()
  }
  async function choisir(cle:string){
    if(occupe)return
    if(cle&&cle===designs.actif?.cle){retour();return}
    attendre(true);dire('')
    const revision=designs.revision
    try{
      if(cle)await appeler('appliquer_gabarit',{gabarit:cle,revision})
      else await appeler('modifier_theme',{mode:'officiel',aspect:'light',revision})
      retour()
    }catch{
      dire('Le design n’a pas pu être appliqué. Réessayez.')
      attendre(false)
    }
  }
  return <div className="bienvenue choix-existant">
    <dialog className="dialogue-projet avec-galerie" aria-labelledby="titre-galerie" ref={modal}
      onCancel={e=>{e.preventDefault();if(!occupe)retour()}}>
      <GalerieDesign designs={designs} valeur={designs.actif?.cle} choisir={choisir} retour={retour} immediat occupe={occupe} erreur={erreur}/>
    </dialog>
  </div>
}
