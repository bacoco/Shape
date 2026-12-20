import {adresse} from '../../packages/adresse'
import {useIsDark} from '@codegouvfr/react-dsfr/useIsDark'
import './affichage.css'
import {ministere} from './marque.mjs'
import {createContext,useContext,useId,useMemo,useState,type ReactNode} from 'react'
import {MainNavigation} from '@codegouvfr/react-dsfr/MainNavigation'
import {Header} from '@codegouvfr/react-dsfr/Header'
import {Badge} from '@codegouvfr/react-dsfr/Badge'
import {SideMenu} from '@codegouvfr/react-dsfr/SideMenu'
import {SkipLinks} from '@codegouvfr/react-dsfr/SkipLinks'
import {Stepper} from '@codegouvfr/react-dsfr/Stepper'
import {Input} from '@codegouvfr/react-dsfr/Input'
import {Upload} from '@codegouvfr/react-dsfr/Upload'
import {ToggleSwitch} from '@codegouvfr/react-dsfr/ToggleSwitch'
import {SegmentedControl} from '@codegouvfr/react-dsfr/SegmentedControl'
import {Range} from '@codegouvfr/react-dsfr/Range'
import {SearchBar} from '@codegouvfr/react-dsfr/SearchBar'
import {createModal} from '@codegouvfr/react-dsfr/Modal'
import {Accordion} from '@codegouvfr/react-dsfr/Accordion'
import {Summary} from '@codegouvfr/react-dsfr/Summary'
import {Tooltip} from '@codegouvfr/react-dsfr/Tooltip'
import {Tile} from '@codegouvfr/react-dsfr/Tile'
import {CallOut} from '@codegouvfr/react-dsfr/CallOut'
import {Highlight} from '@codegouvfr/react-dsfr/Highlight'
import {Quote} from '@codegouvfr/react-dsfr/Quote'
import {ContentMedia} from '@codegouvfr/react-dsfr/ContentMedia'
import {Notice} from '@codegouvfr/react-dsfr/Notice'
import {Share} from '@codegouvfr/react-dsfr/Share'
import {LanguageSelect} from '@codegouvfr/react-dsfr/LanguageSelect'
import {headerFooterDisplayItem} from '@codegouvfr/react-dsfr/Display/Display'
import {FranceConnectButton} from '@codegouvfr/react-dsfr/FranceConnectButton'
import {ProConnectButton} from '@codegouvfr/react-dsfr/ProConnectButton'
import {Follow} from '@codegouvfr/react-dsfr/Follow'
import {Button} from '@codegouvfr/react-dsfr/Button'

// Les actions de l’écran de départ utilisent les mêmes boutons que les pages.
export function ActionOrigine({libelle,action,retour}:{libelle:string,action:()=>void,retour?:boolean}){
  return retour?<Button priority="secondary" onClick={action}>{libelle}</Button>
    :<Button iconId="fr-icon-arrow-right-line" iconPosition="right" onClick={action}>{libelle}</Button>
}

