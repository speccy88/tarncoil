import {additions,extensions,passages,frontierData,entries} from './frontier-data.js'
import {frontierRoom} from './frontier-rooms.js'
import {locked} from './abilities.js'
import {expandRoom} from './annex.js'
import {connectEdges} from './seams.js'
import {subregion,subregions} from './subregions.js'
import {subRoom} from './subrooms.js'
export const regions = [
 ['Willow Basin','WB','85ffe6','dcf5dc 6fcaca 71aeab 45777b 244657 0e1020 394556 87e5b1'],
 ['Flywheel Mills','FM','a9dfff','ffede4 9caccc 8a92ae 5f6586 383e5c 100e20 4b455b d5f2eb'],
 ['Cinder Viaduct','CV','ffb973','ffedc8 e6976e c1846d 825756 583a48 180f20 553746 f2c578'],
 ['Kite Moorings','KM','e1b8ff','eae9ff 968fcf a49ac9 756d9d 43436a 14132b 51455e ffd590'],
 ['Sluiceworks','SW','97b3ff','a4d8df 486699 536e94 303f6a 1b2748 080c20 303854 89effd'],
 ['Tin Bogs','TB','c4e383','e8efb7 a3b877 9caa6a 646f4d 3d483e 16151a 4e5146 c0cf74'],
 ['Saltwind Bay','SY','6ecbfc','ffefdb 87d6e5 7abdd2 5590ac 33576a 101a2b 385663 f6cc94'],
 ['Bell Abbey','BA','b29be9','9d91ab 4c4875 504868 363456 22203b 090917 323151 ffd67e'],
 ['Cloud Scaffold','CS','eea4c8','ffdcdc ac90a5 b68c9a 7c6379 503c55 150e21 543c53 f7afce'],
 ['Helix Engine','HE','ff797d','ffc8ab b44259 9e3846 712139 481737 180e26 573248 f8955f'],
 ['Saffron Flats','SF','edae8d','ffe2ae d4877d c68470 915b5a 62404b 1a101f 563944 ffbd83'],
 ['Basalt Galleries','BG','f2d078','ffd388 896047 765038 513438 392333 100c18 443040 ffbd4b']
].map(([name,code,c,colors])=>({name,code,color:'#'+c,palette:colors.split(' ').map(x=>'#'+x)}))
regions.push(...additions)
export const roads = [[0,1],[0,4],[0,10],[1,2],[1,5],[1,7],[2,3],[2,8],[3,10],[4,5],[4,11],[5,6],[6,7],[6,11],[7,8],[8,9],[10,11]]
import willow from './willow.js'
import lowlands from './lowlands.js'
import highlands from './highlands.js'
import caverns from './caverns.js'

import vaults from './vaults.js'
import marshes from './marshes.js'
import summits from './summits.js'
export const roomTotal=416
export const shelterTotal=72
export const pearlTotal=72
export const ROOM_COUNT=16
export const denRooms=[1,6,11]
const areas=regions.map((_,r)=>subregions.filter(s=>s.region===r))
export const roomCount=r=>ROOM_COUNT+areas[r].length*8
export const denIndices=r=>[...denRooms,...areas[r].map(s=>s.start+1)]
const secret=i=>i===14||i===15||i>=16&&i%8===7
// Keep the original 48 room and pearl identifiers intact for returning players.
export const roomId=(region,index)=>region>=12?336+(region-12)*16+index:index>=16?subregion(region,index).firstId+index%8:index<4?4*region+index:48+region*12+index-4
// Each district has a surface cell keyed by region. Hidden chambers
// (including the extension rooms) use their permanent room IDs instead.
const cellIds=new Set(regions.flatMap((_,r)=>[r,...Array.from({length:roomCount(r)},(_,i)=>i).filter(secret).map(i=>roomId(r,i))]))
export const isCell=id=>cellIds.has(id)
const plans={...willow,...lowlands,...highlands,...caverns}
for(const [code,rooms] of Object.entries({...vaults,...marshes,...summits}))plans[code].push(...rooms)
const point=p=>p?{x:p[0],y:p[1],dir:p[2]}:null
const material=(a,solid)=>a.map(([x,y,w,h=12])=>({x,y,w,h,solid}))
export const roomName=(region,index)=>region>=12?regions[region].names[index]:plans[regions[region].code][index].name

