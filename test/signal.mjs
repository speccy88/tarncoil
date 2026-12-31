import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign,fresh,restore} from '../dist/campaign.js'
import {bearing,lesson,task,mapGuide,instruction,guideTo} from '../dist/signal.js'
import {stationInfo} from '../dist/journey.js'
import {project} from '../dist/lantern.js'
import {abilities,locked} from '../dist/abilities.js'
import {plates,powered,pressGate} from '../dist/engravings.js'
import {regions,roomId,roomCount,makeRoom,denIndices,distancesTo,pathTo} from '../dist/world.js'
import {buildAtlas} from '../dist/atlas.js'

const ids=abilities.map(a=>a.id)
const rooms=new Map(regions.flatMap((_,r)=>Array.from({length:roomCount(r)},(_,i)=>[roomId(r,i),makeRoom(r,i)])))
function game(s={},opts={}){
 const g=new Campaign({cycleSeconds:600,hints:true,signal:true,...opts},{...fresh(),...s},()=>{})
 g.begin()
 return g
}
function update(g,k={},n=1){while(n--)g.advance(1/120,k)}
function reached(s){
 const set=new Set([0])
 for(const id of set){
  const r=rooms.get(id)
  for(const e of r.exits)if(!locked(s,r,e))set.add(e.dest)
 }
 return set
}

test('Every available room has a legal and strictly shorter next step for each mission and at night',()=>{
 for(let i=0;i<=ids.length;i++){
  const s={...fresh(),abilities:ids.slice(0,i)}
  const goals=i<ids.length?[plates[i],abilities[i]]:[{region:9,room:3},{region:11,room:30}]
  const starts=reached(s)
  if(i===ids.length)assert.equal(starts.size,416)
  for(const goal of [...goals,null]){
   const field=distancesTo(s,goal)
   for(const start of starts){
    const r=rooms.get(start),d=field.get(start)
    if(!d){
     assert.equal(d,0,'Unreachable from '+r.name)
     assert(goal?r.id===roomId(goal.region,goal.room):!!r.shelter)
     continue
    }
    const e=r.exits.find(e=>field.get(e.dest)===d-1&&!locked(s,r,e))
    assert(e,r.name+' has no legal step')
    assert(!e.hidden||goal&&e.dest===roomId(goal.region,goal.room))
    if(goal)assert.equal(e.slot,pathTo(r,s,goal).slot,r.name)
   }
  }
 }
})

test('A guide shows the correct seam after a rubbing and no other undiscovered vault',()=>{
 for(const [i,a] of abilities.entries()){
  const q=plates[i],s={abilities:ids.slice(0,i),locks:ids.slice(0,i),etchings:ids.slice(0,i)}
  const g=game(s)
  const r=rooms.get(roomId(a.region,a.room)),entry=r.exits[0]
  g.enter(entry.to,entry.room,entry.returnSlot)
  assert.equal(task(g).kind,'plate')
  assert.notEqual(bearing(g).target?.dest,r.id)
  g.state.etchings.push(a.id)
  const b=bearing(g)
  assert.equal(b.kind,'lock')
  assert.equal(b.target.dest,r.id)
  const view={...g.mapState(),guide:mapGuide(g,b,false),gold:b.gate.slot}
  const atlas=buildAtlas(view)
  assert(!atlas.rooms.has(r.id))
  assert(atlas.rooms.get(g.current.id).gates.some(e=>e.gold&&e.dest===r.id))
  assert(!g.state.visited.includes(r.id))
  assert(!g.state.locks.includes(a.id))
  g.state.locks.push(a.id);g.enter(a.region,a.room,0)
  assert.equal(bearing(g).target,g.shrine)
  assert.equal(task(g).kind,'statue')
  assert(!g.state.abilities.includes(a.id))
  assert.equal(q.tool,a)
 }
})

test('Automatic copy, actual charge and tool acquisition change the bearing in the same room',()=>{
 const g=game()
 assert.equal(bearing(g).steps,4)
 assert.match(lesson(g,bearing(g),false,0),/↑/)
 assert.doesNotMatch(lesson(g,bearing(g),true,0),/↑/)
 update(g);assert.equal(g.actionHint,'Talk to Latch')
 const q=plates[0]
 g.enter(q.region,q.room,'wake')
 if(!g.state.etchings.length){
  const target=bearing(g)
  assert.equal(target.kind,'plate')
  assert.equal(target.target,pressGate(g.current,q))
  g.place(target.target);update(g)
 }
 assert.equal(bearing(g).job.kind,'lock')
 g.state.locks.push('leap')
 g.enter(14,15,0)
 g.place(g.shrine);update(g)
 assert.equal(bearing(g).job.goal,plates[1])
 g.enter(10,12,'wake')
 assert.equal(bearing(g).kind,'charge')
 g.place({x:100,y:400});g.p.leapFlash=.2;update(g)
 assert.equal(bearing(g).kind,'plate')
 g.place(bearing(g).target);update(g)
 assert.equal(bearing(g).job.kind,'lock')
})

