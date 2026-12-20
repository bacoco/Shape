import {randomUUID} from 'node:crypto'
import {z} from 'zod'

// Retirer une page et tout ce qui s'y rattache : historique, contexte, propositions, prise, nom, position et styles.
function retirerPage(o,id){
  const h=o.coeur.exporter()
  for(const k of ['journal','retours','suites'])h[k]=h[k].filter(([cle])=>cle!==id)
  o.coeur.restaurer(h)
  o.contextes.delete(id)
  for(const [k,p] of o.propositions??[])if(k===id||p.surfaceId===id)o.propositions.delete(k)
  o.prises?.delete(id)
  const {[id]:ancien,...briefs}=o.projet.briefs??{}
  const {[id]:_,...positions}=o.projet.positions??{}
  const {[id]:ancienne,...canevas}=o.projet.canevas??{}
  o.projet={...o.projet,briefs,noms:o.projet.noms.filter(([n])=>n!==id),positions,canevas}
  if(o.theme)o.theme={...o.theme,revision:o.theme.revision+1,styles:Object.fromEntries(Object.entries(o.theme.styles).filter(([k])=>k!==id&&!k.startsWith(id+'/')))}
}

/** Après la création de pages : la page d'accueil d'un projet neuf s'efface, même retouchée ; l'annulation du plan la rend. Les liens qui y menaient reviennent à la page précédente. */
export function retirerAccueil(o,creees){
  const a=o.projet?.accueil
  if(!a||!creees.some(id=>id!==a.id))return
  const {accueil,...projet}=o.projet
  o.projet=projet
  if(o.coeur.surfaces().length<2)return
  o.projet={...projet,liens:projet.liens.filter(l=>l.source!==a.id).map(l=>l.destination===a.id?{...l,destination:'@retour'}:l)}
  retirerPage(o,a.id)
  if(o.navigation?.active===a.id||!o.navigation?.active)o.navigation={...o.navigation,active:creees.find(id=>id!==a.id),pile:[]}
}

