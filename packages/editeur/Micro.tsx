import {ReglagesImage} from './Illustration'
import {demandeApercu} from '../chatbot/apercu.mjs'
import {Retouche} from './Retouche'
import {Charte,type Import} from './Charte'
import {adresse,canalLocal} from '../adresse'
import {tr,english} from './langue'
import {Destination} from './Parcours'
import {useFil} from '../chatbot/fil'
import {directiveTheme} from '../themes/directive'
import {Style,type PaletteModele} from './Style'
import {Roue,Traitement} from './Roue'
import {niveauSonore,nombre} from './niveaux.mjs'
import {useCallback} from 'react'
import {couple,initial,useProjet,demandePages,demandeNouveauProjet,type Plan} from './projet'
import {Pages,lireCadre} from './Pages'
import {CommandesEsquisse} from './CommandesEsquisse'
import {diffuser,useCanal,usePresenceApercu} from './canal'
import {SuiviMiseEnForme} from './MiseEnForme'
import {Gestes} from './Gestes'
import {Icone,Signature} from './Icone'
import {Atelier} from '../chatbot/Atelier'
import type {Catalog} from '@a2ui/web_core'
import {usePilotage} from './pilotage'
import {esquissePng} from './Calque'
import {decrireFormes,repartirParoles} from './esquisse.mjs'
import {ecouter} from './chronologie'
import {useEffect,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'

function encoder(octets:Uint8Array){
  return btoa(Array.from(octets,x=>String.fromCharCode(x)).join(''))
}

const maintenant=()=>performance.timeOrigin+performance.now()
export function Micro({catalogue,modeleStyle}:{modeleStyle:PaletteModele,catalogue:Catalog<any,any>}){
  const projet=useProjet()
  const {active:surfaceId,pages,mode:outil}=projet.etat
  const [onglet,choisirOnglet]=useState('Conversation')
  const [discussion,publier]=useState<{piece?:string,reponse?:string}>({})
  const defilement=useRef<HTMLDivElement>(null)
  useEffect(()=>{defilement.current?.scrollTo(0,0)},[onglet])
  // Les réglages du micro se referment dès qu’on appuie ailleurs.
  useEffect(()=>{
    const fermer=(e:PointerEvent)=>document.querySelectorAll('details.audio[open]').forEach(d=>{if(!d.contains(e.target as Node))d.removeAttribute('open')})
    document.addEventListener('pointerdown',fermer)
    return ()=>document.removeEventListener('pointerdown',fermer)
  },[])
  const [plan,proposer]=useState<Plan>()
  // Modèle de chaque rôle, choisi dans Réglages parmi ceux que la connexion propose pour ce rôle.
  const [modeles,lireModeles]=useState<Record<string,{modele:string,modeles:string[]|{erreur:string}}>>()
  const [cible,viser]=useState<string>()
  const controle=useRef<((action:string,texte?:string)=>void|Promise<void>)|undefined>(undefined)
  const rien=useCallback(()=>{},[])
  const [source,importer]=useState<Import>()
  const [preparation,preparationEnCours]=useState(false)
  const page=pages.find(p=>p.id===surfaceId)
  function ongletActif(nom:string){
    choisirOnglet(nom)
    if(nom==='Pages')diffuser({type:'vignettes'})
    if(nom==='Édition'&&outil==='Utiliser')void projet.piloter({mode:'Montrer'})
    if(nom==='Conversation')requestAnimationFrame(saisirDemande)
  }
  useEffect(()=>{proposer(undefined)},[projet.etat.espace])
  async function preparerPlan(demande:string,prd=false){
    if(preparation)return
    if(!prd&&demandeNouveauProjet(demande)){
      ajouter('assistant',tr('Choisissez le design et confirmez dans la fenêtre « Nouveau projet » de la maquette.','Choose a design and confirm in the mockup’s New project dialog.'))
      diffuser({type:'nouveau-projet'})
      return
    }
    const theme=!prd&&directiveTheme(demande,modeleStyle.nom)
    if(theme){
      try{
        if(theme.outil)await appeler(theme.outil,theme.args)
        ajouter('assistant',theme.outil?'Thème mis à jour.':'Palettes disponibles dans Style.')
        projet.dire('')
        if(!theme.outil)choisirOnglet('Style')
      }catch(e){projet.dire(String(e));throw e}
      return
    }
    preparationEnCours(true)
    projet.dire('')
    signalerAttente(demande)
    choisirOnglet('Conversation')
    try{
      const p=await appeler('preparer_plan',{surfaceId,demande,prd},'/llm')
      proposer(p)
      ajouter('assistant',tr('Plan à valider dans l’onglet Pages.','Review the proposed flow in Pages.'))
      choisirOnglet('Pages')
    }catch(e){
      const cause=String(e).replace(/^Error: /,'')
      // L'échec s'affiche une seule fois, dans le fil de la conversation.
      ajouter('assistant',tr('Plan non créé : ','Flow not created: ')+cause)
      throw e
    }
    finally{preparationEnCours(false);signalerAttente('')}
  }
  async function historique(name:string){
    try{
      projet.dire('')
      const {revision,annulable,retablissable}=projet.etat
      if(name==='annuler'?annulable:retablissable){
        await appeler('historique_plan',{sens:name,revision})
        proposer(undefined);await projet.piloter()
      }else await appeler(name,{surfaceId})
    }
    catch{projet.dire(name==='annuler'?'Aucune modification à annuler.':'Aucune modification à rétablir.')}
  }
  const disponible=!document.documentElement.hasAttribute('data-autonome')
  const [service,configurer]=useState<{vision:boolean,fichiers:boolean,multiImages?:boolean}>()
  useEffect(()=>{
    fetch(adresse('/atelier')).then(r=>r.json()).then(configurer).catch(()=>{})
  },[])
  const [directiveChat,signalerAttente]=useState('')
  const attenteChat=!!directiveChat
  const [chat,deplier]=useState(couple||new URLSearchParams(location.search).has('discussion'))
  function saisirDemande(){
    const champ=document.querySelector<HTMLElement>('.micro .precision input, .micro .conversation textarea')
    champ?.focus()
  }
  useEffect(()=>{
    function ouvrir(e:MessageEvent){
      if(e.origin!==location.origin||e.source!==window.opener)return
      if(e.data==='discussion')deplier(true)
      if(e.data==='discussion'||e.data==='saisie')requestAnimationFrame(()=>{
        if(e.data==='discussion')document.querySelector<HTMLTextAreaElement>('.micro .conversation textarea')?.focus()
        else saisirDemande()
      })
    }
    window.addEventListener('message',ouvrir)
    return ()=>window.removeEventListener('message',ouvrir)
  },[])
  const [defaut,nommer]=useState('')
  const [entrees,lister]=useState<MediaDeviceInfo[]>([])
  const [entree,choisir]=useState(()=>localStorage.getItem('microChoisi')||'')
  const reserve=useRef<MediaStream|undefined>(undefined)
  const [chaud,signalerVeille]=useState(false)
  const generation=useRef(0)
  const enOuverture=useRef(false)
  const ouvrirEntree=(entree:string)=>navigator.mediaDevices.getUserMedia({audio:{...(entree?{deviceId:{exact:entree}}:{}),echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
  function couper(){
    generation.current++
    enOuverture.current=false
    reserve.current?.getTracks().forEach(t=>t.stop())
    reserve.current=undefined
    signalerVeille(false)
    demander(false)
  }
  async function preparer(source=entree){
    if(reserve.current||enOuverture.current)return
    enOuverture.current=true
    const tour=++generation.current
    demander(true)
    signalerEntree('')
    try{
      const flux=await ouvrirEntree(source)
      if(tour!==generation.current){flux.getTracks().forEach(t=>t.stop());return}
      sessionStorage.removeItem('microCoupe')
      reserve.current=flux
      flux.getAudioTracks()[0].addEventListener('ended',()=>{
        if(reserve.current===flux){tenu.current='';quitter.current(true);couper();signalerEntree('Micro déconnecté. Choisissez une entrée.')}
      })
      signalerVeille(true)
      void actualiser.current()
    }catch(e){
      if(tour===generation.current)signalerEntree(e instanceof DOMException&&e.name==='NotAllowedError'?'Micro bloqué. Autorisez-le dans le navigateur.':'Micro indisponible. Vérifiez les réglages audio.')
    }
    finally{if(tour===generation.current){enOuverture.current=false;demander(false)}}
  }
  useEffect(()=>{
    async function anticiper(){
      const tour=generation.current
      if(sessionStorage.getItem('microCoupe')||reserve.current)return
      try{
        const permission=await navigator.permissions.query({name:'microphone' as PermissionName})
        if(permission.state==='denied'){signalerEntree('Micro bloqué. Autorisez-le dans le navigateur.');return}
        if(tour===generation.current)await preparer()
      }catch{if(tour===generation.current)await preparer()}
    }
    void anticiper()
    const retour=(e:PageTransitionEvent)=>{if(e.persisted)void anticiper()}
    window.addEventListener('pageshow',retour)
    return ()=>window.removeEventListener('pageshow',retour)
  },[entree])
  const disposition='centre'
  const [erreurEntree,signalerEntree]=useState('')
  const [autorisation,demander]=useState(false)
  const actualiser=useRef(async()=>{})
  useEffect(()=>{
    const medias=navigator.mediaDevices
    if(!medias)return
    let tour=0
    const lire=async()=>{
      const index=++tour
      try{
        const appareils=await medias.enumerateDevices()
        if(index===tour)nommer(appareils.find(m=>m.kind==='audioinput'&&m.deviceId==='default')?.label??'')
        const liste=appareils.filter(m=>m.kind==='audioinput'&&m.deviceId&&m.deviceId!=='default')
        if(index===tour)lister(liste)
      }catch{if(index===tour)lister([])}
    }
    actualiser.current=lire
    void lire()
    medias.addEventListener('devicechange',lire)
    return ()=>{tour++;medias.removeEventListener('devicechange',lire)}
  },[])
  async function autoriser(){
    generation.current++
    demander(true)
    signalerEntree('')
    try{
      const flux=await navigator.mediaDevices.getUserMedia({audio:true})
      try{await actualiser.current()}finally{flux.getTracks().forEach(t=>t.stop())}
    }catch{signalerEntree('Autorisez le microphone dans le navigateur pour voir les entrées.')}
    finally{demander(false)}
  }
  const [invitation,inviter]=useState(false)
  const tenu=useRef('')
  const occupe=useRef(false)
  // Esquisse : l'enregistrement court pendant le dessin ; « Terminer et générer » le clôt et envoie dessin et paroles.
  const [esquisseAttendue,attendreEsquisse]=useState('')
  const demandeMicro=useRef(0)
  // La page en cours d'esquisse survit à un rechargement de la télécommande.
  const [esquisseEnCours,esquisser]=useState(()=>sessionStorage.getItem('a2d-esquisse')??'')
  useEffect(()=>{sessionStorage.setItem('a2d-esquisse',esquisseEnCours)},[esquisseEnCours])
  const esquisseEnregistree=useRef(false)
  // Sur une page vide en mode Annoter, le micro lance une esquisse au lieu d'une dictée.
  const [pageVide,identifierVide]=useState('')
  const [effacement,actualiserDessin]=useState(0)
  const esquisseFinie=useRef<((chronologie:string)=>Promise<void>)|undefined>(undefined)
  // Sans voix exploitable, l'esquisse part quand même, avec le dessin et les remarques écrites.
  async function esquisseSansVoix(){
    const envoyer=esquisseFinie.current
    esquisseFinie.current=undefined
    if(envoyer)await envoyer('')
  }
  const [etat,indiquer]=useState('Prêt')
  const {dialogue,ajouter,contexte,separer,vider}=useFil(surfaceId,projet.etat.espace,couple)
  const [question,demanderSuite]=useState('')
  const [consigne,preciser]=useState('')
  const [conseil,conseiller]=useState(false)
  useEffect(()=>{
    if(!conseil)return
    const fin=window.setTimeout(()=>conseiller(false),2400)
    return ()=>window.clearTimeout(fin)
  },[conseil])
  const [resultat,resumer]=useState('')
  const session=useRef('')
  const precisions=useRef('')
  async function interpreter(reponse='',parole=''){
    conseiller(false)
    if(demandeApercu(reponse||parole)){
      const message=tr('Pour prévisualiser, utilisez le chat de la télécommande en mode duo.','Use the remote chat in dual mode to preview this change.')
      ajouter('assistant',message)
      resumer(message)
      indiquer('Prêt')
      return
    }
    if(reponse)afficher(reponse)
    const discussion=contexte()
    ajouter('user',reponse||parole)
    function questionner(message:string){
      ajouter('assistant',message)
      demanderSuite(message)
    }
    const prise=session.current
    const consigne=[precisions.current,reponse.trim()&&'Réponse de l’utilisateur — '+reponse.trim()].filter(Boolean).join('\n')
    resumer('')
    indiquer('Analyse de la demande')
    try{
      const r=await appeler('interpreter_prise',{surfaceId,prise,consigne,discussion},'/llm')
      if(!r.operations.length||r.question.trim()){
        const suite=r.question.trim()||'Quel élément voulez-vous modifier et comment ?'
        precisions.current=consigne+'\nQuestion précédente — '+suite
        preciser('')
        if(!couple)deplier(false)
        questionner(suite)
        return
      }
      indiquer('Mise à jour')
      const lot=await appeler('appliquer_dictee',{surfaceId,prise,version:r.version,tour:r.tour})
      demanderSuite('')
      const bilan=lot.inchange?'Aucun changement appliqué.':'Maquette mise à jour. Vous pouvez annuler depuis la télécommande.'
      ajouter('assistant',bilan)
      resumer(bilan)
    }catch(e){
      demanderSuite('')
      const cause=String(e)
      const message=cause.includes('Réponse du modèle invalide')?'Réponse illisible. Reformulez la demande.':
        cause.includes('Opérations invalides')?'Le modèle a proposé un changement que la page ne peut pas accepter, même après correction. Reformulez ou précisez la demande.':
        /périm|introuvable|écran modifié|page modifiée/i.test(cause)?'La page a changé. Refaites la demande.':
        /refusée|timeout|fetch|indisponible|sauvegarde|connexion|outil inconnu/i.test(cause)?'Service indisponible. Réessayez dans un instant.':
        'Modification refusée. La page reste inchangée.'
      ajouter('assistant',message)
      resumer(message)
    }finally{indiquer('Prêt')}
  }
  async function envoyerDictee(demande:string){
    if(demandeApercu(demande)||question||surAccueil||demandePages(demande)||directiveTheme(demande,modeleStyle.nom))return false
    // Le texte vocal conserve les repères capturés pendant le maintien.
    afficher(demande)
    await interpreter('',demande)
    return true
  }
  // Sur la page d’accueil d’un projet neuf, toute demande crée des pages : il n’y a rien à retoucher.
  const surAccueil=projet.etat.accueil===surfaceId
  const [texte,afficher]=useState('')
  const [niveau,mesurer]=useState(0)
  const [onde,memoriser]=useState<number[]>([])
  const quitter=useRef<(annuler:boolean)=>void>(()=>{})
  useEffect(()=>{
    const fermer=()=>{tenu.current='';quitter.current(true)}
    const perte=()=>{if(tenu.current)fermer()}
    window.addEventListener('blur',perte)
    const fermerPage=()=>{fermer();couper()}
    window.addEventListener('pagehide',fermerPage)
    return ()=>{window.removeEventListener('blur',perte);window.removeEventListener('pagehide',fermerPage);fermerPage()}
  },[])
  useEffect(()=>{
    if(!esquisseAttendue||surfaceId!==esquisseAttendue||etat==='Abandon')return
    const demande=++demandeMicro.current
    attendreEsquisse('')
    void (async()=>{
      // L'esquisse se dessine toujours à main levée, quel que soit l'outil choisi avant.
      if(couple&&(outil!=='Annoter'||projet.etat.forme!=='Dessin'))await projet.piloter({mode:'Annoter',forme:'Dessin'})
      if(!reserve.current?.active)await preparer()
      if(demande!==demandeMicro.current||!reserve.current?.active||occupe.current||etat!=='Prêt')return
      esquisseEnregistree.current=true
      await lancer()
      if(esquisseEnregistree.current)afficher('Enregistrement en cours. Dessinez dans l’aperçu et décrivez à voix haute.')
    })()
  },[surfaceId,esquisseAttendue,etat])
  function nouvelleDemande(){separer();reinitialiserPrise()}
  function reinitialiserPrise(){
    conseiller(false);demanderSuite('');preciser('');resumer('');afficher('')
    precisions.current=''
    session.current=''
  }
  async function lancer(){
    const flux=reserve.current
    if(!flux?.active||occupe.current||etat!=='Prêt')return
    if(!esquisseEnregistree.current)esquisseFinie.current=undefined
    occupe.current=true
    inviter(false)
    memoriser([])
    const reponseA=question?session.current:undefined
    conseiller(false)
    if(!reponseA)reinitialiserPrise()
    else {if(!couple)deplier(false);afficher('')}
    resumer('')
    let ctx:AudioContext|undefined,prise:string|undefined
    let timer:number|undefined, enregistreur:MediaRecorder|undefined, ouverture:Promise<string>|undefined
    const liberer=()=>{
      clearInterval(timer)
      if(enregistreur?.state==='recording')enregistreur.stop()
      flux.getAudioTracks().forEach(t=>{t.onended=null})
      void ctx?.close()
      mesurer(0)
    }
    const abandonner=async()=>{
      if(prise)await appeler('abandonner_prise',{surfaceId,prise}).catch(()=>{})
    }
    try{
      const type=['audio/webm','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t))
      if(!type)throw Error('Format audio incompatible.')
      const rec=enregistreur=new MediaRecorder(flux,{mimeType:type})
      const blocs:Blob[]=[]
      rec.ondataavailable=e=>blocs.push(e.data)
      const debut=maintenant()
      rec.start(1000)
      ctx=new AudioContext()
      // Lancé hors d'un appui (esquisse), le contexte audio peut rester suspendu et ne mesurer que du silence.
      void ctx.resume().catch(()=>{})
      const analyse=ctx.createAnalyser()
      ctx.createMediaStreamSource(flux).connect(analyse)
      analyse.fftSize=4096
      let enveloppe=0,sonDetecte=false
      const valeurs=new Float32Array(analyse.fftSize)
      const depart=ouverture=appeler('demarrer_prise',{surfaceId,reponseA,debut,type}).then(r=>r.prise as string)
      const chronologie=ecouter(surfaceId,depart,debut)
      let fini=false
      void depart.then(id=>{
        prise=id
      },e=>{
        if(!fini)quitter.current(true)
        if(String(e).includes('a changé')){reinitialiserPrise();resumer('La page a changé. Refaites la demande.')}
        else afficher(String(e).includes('prise est en cours')?'Une prise est déjà en cours.':'Démarrage impossible. Vérifiez la connexion à la maquette.')
      })
      const suivre=()=>{
        analyse.getFloatTimeDomainData(valeurs)
        const force=niveauSonore(valeurs,enveloppe)
        if(force>0)sonDetecte=true
        enveloppe=force
        mesurer(Math.round(255*force))
        memoriser(ancienne=>[force,...ancienne.slice(0,nombre-1)])
      }
      suivre()
      timer=window.setInterval(suivre,1000*analyse.fftSize/ctx.sampleRate)
      quitter.current=annuler=>{
        if(annuler)esquisseEnregistree.current=false
        fini=true
        quitter.current=()=>{}
        const fin=maintenant()
        const duree=fin-debut
        if(!annuler&&(duree<250||!sonDetecte)){
          annuler=true
          if(duree<250)conseiller(!reponseA)
          else afficher('Aucun son détecté. Vérifiez le micro sélectionné.')
        }
        indiquer(annuler?'Abandon':'En cours de transcription')
        const gestes=chronologie.terminer(fin,annuler).then(()=>true,()=>false)

        const abandon=annuler?(prise?abandonner():depart.then(abandonner,()=>{})):undefined
        rec.onstop=async()=>{
          try{
            const id=await depart.catch(()=>undefined)
            if(!id)return
            if(annuler){await abandon;await esquisseSansVoix();return}
            const ref={surfaceId,prise:id}
            if(!await gestes)throw Error('Envoi des gestes impossible.')
            const fichier=new Blob(blocs,{type})
            for(let i=0;i<fichier.size;i+=120000){
              const octets=new Uint8Array(await fichier.slice(i,i+120000).arrayBuffer())
              const data=encoder(octets)
              await appeler('ajouter_audio',{...ref,index:i/120000,data})
            }
            const resultat=await appeler('terminer_prise',{...ref,debut,fin,pauses:[]},'/llm')
            session.current=prise!
            precisions.current=''
            preciser('')
            const esquisse=esquisseFinie.current
            esquisseFinie.current=undefined
            if(esquisse){
              // Ce qui est dit depuis l'appui qui commence une forme jusqu'à l'appui qui commence la suivante la décrit.
              const {evenements=[]}=await appeler('lire_prise',{surfaceId})
              const {dessins=[]}=await appeler('lire_contexte',{surfaceId})
              const numero=(d:any)=>dessins.findIndex((n:any)=>JSON.stringify(n.points)===JSON.stringify(d?.points))+1
              const tracees=evenements.filter((e:any)=>e.type==='dessin'&&numero(e.dessin)).sort((a:any,b:any)=>a.ms-b.ms)
              const formes=tracees.map((e:any)=>({numero:numero(e.dessin),debut:e.ms-(e.instant-(e.commence??e.instant))}))
              // Chaque phrase est aussi gardée dans la remarque de sa forme : si l'envoi échoue, « Terminer et générer » la renverra.
              const paroles=repartirParoles(formes,resultat.segments)
              const c=await appeler('lire_contexte',{surfaceId}).catch(()=>undefined)
              if(c&&formes.length)await appeler('enregistrer_contexte',{surfaceId,version:c.version,revision:c.revision,
                dessins:c.dessins.map((n:any,j:number)=>{const k=formes.findIndex((f:{numero:number})=>f.numero===j+1);return k>=0&&paroles[k].length?{...n,fil:[...n.fil,paroles[k].join(' ')]}:n})}).catch(()=>{})
              await esquisse(decrireFormes(formes,resultat.segments))
            }else if(couple&&disponible&&controle.current){
              deplier(true)
              afficher('')
              indiquer('Analyse de la demande')
              await controle.current('envoyer_dictee',resultat.texte)
            }else{
              afficher(resultat.texte)
              await interpreter('',resultat.texte)
            }
          }catch(e){
            await abandonner()
            await esquisseSansVoix()
            afficher(/Aucun segment/.test(String(e))?'Aucune parole reconnue. Maintenez le micro et répétez la phrase.':
              /gestes/.test(String(e))?'Envoi des gestes impossible. Vérifiez la connexion à la maquette.':
              'La transcription est indisponible. Vérifiez l’accès au modèle de voix configuré et réessayez.')
          }
          finally{occupe.current=false;indiquer('Prêt')}
        }
        if(rec.state==='inactive')void rec.onstop(new Event('stop'))
        else rec.stop()
        liberer()
      }
      rec.onerror=()=>{quitter.current(true);afficher('Micro interrompu.')}
      flux.getAudioTracks()[0].onended=()=>quitter.current(true)
      indiquer('Enregistrement')
    }catch(e){
      liberer()
      esquisseEnregistree.current=false
      if(ouverture)prise=await ouverture.catch(()=>undefined)
      await abandonner()
      occupe.current=false;indiquer('Prêt')
      if(String(e).includes('a changé')){reinitialiserPrise();resumer('La page a changé. Refaites la demande.')}
      else afficher(String(e).includes('prise est en cours')?'Une prise est déjà en cours.':'Micro indisponible. Vérifiez les autorisations et la connexion.')}
  }
  useEffect(()=>{reinitialiserPrise();viser(undefined)},[surfaceId,projet.etat.session])
  const actif=etat==='Enregistrement'
  useEffect(()=>{
    let valable=true
    if(couple&&page)void lireCadre(surfaceId).then(r=>{if(valable)identifierVide(r.vide?surfaceId:'')})
    return ()=>{valable=false}
  },[surfaceId,outil,!!page,projet.etat.session])
  const dessinPossible=pageVide===surfaceId&&(surfaceId===esquisseEnCours||surfaceId.startsWith('esquisse_'))
  // La pastille de l'aperçu suit l'enregistrement de l'esquisse : elle apparaît quand il démarre et disparaît quand il s'arrête.
  useEffect(()=>{
    if(!couple)return
    if(actif&&esquisseEnregistree.current)void projet.piloter({esquisse:{page:surfaceId,debut:Date.now()},finEsquisse:null})
    else if(!actif&&projet.etat.esquisse)void projet.piloter({esquisse:null})
  },[actif])
  // « Terminer » ou « Annuler » touchés dans la pastille de l'aperçu.
  useEffect(()=>{
    const fin=projet.etat.finEsquisse
    if(!couple||!fin)return
    void projet.piloter({finEsquisse:null})
    if(!esquisseEnregistree.current)return
    if(fin==='terminer'){void terminerEsquisse();return}
    esquisseEnregistree.current=false
    esquisseFinie.current=undefined
    quitter.current(true)
    afficher('Esquisse abandonnée. Les traits restent sur la page.')
  },[projet.etat.finEsquisse])
  const traitement=attenteChat||['En cours de transcription','Analyse de la demande','Mise à jour'].includes(etat)
  const directive=directiveChat||(traitement&&etat!=='En cours de transcription'?texte:'')
  const pret=!attenteChat&&etat==='Prêt'&&!autorisation
  const statut=attenteChat?'Analyse de la demande':etat!=='Prêt'?etat:autorisation?'Ouverture':chaud?'Prêt':'Micro coupé'
  useEffect(()=>{
    const zone=defilement.current
    if(!zone||couple||onglet!=='Conversation')return
    if(actif||traitement||!chat||conseil)zone.scrollTop=0
    else if(dialogue.length){
      const journal=zone.querySelector('.conversation section')
      // Montrer la fin du journal sans faire sortir le début de la dernière réponse.
      const cadre=zone.getBoundingClientRect(),dernier=(journal?.lastElementChild??journal)?.getBoundingClientRect()
      if(journal&&dernier)zone.scrollTop+=Math.min(journal.getBoundingClientRect().bottom-cadre.bottom+12,dernier.top-cadre.top-12)
    }
  },[onglet,chat,dialogue,actif,traitement,conseil,question])
  const mode='maintien'
  function choisirEntree(id:string){
    const garder=!!reserve.current
    couper()
    if(garder)void preparer(id)
    localStorage.setItem('microChoisi',id)
    choisir(id);signalerEntree('')
  }
  const micros=entrees.map((m,i)=>({id:m.deviceId,nom:m.label||'Micro '+(i+1)}))
  usePilotage(initial,{...discussion,resultat,erreur:projet.erreur,brouillonPlan:plan,entree,micros,directive,question,invitation,mode,statut,chat,discussionDisponible:disponible,onglet,active:surfaceId,outil,plan:!!plan,disposition},(action,valeur)=>{
    if(couple&&['Conversation','Édition','Pages','Style'].includes(action)){ongletActif(action);return}
    if(action==='afficher_plan'&&valeur&&couple){
      const p=JSON.parse(valeur)
      if(!Array.isArray(p?.pages)||!Array.isArray(p?.liens)||!Number.isInteger(p.revision))throw Error('Plan invalide')
      proposer(p);choisirOnglet('Pages');return
    }
    if(action==='choisir_micro'&&pret&&valeur!==undefined&&(!valeur||micros.some(m=>m.id===valeur))){choisirEntree(valeur);return}
    if(action==='fermer_plan'){proposer(undefined);return}
    if(action==='couper_micro'){signalerEntree('');tenu.current='';quitter.current(true);couper();sessionStorage.setItem('microCoupe','1');return}

    if(action==='nouvelle_demande'&&pret){nouvelleDemande();return}
    if(action==='repondre'&&question&&pret&&valeur){void interpreter(valeur);return}
    if(pret&&controle.current&&['saisir','envoyer','joindre_image','joindre_planche','retirer_piece','inserer_dictee','inserer_remarques'].includes(action)){
      choisirOnglet('Conversation');controle.current(action,valeur);return
    }
    if(action==='ouvrir_chat'&&disponible){choisirOnglet('Conversation');deplier(true)}
    else if(action==='fermer_chat')deplier(false)
    else if(action==='demander_micro'&&pret){inviter(true);window.focus()}
    else if(pret&&action==='maintien')return
    else if(actif&&action==='abandonner'){
      tenu.current=''
      quitter.current(true)
    }else throw Error('Commande indisponible dans cet état.')
  })
  // Fin d'une esquisse, par le bouton « Terminer et générer » ou par un clic sur le micro : le dessin numéroté, les remarques
  // et, si l'enregistrement tournait, la description dite forme par forme partent au chat.
  async function terminerEsquisse(){
    const page=surfaceId,nom=pages.find(p=>p.id===page)?.nom??page
    const {dessins=[],version}=await appeler('lire_contexte',{surfaceId:page})
    const png=await esquissePng(dessins,version)
    const remarques=dessins.map((n:any,i:number)=>n.version===version&&n.forme!=='Objet'&&n.fil.length?(i+1)+' · '+n.fil.join(' ; '):'').filter(Boolean).join('\n')
    const autres=pages.filter(p=>p.id!==page&&!p.id.startsWith('esquisse_')).map(p=>p.nom)
    const envoyer=async(chronologie='')=>{
      choisirOnglet('Conversation')
      // Ce qui reste à la racine de la page d'esquisse est le cadre du site.
      const {components:c=[]}=await appeler('lire_surface',{surfaceId:page})
      const cadre=(c.find((x:any)=>x.id==='root')?.enfants??[]).map((e:string)=>e+' ('+c.find((x:any)=>x.id===e)?.component+')')
      await controle.current?.('envoyer_esquisse',JSON.stringify({page,nom,remarques,chronologie,cadre,autres,url:'data:image/png;base64,'+png}))
      await projet.piloter({mode:'Utiliser'})
    }
    afficher('')
    if(!actif||!esquisseEnregistree.current)return envoyer()
    esquisseEnregistree.current=false
    esquisseFinie.current=envoyer
    quitter.current(false)
  }
  const annoterPage=(id:string)=>{diffuser({type:'dessiner'});choisirOnglet('Édition');attendreEsquisse(id);esquisser(id)}
  function reprendreDessin(){
    diffuser({type:'dessiner'})
    choisirOnglet('Édition')
    void projet.piloter({mode:'Annoter',forme:'Dessin'})
  }
  function abandonnerDessin(){
    demandeMicro.current++
    attendreEsquisse('')
    if(esquisseEnregistree.current){
      esquisseFinie.current=undefined
      quitter.current(true)
    }
    actualiserDessin(n=>n+1)
  }
  // L'aperçu demande une esquisse (écran de bienvenue) ou un ajout (le + posé sur l'élément choisi).
  useCanal(m=>{
    if(m.type==='editer-page'){viser(undefined);choisirOnglet('Édition');void projet.piloter()}
    if(m.type==='ouvrir-chat'){
      deplier(true)
      ongletActif('Conversation')
      void projet.piloter().then(()=>requestAnimationFrame(saisirDemande))
    }
  })
  useCanal(m=>{if(m.type==='esquisse')annoterPage(m.page);if(m.type==='ajouter')ongletActif('Édition')})
  const [apercuFerme,voirApercu]=usePresenceApercu(couple)
  function rouvrirApercu(){
    const e=screen as Screen&{availLeft?:number,availTop?:number}
    const largeur=Math.max(480,e.availWidth-460)
    const f=window.open(adresse('/?editeur&duo&surface=')+encodeURIComponent(initial)+(english?'&lang=en':''),canalLocal('shape-apercu-'+initial),
      'popup=yes,resizable=yes,width='+largeur+',height='+(e.availHeight-64)+',left='+((e.availLeft??0)+16)+',top='+((e.availTop??0)+16))
    if(!f)projet.dire(tr('Autorisez les fenêtres pour rouvrir la maquette.','Allow pop-ups to reopen the mockup.'))
    else voirApercu()
  }
  function presser(geste:string){
    // Pendant une esquisse, le micro tourne déjà : un clic la termine et lance la génération.
    if(esquisseEnregistree.current){void terminerEsquisse();return}
    if(couple&&outil==='Annoter'&&pageVide===surfaceId&&pret&&!occupe.current){esquisser(surfaceId);attendreEsquisse(surfaceId);return}
    if(!chaud||!pret||tenu.current||occupe.current)return
    if(couple)choisirOnglet('Conversation')
    tenu.current=geste
    void lancer()
  }
  function relacher(geste:string,annuler=false){
    if(!geste||tenu.current!==geste)return
    tenu.current=''
    quitter.current(annuler)
  }
  const reglagesAudio=
    <details className="audio" onToggle={e=>{if(e.currentTarget.open)appeler('lire_modeles',{},'/llm').then(lireModeles,()=>lireModeles({}))}}><summary aria-label={couple?tr('Menu','Menu'):'Réglages'} title={couple?tr('Menu','Menu'):'Réglages'}><Icone nom={couple?'Menu':'Réglages'}/></summary>
    <div className="entrees">
    {couple&&<button className="nouvelle-conversation" disabled={!pret||traitement||actif} onClick={e=>{
      vider();reinitialiserPrise();ongletActif('Conversation');e.currentTarget.closest('details')?.removeAttribute('open')
    }}><Icone nom="Plus"/>{tr('Nouvelle conversation','New conversation')}</button>}
    <div className="choix source" title="Microphone">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2">
        <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>
      </svg>
      <select className="entree" aria-label="Microphone" value={entree} disabled={!pret} onChange={e=>{
        if(e.target.value==='autoriser'){void autoriser();return}
        choisirEntree(e.target.value)
        e.currentTarget.closest('details')?.removeAttribute('open')
      }}>
        <option value="">{defaut||'Micro du système'}</option>
        {entree&&!entrees.some(m=>m.deviceId===entree)&&<option value={entree}>Micro déconnecté</option>}
        {entrees.map((m,i)=><option key={m.deviceId} value={m.deviceId}>{m.label||'Micro '+(i+1)}</option>)}
        {!entrees.length&&<option value="autoriser">Autoriser l’accès pour lister les micros…</option>}
      </select>
    </div>
    {chaud&&<button className="veille" aria-pressed={chaud} disabled={!chaud&&!pret} onClick={()=>{
      sessionStorage.setItem('microCoupe','1')
      tenu.current=''
      quitter.current(true)
      couper()
    }}
      title="Couper le micro et abandonner la prise en cours">Couper</button>}
    <ReglagesImage choisi={d=>lireModeles(m=>({...m,image:{...d,modeles:[d.modele]}}))}/>
    {Object.entries({chat:tr('Modèle du chat','Chat model'),transcription:tr('Modèle de la voix','Voice model'),image:tr('Modèle des images','Image model')}).map(([role,nom])=>{
      const r=modeles?.[role]
      if(modeles&&!r)return null
      return <label key={role} className="choix-modele">{nom}
        <select value={r?.modele??''} disabled={!r||!Array.isArray(r.modeles)} onChange={async e=>{
          const modele=e.target.value
          try{
            await appeler('choisir_modele',{role,modele},'/llm')
            lireModeles(m=>m&&{...m,[role]:{...m[role],modele}})
          }catch(err){projet.dire(String(err).replace(/^Error: /,''))}
        }}>
          {!r?<option value="">{tr('Recherche des modèles…','Looking for models…')}</option>:!Array.isArray(r.modeles)?<option value={r.modele}>{r.modeles.erreur}</option>:
            [...new Set([r.modele,...r.modeles])].filter(Boolean).map(m=>{
              const indisponible=role==='transcription'&&Array.isArray(r.modeles)&&!r.modeles.includes(m)
              return <option key={m} value={m} disabled={indisponible}>{m}{indisponible?' · '+tr('indisponible','unavailable'):''}</option>
            })}
        </select></label>
    })}
    </div></details>
  const commande=
    <div className="commande" data-actif={actif}>
      <button className={couple?"prise micro-fixe":"prise"} disabled={!actif&&!pret} onClick={()=>{if(!chaud)void preparer()}} aria-pressed={actif} aria-busy={traitement}
        data-esquisse={actif&&esquisseEnregistree.current||undefined}
        aria-label={actif&&esquisseEnregistree.current?'Terminer l’esquisse et générer la page':!chaud&&!traitement?'Activer le micro central':traitement?statut:question?'Maintenir pour répondre':'Maintenir pour parler'}
        onPointerDown={e=>{if(e.button===0&&e.isPrimary&&!tenu.current){e.currentTarget.setPointerCapture(e.pointerId);presser('p'+e.pointerId)}}}
        onPointerUp={e=>{relacher('p'+e.pointerId)}} onPointerCancel={e=>relacher('p'+e.pointerId,true)}
        onLostPointerCapture={e=>relacher('p'+e.pointerId,true)}
        onKeyDown={e=>{if(chaud&&[' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)presser(e.key)}}}
        onKeyUp={e=>{if(chaud&&[' ','Enter'].includes(e.key)){e.preventDefault();relacher(e.key)}}}
        onBlur={()=>relacher(tenu.current,true)}
        >
        {actif&&esquisseEnregistree.current?<span className="stop" aria-hidden="true"/>:traitement?<Traitement compact={couple}/>:<Roue niveaux={onde} active={actif} compact={couple}/>}
      </button>
      <div className="signal"><strong role="status">{statut}</strong>
        {actif&&<meter aria-label="Niveau" max="255" value={niveau}/>}
      </div>
    </div>
  const onglets=(['Conversation','Édition','Pages','Style'] as const).map((n,i)=>
        <button key={n} title={english?['Chat','Edit','Pages','Style'][i]:n} aria-label={english?['Chat','Edit','Pages','Style'][i]:n} aria-pressed={onglet===n} onClick={()=>ongletActif(n)}>
          <Icone nom={(['Discussion','Montrer','Structure','Style'] as const)[i]}/><span>{n==='Conversation'?'Chat':n==='Édition'?tr(n,'Edit'):n}</span>
        </button>)
  const barre=couple&&<footer className="permanente">
    {(actif||traitement||autorisation)&&<span className="statut-dock" aria-hidden="true">{etat==='En cours de transcription'?'Analyse audio…':statut}</span>}
    <nav className="onglets" aria-label={tr('Télécommande','Remote')}>
      {onglets.slice(0,2)}{commande}{onglets.slice(2)}
    </nav>
  </footer>
  return <div className={couple?'pupitre remote-dock':undefined}>
    {couple&&<header className="en-tete-remote">
      <button className="marque projets-remote" onClick={()=>diffuser({type:'mes-projets'})}><Signature/>{tr('Mes projets','My projects')}</button>
      <div className="actions-projet" role="group" aria-label={tr('Commandes du projet','Project controls')}>
        <button className="mode-test" aria-pressed={outil==='Utiliser'} title={outil==='Utiliser'?tr('Revenir à la modification','Back to editing'):tr('Tester la page comme le site final','Test the page like the final site')}
          onClick={()=>void projet.piloter(outil==='Utiliser'?{mode:'Montrer',deplacement:true}:{mode:'Utiliser'})}><Icone nom={outil==='Utiliser'?'Montrer':'Utiliser'}/>{outil==='Utiliser'&&<span>{tr('En test','Testing')}</span>}</button>
        <button aria-label={tr('Annuler','Undo')} title={tr('Annuler','Undo')} disabled={!pret} onClick={()=>historique('annuler')}><Icone nom="Annuler"/></button>
        <button aria-label={tr('Rétablir','Redo')} title={tr('Rétablir','Redo')} className="retablir" disabled={!pret} onClick={()=>historique('retablir')}><Icone nom="Annuler"/></button>
        {reglagesAudio}
      </div>
    </header>}
    {couple&&!!projet.etat.demarrage&&<CommandesEsquisse key={surfaceId+':'+projet.etat.session} projet={projet} esquisse={dessinPossible} projets={onglet==='Conversation'&&!actif}
      dessin={onglet==='Édition'&&outil==='Annoter'} prise={actif&&esquisseEnregistree.current}
      occupe={traitement||actif&&!esquisseEnregistree.current||etat==='Abandon'}
      variantes={disponible&&!surAccueil&&page&&pret?()=>{ongletActif('Conversation');deplier(true);void controle.current?.('variantes')}:undefined}
      commencer={annoterPage} reprendre={reprendreDessin} arreter={abandonnerDessin}/>}
    {source&&<Charte source={source} surfaceId={surfaceId} nomCatalogue={modeleStyle.nom} fermer={()=>importer(undefined)}/>}
    {couple&&<SuiviMiseEnForme etat={projet.etat.miseEnForme}/>}
    {apercuFerme&&<div className="apercu-ferme" role="status"><span>{tr('La maquette est fermée.','The mockup window is closed.')}</span>
      <button onClick={rouvrirApercu}>{tr('Rouvrir la maquette','Reopen the mockup')}</button></div>}
    <div ref={defilement} className={couple?'defilement':undefined} data-onglet={onglet}>
    {couple&&(actif&&!esquisseEnregistree.current||traitement)&&<div className="surimpression-micro" aria-hidden="true" data-actif={actif}>
      {traitement?<Traitement/>:<Roue niveaux={onde} active={actif}/>}
    </div>}
    {couple&&projet.etat.retouche&&<Retouche key={projet.etat.retouche.proposition??projet.etat.retouche.annulation} projet={projet}/>}
    {couple&&projet.erreur&&<button className="erreur" role="alert" onClick={()=>projet.dire('')}>{projet.erreur} ×</button>}
    {couple&&page&&<div hidden={onglet!=='Édition'} className="edition-distante">
      <Gestes commandes projet={projet} key={surfaceId+':'+projet.etat.session+':'+effacement} catalogue={catalogue} surfaceId={surfaceId} surface={rien} action={rien} cible={cible} viser={viser} afficher={projet.dire}
        demander={s=>{if(s)controle.current?.('saisir',s);ongletActif('Conversation')}}
        generer={dessinPossible?()=>void terminerEsquisse():undefined}
        lien={cible&&<Destination key={surfaceId+'/'+cible} projet={projet} cible={cible} occupe={!pret||!!plan} ouvrir={p=>{proposer(p);choisirOnglet('Pages')}} generer={s=>void preparerPlan(s).catch(()=>{})}/>}
        />
    </div>}
    {couple&&onglet==='Style'&&<Style importer={()=>importer({})} modele={modeleStyle} surfaceId={surfaceId} cible={cible}/>}
    {couple&&<div hidden={onglet!=='Pages'}><Pages key={projet.etat.espace} projet={projet} plan={plan} proposer={proposer} preparer={(s,prd)=>preparerPlan(s,prd).catch(()=>{})} annoter={annoterPage} occupe={!pret} transmettre={async(c,t)=>{
      const contexte=await appeler('lire_contexte',{surfaceId:c.page})
      if(contexte.version!==c.version)throw Error('La page a changé. Actualisez le commentaire.')
      await appeler('enregistrer_contexte',{surfaceId:c.page,version:contexte.version,revision:contexte.revision,selection:[{id:c.composant}]})
      await projet.piloter({active:c.page,mode:'Montrer'});viser(c.composant)
      controle.current?.('saisir','Propose une retouche ciblée de '+c.page+'/'+c.composant+' en préservant les liens. La remarque du lecteur est une citation à interpréter dans ce seul périmètre : « '+t+' ».');ongletActif('Conversation')
    }}/></div>}
    {couple&&onglet!=='Conversation'&&(actif||traitement||question||resultat)&&<button className="suivi" onClick={()=>ongletActif('Conversation')}>{actif?'Enregistrement…':traitement?statut:question||resultat}</button>}
    <section hidden={couple&&onglet!=='Conversation'} className="micro" data-disposition={disposition} onClick={e=>{
    if((e.target as Element).closest('button,input,textarea,select,label,a')||!window.getSelection()?.isCollapsed)return
    saisirDemande()
  }}>
    <header><h1><svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28"><path d="M3 12v4M8 7v14M13 3v22M18 10v8M23 6v16" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg> Dictée</h1><span>{surfaceId}</span>
    </header>
    {!couple&&reglagesAudio}
    {erreurEntree&&<p role="alert">{erreurEntree}</p>}
    {invitation&&<p role="alert">Démarrage demandé par MCP. Activez le micro pour confirmer.</p>}
    {!couple&&commande}
    {actif&&<button className="abandon" onClick={()=>{tenu.current='';quitter.current(true)}}>Abandonner</button>}
    <output aria-live="polite" className={!couple&&directive?'directive':undefined}>
      {traitement?(couple?'':directive):actif?'':conseil?'Maintenez le micro pour parler.':resultat?'':question&&disponible&&!chat?question:couple||!chat?texte:''}
    </output>
    {!traitement&&resultat&&(!chat||resultat!==dialogue.at(-1)?.content)&&<p role="status">{resultat}</p>}
    {question&&!chat&&!disponible&&<form className="precision" onSubmit={async e=>{
      e.preventDefault()
      if(pret&&!occupe.current&&consigne.trim()){
        occupe.current=true
        try{await interpreter(consigne)}finally{occupe.current=false}
      }
    }}>
      <label>{question}
        <small>Maintenez le micro pour répondre ou écrivez ici.</small><input aria-label="Votre réponse" required maxLength={Math.max(0,5960-precisions.current.length)}
        value={consigne} disabled={!pret} placeholder="Votre réponse" onChange={e=>preciser(e.target.value)}/></label>
      <button disabled={!pret||!consigne.trim()}>Envoyer</button>
      <button type="button" className="nouvelle" disabled={!pret} onClick={nouvelleDemande}>{tr('Nouvelle demande','New request')}</button>
    </form>}
    {disponible&&<div className="pli">

      <Atelier importer={couple?importer:undefined} versPlan={surAccueil} nomModele={modeleStyle.nom} repondre={question?s=>interpreter(s):undefined} publier={publier} compact envoyerDictee={couple?envoyerDictee:undefined} espace={projet.etat.espace} key={couple?projet.etat.espace:surfaceId} page={surfaceId} controle={controle} preparer={couple?preparerPlan:undefined} vision={service?.vision} fichiers={service?.multiImages&&service.fichiers} signalerAttente={signalerAttente} bloque={etat!=='Prêt'} discussion={chat} basculer={()=>deplier(!chat)} ouvrir={()=>deplier(true)} catalogue={catalogue}/>
      {!couple&&(question||chat&&!!dialogue.length)&&!traitement&&!actif&&<button className="nouvelle" disabled={!pret||!!directive} onClick={nouvelleDemande}>{tr('Nouvelle demande','New request')}</button>}
    </div>}
  </section>
  </div>{barre}</div>
}