function Dialogue({titre,texte}:{titre:string,texte:string}){
  const id=useId()
  const modal=useMemo(()=>createModal({id:'dialogue-'+id.replace(/\W/g,''),isOpenedByDefault:false}),[id])
  return <><Button nativeButtonProps={modal.buttonProps}>{titre}</Button>
    <modal.Component title={titre}>{texte}</modal.Component></>
}
function Langues({langues}:{langues:string[]}){
  const [lang,setLang]=useState(langues[0])
  const noms=new Intl.DisplayNames(['fr'],{type:'language'})
  const nom=(code:string)=>{try{return noms.of(code)??code}catch{return code}}
  return <LanguageSelect supportedLangs={langues} fullNameByLang={Object.fromEntries(langues.map(l=>[l,nom(l)]))} lang={lang} setLang={setLang}/>
}
function Consentement({texte}:{texte:string}){
  const [choix,choisir]=useState('')
  return <section className="fr-consent-banner" style={{position:'static',width:'100%'}}>
    <h2 className="fr-h5">{texte}</h2>
    <p role="status">{choix||'Démonstration sans traceur'}</p>
    <Button onClick={()=>choisir('Refus enregistré pour cette vue')}>Refuser</Button>{' '}
    <Button onClick={()=>choisir('Accord enregistré pour cette vue')}>Accepter</Button>
  </section>
}
function Secret({libelle}:{libelle:string}){
  const [visible,voir]=useState(false)
  return <div className="fr-password"><Input label={libelle} nativeInputProps={{type:visible?'text':'password',autoComplete:'new-password'}}/>
    <label><input type="checkbox" checked={visible} onChange={e=>voir(e.target.checked)}/> Afficher le mot de passe</label></div>
}
function Riche({libelle,options}:{libelle:string,options:string[]}){
  const id=useId()
  return <><Input label={libelle} nativeInputProps={{list:id}}/><datalist id={id}>{options.map(v=><option key={v}>{v}</option>)}</datalist></>
}
function Recherche({libelle}:{libelle:string}){
  const [terme,changer]=useState('')
  return <><SearchBar label={libelle} onButtonClick={changer}/><output>{terme&&'Recherche de démonstration · '+terme}</output></>
}
type Liens={libelle:string,lien:string}[]
const items=(liens:Liens)=>liens.map(l=>({text:l.libelle,linkProps:{href:l.lien}}))
function JourNuit(){
  const {isDark,setIsDark}=useIsDark()
  return <Button priority="tertiary no outline" iconId={isDark?'fr-icon-sun-line':'fr-icon-moon-line'}
    title={isDark?'Passer en mode jour':'Passer en mode nuit'} onClick={()=>setIsDark(!isDark)}/>
}
export const OutilsEntete=createContext<ReactNode>(null)
// Les quatre liens que porte tout pied de page DSFR.
const institutionnels=['info.gouv.fr','service-public.fr','legifrance.gouv.fr','data.gouv.fr']
const intitule=(texte=ministere)=>texte.split('\n').flatMap((ligne,i)=>i?[' ',<br key={i}/>,ligne]:[ligne])
function Logo({ministere:texte}:{ministere?:string}){
  return <p className="fr-logo">{intitule(texte)}</p>
}
// Tout l'en-tête se règle par ses propriétés ; un texte vide ou une liste vide retire la partie.
const taillesTitre={normale:undefined,grande:'1.75rem','tres-grande':'2.5rem',geante:'3.5rem'}
const couleursTitre={standard:undefined,bleu:'var(--text-title-blue-france)',rouge:'var(--text-title-red-marianne)',vert:'var(--text-action-high-green-emeraude)'}
const icones={aucune:undefined,compte:'fr-icon-account-circle-line',connexion:'fr-icon-lock-line',aide:'fr-icon-question-line',
  contact:'fr-icon-mail-line',parametres:'fr-icon-settings-5-line',deconnexion:'fr-icon-logout-box-r-line',ajouter:'fr-icon-add-circle-line'}
