// Fern's lantern. All bearings are derived from the active run. No guide
// state is written to the checkpoint or used by movement or puzzle logic.
import {abilities,locked,nextAbility} from './abilities.js'
import {plateFor,pressGate,rubbed,unlocked,powered} from './engravings.js'
import {distancesTo,roomId,roomName,regions,roomCount,roomTotal,shelterTotal,pearlTotal} from './world.js'
import {french,t} from './locale.js'

const local=(en,fr)=>french?fr:en
const beacon={region:9,room:3},wells={region:11,room:30}
const cache=new WeakMap()

function exploration(s){
 if(s.visited.length<roomTotal)return t('Explore the remaining regions.')
 if(s.camps.length<shelterTotal)return local('Sleep in the cabins that have no check mark on the map.','Dors dans les abris qui ne sont pas cochés sur la carte.')
 if(s.pearls.length<pearlTotal)return local('Collect the last energy cells. Look for golden orbs on the room map.','Récupère les dernières cellules d’énergie. Cherche les orbes dorés sur le plan des salles.')
 if((s.journal?.notes.length||0)<12)return local('Read the remaining records at the lit stations.','Lis les dernières fiches aux bornes lumineuses.')
 if(Object.keys(s.journal?.links||{}).length<3)return local('Talk to Latch, Brine and Sedge to finish the journal.','Parle à Latch, Brine et Sedge pour compléter le journal.')
 return local('Every room is charted and every shelter is lit. You can dive again at Amber Wells.','Toutes les salles sont cartographiées et chaque abri est éclairé. Tu peux replonger dans les Puits d’ambre.')
}

// This is also used by the pack and pause screen. The current task is
// independent of a temporary detour to safety at nightfall.
export function task(g){
 const s=g.state
 if(s.won)return {kind:'free',title:local('Free exploration','Exploration libre'),text:exploration(s)}
 const a=nextAbility(s)
 if(!a){
  if(!s.shelters.length)return {kind:'rest',title:local('First shelter','Premier abri'),text:local('Sleep in a cabin before collecting the beacon.','Dors dans un abri avant de récupérer la balise.')}
  if(s.timingBeacon)return {kind:'wells',goal:wells,title:t('Amber Wells'),text:t('Bring the beacon to Amber Wells in the Basalt Galleries.')}
  return {kind:'beacon',goal:beacon,title:t('Timing beacon'),text:t('Recover the timing beacon at the Helix Engine.')}
 }
 const q=plateFor(a),copied=rubbed(s,q),open=unlocked(s,a)
 const number=(abilities.indexOf(a)+1)+'/'+abilities.length
 const title=local('Tool ','Outil ')+number+' · '+(open?'Statue':copied?local('Lock','Serrure'):local('Engraving','Gravure'))
 if(open)return {kind:'statue',title,goal:a,q,text:local('Approach the statue to take the tool.','Approche de la statue pour obtenir l’outil.')}
 if(copied)return {kind:'lock',title,goal:a,q,text:q.trail}
 return {kind:'plate',title,goal:q,q,text:q.recall}
}
// Optional map destinations are local to a run. The journal stays on the
// story and the night diversion still takes precedence over the detour.
export function guideTo(g,r){
 if(g.god||!g.opts.signal||g.done||g.scene||g.transit||g.closing||g.capture)return false
 if(!r){g.waypoint=null;return true}
 if(!g.unlimited&&g.left<=90||!Number.isInteger(r.region)||!Number.isInteger(r.index))return false
 if(!regions[r.region]||r.index<0||r.index>=roomCount(r.region))return false
 const id=roomId(r.region,r.index),here=roomId(g.region,g.room)
 if(id===here||r.id!==id||!g.state.visited.includes(id)||g.state.camps.includes(id))return false
 const goal={region:r.region,room:r.index}
 if(!distancesTo(g.state,goal).has(here))return false
 g.waypoint={kind:'waypoint',id,goal,title:'Destination',text:t(roomName(r.region,r.index))}
 return true
}
function route(g){
 const s=g.state,r=g.current,here=roomId(g.region,g.room)
 const night=!g.unlimited&&g.left<=90
 // Reuse the field between room, inventory and day/night transitions.
 const key=[here,g.den,night,g.waypoint?.id,s.abilities.join(),s.etchings.join(),s.locks.join(),s.camps.length,s.visited.length,s.timingBeacon,s.won].join('|')
 const prev=cache.get(g)
 if(prev?.key===key&&prev.room===r)return prev
 const job=g.waypoint||task(g),safety=night||job.kind==='rest'
 const plan={key,room:r,job,safety}
 if(safety||job.goal){
  const field=distancesTo(s,safety?null:job.goal)
  plan.steps=field.get(here)
  if(!g.den&&plan.steps>0){
   // Preserve the world's original tie order and recheck the live lock.
   plan.gate=r.exits.find(e=>field.get(e.dest)===plan.steps-1&&!locked(s,r,e))
  }
  if(safety){
   // Travel is instant but doesn't stop the clock or save the game.
   if(!g.den&&night&&s.camps.length&&(!r.shelter||g.left<25))
    plan.shortcut={id:s.camps.at(-1),refuge:true}
  }else{
   let best=plan.steps
   for(const id of s.camps){
    const d=field.get(id)
    if(d<best&&plan.steps-d>=3){
     best=d;plan.shortcut={id,saved:plan.steps-d}
    }
   }
  }
 }
 cache.set(g,plan)
 return plan
}
export function bearing(g){
 if(!g?.current||g.god||!g.opts.signal)return null
 const plan=route(g),{job,gate,safety}=plan,r=g.current
 let target=gate,kind='passage'
 if(g.den){
  const leave=g.leavingDen&&!plan.safety
  target=leave?r.airlock:r.nest
  kind=leave?'leave':'nest'
 }else if(safety){
  if(!plan.steps&&r.shelter){target=r.shelter;kind='cabin'}
 }else if(job.kind==='free')return null
 else if(gate?.dest===roomId(job.goal.region,job.goal.room)&&job.kind==='lock')kind='lock'
 else if(plan.steps===0){
  if(job.kind==='plate'){
   target=pressGate(r,job.q);kind=powered(g,job.q)?'plate':'charge'
  }else if(job.kind==='statue'){target=g.shrine;kind='statue'}
  else if(r.relic){target=r.relic;kind=job.kind}
 }
 return {target,kind,gate,job,safety,steps:plan.steps,shortcut:plan.shortcut}
}
const walk=local({left:'Walk left through the chevrons.',right:'Walk right through the chevrons.',up:'Climb past the top of the pole.',down:'Climb down past the foot of the pole.'},
 {left:'Franchis les chevrons à gauche.',right:'Franchis les chevrons à droite.',up:'Grimpe tout en haut de la perche.',down:'Descends tout en bas de la perche.'})
