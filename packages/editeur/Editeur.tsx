import {couple,useProjet} from './projet'
import {Signature} from './Icone'
import {Fenetres,ouvrir} from './Fenetres'
import {useCallback,useState,useEffect} from 'react'
import type {Catalog} from '@a2ui/web_core'
import {Gestes} from './Gestes'
import {GalerieProjet} from './Designs'
import {Bienvenue} from './Bienvenue'
import {signalerApercu,useCanal} from './canal'
import {SuiviMiseEnForme} from './MiseEnForme'
import {useParcours} from './EnregistrementParcours'
import {Guidage} from './Guidage'
import type {PaletteModele} from './Style'
import './atelier.css'

export function Editeur({catalogue,designs}:{catalogue:Catalog<any,any>,designs?:PaletteModele}){
  const [surfaceId,surface]=useState(new URLSearchParams(location.search).get('surface')||'ecran')
  const [cible,viser]=useState<string>()
  const [etat,afficher]=useState('')
  const action=useCallback((m:any)=>afficher(m.action?'Action reçue · '+m.action.name:'Erreur de rendu'),[])
  const projet=useProjet()
  const parcours=useParcours(projet.etat)
  const [galerie,montrerGalerie]=useState(false)
  const ouvrirDesigns=()=>montrerGalerie(true)
  useCanal(m=>{
    if(m.type!=='choisir-design')return
    const modal=document.querySelector('dialog[open]')
    // Si la création est en cours, la sélection reste un brouillon.
    if(modal)modal.querySelector<HTMLButtonElement>('.voir-designs')?.click()
    else ouvrirDesigns()
  })
  const [effacement,actualiser]=useState(0)
  useCanal(m=>{if(m.type==='effacement'&&m.page===projet.etat.active)actualiser(n=>n+1)})
  useEffect(()=>couple?signalerApercu():undefined,[])
  useEffect(()=>{
    if(!couple)return
    const lancer=()=>ouvrir('voix',surfaceId)
    window.addEventListener('ouvrir-telecommande',lancer)
    return ()=>window.removeEventListener('ouvrir-telecommande',lancer)
  },[surfaceId])
  if(couple)return <div className="apercu prototype">
    <Bienvenue projet={projet} catalogue={catalogue} designs={designs} ouvrirDesigns={ouvrirDesigns}/>
    {galerie&&designs&&<GalerieProjet designs={designs} fermer={()=>montrerGalerie(false)}/>}
    {parcours.commandes}
    {projet.etat.mode==='Utiliser'&&projet.etat.pages.length>0&&<Guidage key={projet.etat.active+':'+projet.etat.session} projet={projet}/>}
    <SuiviMiseEnForme etat={projet.etat.miseEnForme} flottant/>
    {projet.etat.esquisse&&projet.etat.esquisse.page===projet.etat.active&&<PastilleEsquisse debut={projet.etat.esquisse.debut} finir={fin=>void projet.piloter({finEsquisse:fin})}/>}
    {/* Le paramètre de lancement peut désigner une page absente du projet restauré. */}
    {projet.etat.pages.some(p=>p.id===projet.etat.active)&&<Gestes key={projet.etat.active+':'+projet.etat.session+':'+effacement} projet={projet} enregistrerParcours={parcours.enregistrer} surfaceId={projet.etat.active} {...{catalogue,action,cible,viser,surface}} afficher={projet.dire} demander={afficher}/>}
  </div>
  return <div className="apercu">
    <header><b><Signature/> Shape <span className="chemin">{surfaceId}</span></b><small role="status">{etat}</small><Fenetres surface={surfaceId}/></header>
    <Gestes {...{catalogue,action,afficher,cible,viser,surfaceId,surface}} demander={afficher}/>
  </div>
}

// Pendant une esquisse, l'aperçu montre qu'on enregistre et permet de terminer sans passer par la télécommande.
function PastilleEsquisse({debut,finir}:{debut:number,finir:(fin:'terminer'|'annuler')=>void}){
  const [maintenant,battre]=useState(Date.now())
  useEffect(()=>{const t=setInterval(()=>battre(Date.now()),1000);return ()=>clearInterval(t)},[])
  const s=Math.max(0,Math.floor((maintenant-debut)/1000))
  return <div className="pastille-esquisse" role="status">
    <span className="point" aria-hidden="true"/>
    <span>Esquisse · {Math.floor(s/60)}:{String(s%60).padStart(2,'0')}</span>
    <button className="terminer" onClick={()=>finir('terminer')}>Terminer</button>
    <button onClick={()=>finir('annuler')}>Annuler</button>
  </div>
}