// Regional approach directions adapted from the interactive atlas. The
// coordinates and connections here describe our own rooms, in zero-based order.
const networks=[
 // WB
 {xy:[[2,2],[3,2],[2,4],[3,0],[1,1],[2,1],[0,1],[3,3],[4,1],[1,3],[4,2],[4,4],[1,2],[3,1],[1,0],[5,2]],
  links:[[0,1],[0,12],[1,5],[1,7],[2,9],[2,11],[3,5],[3,8],[4,5],[4,6],[4,14],[5,13],[6,12],[7,9],[7,11],[8,10],[8,13],[9,12],[10,11],[10,15]]},
 // FM
 {xy:[[0,2],[1,1],[2,2],[2,0],[1,0],[2,1],[3,1],[1,3],[4,2],[2,3],[3,2],[3,4],[5,2],[1,2],[0,3],[4,1]],
  links:[[0,1],[0,13],[1,4],[2,5],[2,7],[2,9],[2,10],[2,13],[3,4],[3,5],[4,5],[6,8],[6,12],[6,15],[7,9],[7,14],[8,10],[8,12],[9,11],[10,11]]},
 // CV
 {xy:[[2,4],[2,1],[2,3],[4,1],[0,1],[2,2],[1,2],[3,2],[1,1],[3,1],[3,3],[4,3],[1,3],[2,0],[4,2],[0,4]],
  links:[[0,10],[0,12],[1,5],[1,8],[1,13],[2,5],[2,10],[3,7],[3,9],[4,6],[4,8],[5,6],[5,8],[6,12],[7,9],[7,11],[9,13],[10,11],[11,14],[12,15]]},
 // KM
 {xy:[[2,2],[4,1],[1,4],[5,1],[1,2],[3,2],[1,3],[2,1],[3,1],[2,3],[0,2],[0,3],[3,3],[4,3],[3,0],[0,4]],
  links:[[0,4],[0,7],[0,9],[1,3],[1,8],[2,6],[2,11],[3,5],[4,6],[4,10],[5,9],[5,12],[5,13],[6,10],[7,8],[7,14],[9,12],[10,11],[11,15],[12,13]]},
 // SW
 {xy:[[0,1],[2,2],[1,3],[5,3],[1,1],[1,2],[0,3],[2,3],[3,3],[2,4],[3,2],[4,3],[0,4],[2,1],[1,0],[4,4]],
  links:[[0,4],[0,5],[1,7],[1,13],[2,5],[2,6],[2,9],[2,12],[3,11],[3,15],[4,5],[4,14],[5,6],[6,12],[7,9],[8,9],[8,10],[8,11],[10,11],[10,13]]},
 // TB
 {xy:[[4,2],[1,2],[0,1],[0,4],[2,1],[2,2],[3,2],[3,1],[1,1],[1,3],[2,3],[3,4],[5,1],[4,1],[2,0],[4,4]],
  links:[[0,6],[0,12],[1,2],[1,5],[1,9],[2,8],[3,9],[3,11],[4,5],[4,7],[4,8],[5,6],[5,10],[6,7],[7,13],[8,14],[9,10],[10,11],[11,15],[12,13]]},
 // SY
 {xy:[[0,2],[3,2],[1,3],[2,0],[1,2],[2,2],[4,3],[1,1],[0,4],[3,3],[4,2],[5,2],[2,3],[3,1],[0,1],[5,3]],
  links:[[0,2],[0,4],[1,5],[1,10],[2,4],[2,8],[3,7],[3,13],[4,5],[5,7],[5,12],[6,9],[6,10],[6,15],[7,14],[8,12],[9,11],[9,12],[10,11],[11,13]]},
 // BA
 {xy:[[0,1],[2,1],[1,1],[5,3],[0,0],[2,2],[3,2],[0,2],[3,1],[4,2],[1,2],[1,3],[4,3],[2,3],[0,3],[4,1]],
  links:[[0,4],[0,7],[1,2],[1,5],[1,8],[2,4],[2,10],[3,6],[3,12],[5,10],[5,11],[5,13],[6,9],[6,12],[7,11],[7,14],[8,9],[8,15],[10,11],[12,13]]},
 // CS
 {xy:[[0,2],[4,1],[3,2],[5,3],[0,1],[1,2],[1,0],[1,1],[4,2],[5,2],[2,0],[2,2],[5,4],[4,3],[0,0],[4,4]],
  links:[[0,4],[0,5],[1,2],[1,9],[2,8],[2,11],[2,13],[3,9],[3,12],[4,5],[4,7],[5,7],[5,11],[6,7],[6,10],[6,14],[8,9],[8,12],[10,11],[13,15]]},
 // HE
 {xy:[[1,0],[2,4],[2,2],[3,0],[1,1],[2,1],[3,1],[1,2],[3,2],[4,2],[2,3],[4,3],[3,3],[1,3],[0,2],[5,2]],
  links:[[0,4],[0,5],[1,10],[1,13],[2,5],[2,8],[2,10],[3,6],[4,5],[4,7],[5,6],[6,8],[7,13],[7,14],[8,9],[9,11],[9,12],[10,12],[11,12],[11,15]]},
 // SF
 {xy:[[3,2],[1,2],[2,3],[0,2],[1,1],[2,2],[4,0],[3,1],[4,2],[1,3],[2,1],[4,3],[5,4],[3,3],[2,0],[0,4]],
  links:[[0,5],[0,7],[1,3],[1,5],[1,9],[2,5],[2,9],[2,13],[3,4],[4,5],[4,10],[6,7],[6,8],[7,10],[8,11],[8,12],[9,15],[10,14],[11,12],[11,13]]},
 // BG
 {xy:[[0,1],[3,1],[2,3],[2,4],[2,1],[1,1],[0,2],[1,2],[4,1],[2,2],[3,2],[5,1],[1,3],[3,3],[0,4],[4,2]],
  links:[[0,5],[0,6],[1,4],[1,8],[2,3],[2,9],[2,10],[2,12],[2,13],[4,5],[5,7],[5,9],[6,7],[6,12],[7,9],[8,10],[8,11],[10,11],[12,14],[13,15]]},

]
// Reroute the original gate approaches through the expanded chambers.
// The UP/DOWN turning points follow the silhouettes in the user's atlas.
function spliceRoute(r,a,b,first,last){
 const links=networks[r].links
 const n=links.findIndex(([x,y])=>x===a&&y===b||x===b&&y===a)
 if(n<0)throw Error('Unknown route '+r+'/'+a+'-'+b)
 links.splice(n,1,[a,first],[last,b])
}
for(const s of subregions){
 const net=networks[s.region]
 for(const [n,xy] of s.xy.entries())net.xy[s.start+n]=xy
 for(const [x,y] of s.links)net.links.push([s.start+x,s.start+y])
}
// KM radio tower, eastern SY enclosure and the lower BG filter galleries.
spliceRoute(3,7,14,16,22)
networks[3].xy[14]=[3,-6]
spliceRoute(6,6,15,16,22)
networks[6].xy[15]=[11,2]
spliceRoute(11,2,3,16,30)
networks[11].links.push([22,24])
networks[11].xy[3]=[4,11]
plans.BG[3]={...plans.BG[3],name:'Ochre Strand',relic:null}
// The cloister runs east. Hoist Spine rises into a westbound traverse,
// with an upward gate midway and a second gate beyond the summit.
networks[7].links.push([3,16])
networks[8].links.push([12,18],[22,24],[27,2],[30,32],[32,0],[38,10])
// Two alternate climbs. The lab lattice rejoins the axial bus above.
spliceRoute(9,1,13,24,30)
spliceRoute(9,12,11,16,22)
spliceRoute(9,8,9,32,38)
spliceRoute(9,6,3,40,46)
networks[9].links.push([22,33],[30,40],[38,44],[0,41])
networks.push(...extensions)
export const roomCoord=(region,index)=>networks[region].xy[index]
// Each pair of gates connects specific rooms. The high and low entrances
// to Helix Engine let you return by a different path through the Cloud Scaffold.
const gates=[
 [0,6,10,12], // WB – SF
 [0,3,1,0], // WB – FM
 [0,2,4,0], // WB – SW
 [1,5,2,2], // FM – CV
 [1,12,7,4], // FM – BA
 [1,11,5,2], // FM – TB
 [2,4,3,8], // CV – KM
 [2,3,8,32], // CV – CS
 [3,2,10,6], // KM – SF
 [4,7,5,3], // SW – TB
 [4,12,11,4], // SW – BG
 [5,12,6,0], // TB – SY
 [6,8,11,11], // SY – BG
 [6,3,7,9], // SY – BA
 [7,22,8,16], // BA – CS
 [8,38,9,42], // CS – HE
 [8,27,9,1], // CS – HE
 [10,3,11,0], // SF – BG
]
const topology=regions.map((_,r)=>Array.from({length:roomCount(r)},()=>[]))
function join(a,x,b,y){
 const left={to:b,room:y},right={to:a,room:x}
 left.other=right;right.other=left
 topology[a][x].push(left);topology[b][y].push(right)
}
networks.forEach(({links},r)=>links.forEach(([x,y])=>join(r,x,r,y)))
for(const g of gates)join(...g)
for(const s of subregions){
 const group=plans[regions[s.region].code]
 for(let i=0;i<s.count;i++)group[s.start+i]=subRoom(s,i,topology[s.region][s.start+i].length)
}