// Le menu d'un ancien composant NavigationPrincipale s'affiche dans l'en-tête de la page.
export const MenuEntete=createContext<Liens|undefined>(undefined)
function Entete(p:any){
  const outils=useContext(OutilsEntete),ancien=useContext(MenuEntete),menu:Liens=p.navigation??ancien??[]
  const taille=taillesTitre[p.tailleTitre as keyof typeof taillesTitre??'normale']
  const style={fontSize:taille,lineHeight:taille?1.2:undefined,fontStyle:p.styleTitre==='italique'?'italic':undefined,
    color:couleursTitre[p.couleur as keyof typeof couleursTitre??'standard']}
  // Hors de la liste, un nom d'icône DSFR est pris tel quel (mail devient fr-icon-mail-line).
  const acces=[...(p.accesRapides??[]),...(p.compte?[{libelle:p.compte,icone:'compte'}]:[])].map((a:{libelle:string,lien?:string,icone?:string})=>
    ({iconId:((a.icone??'aucune') in icones?icones[(a.icone??'aucune') as keyof typeof icones]:'fr-icon-'+a.icone+'-line') as any,text:a.libelle,...(a.lien?{linkProps:{href:a.lien}}:{buttonProps:{type:'button' as const}})}))
  const classes=['entete',p.alignement&&p.alignement!=='gauche'&&'entete-'+p.alignement,p.marque==='aucune'&&'entete-sans-marque',
    p.tailleMarque&&p.tailleMarque!=='normale'&&'marque-'+p.tailleMarque].filter(Boolean).join(' ')
  return <Header disableDisplay className={classes} brandTop={intitule(p.ministere)}
    homeLinkProps={{href:'#',title:'Accueil'+(p.titre?' - '+p.titre:'')}}
    serviceTitle={p.titre?<span style={style}>{p.titre}{p.badge&&<> <Badge as="span" noIcon severity="success">{p.badge}</Badge></>}</span>:undefined}
    serviceTagline={p.sousTitre||undefined}
    quickAccessItems={outils?[...acces,outils as React.JSX.Element]:acces}
    renderSearchInput={p.recherche==='standard'?({className,id,type})=><input className={className} id={id} type={type} placeholder={p.texteRecherche||'Rechercher'}/>:undefined}
    navigation={menu.length?menu.map(l=>({text:l.libelle,linkProps:{href:l.lien},isActive:l.libelle===p.rubriqueActive})):undefined}/>
}
export const Ancre=createContext('demarches')
function Evitement({liens}:{liens:Liens}){
  const id=useContext(Ancre)
  return <SkipLinks links={liens.map(l=>({label:l.libelle,anchor:l.lien==='#demarches'?'#'+id:l.lien}))}/>
}
export {Display} from '@codegouvfr/react-dsfr/Display/Display'
export const autres:Record<string,(p:any,contenu:()=>ReactNode)=>ReactNode>={
  Entete:p=><Entete {...p}/>,EnteteConnectee:p=><Entete {...p}/>,
  PiedPage:p=><footer className="fr-footer"><div className="fr-container">
    <div className="fr-footer__body">{p.marque!=='aucune'&&<div className="fr-footer__brand"><Logo ministere={p.ministere}/></div>}
      <div className="fr-footer__content"><ul className="fr-footer__content-list">{institutionnels.map(site=><li className="fr-footer__content-item" key={site}>
        <a className="fr-footer__content-link" href={'https://www.'+site} target="_blank" rel="noopener" title={site+' - nouvelle fenêtre'}>{site}</a></li>)}</ul></div></div>
    {p.liens?.length>0&&<div className="fr-footer__bottom"><ul className="fr-footer__bottom-list">{items(p.liens).map((l,i)=><li className="fr-footer__bottom-item" key={i}>
    <a className="fr-footer__bottom-link" {...l.linkProps}>{l.text}</a></li>)}</ul></div>}</div></footer>,
  NavigationPrincipale:p=><MainNavigation items={items(p.liens)}/>,
  MenuLateral:p=><SideMenu title={p.titre} burgerMenuButtonText={p.titre} items={items(p.liens)}/>,
  BlocMarque:p=><Logo ministere={p.ministere}/>,
  LiensEvitement:p=><Evitement liens={p.liens}/>,
  IndicateurEtapes:p=><Stepper title={p.titre} stepCount={p.total} currentStep={p.etape}/>,
  Formulaire:(p,contenu)=><form onSubmit={e=>e.preventDefault()}><fieldset className="fr-fieldset">
    <legend className="fr-fieldset__legend">{p.titre}</legend><div className="fr-fieldset__element">{contenu()}</div></fieldset></form>,
  MotDePasse:p=><Secret libelle={p.libelle}/>,
  AjoutFichier:p=><Upload label={p.libelle}/>,
  Interrupteur:p=><ToggleSwitch label={p.libelle} inputTitle={p.libelle}/>,
  ControleSegmente:p=><SegmentedControl legend={p.libelle} segments={p.options.map((label:string)=>({label}))}/>,
  Curseur:p=><Range label={p.libelle} min={p.min} max={p.max}/>,
  BarreRecherche:p=><Recherche libelle={p.libelle}/>,
  Modale:p=><Dialogue titre={p.titre} texte={p.texte}/>,
  Accordeon:(p,contenu)=><Accordion label={p.titre}>{contenu()??''}</Accordion>,
  Sommaire:p=><Summary links={items(p.liens)}/>,
  Infobulle:p=><Tooltip title={p.texte}>{p.libelle}</Tooltip>,
  Tuile:p=><Tile title={p.titre} linkProps={{href:p.lien}}/>,
  MiseEnAvant:p=><CallOut title={p.titre}>{p.texte}</CallOut>,
  MiseEnExergue:p=><Highlight>{p.texte}</Highlight>,
  Citation:p=><Quote text={p.texte} author={p.auteur}/>,
  ContenuMedias:p=><ContentMedia type="img" imgProps={{src:/^\/(assets\/|images\/|illustration\.svg$)/.test(p.source)?adresse(p.source):p.source,alt:p.alternative}} caption={p.legende||undefined}/>,
  BandeauInformation:p=><Notice title={p.titre}/>,
  Transcription:p=><section className="fr-transcription"><Accordion label="Transcription">{p.texte}</Accordion></section>,
  Partage:p=><Share title={p.titre} buttons={[{type:'mail',linkProps:{href:'mailto:?subject='+encodeURIComponent(p.titre)}}]}/>,
  SelecteurLangues:p=><Langues key={JSON.stringify(p.langues)} langues={p.langues}/>,
  ParametresAffichage:p=>p.mode==='jourNuit'?<JourNuit/>:<Button nativeButtonProps={headerFooterDisplayItem.buttonProps}>Paramètres d’affichage</Button>,
  FranceConnect:()=> <FranceConnectButton url="#demonstration"/>,
  ProConnect:()=> <ProConnectButton url="#demonstration"/>,
  GestionConsentement:p=><Consentement texte={p.texte}/>,
  LettreInformation:p=><Follow newsletter={{title:p.titre,buttonProps:{children:'Consulter',linkProps:{href:p.lien}}}}/>,
  MenuDeroulant:p=><MainNavigation items={[{text:p.titre,menuLinks:items(p.liens)}]}/>,
  ListeRiche:p=><Riche libelle={p.libelle} options={p.options}/>,
  NavigationTertiaire:p=><MainNavigation items={items(p.liens)}/>
}
