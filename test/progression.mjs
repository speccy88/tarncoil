import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign, fresh, restore} from '../dist/campaign.js'
import {plates,pressGate,puzzleAt,solve,matches,copyPlate} from '../dist/engravings.js'
import {abilities, chamber, statue, locked, nextAbility} from '../dist/abilities.js'
import {makeRoom, regions, roomCount, roomId, pathTo, routeExit} from '../dist/world.js'

const ids=abilities.map(a=>a.id)
const rooms=new Map(regions.flatMap((_,r)=>Array.from({length:roomCount(r)},(_,i)=>[roomId(r,i),makeRoom(r,i)])))
function game(state=fresh(),god=false){
 const events=[]
 const g=new Campaign({peaceful:true,cycleSeconds:-1,god},state,(name,data)=>{
  events.push(name)
  if(name==='abilities')g.saved=structuredClone(data)
 })
 g.events=events
 g.begin()
 return g
}
function tick(g,keys={},n=1){while(n--)g.advance(1/120,keys)}
function activatePress(g,i){
 // Perform each move with real player physics in the corresponding room.
 const jump={jump:true,jumpPressed:true}
 if(i===1){
  g.place({x:1150,y:474});tick(g,{},3);tick(g,{...jump});tick(g,{jump:true},24);tick(g,{...jump});tick(g)
 }else if(i===2){
  g.place({x:740,y:270});tick(g,{down:true},90)
 }else if(i===3){
  g.place({x:95,y:441});tick(g,{right:true},96)
 }else if(i===4){
  g.place({x:53,y:313});tick(g,{},3);tick(g,{...jump});tick(g,{jump:true,up:true},40)
 }
 if(i&&i<5)assert(g.charge===plates[i].tool.id, 'Activation failed in '+g.current.name+' for '+g.hero)
}
function through(g,gate){
 g.place(gate)
 assert.equal(g.near()?.gate,gate)
 assert(!g.near().seal)
 const q=puzzleAt(g,gate)
 tick(g,{usePressed:true})
 if(q){
  assert(!g.transit&&g.events.at(-1)==='dial')
  assert(!solve(g,gate,'000'))
  assert(!g.transit&&!g.state.locks.includes(q.tool.id))
  const answer=[...q.order].map(c=>q.corners[c]).join('')
  assert(solve(g,gate,answer),q.tool.id)
  assert(restore(g.state).locks.includes(q.tool.id))
 }
 for(let i=0;i<180&&g.transit;i++)tick(g)
 assert(!g.transit&&!g.done)
 assert.equal(g.current.id,gate.dest)
 assert.equal(g.near()?.gate?.slot,gate.returnSlot)
}

test('Revisit earlier landmarks, solve each edge chamber in order and then find the beacon',()=>{
 const g=game()
 assert.equal(abilities.length,6)
 assert.deepEqual(g.state.abilities,[])
 let hops=0
 function travel(a){
  const seen=new Set()
  while(g.current.id!==roomId(a.region,a.room)){
   assert(!seen.has(g.current.id),'Route loop in '+g.current.name)
   seen.add(g.current.id)
   const gate=pathTo(g.current,g.state,a)
   assert(gate,'No route in '+g.current.name)
   assert(!g.marked&&g.mapState().gold===undefined)
   through(g,gate);hops++
  }
 }
 for(const [i,a] of abilities.entries()){
  assert.equal(nextAbility(g.state),a)
  const q=plates[i]
  if(i)assert(g.state.visited.includes(roomId(q.region,q.room)),'Plate was not foreshadowed: '+a.id)
  travel(q)
  activatePress(g,i)
  g.place(pressGate(g.current,q));tick(g)
  assert(restore(g.state).etchings.includes(a.id))
  travel(a)
  if(!i)assert(hops>=10)
  assert(g.current.hidden&&g.current.exits.length===1)
  assert.equal(g.shrine,a)
  assert.equal(statue(g.current),a)
  assert(!g.marked)
  assert(g.current.platforms.some(q=>q.y===a.y&&q.x<=a.x&&q.x+q.w>=a.x))
  assert(!g.current.platforms.some(q=>q.solid&&q.x<a.x+7&&q.x+q.w>a.x-7&&q.y<a.y&&q.y+q.h>a.y-32))
  const hands=structuredClone(g.state.hands)
  g.place(a)
  tick(g,{},3)
  assert.deepEqual(g.p.abilities,ids.slice(0,i+1))
  assert.deepEqual(g.state.abilities,g.p.abilities)
  assert.deepEqual(g.state.hands,hands)
  assert.equal(g.events.filter(k=>k==='abilities').length,i+1)
  assert.deepEqual(restore(g.saved).abilities,g.p.abilities)
 }
 assert(!nextAbility(g.state))
 assert.equal(g.marked,routeExit(g.current,false))
 assert(g.marked)
})