// Secondary mouths added to the original room drawings.
const loops=[
 [[1,893,214],[3,874,305]], [[0,338,195],[2,785,477]],
 [[1,329,226],[3,131,114]], [[0,115,168],[2,899,228]],
 [[0,173,174],[2,133,472]], [[1,591,139],[3,324,264]],
 [[0,787,306],[3,631,128]], [[1,299,220],[3,590,192]],
 [[0,421,232],[2,815,271]], [[0,477,379],[2,491,468]],
 [[1,322,100],[3,580,213]], [[0,700,292],[2,773,322]]
]

const regionXY=[[1,2],[1,1],[1,0],[0,0],[1,3],[2,2],[3,2],[2,1],[2,0],[3,0],[0,2],[0,3]]
// Pair the closest compass directions with the physical mouths. An internal
// floor duct is better for an off-axis turn than the far side of the room.
function bind(region,index){
 const data=plans[regions[region].code][index]
 const ends=data.exits.map(point)
 for(const [i,x,y] of loops[region])if(index===i)ends.push({x,y,dir:'down'})
 if(region===8&&index===2)ends.push({x:592,y:251,dir:'up'})
 if(region===9&&index===1)ends.push({x:480,y:109,dir:'up'})
 const links=topology[region][index]
 if(links.length!==ends.length)throw Error('Unpaired pipes at '+data.name)
 const costs=links.map(e=>{
  const local=e.to===region
  const [ax,ay]=local?roomCoord(region,index):regionXY[region]
  const [bx,by]=local?roomCoord(e.to,e.room):regionXY[e.to]
  const length=Math.hypot(bx-ax,by-ay)||1
  return ends.map(p=>{
   const dx=(p.dir==='right')-(p.dir==='left')+(p.x-480)/390
   const dy=(p.dir==='down')-(p.dir==='up')+(p.y-270)/220
   return ((bx-ax)*dx+(by-ay)*dy)/length
  })
 })
 let best=-Infinity,match
 function tryOrder(order,weight){
  if(order.length===ends.length){
   if(weight>best){match=order;best=weight}
   return
  }
  for(let i=0;i<ends.length;i++)if(!order.includes(i))tryOrder([...order,i],weight+costs[order.length][i])
 }
 tryOrder([],0)
 links.forEach((e,i)=>{e.slot=match[i];e.pos=ends[e.slot]})
 links.sort((a,b)=>a.slot-b.slot)
}
for(const [region,rooms] of topology.entries())if(region<12)for(const index of rooms.keys())bind(region,index)
// Append gateways only after old slots are bound. Existing exits and pole
// pairs retain their positions and slot numbers on resumed runs.
for(const [j,row] of frontierData.entries()){
 const r=row[6],i=8,links=topology[r][i]
 join(r,i,12+j,0)
 const [x,y]=entries[j]
 Object.assign(links.at(-1),{pos:{x,y,dir:'down'},slot:links.length-1})
 roads.push([r,12+j])
}
for(const [a,x,b,y] of passages){join(a,x,b,y);roads.push([a,b])}
for(let r=12;r<regions.length;r++)for(const [index,links] of topology[r].entries()){
 for(const [slot,e] of links.entries()){
  e.slot=slot;e.side='pipe'
  if(e.to!==r||secret(index)||secret(e.room))continue
  const [x,y]=roomCoord(r,index),[u,v]=roomCoord(r,e.room)
  e.side=u<x?'left':u>x?'right':v<y?'up':'down'
 }
}