export function historiqueProjet(outil,o,lire,chaine){
  const {coeur}=o
  const revision=z.number().int().nonnegative()
  function verifier(r){
    if(r!==o.projet.revision)throw Error('Projet modifié. Relisez les pages.')
  }
  function capture(){
    return structuredClone({projet:o.projet,theme:o.theme,navigation:o.navigation,historique:coeur.exporter(),
      contextes:[...o.contextes],propositions:[...o.propositions].filter(([,p])=>!p.prise)})
  }
  function signature(){
    return JSON.stringify([o.theme?.revision,...coeur.surfaces().map(id=>[id,coeur.versions(id).at(-1)?.numero,o.contextes.get(id)?.dessins,o.contextes.get(id)?.remarques])])
  }
  function restaurer(s){
    const revision=o.projet.revision+1
    coeur.restaurer(s.historique)
    for(const nom of ['contextes','propositions']){
      o[nom].clear()
      for(const [k,v] of s[nom])o[nom].set(k,v)
    }
    o.theme={...s.theme,revision:(o.theme?.revision??0)+1}
    o.projet={...s.projet,revision,session:revision}
    o.navigation={...s.navigation,active:s.navigation?.active??coeur.surfaces()[0],mode:'Utiliser'}
  }
  function mutation(fn,sens='annuler'){
    const avant=capture()
    fn(avant)
    // Un changement de plan périme aussi un déplacement commencé avant une restauration.
    o.projet={...o.projet,revisionCanevas:(avant.projet.revisionCanevas??0)+1}
    o.derniere={avant,sens,signature:signature()}
    return lire()
  }
  outil('historique_plan',{revision,sens:z.enum(['annuler','retablir'])},'Annuler ou rétablir en bloc le dernier plan intact.',a=>{
    verifier(a.revision)
    const d=o.derniere
    if(!d||d.sens!==a.sens||d.signature!==signature())throw Error('Le contenu a changé depuis ce plan.')
    return mutation(()=>restaurer(d.avant),a.sens==='annuler'?'retablir':'annuler')
  })
  outil('reinitialiser_projet',{revision,action:z.enum(['vider','nouveau','template','archive']),surfaceId:chaine.optional(),archive:z.string().optional(),nomProjet:z.string().trim().min(1).max(120).optional(),confirmer:z.literal(true)},
    'Après confirmation, vider une page ou archiver le projet et ouvrir un projet vierge (nomProjet facultatif), le modèle ou une archive.',a=>{
      verifier(a.revision)
      if([...o.prises?.values()??[]].some(p=>p.blocs||p.envoi))throw Error('Terminez la dictée avant de réinitialiser.')
      // Un projet encore vide peut s'ouvrir directement sur la page d'accueil, à l'identifiant fourni.
      const vide=!coeur.surfaces().length&&a.action==='nouveau'
      const id=a.action==='vider'||vide?a.surfaceId:coeur.surfaces()[0]
      if(!id)throw Error('Écran requis.')
      if(!vide)coeur.lire(id)
      const archive=o.archives?.find(x=>x.id===a.archive)
      if(a.action==='archive'&&!archive)throw Error('Archive introuvable.')
      return mutation(avant=>{
        if(a.action!=='vider'){
          if(!vide)o.archives=[{id:randomUUID(),date:new Date().toISOString(),avant},...o.archives??[]]
          if(a.action==='archive'){restaurer(archive.avant);return}
          coeur.restaurer({journal:[],retours:[]})
          o.contextes.clear()
          o.propositions.clear()
          // Avant la toute première page, les couleurs déjà réglées appartiennent à ce projet.
          if(!vide||o.theme.gabarit||o.theme.charte||!o.theme.styles['*'])o.theme={revision:o.theme.revision+1,mode:'officiel',aspect:'light',styles:{}}
          const modele=a.action==='template'
          const bienvenue=!modele&&o.accueil
          coeur.appliquer('creer_surface',{surfaceId:id,composants:modele?o.template:bienvenue||o.nouvellePage({})})
          o.projet={revision:a.revision+1,session:a.revision+1,espace:randomUUID(),...a.action==='nouveau'&&a.nomProjet&&{nomProjet:a.nomProjet},noms:[[id,modele||bienvenue?'Accueil':'Écran 1']],liens:[],
            ...(bienvenue?{accueil:{id,numero:coeur.versions(id).at(-1).numero}}:{})}
        }else{
          const h=coeur.exporter()
          for(const k of ['journal','retours','suites'])h[k]=h[k].filter(([cle])=>cle!==id)
          coeur.restaurer(h)
          coeur.appliquer('creer_surface',{surfaceId:id,composants:o.nouvellePage({})})
          o.contextes.delete(id)
          for(const [k,p] of o.propositions)if(p.surfaceId===id)o.propositions.delete(k)
          o.projet={...o.projet,revision:a.revision+1,session:a.revision+1,liens:o.projet.liens.filter(l=>l.source!==id)}
          o.theme={...o.theme,revision:o.theme.revision+1,styles:Object.fromEntries(Object.entries(o.theme.styles).filter(([k])=>!k.startsWith(id+'/')))}
        }
        o.navigation={active:id,mode:'Utiliser',numeros:false,deplacement:false,multiple:false,forme:'Objet'}
      })
    })
  outil('supprimer_page',{revision,surfaceId:chaine,confirmer:z.literal(true)},
    'Après confirmation, supprimer une page, son historique et les liens qui partent d’elle ou y mènent. Annulable par historique_plan.',a=>{
      verifier(a.revision)
      const id=a.surfaceId
      coeur.lire(id)
      if(coeur.surfaces().length<2)throw Error('Un projet garde au moins une page.')
      if(o.prises?.get(id)?.blocs)throw Error('Terminez la dictée avant de supprimer la page.')
      return mutation(()=>{
        // Un bouton qui menait à la page supprimée redevient sans destination : « Compléter le parcours » le signalera.
        const {accueil,...reste}=o.projet
        o.projet={...(accueil?.id===id?reste:o.projet),liens:o.projet.liens.filter(l=>l.source!==id&&l.destination!==id)}
        retirerPage(o,id)
        o.projet={...o.projet,revision:a.revision+1,session:a.revision+1}
        const pile=(o.navigation?.pile??[]).filter(p=>p!==id)
        o.navigation={...o.navigation,pile,...(o.navigation?.active===id?{active:coeur.surfaces()[0]}:{})}
      })
    })
  return {mutation,etat:()=>({
    session:o.projet.session??0,archives:(o.archives??[]).map(({id,date,avant})=>{
      const journal=avant.historique.journal
      const pages=journal.filter(([cle])=>cle!==avant.projet.accueil?.id)
      return {id,date,total:journal.length,nomProjet:avant.projet.nomProjet??'',pages:pages.length,
        esquisses:pages.filter(([cle])=>cle.startsWith('esquisse_')).length}
    }),
    annulable:o.derniere?.sens==='annuler'&&o.derniere.signature===signature(),
    retablissable:o.derniere?.sens==='retablir'&&o.derniere.signature===signature()
  })}
}