test('Dusk diverts to a cabin. Travel is optional, preserves the clock and cannot save or unlock a room',()=>{
 const g=game({abilities:ids.slice(0,3),camps:[1],shelters:[0],locks:ids.slice(0,3),etchings:ids.slice(0,3)})
 g.enter(6,15,0)
 const before=structuredClone(g.state),b=bearing(g)
 assert.equal(b.steps,26)
 assert.deepEqual(b.shortcut,{id:1,saved:25})
 assert.deepEqual(before,g.state)
 assert.equal(g.travel(0,6),false)
 g.left=80
 const night=bearing(g)
 assert(night.safety&&night.steps<b.steps)
 assert(night.shortcut.refuge)
 const gate=night.gate
 assert(gate)
 g.transit={};assert(!g.travel(0,1));g.transit=null
 assert(g.travel(0,1))
 assert(g.den&&g.justWoke)
 assert.equal(g.left,80)
 assert.equal(g.state.region,before.region)
 assert.equal(g.state.room,before.room)
 assert.deepEqual(g.state.abilities,before.abilities)
 assert.equal(bearing(g).kind,'nest')
 assert.match(instruction(g,bearing(g)),/Sleep/)
 g.interact()
 for(let frame=0;frame<300&&g.state.cycle===1;frame++)update(g)
 assert.equal(g.left,g.maxTime)
 assert.equal(g.state.cycle,2)
 assert.equal(bearing(g).kind,'leave')
})

test('All 72 cabin orientations guide inward before rest and outward until the exit after rest',()=>{
 const g=game()
 let count=0
 for(const r of regions.keys())for(const i of denIndices(r)){
  g.openDen(r,false,i)
  assert.equal(bearing(g).target,g.current.nest)
  const dir=g.current.flip?'←':'→'
  assert(lesson(g,bearing(g),false,1).includes(dir))
  g.openDen(r,true,i)
  assert.equal(bearing(g).target,g.current.airlock)
  g.place(g.current.airlock);update(g,{},5)
  assert(!g.justWoke)
  assert.equal(bearing(g).target,g.current.airlock)
  assert(!lesson(g,bearing(g),true,1).includes(dir))
  count++
 }
 assert.equal(count,72)
})

test('Preview, exploration and hidden guidance do not expose a route or change the campaign',()=>{
 const g=game()
 g.applyOptions({signal:false});assert.equal(bearing(g),null)
 assert.equal(bearing(game({}, {god:true})),null)
 const done=game({abilities:ids,timingBeacon:true,won:true})
 assert.equal(bearing(done),null)
 done.left=40;assert(bearing(done).safety)
 const late=game({abilities:ids})
 assert.equal(task(late).kind,'rest')
 late.state.shelters.push(0);late.state.camps.push(1)
 assert.equal(bearing(late).job.kind,'beacon')
 late.state.timingBeacon=true
 assert.equal(bearing(late).job.kind,'wells')
})

test('A partial legacy save keeps valid discoveries and never renders an unpowered first press without a key',()=>{
 const s=restore({region:99,room:-3,camps:[1,1,3,650],visited:null,seen:{},abilities:['leap'],journal:{links:[1,6],notes:[1,1,-1,55]}})
 assert.deepEqual([s.region,s.room],[0,1])
 assert.deepEqual(s.camps,[1])
 assert.deepEqual(s.journal,{links:{0:1},notes:[1]})
 const g=game(s)
 assert(g.den)
 g.enter(0,6,'wake')
 assert(powered(g,plates[0]))
 assert.deepEqual(g.state.abilities,['leap'])
 assert.deepEqual(g.state.etchings,[])
})

test('The lantern remains on screen through portrait pans, high shafts and landscape controls',()=>{
 for(const [width,height,pan,portrait] of [[960,540,0,false],[320,242,95,true],[390,447,400,true],[667,375,0,false]]){
  for(const target of [{x:1426,y:530},{x:220,y:-453},{x:0,y:10},{x:220,y:250}]){
   const p=project({target},{x:285,y:-115},{width,height,pan,portrait,touch:true})
   assert(p.x>=16&&p.x<=width-16&&p.y>=16&&p.y<=height-16&&Number.isFinite(p.angle))
  }
 }
})