// A breadth-first search from each goal yields a stable hint even in a
// cycle. The map itself only traces routes through discovered rooms.
function directions(goal){
 const finish=goal===11?30:3, toward=new Map(),q=[[goal,finish]]
 toward.set(roomId(goal,finish),null)
 for(const [r,i] of q)for(const e of topology[r][i]){
  if(secret(i))continue // A marked route must never require an undiscovered door.
  const key=roomId(e.to,e.room)
  if(toward.has(key))continue
  toward.set(key,e.other.slot);q.push([e.to,e.room])
 }
 return toward
}
const hints=[directions(9),directions(11)]
export function routeExit(r,timingBeacon){
 const slot=hints[+!!timingBeacon].get(r.id)
 return r.exits.find(e=>e.slot===slot)
}
// Walk the graph backwards once, so every known shelter can be compared
// with the player's current location. Locks are directional. Test the edge
// in the *forward* direction, not the exit we used to discover its source.
// A rubbed plate may point to its own seam, never another hidden branch.
export function distancesTo(state,goal){
 const queue=goal?[[goal.region,goal.room]]:regions.flatMap((_,r)=>denIndices(r).map(i=>[r,i]))
 const distances=new Map(queue.map(([r,i])=>[roomId(r,i),0]))
 for(const [r,i] of queue){
  const dest=roomId(r,i),d=distances.get(dest)
  if(secret(i)&&d>0&&!state.visited.includes(dest))continue
  for(const e of topology[r][i]){
   const id=roomId(e.to,e.room)
   if(distances.has(id)||locked(state,{region:e.to,index:e.room},{to:r,room:i,dest}))continue
   distances.set(id,d+1)
   queue.push([e.to,e.room])
  }
 }
 return distances
}
// Search the actual graph, omitting undiscovered hidden doors and sealed
// passages. The first step follows the order of the physical exits.
export function pathTo(r,state,goal){
 const key=roomId(goal.region,goal.room)
 const q=[[r.region,r.index,null]],seen=new Set([r.id])
 for(const [a,b,first] of q){
  const from=roomId(a,b)
  if(from===key)return first
  for(const e of topology[a][b]){
   const dest=roomId(e.to,e.room)
   if(seen.has(dest)||dest!==key&&secret(e.room)&&!state.visited.includes(dest))continue
   if(locked(state,{region:a,index:b},{...e,dest}))continue
   seen.add(dest)
   q.push([e.to,e.room,first??r.exits.find(p=>p.slot===e.slot)])
  }
 }
 return null
}
const siphons={
  '4/0':[[277,490],[277,518],[781,518],[781,490]],
  '4/2':[[277,472],[277,507],[698,507],[698,472]],
  '4/12':[[372,490],[372,515],[860,515],[860,490]],
  '6/3':[[135,493],[135,515],[795,515],[795,337]],
  '6/9':[[331,490],[331,511],[763,511],[763,490]]
}
export function makeRoom(region,index) {
 const id=roomId(region,index),def=regions[region]
 if(region>=12)return frontierRoom(region,index,topology[region][index].map(e=>({
  slot:e.slot,to:e.to,room:e.room,returnSlot:e.other.slot,
  hidden:secret(e.room),dest:roomId(e.to,e.room),side:e.side
 })),def)
 const data=plans[def.code][index]
 const platforms=[...material(data.solid,true),...material(data.ledges||[],false)]
 const poles=(data.poles||[]).map(([x,top,bottom])=>({x,top,bottom}))

 const exits=topology[region][index].map(e=>({...e.pos,slot:e.slot,to:e.to,room:e.room,
  returnSlot:e.other.slot,hidden:secret(e.room),dest:roomId(e.to,e.room)}))
 const pipes=(data.pipes||[]).map(points=>({path:points.map(point)}))
 const siphon=siphons[region+'/'+index]
 if(siphon)pipes.push({siphon:true,path:siphon.map(([x,y])=>({x,y,dir:'down'}))})
 const shelter=point(data.shelter), relic=point(data.relic), pearl=point(data.pearl)
 const berries=data.fruits.map(point)
 for(const b of berries){
  const ceiling=platforms.filter(q=>q.x<=b.x&&q.x+q.w>=b.x&&q.y+q.h<b.y-27)
  const anchor=Math.max(0,...ceiling.map(q=>q.y+q.h))
  if(anchor&&b.y-anchor<195)b.stem=anchor
 }
 const water=data.water??600
 const area=subregion(region,index)
 const risk=id<2||region===9||index>=14?0:shelter||region===0?1:
  ([3,8,11].includes(region)||[3,8,12].includes(index))?3:2
 return expandRoom(connectEdges({region,index,id,name:data.name,subregion:area,palette:area?.palette??def.palette,tint:area?.color??def.color,platforms,poles,exits,pipes,
   shelter,relic,pearl,hidden:secret(index),pearlId:secret(index)?id:region,berries,water,risk,danger:risk}))
}

// The dry airlock and the sealed chamber have their own collision geometry.
// Mirror the entrance to face the service duct on the way in.
export function makeDen(region,index=1) {
 const area=subregion(region,index),n=area?0:denRooms.indexOf(index)
 const def=regions[region],flip=[1,3,4,6,9,11].includes(region)!==(n===1)
 const floor=342, throat=[94,68,108][(region+n)%3], h=[132,150,168][(region+n)%3]
 const platforms=material([[0,floor,960,540-floor],[0,0,237,floor],[237,0,109,floor-69],
    [346,0,throat,floor-24],[346+throat,0,365-throat,floor-h],[711,0,249,floor]],true)
 const mirror=x=>flip?960-x:x
 if(flip)for(const a of platforms)a.x=960-a.x-a.w
 const airlock={x:mirror(275),y:floor,dir:flip?'right':'left'}
 return {region,index,id:area?.denId??(region>=12?464+(region-12)*3+n:288+region*3+n),subregion:area,den:true,name:'Shelter',palette:area?.palette??def.palette,tint:area?.color??def.color,flip,throat,h,
   airlock,nest:{x:mirror(590),y:floor},platforms,poles:[],exits:[],pipes:[],berries:[],water:600,risk:0,danger:0}
}
