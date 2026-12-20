import {canalLocal} from '../adresse'
import {useEffect,useRef,useState} from 'react'

// L'aperçu et la télécommande sont deux onglets de la même origine : ils se parlent sans passer par le serveur.
// « apercu » : l'aperçu signale qu'il est ouvert, toutes les deux secondes.
export type Message={type:'esquisse'|'effacement',page:string}|{type:'dessiner'}|{type:'ajouter'}|{type:'survol',id?:string}|{type:'apercu'}|{type:'vignettes',liens?:boolean}|{type:'accueil'|'mes-projets'|'nouveau-projet'|'editer-page'|'voir-page'|'ouvrir-chat'|'choisir-design'}
const canal=typeof BroadcastChannel==='function'?new BroadcastChannel(canalLocal('shape-atelier')):undefined
export const diffuser=(m:Message)=>canal?.postMessage(m)
export function useCanal(recevoir:(m:Message)=>void){
  const dernier=useRef(recevoir)
  dernier.current=recevoir
  useEffect(()=>{
    if(!canal)return
    const f=(e:MessageEvent<Message>)=>dernier.current(e.data)
    canal.addEventListener('message',f)
    return ()=>canal.removeEventListener('message',f)
  },[])
}

// Un onglet en arrière-plan peut perdre ses minuteries plusieurs minutes. Le navigateur
// conserve son verrou partagé tant qu'il existe, même si plusieurs aperçus sont ouverts.
const presence=canalLocal('shape-presence')
export function signalerApercu(){
  let liberer:(()=>void)|undefined
  function ouvrir(){
    diffuser({type:'apercu'})
    if(!navigator.locks||liberer)return
    const vie=new Promise<void>(fin=>{liberer=fin})
    void navigator.locks.request(presence,{mode:'shared'},()=>vie).catch(()=>{})
  }
  function fermer(){liberer?.();liberer=undefined}
  ouvrir()
  const t=setInterval(()=>diffuser({type:'apercu'}),2000)
  window.addEventListener('pagehide',fermer)
  window.addEventListener('pageshow',ouvrir)
  return ()=>{
    clearInterval(t)
    window.removeEventListener('pagehide',fermer)
    window.removeEventListener('pageshow',ouvrir)
    fermer()
  }
}

export function usePresenceApercu(couple:boolean){
  const dernier=useRef(Date.now())
  const [ferme,afficher]=useState(false)
  function vu(){dernier.current=Date.now();afficher(false)}
  useCanal(m=>{if(m.type==='apercu')vu()})
  useEffect(()=>{
    if(!couple)return
    let actif=true
    async function verifier(){
      const signal=dernier.current
      if(document.hidden||Date.now()-signal<=6000)return
      const etat=await navigator.locks?.query().catch(()=>undefined)
      if(actif&&!document.hidden&&dernier.current===signal)
        afficher(!etat?.held?.some(v=>v.name===presence))
    }
    const t=setInterval(verifier,2000)
    document.addEventListener('visibilitychange',vu)
    return ()=>{actif=false;clearInterval(t);document.removeEventListener('visibilitychange',vu)}
  },[couple])
  return [ferme,vu] as const
}