test('Every new seal stops entry before the matching upgrade and opens with that upgrade alone',()=>{
 const seen=new Set()
 for(const r of rooms.values())for(const e of r.exits){
  if(chamber(r,e))continue // Separate multi-stage locks, checked below.
  const a=locked(fresh(),r,e)
  if(!a)continue
  seen.add(a.id)
  const g=game()
  g.enter(r.region,r.index,e.slot)
  const gate=g.current.exits[e.slot]
  assert.equal(g.near().seal,a)
  tick(g,{usePressed:true})
  assert(!g.transit&&!g.p.hidden)
  assert.equal(g.current.id,r.id)
  assert(!g.state.visited.includes(gate.dest))
  assert(locked({...g.state,abilities:ids.filter(id=>id!==a.id)},r,e))
  g.state.abilities.push(a.id)
  through(g,gate)
 }
 assert.deepEqual(seen,new Set(ids))
})

test('Each upgrade opens more rooms without creating dead ends or a marked route through a locked gate',()=>{
 let previous=new Set()
 for(let i=0;i<=ids.length;i++){
  const state={...fresh(),abilities:ids.slice(0,i)}
  const reached=new Set([0])
  for(const id of reached){
   const r=rooms.get(id)
   const open=r.exits.filter(e=>!locked(state,r,e))
   assert(open.length,'No exit from '+r.name)
   for(const e of open)reached.add(e.dest)
  }
  assert(reached.size>previous.size)
  for(const id of previous)assert(reached.has(id))
  const goal=nextAbility(state)
  if(goal){
   const target=roomId(goal.region,goal.room)
   assert(reached.has(target),goal.id)
   for(const later of abilities.slice(i+1))assert(!reached.has(roomId(later.region,later.room)),'Early access to '+later.id)
   assert(reached.has(roomId(plates[i].region,plates[i].room)))
   // Resolve a route from each reachable room, including optional branches.
   const checked=new Set([target])
   for(const start of reached){
    const path=new Set()
    let id=start
    while(!checked.has(id)){
     const r=rooms.get(id),e=pathTo(r,state,goal)
     assert(!path.has(id),'Loop from '+r.name)
     path.add(id)
     assert(e&&(!e.hidden||e.dest===target)&&!locked(state,r,e),r.name)
     id=e.dest
    }
    for(const k of path)checked.add(k)
   }
  }else assert.equal(reached.size,416)
  previous=reached
 }
})

test('Old checkpoints retain discovered passages and abilities survive restoration without duplication',()=>{
 const old=restore({visited:[0,roomId(0,12)]})
 const r=rooms.get(0),gate=r.exits.find(e=>e.dest===roomId(0,12))
 assert.deepEqual(old.abilities,[])
 assert(locked(fresh(),r,gate))
 assert(!locked(old,r,gate))
 const saved={...old,abilities:['light','leap','leap','unknown']}
 const restored=restore(saved)
 assert.deepEqual(restored.abilities,['leap','light'])
 const g=game(restored)
 through(g,g.current.exits[gate.slot])
 const hidden=[...rooms.values()].find(r=>r.exits.some(e=>e.hidden))
 g.enter(hidden.region,hidden.index,0)
 const door=g.current.exits.find(e=>e.hidden)
 assert(!door.secret&&!g.state.visited.includes(door.dest))
 tick(g)
 assert(g.p.glowing)
 assert.deepEqual(saved.abilities,['light','leap','leap','unknown'])
})

