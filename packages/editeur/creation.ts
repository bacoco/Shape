import type {Projet} from './projet'
import type {appeler} from '../rendu/direct'

// Même sans nom ni première page, un design choisi doit pouvoir être retrouvé dans les archives.
export function aArchiver(etat:Projet['etat']){
  return !!etat.nomProjet||!!etat.gabarit||etat.pages.some(p=>p.id!==etat.accueil)
}

export async function creerProjet(appel:typeof appeler,etat:Projet['etat'],surface:string,nomProjet:string,design:string){
  const {revision,liens,active}=etat
  if(etat.pages.length&&!aArchiver(etat)){
    if(nomProjet)await appel('valider_plan',{nomProjet,revision,pages:[],liens})
  }else{
    await appel('reinitialiser_projet',{revision,action:'nouveau',surfaceId:active??surface,confirmer:true,...nomProjet&&{nomProjet}})
  }
  // Le projet existe déjà. Un refus du design ne doit pas relancer l’archivage.
  if(design){
    try{await appel('appliquer_gabarit',{gabarit:design})}
    catch{return false}
  }
  return true
}
