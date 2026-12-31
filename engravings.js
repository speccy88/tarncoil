import {abilities,nextAbility,chamber} from './abilities.js'
import {french} from './locale.js'

const local=(en,fr)=>french?fr:en
// The press on each older path is visible before it can be used. Its four
// corners are read in the order engraved on a different, distant lock.
export const plates=[
 [0,6,10,12,'3021','013','Find the first plate in Overflow Culvert, on the way to Saffron Flats.','Cherche la première plaque dans le Conduit de trop-plein, vers la Plaine du safran.',
  'Follow the rails to Magnetic Lift. Inspect the cracked passage.','Suis les rails jusqu’à l’Élévateur magnétique et examine la fissure.'],
 [10,12,10,8,'1302','320','Double jump in Trellis Field, then approach the upper plate.','Fais un double saut dans le Champ de treillis, puis approche de la plaque du haut.',
  'Cross the Sluiceworks to Glass Coast. Search Split Keel.','Traverse le Parc des écluses vers la Côte de verre. Fouille la Quille brisée.'],
 [4,8,13,0,'1023','0213','Dive deep in Penstock, then approach the plate on the right.','Plonge au fond de la Conduite forcée, puis rejoins la plaque à droite.',
  'Cross the bogs to Saltwind Bay. Look inside Witness Chamber.','Traverse les tourbières vers la Baie saline. Fouille la Chambre du témoin.'],
 [0,0,0,12,'2310','3120','Run without turning in Reed Nursery, then return to the plate on the left.','Cours tout droit dans la Pépinière de roseaux, puis rejoins la plaque à gauche.',
  'Cross the viaduct to Hollow Foundry. Search Cooling Shaft.','Après le viaduc, explore le Puits de trempe de la Fonderie creuse.'],
 [5,12,6,0,'2031','12031','In Tar Pits, jump and hold Up to grapple a pole.','Aux Fosses à goudron, saute et maintiens Haut pour accrocher une perche.',
  'Climb from Kite Moorings to Aurora Spires. Search Sky Deck.','Monte vers les Flèches boréales et fouille la Terrasse du dôme.'],
 [2,8,15,0,'3210','20312','Your Prism lights the plate on Exhaust Bridge. Approach it.','Ton prisme éclaire la plaque du Pont des évacuateurs. Approche-toi.',
  'Beyond Bell Abbey, find the crack on Cocoon Pier in Mirror Marsh.','Après l’abbaye, cherche la fissure sur le Ponton des cocons du Marais des reflets.']
].map(([region,room,to,end,corners,order,en,fr,h,i],k)=>({
 region,room,to,end,corners,order,recall:local(en,fr),trail:local(h,i),tool:abilities[k],previous:abilities[k-1]
}))
export const plateFor=a=>plates[abilities.indexOf(a)]
export const plateHere=r=>!r?.den&&plates.find(q=>q.region===r?.region&&q.room===r.index)
export const pressGate=(r,q)=>r.exits.find(e=>e.to===q.to&&e.room===q.end)
export const rubbed=(s,q)=>s.etchings?.includes(q.tool.id)
export const unlocked=(s,a)=>s.locks?.includes(a.id)||s.abilities?.includes(a.id)
export function clue(s){
 const q=plateFor(nextAbility(s))
 return q?(rubbed(s,q)?q.trail:q.recall):''
}
// A plate responds to the actual move in its room, not merely to a
// species with similar abilities. The charge lasts for this room visit.
export function powered(g,q){
 // Older saves can already own a relic without its rubbing. The press
 // stays readable on the return trip, even when it has no prior tool.
 return g.god||rubbed(g.state,q)||unlocked(g.state,q.tool)||q.tool===nextAbility(g.state)&&
   (!q.previous||q.previous.id==='light'||g.charge===q.tool.id)
}
function activate(g,q){
 const p=g.p
 switch(q.previous?.id){
  case 'leap':return p.leapFlash>0
  case 'gill':return p.swimming&&p.y>g.current.water+78
  case 'rush':return p.rushTime>.55
  case 'hook':return !!p.hook
 }
 return false
}
export function copyPlate(g){
 if(g.god||g.den)return
 const q=plateHere(g.current),s=g.state
 if(!q||rubbed(s,q)||q.tool!==nextAbility(s))return
 const e=pressGate(g.current,q)
 const near=e&&Math.hypot(g.p.x-e.x,g.p.y-e.y)<=76
 if(!powered(g,q)){
  if(!activate(g,q)){
   if(near&&g.lastPlateHint!==q){g.lastPlateHint=q;g.say(q.recall,4)}
   return
  }
  g.charge=q.tool.id
  if(!near){
   g.say(local('The engraving is lit. Approach the plate.','La gravure est éclairée. Approche de la plaque.'),4)
   g.emit('sound','confirm')
   g.spray(g.p.x,g.p.y-15,q.tool.color,9,58)
  }
 }
 if(!near)return
 s.etchings.push(q.tool.id)
 g.emit('etchings',s)
 g.emit('sound','confirm')
 g.spray(e.x,e.y-48,q.tool.color,14,72)
 g.say(local('Engraving copied to field pack.','Gravure ajoutée au sac.'),3.8)
}
export function puzzleAt(g,e){
 if(g.god||g.den)return null
 const a=chamber(g.current,e)
 return a&&!unlocked(g.state,a)?plateFor(a):null
}
export function matches(q,answer){
 return answer.length===q.order.length&&[...q.order].every((corner,i)=>q.corners[corner]===answer[i])
}
export function solve(g,e,answer){
 const q=puzzleAt(g,e)
 if(!q||!g.current.exits.includes(e)||nextAbility(g.state)!==q.tool||
     !rubbed(g.state,q)||!matches(q,answer))return false
 g.state.locks.push(q.tool.id)
 g.emit('locks',g.state)
 g.emit('sound','shelter')
 g.spray(e.x,e.y-12,q.tool.color,28,104)
 g.startPipe({type:'gate',gate:e})
 return true
}
export const inspect=local('Inspect engraving','Examiner la gravure')
export const symbols=[
 'M0 -8 Q10 3 4 6 Q0 9 -4 6 Q-10 3 0 -8Z',
 'M-7 7 L4 -4 M-5 4 Q-10 -5 7 -7 Q7 9 -5 4Z',
 'M0 -8 V8 M-8 0 H8 M-5 -5 L5 5 M-5 5 L5 -5',
 'M-7 6 V-2 L0 -8 L7 -2 V6 L0 0 Z'
]
export const symbolName=local(['Drop','Leaf','Sun','Peak'],['Goutte','Feuille','Soleil','Sommet'])
