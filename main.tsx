import {Canevas} from './packages/editeur/Canevas'
import {Apercu,exemple} from './packages/chatbot/Apercu'
import {palette} from './catalogues/dsfr/palette'
import {ThemePrototype,ThemeRendu} from './catalogues/dsfr/Theme'
import {useTheme} from './packages/themes/suivre'
import {useIsDark} from '@codegouvfr/react-dsfr/useIsDark'
import {Micro} from './packages/editeur/Micro'
import {createRoot} from 'react-dom/client'
import {startReactDsfr} from '@codegouvfr/react-dsfr/spa'
import {ActionOrigine,Display} from './catalogues/dsfr/suite'
import {catalogueDsfr} from './catalogues/dsfr/catalogue-dsfr'
import {creerMoteur} from './packages/rendu/moteur'
import {Surfaces} from './packages/rendu/Surfaces'
import {creation, exemples} from './catalogues/dsfr/exemples.mjs'
import {Direct} from './packages/rendu/direct'
import {adresse} from './packages/adresse'
import './packages/rendu/reperes.css'
// Même flux pour le rendu des pages et l’écran qui précède la première page.
function AtelierProjet(){
  const theme=useTheme()
  const {isDark}=useIsDark()
  const g=palette.gabarits.find(g=>g.cle===theme?.gabarit)
  const global=theme?.styles['*']
  const officiel=theme?.mode==='officiel'
  const actif=theme&&{
    cle:g?.cle??(officiel?'':undefined),
    nom:g?.nom??(officiel?palette.nom:'Personnalisé'),
    apercu:{...palette.apercu,...(isDark&&palette.dark),...g?.apercu,...global?.light,...(isDark&&global?.dark)}
  }
  return <>
    <div id="theme-canevas"><ThemeRendu theme={theme}/></div>
    <Editeur catalogue={catalogueDsfr} designs={{...palette,actif,revision:theme?.revision,ActionOrigine:officiel?ActionOrigine:undefined}}/>
  </>
}
const params=new URLSearchParams(location.search)
const racine=createRoot(document.getElementById('root')!)
import {Editeur} from './packages/editeur/Editeur'
import {Atelier} from './packages/chatbot/Atelier'
import './packages/editeur/bureau.css'
import './packages/editeur/telecommande.css';import './packages/editeur/pupitre.css'
if(!params.has('voix')&&!params.has('catalogue'))startReactDsfr({defaultColorScheme:'light'})
if(params.has('duo'))document.title=(params.has('voix')?'Télécommande':'Maquette')+' · Shape — Agent to Design'
if(location.pathname===adresse('/apercu-variante')||location.pathname===adresse('/apercu-variante/')){
  document.title='Aperçu de la variante · Shape'
  if(params.get('capture')&&params.get('essai')){
    document.documentElement.dataset.apercuVariante='true'
    racine.render(<><Display/><ThemePrototype/><Direct catalogue={catalogueDsfr} capture={params.get('capture')}/></>)
  }else racine.render(<p role="alert">Aperçu indisponible. Revenez à la comparaison puis agrandissez la proposition.</p>)
}else if(params.has('canevas')||params.has('carte')){
  document.title='Canevas · Shape'
  racine.render(<><div id="theme-canevas"><ThemePrototype/></div><Canevas catalogue={catalogueDsfr}/></>)
}else if(params.has('catalogue')){
  document.title='Exemple du catalogue · Shape'
  racine.render(<Apercu piece={exemple}/>)
}else if(params.has('voix')){
  racine.render(<Micro modeleStyle={palette} catalogue={catalogueDsfr}/>)
}else if(params.has('direct')||params.has('capture')){
  racine.render(<><Display/><ThemePrototype/><Direct catalogue={catalogueDsfr} capture={params.get('capture')} reperes={params.has('reperes')}/></>)
}else if(params.has('editeur')||(!params.has('vue')&&document.documentElement.hasAttribute('data-autonome'))){
  racine.render(<><Display/><AtelierProjet/></>)
}else if(!params.has('vue')){
  racine.render(<><Display/><Atelier catalogue={catalogueDsfr}/></>)
}else{
const moteur=creerMoteur([catalogueDsfr],m=>console.log(JSON.stringify(m)))
const vue=new URLSearchParams(location.search).get('vue')??'planche'
const nom=Object.hasOwn(exemples,vue)?vue:'planche'
moteur.processMessages(creation(nom,'ecran',catalogueDsfr.id))
racine.render(<><Display/><Surfaces processor={moteur}/></>)
}
