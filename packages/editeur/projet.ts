import {useCallback,useEffect,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'
import type {Interaction} from './cibles'
export type {Interaction} from './cibles'

const params=new URLSearchParams(location.search)
export const couple=params.has('duo')&&params.has('surface')
export const initial=params.get('surface')||'ecran'
export type Fiche={rubrique?:string,sections?:{titre:string,texte:string}[],visuels?:string[],composants?:{id:string,libelle?:string,titre?:string,texte?:string}[],id:string,nom:string,description?:string,boutons?:string[],copie?:string}
export type Plan={prd?:string,pages:Fiche[],liens:Interaction[],revision:number}
export type Archive={id:string,date:string,total:number,pages?:number,esquisses?:number,nomProjet?:string}
export type Navigation={nomProjet?:string,gabarit?:string,retouche?:{proposition?:string,annulation?:string}|null,demarrage?:number,espace?:string,accueil?:string,retour?:boolean,pile?:string[],session?:number,annulable?:boolean,retablissable?:boolean,archives?:Archive[],positions?:Record<string,{x:number,y:number}>,active:string,mode:'Utiliser'|'Montrer'|'Annoter',forme:string,multiple:boolean,numeros:boolean,deplacement:boolean,esquisse?:{page:string,debut:number}|null,finEsquisse?:'terminer'|'annuler'|null,miseEnForme?:MiseEnForme|null}
export type MiseEnForme={page:string,nom:string,rang:number,total:number,debut:number,etape:string}
export function useProjet(){
  const [etat,recevoir]=useState<Plan&Navigation>({revision:0,pages:[],liens:[],active:initial,mode:'Utiliser',forme:'Objet',multiple:false,numeros:false,deplacement:false})
  const [erreur,dire]=useState('')
  const ordre=useRef(0)
  const echec=useRef('')
  const lire=useCallback(async(delta?:Partial<Navigation>)=>{
    const n=++ordre.current
    try{
      const r=await appeler(delta?'piloter_page':'lire_projet',delta??{})
      // Les propriétés optionnelles (accueil, esquisse…) disparaissent en changeant de projet.
      if(n===ordre.current)recevoir(avant=>JSON.stringify(avant)===JSON.stringify(r)?avant:r)
      // Effacer l’erreur de connexion dès que le serveur répond, sans toucher aux autres messages.
      if(echec.current){const passee=echec.current;echec.current='';dire(m=>m===passee?'':m)}
      return r as Plan&Navigation
    }catch(e){if(n===ordre.current){echec.current=String(e);dire(String(e))}}
  },[])
  useEffect(()=>{
    if(!couple)return
    let fini=false,timer:number
    async function suivre(){
      await lire()
      if(!fini)timer=window.setTimeout(suivre,380)
    }
    void suivre()
    return ()=>{fini=true;clearTimeout(timer)}
  },[lire])
  return {etat,piloter:lire,erreur,dire}
}
export type Projet=ReturnType<typeof useProjet>
// Le chat ouvre la même fenêtre « Nouveau projet » que l’accueil.
export const demandeNouveauProjet=(texte:string)=>/\b(?:nouveau projet|new project|repartir de z[ée]ro|recommencer (?:le projet|à z[ée]ro|de z[ée]ro)|start over)\b/iu.test(texte)
export const demandePages=(texte:string)=>demandeNouveauProjet(texte)||/\b(?:build|generate|create|design|link|connect)\b.{0,100}\b(?:pages?|screens?|app|application|prototype)\b|quand je clique.{0,140}(?:cr[ée]|ouvr|affich|redirig)|compl[ée]ter le parcours|\bprd\b|\b(?:cr[ée]|ajout|g[ée]n[èée]r|dupliqu|nouve|reli|li[eé]|navigu|redirig|ouvr|cliqu|clic|plan d).{0,80}(?<!\p{L})(?:pages?|[ée]crans?)(?!\p{L})|\bpages?\b.{0,60}\b(?:clic|cliqu\w*|bouton|liens?)\b/iu.test(texte)