test('A temporary map destination can be cancelled, pauses for night and yields to the quest on arrival',()=>{
 const g=game({room:1,camps:[1],shelters:[0],visited:[0,1]})
 const checkpoint=structuredClone(g.state),goal=g.objective()
 assert(g.den)
 for(const invalid of [g.current,rooms.get(1),rooms.get(2),{id:0,region:0,index:92},{id:0,region:-1,index:4}]){
  assert(!guideTo(g,invalid))
 }
 assert(guideTo(g,rooms.get(0)))
 assert.equal(g.mapState().waypoint,0)
 assert.equal(g.mapState().guide.detail,'Reed Nursery')
 assert.equal(bearing(g).kind,'leave')
 assert.equal(g.objective(),goal)
 assert(guideTo(g,null))
 assert.equal(bearing(g).job.kind,'plate')
 assert(guideTo(g,rooms.get(0)))
 g.left=80
 assert.equal(g.mapState().canGuide,false)
 assert.equal(bearing(g).kind,'nest')
 assert(bearing(g).safety)
 g.left=450
 assert.equal(bearing(g).kind,'leave')
 assert.deepEqual(g.state,checkpoint)
 g.enter(0,1,'shelter')
 assert.equal(bearing(g).gate.dest,0)
 g.enter(0,0,'wake')
 assert.equal(g.waypoint,null)
 assert.equal(bearing(g).job.kind,'plate')
 assert.equal(g.objective(),goal)
 assert(guideTo(g,null))
})

test('Free exploration supports returning to a visited room without allowing preview travel',()=>{
 const s={won:true,timingBeacon:true,abilities:ids,visited:[0,1,2],camps:[1]}
 const g=game(s)
 assert.equal(bearing(g),null)
 assert(!guideTo(g,rooms.get(1)))
 assert(guideTo(g,rooms.get(2)))
 assert(bearing(g).steps>0)
 g.applyOptions({signal:false})
 assert(!g.waypoint)
 assert(!guideTo(g,rooms.get(2)))
 assert(!guideTo(game(s,{god:true}),rooms.get(2)))
 g.enter(11,30,'wake');g.place(g.current.relic)
 assert.equal(g.near().text,'Dive into Amber Wells again')
})

test('Every keeper and record has a real position and a read state on the room inspector',()=>{
 const j={notes:[],links:{}},found=[]
 const g=game()
 for(const r of rooms.values()){
  const a=stationInfo(r,j,true)
  if(!a)continue
  found.push(a)
  assert(!a.read)
  g.enter(r.region,r.index,'wake')
  assert.equal(a.position.x,g.beacon.x)
  assert.equal(a.position.y,g.beacon.y)
  if(a.keeper)j.links[g.beacon.who]=1
  else j.notes.push(g.beacon.note)
  assert(stationInfo(r,j).read)
 }
 assert.equal(found.length,15)
 assert.equal(j.notes.length,12)
 assert.deepEqual(found.filter(a=>a.keeper).map(a=>a.keeper).sort(),['Brine','Latch','Sedge'])
})

test('The shortcut lesson waits for a usable pipe and still works after stopping to look around',()=>{
 const g=game()
 g.place({x:674,y:471})
 assert.match(lesson(g,bearing(g),false,4),/step/)
 assert.match(lesson(g,bearing(g),true,20),/step/)
 g.place({x:798,y:441})
 assert.match(lesson(g,bearing(g),true,7),/Ride the blue passage/)
 assert.match(lesson(g,bearing(g),false,7),/^E /)
})

test('A malformed legacy slot cannot break a shelter or erase the remaining contents',()=>{
 const g=game({camps:[1],region:0,room:1,lockers:{192:[null,'broken',{type:'mask',x:123,y:230},{type:'gold',x:1,y:2}],193:{bad:true}},
  climate:{age:-20,levels:[-1,2,'bad']},ecology:{herd:[false,null,{}],prey:[13]},
  family:[undefined,23,{id:42},{id:1},{id:1}],journal:{ending:12}})
 assert.equal(g.state.family.length,1)
 assert.deepEqual(g.state.family[0],{id:1,bond:0,full:0})
 assert.equal(g.state.climate.age,0)
 assert.deepEqual(g.state.climate.levels.slice(0,3),[-1,2,0])
 assert.deepEqual(g.state.lockers[288],[{type:'repeller',x:123,y:230}])
 assert(!g.state.lockers[289])
 assert.equal(g.state.journal.ending,undefined)
 assert.deepEqual(g.state.ecology.herd,[])
 update(g,{},120)
 assert(!g.done)
})