export function instruction(g,b,touch=false){
 const use=touch?t('Interact'):'E'
 switch(b.kind){
  case 'leave':return local('Crawl back to the hatch to leave.','Rampe vers la trappe pour sortir.')
  case 'nest':return g.justWoke?use+local(' · Sleep until dawn.',' · Dors jusqu’à l’aube.'):local('Stay still at the back to save.','Reste immobile au fond pour sauvegarder.')
  case 'cabin':return use+local(' · Enter the cabin, then rest at the back.',' · Entre dans l’abri et repose-toi au fond.')
  case 'lock':return use+local(' · Inspect the crack. Use the engraving in your pack.',' · Examine la fissure avec la gravure du sac.')
  case 'statue':return b.job.text
  case 'charge':return local({
    leap:'Jump again in midair to light the plate.',
    gill:'Dive deep to light the plate.',
    rush:'Run straight without stopping to light the plate.',
    hook:'Jump near a pole, then hold ↑ to grapple it.'
   },{
    leap:'Saute à nouveau en plein vol pour éclairer la plaque.',
    gill:'Plonge en profondeur pour éclairer la plaque.',
    rush:'Cours tout droit sans t’arrêter pour éclairer la plaque.',
    hook:'Saute près d’une perche et maintiens ↑ pour lancer le grappin.'
   })[b.job.q.previous.id]||b.job.q.recall
  case 'plate':return local('Approach the lit plate to copy its engraving.','Approche de la plaque éclairée pour copier la gravure.')
  case 'beacon':return use+' · '+t('Recover timing beacon')
  case 'wells':return use+' · '+t('Enter Amber Wells')
 }
 if(b.safety)return local('Follow the light to the nearest cabin.','Suis la lumière vers l’abri le plus proche.')
 if(b.gate?.edge)return walk[b.gate.dir]
 return use+local(' · Enter the passage under the lantern.',' · Entre dans le passage sous la lanterne.')
}
export function shortcutHint(b,touch){
 if(!b?.shortcut?.saved)return ''
 const n=b.shortcut.saved
 return (touch?t('World map'):'M')+(french?' · Un abri te fait gagner '+n+' passages.':' · A saved cabin skips '+n+' crossings.')
}
export function mapGuide(g,b,touch){
 if(!b)return null
 const {steps,job,safety,shortcut}=b
 const title=safety?local('Shelter','Abri'):job.title
 const detail=!safety&&(job.kind==='waypoint'||b.kind==='passage'&&steps>1)?job.text:instruction(g,b,touch)
 const count=steps>0?(french?steps+' passage'+(steps>1?'s':''):steps+' crossing'+(steps>1?'s':'')):''
 return {title,detail,count,shortcut}
}