test('God mode bypasses locks and can sample all abilities without writing them to a regular campaign',()=>{
 const saved=fresh(),copy=structuredClone(saved),g=game(saved,true)
 const gate=g.current.exits.find(e=>locked(saved,g.current,e))
 assert(gate&&!locked(g.mapState(),g.current,gate))
 through(g,gate)
 for(const a of abilities){
  assert(g.travel(a.region,a.room))
  g.place(a)
  tick(g)
 }
 g.save()
 assert(!g.events.some(e=>['abilities','discover','save'].includes(e)))
 assert.deepEqual(saved,copy)
 assert.deepEqual(game(saved).state.abilities,[])
})

test('Holding Up at a sealed pole keeps the player visible until an upgrade permits travel',()=>{
 const g=game()
 g.enter(0,9,'wake')
 const gate=g.current.exits.find(e=>e.pole&&e.dir==='up')
 const seal=locked(g.state,g.current,gate)
 assert(seal)
 g.place({x:gate.x,y:gate.y+32})
 const up={touch:true,up:true,poleIntent:true}
 tick(g,up,120)
 assert.equal(g.room,9)
 assert.equal(g.p.onPole,gate.pole)
 assert.equal(g.p.y,gate.y)
 assert.equal(g.near().seal,seal)
 g.state.abilities.push(seal.id)
 tick(g,up)
 assert.equal(g.current.id,gate.dest)
 assert(g.p.onPole)
})

test('Veil hides a crouching player outside cover and Gills prevent drowning',()=>{
 const g=game({...fresh(),abilities:['veil','gill']})
 tick(g,{down:true},45)
 assert(g.p.concealed&&g.p.crouching&&!g.p.tunnel)
 tick(g,{right:true},10)
 assert(!g.p.concealed)
 g.enter(4,0,0)
 g.place({x:170,y:430})
 tick(g,{down:true},860)
 assert(g.p.y>g.current.water+25)
 assert(!g.done&&g.air===g.maxAir)
})

test('Old map knowledge, animal movement and guessing do not bypass the chamber puzzles',()=>{
 for(const [i,q] of plates.entries()){
  const a=q.tool
  const dest=roomId(a.region,a.room),r=rooms.get(dest)
  const back=r.exits[0],outside=rooms.get(back.dest)
  const answer=[...q.order].map(k=>q.corners[k]).join('')
  assert(matches(q,answer)&&!matches(q,answer.slice(1)))
  for(const hero of ['wanderer','glider','galago','stoat','otter']){
   const g=game({...fresh(),hero,visited:[0,dest],abilities:ids.slice(0,i)})
   g.enter(outside.region,outside.index,back.returnSlot)
   g.state.etchings=[]
   const door=g.current.exits.find(e=>e.dest===dest)
   g.startPipe({type:'gate',gate:door})
   assert(!g.transit&&!solve(g,door,answer))
   g.enter(a.region,a.room,0);g.place(a);tick(g)
   assert(!g.state.abilities.includes(a.id))
   if(i){
    g.state.abilities=[]
    g.state.locks=[a.id];tick(g)
    assert(!g.state.abilities.includes(a.id))
   }
  }
 }
})

test('Every character can power the four movement plates in the actual rooms',()=>{
 for(const hero of ['wanderer','glider','galago','stoat','otter']){
  for(let i=1;i<5;i++){
   const q=plates[i],g=game({...fresh(),hero,abilities:ids.slice(0,i)})
   g.enter(q.region,q.room,0)
   g.place(pressGate(g.current,q));copyPlate(g)
   assert(!g.state.etchings.includes(q.tool.id))
   activatePress(g,i)
   g.place(pressGate(g.current,q));copyPlate(g)
   assert(g.state.etchings.includes(q.tool.id))
  }
 }
})
