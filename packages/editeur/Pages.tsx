import {diffuser} from './canal'
import {adresse,canalLocal} from '../adresse'
import {tr,english} from './langue'
import {useEffect,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'
import {Variantes} from './Variantes'
import {Decisions} from './Decisions'
import {Exporter} from './Exporter'
import {CommentairesPartages} from './CommentairesPartages'
import type {Ancre} from '../export/CommentairesLecteur'
import type {Projet,Plan,Fiche} from './projet'

// Le cadre du site (en-tête, navigation, pied de page) : les enfants directs de la page que le catalogue réserve à ce niveau.
// Il est recopié depuis la première page qui en a un, pour que l'esquisse ne dessine que le contenu.
const contrats=new Map<string,string[]|undefined>()
export async function lireCadre(surfaceId:string){
  const {components:c=[]}=await appeler('lire_surface',{surfaceId}).catch(()=>({}))
  const racine=c.find((x:any)=>x.id==='root')
  const garder:string[]=[]
  for(const e of racine?.enfants??[]){
    const nom=c.find((x:any)=>x.id===e)?.component
    if(!nom)continue
    if(!contrats.has(nom))contrats.set(nom,(await appeler('decrire_composant',{nom}).catch(()=>({})))?.contrat?.allowedParents)
    if(contrats.get(nom)?.includes(racine.component))garder.push(e)
  }
  return {c,racine,garder,vide:!!racine&&garder.length===(racine.enfants?.length??0)}
}
async function cadreCommun(candidates:string[]){
  for(const surfaceId of candidates){
    const {c,racine,garder}=await lireCadre(surfaceId)
    if(!garder.length)continue
    // Chaque élément du cadre avec ses descendants : tout identifiant cité dans ses propriétés.
    const parId=new Map(c.map((x:any)=>[x.id,x]))
    const pris=new Set<string>()
    const prendre=(id:string)=>{
      if(pris.has(id)||!parId.has(id))return
      pris.add(id)
      JSON.stringify(parId.get(id),(k,v)=>{if(k!=='id'&&typeof v==='string')prendre(v);return v})
    }
    garder.forEach(prendre)
    return [{id:'root',component:racine.component,enfants:garder},...c.filter((x:any)=>x.id!=='root'&&pris.has(x.id))]
  }
}
// Les traits sont enregistrés séparément des composants. Même une page sans contenu peut déjà porter un dessin.
export async function nouvelleEsquisse(projet:Projet,nom:string,annoter:(page:string)=>void){
  const {active,pages,liens,revision}=projet.etat
  const id='esquisse_'+crypto.randomUUID().replaceAll('-','')
  const cadre=await cadreCommun([...new Set([active,...pages.map(p=>p.id)].filter(Boolean))])
  await appeler('valider_plan',{pages:[{id,nom:nom||'Esquisse '+(pages.length+1),...(cadre?{composants:cadre}:{})}],liens,revision})
  await projet.piloter({active:id,mode:'Annoter',forme:'Dessin'})
  annoter(id)
}
export function Pages({projet,plan,proposer,preparer,annoter,occupe,transmettre}:{projet:Projet,plan?:Plan,proposer:(p?:Plan)=>void,preparer:(texte:string,prd?:boolean)=>Promise<void>,annoter:(page:string)=>void,occupe:boolean,transmettre:(cible:Ancre,texte:string)=>Promise<void>}){
  const {etat,piloter,dire}=projet
  const {active,pages,liens,revision}=etat
  const modal=useRef<HTMLDialogElement>(null)
  const [action,confirmer]=useState('')
  useEffect(()=>{if(action)modal.current?.showModal()},[action])
  const [complet,indiquerComplet]=useState(false)
  const [suggestions,listerChoix]=useState<{source:string,element:string,nom:string,destination?:string}[]>([])
  const [retenus,cocher]=useState<string[]>([])
  const [menu,ouvrirMenu]=useState('')
  const [nouveauNom,renommer]=useState('')
  const [nom,nommer]=useState('')
  const [texte,saisir]=useState('')
  const [versions,lister]=useState<any[]>([])
  const [cible,viser]=useState('')
  const [elements,recevoir]=useState<Record<string,{id:string,nom:string}[]>>({})
  const courante=pages.find(p=>p.id===active)
  useEffect(()=>{
    let actif=true
    if(!pages.some(p=>p.id===active))return
    const lire=async()=>{
      try{
        const v=await appeler('versions',{surfaceId:active})
        const contexte=await appeler('lire_contexte',{surfaceId:active})
        if(actif){lister(v);viser(contexte.selection.at(-1)?.id??'')}
      }catch(e){if(actif)dire(String(e))}
    }
    void lire()
    const timer=setInterval(lire,900)
    return ()=>{actif=false;clearInterval(timer)}
  },[active,dire,pages.length])
  useEffect(()=>{
    if(!plan)return
    let actif=true
    Promise.all(pages.map(async p=>{
      const s=await appeler('lire_surface',{surfaceId:p.id})
      return [p.id,s.components.map((c:any)=>({id:c.id,nom:[c.libelle,c.titre,c.texte].find(t=>typeof t==='string')||c.id}))]
    })).then(entries=>{if(actif)recevoir(Object.fromEntries(entries))}).catch(e=>dire(String(e)))
    return ()=>{actif=false}
  },[!!plan,revision,active,dire])
  const [envoi,patienter]=useState(false)
  async function valider(p:Plan,destination?:string){
    patienter(true)
    try{
      const r=await appeler('valider_plan',p)
      proposer(undefined);nommer('');ouvrirMenu('');dire('')
      // La page d'accueil a pu être retirée par le serveur : suivre alors la page active qu'il indique.
      const suite=destination??(r.pages.some((x:{id:string})=>x.id===active)?active:r.active)
      await piloter({active:suite,mode:'Utiliser'})
      // Le gabarit du serveur n'est qu'un brouillon : le modèle refait chaque nouvelle page avec le guide de design. S'il échoue, le brouillon reste.
      // Une page blanche (nom seul) reste blanche : seule une page décrite par le plan a un contenu à mettre en forme.
      const brouillons=p.pages.filter(x=>!x.composants&&!x.copie&&!pages.some(e=>e.id===x.id)&&(x.description||x.sections?.length||x.boutons?.length||x.visuels?.length))
      const refus:string[]=[]
      for(const [i,x] of brouillons.entries()){
        await piloter({active:x.id,mode:'Utiliser'})
        const r=await mettreEnForme(x,i+1,brouillons.length)
        if(r)refus.push('« '+x.nom+' » : '+r)
      }
      if(brouillons.length)await piloter({active:suite,mode:'Utiliser'})
      dire(refus.join(' · '))
    }catch(e){dire(String(e))}finally{patienter(false)}
  }
  // Le serveur refait la page brouillon avec le guide de design et la valide ; en cas d'échec, le brouillon reste.
  // Renvoie la raison d'un échec, ou une chaîne vide.
  async function mettreEnForme(x:Fiche,rang:number,total:number){
    try{
      const r=await appeler('mettre_en_forme',{surfaceId:x.id,rang,total},'/llm')
      if(r.modifie!==true)return tr('brouillon conservé.','draft kept.')
      const note=r.avis?(r.avis.total===undefined?r.avis.constat:'Avis IA · '+r.avis.total+' / '+r.avis.maximum)+' · '+Math.round(r.duree/1000)+' s':''
      return r.photosRefusees?.length?tr(r.photosRefusees.length+' photo(s) impossible(s) à produire, retirée(s) de la page.',r.photosRefusees.length+' photo(s) could not be made and were removed.'):note
    }catch(e){return tr('brouillon conservé, ','draft kept, ')+String(e).replace(/^Error: /,'')}
  }
  const [suppression,supprimer]=useState('')
  async function reset(){
    patienter(true)
    try{
      const [type,archive]=action.split('/')
      await appeler('reinitialiser_projet',{revision,action:type,archive,surfaceId:active,confirmer:true})
      confirmer('');nommer('');saisir('');listerChoix([]);dire('');await piloter()
    }catch(e){confirmer('');dire(String(e))}finally{patienter(false)}
  }
  async function analyser(){
    patienter(true)
    try{
      const points=(await appeler('lire_parcours',{})).filter((p:any)=>!p.destination||p.destination.startsWith('#'))
      listerChoix(points);cocher(points.map((p:any)=>p.source+'/'+p.element))
      indiquerComplet(!points.length);dire('')
    }catch(e){dire(String(e))}finally{patienter(false)}
  }
  useEffect(()=>{confirmer('');ouvrirMenu('');listerChoix([]);indiquerComplet(false)},[active,revision])
  function ajouter(copie?:Fiche){
    const id='page_'+crypto.randomUUID().replaceAll('-','')
    const page={id,nom:copie?copie.nom+' · copie':nom.trim()||'Écran '+(pages.length+1),copie:copie?.id}
    void valider({pages:[page],liens,revision},id)
  }
  const ensemble=[...pages,...plan?.pages??[]]
  const choix=ensemble.map(p=><option key={p.id} value={p.id}>{p.nom}</option>)
  function modifier(i:number,delta:Partial<Fiche>){
    if(plan)proposer({...plan,pages:plan.pages.map((p,j)=>i===j?{...p,...delta}:p)})
  }
  return <div className="pages">
    {plan?<fieldset disabled={envoi}>
      <legend>{tr('Plan à valider','Review your flow')} <small>{plan.pages.length} pages · {plan.liens.length} interactions</small></legend>
      {plan.pages.map((p,i)=><div key={p.id} className="fiche">
        <label>{tr('Nouvelle page','New page')}<input value={p.nom} onChange={e=>modifier(i,{nom:e.target.value})}/></label>
        {p.description!==undefined?<label>{tr('Contenu','Content')}<textarea value={p.description??''} onChange={e=>modifier(i,{description:e.target.value})}/></label>:<small>{p.composants?p.composants.length+' composants':p.copie?'Copie de '+p.copie:'Écran vierge'}</small>}
        {p.rubrique&&<label>{tr('Rubrique','Collection')}<input value={p.rubrique} onChange={e=>modifier(i,{rubrique:e.target.value})}/></label>}
        {p.visuels?.map((v,k)=><img key={k} width="72" height="48" style={{objectFit:'cover',marginRight:8}} src={adresse('/assets/'+v+'.jpg')} alt={v}/>)}
        {p.sections?.map((s,k)=><details key={k}><summary>{s.titre}</summary>
          {(['titre','texte'] as const).map(champ=><label key={champ}>{champ==='titre'?tr('Intitulé','Heading'):tr('Contenu','Content')}
            <textarea value={s[champ]} onChange={e=>modifier(i,{sections:p.sections!.map((a,j)=>j===k?{...a,[champ]:e.target.value}:a)})}/></label>)}
        </details>)}
        {p.boutons?.map((b,j)=><label key={j}>{tr('Libellé du bouton','Button')} {j+1}<input value={b} onChange={e=>modifier(i,{boutons:p.boutons!.map((t,k)=>j===k?e.target.value:t)})}/></label>)}
        {!p.composants&&!p.copie&&<button onClick={()=>modifier(i,{boutons:[...p.boutons??[],'Continuer']})}>{tr('+ Ajouter un bouton','+ Add button')}</button>}
        <button onClick={()=>proposer({...plan,pages:plan.pages.filter(x=>x!==p),liens:plan.liens.filter(l=>l.source!==p.id&&l.destination!==p.id)})}>{tr('Retirer la page','Remove page')}</button>
      </div>)}
      <button onClick={()=>proposer({...plan,pages:[...plan.pages,{id:'page_'+crypto.randomUUID().replaceAll('-',''),nom:'Nouvelle page',description:''}]})}>{tr('+ Ajouter une page au plan','+ Add page')}</button>
      <h3>Interactions</h3>
      {plan.liens.map((l,i)=>{
        const changer=(delta:Partial<typeof l>)=>proposer({...plan,liens:plan.liens.map((x,j)=>i===j?{...l,...delta}:x)})
        const source=ensemble.find(p=>p.id===l.source)
        const options=elements[l.source]??source?.composants?.map(c=>({id:c.id,nom:[c.libelle,c.titre,c.texte].find(t=>typeof t==='string')||c.id}))??source?.boutons?.map((nom,j)=>({nom,id:'action_'+j}))??[]
        return <div className="fiche" key={i}>
          <label>{tr('Depuis','From')}<select value={l.source} onChange={e=>changer({source:e.target.value,element:''})}>{choix}</select></label>
          <label>{tr('Au clic sur','On click')}<select value={l.element} onChange={e=>changer({element:e.target.value})}>
            <option value="">Choisir un élément</option>
            {options.map(c=><option key={c.id} value={c.id}>{c.nom}</option>)}
          </select></label>
          <label>{tr('Ouvrir','Open')}<select value={l.destination} onChange={e=>changer({destination:e.target.value})}>{choix}<option value="@retour">Retour</option>{l.destination.startsWith('http')&&<option value={l.destination}>{l.destination}</option>}</select></label>
          <button onClick={()=>proposer({...plan,liens:plan.liens.filter(x=>x!==l)})}>{tr('Retirer le lien','Remove link')}</button>
        </div>
      })}
      <button onClick={()=>proposer({...plan,liens:[...plan.liens,{source:active,element:cible,destination:ensemble.find(p=>p.id!==active)?.id??active}]})}>+ Interaction</button>
      <div className="validation"><button onClick={()=>proposer(undefined)}>{tr('Annuler','Cancel')}</button>
        <button className="primaire" onClick={()=>valider(plan,plan.pages[0]?.id)}>{tr('Valider le plan','Apply plan')}</button></div>
    </fieldset>:<fieldset disabled={occupe||envoi}>
      <legend>Pages <small>{pages.length}</small></legend>
      <button onClick={()=>diffuser({type:'accueil'})}>{tr('Accueil de Shape','Shape home')}</button>
      <button onClick={()=>{
        const w=window.open(adresse('/?canevas&suivi')+(english?'&lang=en':''),canalLocal('a2d-canevas'),'popup,width=1280,height=850')
        if(w)w.focus()
        else dire(tr('Autorisez les fenêtres pour ouvrir le canevas.','Allow pop-ups to open the canvas.'))
      }}>{tr('Voir les écrans et les agents ↗','View screens and agents ↗')}</button>
      <CommentairesPartages projet={projet} transmettre={transmettre}/>
      <Exporter key={etat.espace} espace={etat.espace??''} revision={revision} vide={!pages.some(p=>p.id!==etat.accueil)}/>
      {pages.map((p,i)=><div key={p.id} className="ligne-page">
        <button className="page" aria-label={p.nom} aria-current={p.id===active?'page':undefined} onClick={()=>{nommer('');ouvrirMenu('');diffuser({type:'voir-page'});void piloter({active:p.id,mode:'Utiliser'})}}>
          {p.nom}{i===0&&<small>{tr('Départ','Start')}</small>}</button>
        <button aria-expanded={menu===p.id} aria-label={'Options de '+p.nom} onClick={()=>{ouvrirMenu(menu===p.id?'':p.id);renommer(p.nom)}}>•••</button>
        {menu===p.id&&<div className="options-page">
          <div className="renommer">
            <label htmlFor={'nom-'+p.id}>{tr('Nom de la page','Name')}</label>
            <div className="champ">
              <input id={'nom-'+p.id} value={nouveauNom} onChange={e=>renommer(e.target.value)}/>
              <button disabled={!nouveauNom.trim()||nouveauNom.trim()===p.nom} onClick={()=>valider({pages:[{id:p.id,nom:nouveauNom.trim()}],liens,revision},p.id)}>{tr('Renommer','Rename')}</button>
            </div>
          </div>
          {suppression===p.id?<div className="confirmation-suppression" role="group" aria-label={'Supprimer '+p.nom}>
            <p><strong>Supprimer « {p.nom} » ?</strong> Son historique et ses liens disparaissent. La flèche Annuler, en haut, la rétablit.</p>
            <div className="actions">
              <button onClick={()=>supprimer('')}>{tr('Garder','Keep')}</button>
              <button className="danger-plein" onClick={async()=>{
                patienter(true)
                try{
                  await appeler('supprimer_page',{revision,surfaceId:p.id,confirmer:true})
                  supprimer('');ouvrirMenu('');dire('« '+p.nom+' » supprimée.');await piloter()
                }catch(e){dire(String(e))}finally{patienter(false)}
              }}>{tr('Supprimer la page','Delete page')}</button>
            </div>
          </div>:<div className="actions">
            <button onClick={()=>ajouter(p)}>{tr('Dupliquer','Duplicate')}</button>
            {pages.length>1&&<button className="danger" onClick={()=>supprimer(p.id)}>{tr('Supprimer…','Delete…')}</button>}
          </div>}
        </div>}
      </div>)}
      <div className="creation">
        <input aria-label={tr('Nom de la nouvelle page','New page name')} placeholder={tr('Nom de la nouvelle page','New page name')} value={nom} onChange={e=>nommer(e.target.value)}/>
        <div className="actions">
          <button onClick={()=>ajouter()}>{tr('Nouvelle page','New page')}</button>
          <button className="primaire esquisser" disabled={occupe||envoi} onClick={async()=>{
            patienter(true)
            try{await nouvelleEsquisse(projet,nom.trim(),annoter);nommer('');dire('')}
            catch(e){dire(String(e))}finally{patienter(false)}
          }}>{tr('Esquisser','Sketch')}</button>
        </div>
        <small>{tr('Esquisser : dessinez la page à main levée dans l’aperçu en la décrivant à voix haute.','Sketch: draw the page freehand in the preview while describing it aloud.')}</small>
      </div>
      <button onClick={()=>proposer({pages:[],liens,revision})} className="relations">Interactions ({liens.length})</button>
      <button className="primaire" onClick={analyser}>{tr('✦ Compléter le parcours','✦ Complete flow')}</button>
      {complet&&<p role="status">{tr('Tous les boutons et liens ont déjà une destination.','All buttons and links already have a destination.')}</p>}
      {suggestions.length>0&&<div className="fiche"><h3>Destinations à proposer</h3>
        {suggestions.map(p=>{
          const k=p.source+'/'+p.element
          return <label className="suggestion" key={k}><input type="checkbox" checked={retenus.includes(k)} onChange={e=>cocher(e.target.checked?[...retenus,k]:retenus.filter(x=>x!==k))}/>
            {pages.find(x=>x.id===p.source)?.nom} → {p.nom}</label>
        })}
        <button disabled={!retenus.length} onClick={()=>preparer('Compléter le parcours. Pour chaque entrée sélectionnée, relie la page existante pertinente ou génère une destination adaptée sans doublon. Conserve les autres interactions. '+JSON.stringify(suggestions.filter(p=>retenus.includes(p.source+'/'+p.element))))}>Proposer le plan</button>
        <button onClick={()=>listerChoix([])}>Fermer</button></div>}
      <details open={!!texte}><summary>{tr('Plan du projet · PRD','Project brief · PRD')}</summary>
        <input aria-label="Importer un PRD" type="file" accept=".txt,.md,.json" onChange={async e=>{
          const f=e.target.files?.[0]
          if(f)try{saisir(await f.text())}catch{dire('Fichier illisible.')}
        }}/>
        <textarea aria-label="PRD" value={texte} placeholder="Décrivez les pages et les liens…" onChange={e=>saisir(e.target.value)}/>
        <button className="primaire" disabled={!texte.trim()} onClick={()=>preparer(texte,true)}>Préparer le plan</button>
      </details>
      <details><summary>{tr('Nouveau projet et archives','New project and archives')}</summary>
        <button onClick={()=>confirmer('vider')}>Vider cette page</button>
        <button onClick={()=>confirmer('template')}>Restaurer le template</button>
        <button onClick={()=>diffuser({type:'nouveau-projet'})}>Nouveau projet</button>
        {etat.archives?.map(a=><button key={a.id} onClick={()=>confirmer('archive/'+a.id)}>Archive du {new Date(a.date).toLocaleString('fr-FR')} · {a.total} pages</button>)}
        {action&&<dialog className="confirmation" ref={modal} onCancel={()=>confirmer('')}><p>{action==='vider'?'Vider « '+courante?.nom+' » et son historique ? Les liens entrants restent en place.':'Archiver '+(pages.length>1?'les '+pages.length+' pages':'la page')+' et ouvrir '+(action==='template'?'le modèle d’origine':'cette archive')+' ?'}</p>
          <button onClick={()=>confirmer('')}>{tr('Annuler','Cancel')}</button><button className="primaire" onClick={reset}>Confirmer</button></dialog>}
      </details>
      <Variantes key={active} surfaceId={active} surfaces={pages.map(p=>p.id)} version={versions.at(-1)?.numero} cible={cible}/>
      <details><summary>{tr('Historique','History')}</summary>
        <Decisions key={active} surfaceId={active}/>
        {versions.slice().reverse().map(v=><p key={v.numero}>v{v.numero} · {v.operation.replaceAll('_',' ')} · {v.touches.join(', ')}</p>)}
      </details>
    </fieldset>}
  </div>
}
