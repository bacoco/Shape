import fiches from './fiches.json' with {type:'json'}

// Une fiche commune au serveur, à l’aperçu et au rendu. Les quatre gabarits historiques
// conservent leurs dossiers et leurs identifiants pour les projets déjà enregistrés.
export const hallmark=fiches.map(f=>({...f,cle:'hallmark_'+f.origine,source:'Hallmark'}))
