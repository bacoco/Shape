import {hallmark} from './gabarits/hallmark/index.mjs'

// Les menus « Cadre du projet » et « Nouveau projet » partagent les mêmes choix.
type Fiche={nom:string,ordre:number,description?:string,source?:string,aspect?:'light'|'dark'}
const fiches=import.meta.glob<Fiche>('./gabarits/*/gabarit.json',{eager:true,import:'default'})
const themes=import.meta.glob<Record<'light'|'dark',Record<string,string>>>('./gabarits/*/theme.json',{eager:true,import:'default'})
const feuilles=import.meta.glob<string>('./gabarits/*/style.css',{eager:true,query:'?raw',import:'default'})
// Présenter les couleurs et les réglages de texte du gabarit sans l’appliquer au projet.
function apercu(dossier:string,aspect:Fiche['aspect']='light'){
  const v=themes[dossier+'theme.json'][aspect]
  const css=feuilles[dossier+'style.css']??''
  const regles=Object.fromEntries([...css.matchAll(/--g-((?:titre|bouton)-[a-z]+):\s*([^;]+);/g)].map(([,nom,valeur])=>[nom,valeur]))
  return {...v,...regles}
}
const gabarits=Object.entries(fiches).sort(([,a],[,b])=>a.ordre-b.ordre)
  .map(([f,{nom,description,source,aspect}])=>{
    const cle=f.split('/')[2]
    return {cle,nom,description,source,apercu:apercu('./gabarits/'+cle+'/',aspect)}
  })
for(const {cle,nom,description,source,theme,aspect,regles} of hallmark){
  gabarits.push({cle,nom,description,source,apercu:{...theme[aspect==='dark'?'dark':'light'],...regles}})
}
// Garder l’ordre de Shape, puis classer les titres Hallmark dans leur groupe.
gabarits.sort((a,b)=>a.source&&b.source?a.nom.localeCompare(b.nom,'fr'):Number(!!a.source)-Number(!!b.source))
const light={primary:'#000091','primary-foreground':'#ffffff',background:'#ffffff',foreground:'#3a3a3a',secondary:'#eeeeee',accent:'#e3e3fd',border:'#dddddd',destructive:'#ce0500',card:'#ffffff'}
export const palette={nom:'DSFR',police:'Marianne',gabarits,light,
  avertissement:'Le DSFR est réservé aux sites des services de l’État.',
  apercu:{...light,radius:'0','font-sans':'Marianne, arial, sans-serif'},
  dark:{primary:'#8585f6','primary-foreground':'#000091',background:'#161616',foreground:'#cecece',secondary:'#242424',accent:'#272747',border:'#3a3a3a',destructive:'#ff5655',card:'#242424'}
}
