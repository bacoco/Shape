import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {creerProjet} from '../../packages/editeur/creation.ts'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {persister} from '../../packages/mcp/persistance.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {navigable,nouvellePage,accueil,communs} from '../../catalogues/dsfr/page.mjs'
import {gabarits} from '../../catalogues/dsfr/gabarits/index.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'

// Une session du serveur MCP sur un dossier de projet, comme serveur.mjs --conserver.
async function session(dossier){
  const options={doc,coeur:new Coeur(doc,controle,undefined,communs),exemples:{},navigable,nouvellePage,accueil,template:suivi,gabarits}
  persister(options,dossier)
  const client=await clientLocal(options)
  const appel=async(name,args={})=>{
    const r=await client.callTool({name,arguments:args})
    if(r.isError)throw Error(r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  const nouveau=async(nomProjet,design='')=>{
    const etat=await appel('lire_projet')
    assert.ok(await creerProjet(appel,etat,'maquette',nomProjet,design))
    return appel('lire_projet')
  }
  return {appel,nouveau,fermer:()=>client.close()}
}

async function atelier(t){
  const dossier=mkdtempSync(join(tmpdir(),'shape-choix-design-'))
  t.after(()=>rmSync(dossier,{recursive:true,force:true}))
  const instance=await session(dossier)
  t.after(()=>instance.fermer())
  return instance
}

test('Premier projet sans nom sur la page d’accueil, Jardin sans archive',async t=>{
  const {appel,nouveau}=await atelier(t)
  const avant=await nouveau('')
  assert.equal(avant.nomProjet,'')
  assert.equal(avant.accueil,'maquette')
  const projet=await nouveau('','jardin')
  assert.equal(projet.espace,avant.espace)
  assert.equal(projet.archives.length,0)
  assert.equal((await appel('lire_theme')).gabarit,'jardin')
  const suivant=await nouveau('Suivant')
  assert.equal((await appel('lire_theme')).mode,'officiel')
  assert.equal(suivant.archives.length,1)
  await appel('reinitialiser_projet',{revision:suivant.revision,action:'archive',archive:suivant.archives[0].id,confirmer:true})
  assert.equal((await appel('lire_theme')).gabarit,'jardin')
})

test('Le choix par défaut garde les couleurs du premier projet, avec ou sans page d’accueil',async t=>{
  const {appel,nouveau}=await atelier(t)
  await appel('modifier_theme',{light:{primary:'#934512'}})
  const avant=await appel('lire_theme')
  await nouveau('')
  assert.deepEqual(await appel('lire_theme'),avant)
  await appel('modifier_theme',{surfaceId:'maquette',light:{background:'#eeeecc'}})
  const personnalise=await appel('lire_theme')
  const projet=await nouveau('Atelier')
  assert.equal(projet.nomProjet,'Atelier')
  assert.equal(projet.archives.length,0)
  assert.deepEqual(await appel('lire_theme'),personnalise)
})

test('Une couleur libre choisie avant la première page ne disparaît pas',async t=>{
  const {appel,nouveau}=await atelier(t)
  await appel('modifier_theme',{mode:'libre',light:{primary:'#206644'}})
  await nouveau('Atelier')
  assert.equal((await appel('lire_theme')).styles['*']?.light.primary,'#206644')
})

test('Le refus du design laisse le nouveau projet en DSFR et une seule archive',async t=>{
  const {appel,nouveau}=await atelier(t)
  const avant=await nouveau('Ancien','jardin')
  assert.equal(await creerProjet(appel,avant,'maquette','Nouveau','inconnu'),false)
  const projet=await appel('lire_projet')
  assert.equal(projet.nomProjet,'Nouveau')
  assert.deepEqual(projet.archives.map(a=>a.nomProjet),['Ancien'])
  assert.equal((await appel('lire_theme')).mode,'officiel')
  await assert.rejects(creerProjet(appel,avant,'maquette','Doublon','jardin'),/projet modifié/i)
})

test('Le DSFR est le design par défaut ; un autre design choisi est enregistré dans le projet et retrouvé à la réouverture',async t=>{
  const dossier=mkdtempSync(join(tmpdir(),'shape-choix-design-'))
  t.after(()=>rmSync(dossier,{recursive:true,force:true}))
  const premiere=await session(dossier)
  await premiere.nouveau('Projet par défaut')
  const defaut=await premiere.appel('lire_theme')
  assert.equal(defaut.mode,'officiel')
  assert.equal(defaut.gabarit,undefined)
  await premiere.nouveau('Projet Jardin','jardin')
  assert.equal((await premiere.appel('lire_theme')).gabarit,'jardin')
  assert.match((await premiere.appel('lire_design')).design,/^# DESIGN\.md · Jardin/)
  await premiere.fermer()

  // Redémarrage du serveur sur le même dossier : le projet garde son design.
  const seconde=await session(dossier)
  t.after(()=>seconde.fermer())
  const relu=await seconde.appel('lire_theme')
  assert.equal(relu.gabarit,'jardin')
  assert.equal(relu.styles['*'].light.primary,gabarits.jardin.theme.light.primary)
  assert.equal((await seconde.appel('lire_projet')).nomProjet,'Projet Jardin')

  // Un nouveau projet repart du DSFR ; rouvrir l’archive rend le design Jardin.
  const troisieme=await seconde.nouveau('Projet suivant')
  assert.equal((await seconde.appel('lire_theme')).mode,'officiel')
  assert.equal((await seconde.appel('lire_design')).personnalise,false)
  const archive=troisieme.archives.find(a=>a.nomProjet==='Projet Jardin')
  assert.ok(archive,'Le projet Jardin doit être archivé.')
  await seconde.appel('reinitialiser_projet',{revision:troisieme.revision,action:'archive',archive:archive.id,confirmer:true})
  assert.equal((await seconde.appel('lire_theme')).gabarit,'jardin')
  assert.equal((await seconde.appel('lire_projet')).nomProjet,'Projet Jardin')
  assert.match((await seconde.appel('lire_design')).design,/^# DESIGN\.md · Jardin/)
})

test('Les designs inspirés de Hallmark sont proposés avec leur licence MIT',()=>{
  const hallmark=Object.entries(gabarits).filter(([,g])=>g.source==='Hallmark')
  const attendus='almanac arcade atelier bloom blueprint broadside brutal carnival cobalt console coral darkroom dose dusk editorial formwork furrow garden grid halftone hedgerow hum ink kiln loom lumen manifesto midnight newsprint overprint pasteup piste refract ribbon rim riso solstice specimen spore sport squeeze sticker studio terminal terrazzo ultraviolet vantage vellum wayfind werkstatt'.split(' ')
  assert.deepEqual(hallmark.map(([,g])=>g.origine).sort(),attendus)
  assert.equal(new Set(Object.values(gabarits).map(g=>g.nom)).size,Object.keys(gabarits).length)
  for(const [cle] of hallmark){
    const dossier=cle.startsWith('hallmark_')?'hallmark':cle
    const licence=readFileSync(new URL(`../../catalogues/dsfr/gabarits/${dossier}/LICENSE-hallmark`,import.meta.url),'utf8')
    assert.match(licence,/MIT License/);assert.match(licence,/Copyright \(c\) 2026 Hallmark contributors/)
    assert.match(gabarits[cle].design,/Hallmark/)
    assert.deepEqual(gabarits[cle].communs,{Entete:{marque:'aucune'},PiedPage:{marque:'aucune'}})
  }
})

test('Les consignes de création suivent le design choisi jusque dans l’archive',async t=>{
  const {appel,nouveau}=await atelier(t)
  const premier=await nouveau('Premier','hallmark_dusk')
  const consignes=(await appel('lire_design')).design
  assert.match(consignes,/^# DESIGN\.md · Dusk/)
  assert.match(consignes,/#0e1017/)
  assert.doesNotMatch(consignes,/bleu-vert pâle/)
  const suivant=await nouveau('Second','hallmark_arcade')
  const arcade=(await appel('lire_design')).design
  assert.match(arcade,/capitales/)
  assert.doesNotMatch(arcade,/minuscules/)
  const rouvert=await appel('reinitialiser_projet',{revision:suivant.revision,action:'archive',archive:suivant.archives[0].id,confirmer:true})
  assert.equal(rouvert.espace,premier.espace)
  assert.equal((await appel('lire_design')).design,consignes)
  assert.equal((await appel('lire_theme')).aspect,'dark')
})