// Only show a lesson when the player is actually in a position to use it.
// Movement remains available throughout. The upper routes and shortcuts
// are optional, and a returning player doesn't have to repeat the lessons.
export function lesson(g,b,touch,age){
 if(!b||g.closing||g.transit||g.capture||g.scene)return ''
 const {p,state:s,current:r}=g
 const use=touch?t('Interact'):'E',jump=touch?t('Jump'):t('Space')
 if(g.den){
  if(g.justWoke&&b.safety)return instruction(g,b,touch)
  if(age>8||g.inNest()&&!g.justWoke)return ''
  const right=b.kind==='leave'?r.flip:!r.flip
  const dir=right?'→':'←'
  return (touch?dir:'↓ + '+dir)+local(' · Crawl to the ',' · Rampe vers ')+(b.kind==='leave'?local('exit.','la sortie.'):local('back, then stop to save.','le fond, puis arrête-toi pour sauvegarder.'))
 }
 if(b.safety){
  if(g.left<45&&b.shortcut)return (touch?t('World map'):'M')+local(' · Return to a saved cabin and sleep.',' · Rejoins un abri sauvegardé et dors.')
  return age<5||b.kind==='cabin'?instruction(g,b,touch):''
 }
 if(b.kind!=='passage')return age<7||b.kind==='charge'?instruction(g,b,touch):''
 if(b.job.kind==='waypoint')return age<4?instruction(g,b,touch):''
 if(s.abilities.length||s.etchings.length)return ''
 // Give a player who paused to look around a second chance to see
 // the controls. A late visit to a different part of the route stays quiet.
 if(age>14&&!(r.id===0&&s.visited.length===1&&age%19<6))return ''
 if(r.id===0){
  if(p.x>740&&p.y<240)return walk.right
  if(p.onPole)return touch?local('Steer right and tap the jump button.','Vise à droite et touche le bouton de saut.'):local('Aim right and jump with Space.','Vise à droite et saute avec Espace.')
  if(p.x<315&&age<9)return touch?local('Move right. Push straight up at the pole.','Va à droite. Pousse vers le haut près de la perche.'):local('Move right. Hold ↑ at the pole to climb.','Va à droite. Maintiens ↑ près de la perche pour grimper.')
  if(p.y>380){
   if(g.near()?.type==='shortcut')return use+local(' · Ride the blue passage up.',' · Emprunte le passage bleu pour monter.')
   if(p.x>580&&p.y>447)return jump+local(' · Jump up the step to the blue passage.',' · Saute sur la marche vers le passage bleu.')
   if(p.x>315)return local('Climb a jade pole or use the blue passage on the right.','Grimpe à une perche verte ou prends le passage bleu à droite.')
  }
  if(age<11||age>14)return local('Follow Fern’s twin flashes to the upper right.','Suis le double signal de Fern en haut à droite.')
 }
 if(r.region===0&&r.index===1){
  if(!s.camps.length&&p.x<225&&age<7)return use+local(' · Sleep in the amber cabin to save.',' · Dors dans l’abri ambré pour sauvegarder.')
  if(p.x>676)return instruction(g,b,touch)
  if(age<6)return jump+local(' · Hold to jump farther.',' · Maintiens pour sauter plus loin.')
 }
 if(r.region===0&&r.index===5&&b.gate?.room===4){
  if(p.y>400&&p.x<405)return touch?local('Push right to crawl under the wall.','Pousse à droite pour ramper sous le mur.'):local('Hold ↓ + → to crawl under the wall.','Maintiens ↓ + → pour ramper sous le mur.')
  if(p.y>230)return local('Climb to the left passage or take the blue shortcut.','Monte vers le passage de gauche ou prends le raccourci bleu.')
  return instruction(g,b,touch)
 }
 if(r.region===0&&r.index===4&&age<6)return local('Climb to the upper left, then cross the chevrons.','Monte en haut à gauche et franchis les chevrons.')
 return ''
}
