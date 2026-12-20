import {designParDefaut} from './design.mjs'
import {historiqueProjet,retirerAccueil} from './historique-projet.mjs'
import {z} from 'zod'
import {randomUUID} from 'node:crypto'

export const destinationLien=(liens,source,c)=>liens.find(l=>l.source===source&&l.element===c.id)?.destination??c.lien

export function schemaPlan(chaine){
  const nom=z.string().trim().min(1).max(120)
  const lien=z.object({source:chaine,element:chaine,destination:z.union([chaine,z.literal("@retour"),z.string().url().regex(/^https?:\/\//i)])})
  const section=z.object({titre:nom,texte:z.string().min(1).max(900)})
  const page=z.object({id:chaine,nom,
    rubrique:nom.optional(),sections:z.array(section).max(8).optional(),
    studio:z.enum(['artwork','type','color','export']).optional(),
    visuels:z.array(chaine).max(2).optional(),
    composants:z.array(z.object({id:chaine,component:chaine}).passthrough()).min(1).max(512).optional(),
    donnees:z.record(z.unknown()).optional(),description:z.string().max(4000).optional(),boutons:z.array(nom).optional(),copie:chaine.optional()})
  return z.object({nomProjet:nom.optional(),revisionDesign:z.string().optional(),brief:z.string().max(60000).optional(),prd:z.string().max(60000).optional(),pages:z.array(page),liens:z.array(lien),revision:z.number().int().nonnegative()})
}

// Chaque lancement du serveur est une nouvelle ouverture de l'atelier : l'aperçu y montre l'écran de bienvenue.
const demarrage=Date.now()
export function pages(outil,options,chaine){
  const {coeur}=options
  const plan=schemaPlan(chaine)
  options.projet??={revision:0,noms:[],liens:[]}
  options.projet.espace||=randomUUID()
  const lire=()=>{
    const p=options.projet
    const noms=new Map(p.noms)
    const pages=coeur.surfaces().map(id=>({id,nom:noms.get(id)||id}))
    // La navigation n'est pas sauvegardée : après un redémarrage, ou si la page active a disparu, la première page s'affiche.
    const active=pages.some(x=>x.id===options.navigation?.active)?options.navigation.active:pages[0]?.id
    return {demarrage,nomProjet:p.nomProjet??'',...options.theme?.gabarit&&{gabarit:options.theme.gabarit},retouche:options.retouches?.etat()??null,revision:p.revision,pages,liens:p.liens,espace:p.espace??"",positions:p.positions??{},...p.accueil&&{accueil:p.accueil.id},...options.navigation,active,...historique.etat()}
  }
  const historique=historiqueProjet(outil,options,lire,chaine)
  outil('lire_parcours',{},'Boutons et liens de chaque page, avec leur destination.',()=>{
    const {pages,liens}=lire()
    return pages.flatMap(({id:source})=>coeur.lire(source).components.filter(options.navigable).map(c=>({
      source,element:c.id,nom:c.libelle||c.titre||c.id,destination:destinationLien(liens,source,c)
    })))
  })
  outil('placer_page',{surfaceId:chaine,revision:z.number().int(),x:z.number().finite(),y:z.number().finite(),canevas:z.boolean().optional()},'Déplacer une page sur la carte (coordonnées positives ou nulles) avec la révision de lire_projet ou sur le canevas libre avec canevas=true et la révision de lire_canevas.',a=>{
    if(!a.canevas&&(a.x<0||a.y<0))throw Error('Position en dehors de la carte.')
    coeur.lire(a.surfaceId)
    const compteur=a.canevas?'revisionCanevas':'revision'
    if(a.revision!==(options.projet[compteur]??0))throw Error(a.canevas?'Le canevas a changé.':'La carte a changé.')
    const cle=a.canevas?'canevas':'positions'
    options.projet={...options.projet,[compteur]:a.revision+1,[cle]:{...options.projet[cle],[a.surfaceId]:{x:a.x,y:a.y}}}
    return a.canevas?{revisionCanevas:a.revision+1}:lire()
  })
  outil('retablir',{surfaceId:chaine},'Rétablir le dernier changement annulé.',a=>coeur.appliquer('retablir',a))
  outil('lire_projet',{},'Pages et interactions du prototype.',lire)
  outil('piloter_page',{active:chaine.optional(),retour:z.boolean().optional(),mode:z.enum(['Utiliser','Montrer','Annoter']).optional(),
    forme:z.enum(['Sélection','Cercle','Rectangle','Lasso','Flèche','Dessin','Objet']).optional(),multiple:z.boolean().optional(),deplacement:z.boolean().optional(),numeros:z.boolean().optional(),
    esquisse:z.object({page:chaine,debut:z.number()}).nullable().optional(),finEsquisse:z.enum(['terminer','annuler']).nullable().optional(),
    miseEnForme:z.object({page:chaine,nom:z.string(),rang:z.number(),total:z.number(),debut:z.number(),etape:z.string()}).nullable().optional()},
    'Changer la page ou les outils affichés.',a=>{
      if(a.active)coeur.lire(a.active)
      if(a.active&&a.active!==options.navigation?.active){
        options.revisionNavigation=(options.revisionNavigation??0)+1
        const pile=options.navigation?.pile??[]
        const ici=options.navigation?.active??coeur.surfaces()[0]
        options.navigation={...options.navigation,pile:a.retour?pile.slice(0,-1):[...pile,ici].slice(-100)}
      }
      delete a.retour
      options.navigation={...options.navigation,...a}
      return lire()
    })
  outil('valider_plan',plan.shape,'Lire lire_guide_design avant une génération ou refonte. Créer des pages complètes (composants avec root, donnees facultatives), simples (description, boutons) ou des copies. Renommer le projet avec nomProjet ou les pages existantes par id et nom. Remplacer la liste complète des liens. Reprendre la révision et les liens à conserver de lire_projet.',a=>{
    if(a.revisionDesign)options.chartes?.verifier(a.revisionDesign)
    const avant=lire()
    if(avant.revision!==a.revision)throw Error('Le projet a changé. Rechargez le plan.')
    const existants=new Set(avant.pages.map(p=>p.id))
    const noms=new Map(avant.pages.map(p=>[p.id,p.nom]))
    const nouveaux=new Map()
    const ids=new Set()
    for(const p of a.pages){
      if(ids.has(p.id))throw Error('Identifiant de page répété.')
      ids.add(p.id)
      noms.set(p.id,p.nom)
      if((p.rubrique||p.sections||p.visuels||p.studio)&&(existants.has(p.id)||p.composants||p.copie))
        throw Error('Les sections sont réservées aux nouvelles pages générées.')
      if(existants.has(p.id)){
        if(p.composants||p.donnees||p.description!==undefined||p.copie||p.boutons)throw Error('Cette page existe déjà.')
        continue
      }
      if(p.donnees&&!p.composants)throw Error('Les données nécessitent des composants.')
      if((p.composants&&p.copie)||((p.composants||p.copie)&&(p.description!==undefined||p.boutons)))
        throw Error('Choisissez une seule source de contenu.')
      const s=p.composants?{components:p.composants,dataModel:p.donnees??{}}:p.copie?coeur.lire(p.copie):{components:options.nouvellePage(p),dataModel:{}}
      const args={surfaceId:p.id,composants:s.components,donnees:s.dataModel}
      coeur.appliquer('valider',args)
      nouveaux.set(p.id,args)
    }
    const vus=new Set()
    const absent=l=>!(nouveaux.get(l.source)?.composants??(noms.has(l.source)?coeur.lire(l.source).components:[])).some(c=>c.id===l.element)
    // Un lien déjà enregistré dont l'élément a été retiré depuis par une retouche est abandonné : il ne bloque plus la création des autres pages.
    const liens=a.liens.filter(l=>!(options.projet.liens?.some(x=>x.source===l.source&&x.element===l.element&&x.destination===l.destination)&&absent(l)))
    for(const l of liens){
      const cle=l.source+'/'+l.element
      if(vus.has(cle))throw Error('Deux destinations pour le même élément.')
      vus.add(cle)
      if((!noms.has(l.destination)&&l.destination!=='@retour'&&!/^https?:/.test(l.destination))||!noms.has(l.source))throw Error('Écran inconnu.')
      const composants=nouveaux.get(l.source)?.composants??coeur.lire(l.source).components
      if(!composants.some(c=>c.id===l.element))throw Error('Élément introuvable sur '+l.source+' · '+l.element)
    }
    a={...a,liens}
    function appliquer(){
      for(const args of nouveaux.values())coeur.appliquer('creer_surface',args)
      const briefs={...options.projet.briefs}
      if(a.brief)for(const id of nouveaux.keys())briefs[id]={texte:a.brief,version:coeur.versions(id).at(-1)?.numero}
      options.projet={...options.projet,...a.nomProjet&&{nomProjet:a.nomProjet},briefs,prd:a.prd??options.projet.prd,revision:a.revision+1,noms:[...noms],liens:a.liens}
      retirerAccueil(options,[...nouveaux.keys()])
      return lire()
    }
    return historique.mutation(()=>options.executer?appliquer():coeur.transaction(appliquer,()=>{}))
  })
  outil('lister_visuels',{},'Lister les visuels utilisables par clé dans les nouvelles pages de valider_plan.',()=>({visuels:options.visuels??{}}))
  outil('lire_prd',{},'Lire le document de besoins enregistré avec le dernier plan validé.',()=>({prd:options.projet.prd}))
  outil('lire_design',{},'Lire le DESIGN.md du projet, la référence de design à suivre pour toute génération ou retouche.',()=>({design:options.projet.design??designParDefaut,personnalise:!!options.projet.design}))
  outil('modifier_design',{design:z.string().trim().min(1).max(20000)},'Remplacer le DESIGN.md du projet : direction, palette, typographie, formes, composants et ton.',a=>{
    options.projet={...options.projet,design:a.design}
    return {design:a.design,personnalise:true}
  })
}
