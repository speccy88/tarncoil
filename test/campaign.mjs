import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign,tuning} from '../dist/campaign.js'
import {abilities,chamber} from '../dist/abilities.js'
import {makeRoom,regions,roomId,denIndices,roomCount,routeExit} from '../dist/world.js'
import {createPlayer} from '../dist/player.js'
const make=(opts={},saved=null)=>{
 const c=new Campaign({peaceful:true,cycleSeconds:-1,...opts},saved,(event,detail)=>{
  if(event==='save')c.saved=structuredClone(detail)
  if(event==='lost')c.reason=detail
 })
 c.begin()
 return c
}
const tick=(g,keys={},n=1)=>{for(let i=0;i<n;i++)g.advance(1/120,keys)}
function stand(g,point){
 const food=g.p.food;g.p=createPlayer(point.x,point.y);g.p.food=food
 g.grace=0;g.exitLock=null;g.activeMouth=null
}
function ride(g){
 const edge=g.near()?.gate?.edge
 tick(g,{usePressed:true})
 if(edge)assert(!g.transit&&!g.p.hidden&&g.fade===1)
 else assert(g.transit)
 for(let n=0;n<390&&g.transit;n++)tick(g)
 assert(!g.transit&&!g.p.hidden&&!g.done)
}
const unlocked=()=>({...fresh(),abilities:abilities.map(a=>a.id)})
const rooms=regions.flatMap((_,r)=>Array.from({length:roomCount(r)},(_,i)=>makeRoom(r,i)))
test('Room exits, bypasses and regional connections arrive at the matching entrance in both directions',()=>{
 const g=make({},unlocked())
 let n=0
 for(const r of rooms)for(const gate of r.exits){
   g.enter(r.region,r.index,gate.slot)
   assert.equal(g.near().gate.slot,gate.slot)
   ride(g)
   assert.equal(g.region,gate.to);assert.equal(g.room,gate.room)
   assert.equal(g.near().gate.slot,gate.returnSlot)
   ride(g)
   assert.equal(g.current.id,r.id);assert.equal(g.near().gate.slot,gate.slot)
   n++
 }
 assert.equal(n,rooms.reduce((total,r)=>total+r.exits.length,0))
 assert.equal(n,1046)
 assert.equal(g.state.visited.length,416)
 assert.equal(g.state.seen.length,20)
})
test('Shortcuts carry the player in both directions and do not reset the room or retrigger while held',()=>{
 const g=make();let count=0
 for(const r of rooms){
  g.enter(r.region,r.index,0)
  const old=g.current
  for(const {path} of old.pipes)for(const inverse of [true,false]){
   const a=inverse?path.at(-1):path[0],b=inverse?path[0]:path.at(-1)
   stand(g,a)
   assert.equal(g.near().type,'shortcut',r.name)
   g.p.food=3;ride(g)
   assert.equal(g.current,old);assert.equal(g.p.x,b.x);assert.equal(g.p.y,b.y)
   assert.equal(g.p.food,3)
   // Keep pushing away from the shortcut. In a short corridor this can
   // reach a different, open boundary, but never reactivate the shortcut.
   for(let i=0;i<72;i++){
    const next=g.near()?.gate
    tick(g,{[b.dir]:true})
    assert(!g.transit,r.name)
    if(g.current!==old){
     assert(next?.edge&&next.dir===b.dir&&next.dest===g.current.id,r.name)
     g.enter(r.region,r.index,next.slot)
     break
    }
   }
   count++
  }
 }
 assert.equal(rooms.filter(r=>!r.subregion && r.region<12).flatMap(r=>r.pipes).length,250)
 assert.equal(rooms.filter(r=>r.region>=12).flatMap(r=>r.pipes).length,62)
 assert.equal(count,rooms.flatMap(r=>r.pipes).length*2)
 assert.equal(count,2*(250+124+62))
})
test('Playing through the first crawl, shortcut and elevated exit using movement only',()=>{
 const g=make({moveSpeed:100,pipeSpeed:100})
 tick(g,{right:true},124)
 assert(g.p.x<319&&g.room===0)
 tick(g,{right:true,down:true},138)
 assert(g.p.tunnel)
 tick(g,{right:true,down:true},135)
 assert(g.p.x>462)
 tick(g,{right:true,jump:true,jumpPressed:true})
 tick(g,{right:true,jump:true},118)
 tick(g,{},55)
 assert(Math.abs(g.p.x-798)<21,g.p.x)
 tick(g,{down:true},206)
 assert(g.p.y===193&&Math.abs(g.p.x-790)<4)
 tick(g,{right:true},132)
 assert.equal(g.room,1)
})
test('Shelter has a two-way airlock, works at one life, shuts automatically after crawling in, saves and reloads',()=>{
 for(const i of regions.keys())for(const index of denIndices(i)){
  const g=make({cycleSeconds:480})
  g.enter(i,index,'shelter')
  g.p.food=3
  ride(g);assert(g.den)
  assert.equal(g.current.fauna,undefined)
  const inward={down:true,[g.current.flip?'left':'right']:true}
  const outward={down:true,[g.current.flip?'right':'left']:true}
  tick(g,inward,532)
  assert(!g.saved&&!g.closing&&g.inNest())
  tick(g,outward,700);assert.equal(g.near()?.type,'leave')
  ride(g);assert.equal(g.near().type,'den')
  g.p.food=1;ride(g)
  tick(g,inward,532);tick(g,{},130)
  assert(g.closing&&!g.saved)
  tick(g,{},160)
  assert(g.saved&&g.saved.shelters.includes(i))
  assert.equal(g.saved.cycle,2);assert.equal(g.saved.food,g.maxLife)
  const resumed=make({cycleSeconds:480},g.saved)
  assert(resumed.den&&resumed.inNest());assert.equal(resumed.room,index)
  assert.equal(resumed.left,480);assert.equal(resumed.p.food,resumed.maxLife)
  tick(resumed,outward,698);ride(resumed)
  assert.equal(resumed.current.id,roomId(i,index))
 }
})
test('Peaceful toggles remove all predators from cached rooms and restore them without resetting prey or fruit',()=>{
 const g=make({peaceful:false})
 for(const r of rooms)g.enter(r.region,r.index,0)
 const all=[...g.cache.values()]
 const counts=()=>[all.flatMap(r=>r.fauna.hunters).length,all.filter(r=>r.fauna.sky).length]
 const initial=counts()
 assert(initial[0]>20&&initial[1]>0)
 all[0].berries[0].gone=true;all[0].fauna.bats[0].hide=4
 g.applyOptions({peaceful:true})
 assert.deepEqual(counts(),[0,0]);g.p.invuln=0;g.fx('bite',0,0,'Shellback')
 assert.equal(g.p.food,5)
 g.applyOptions({peaceful:false});assert.deepEqual(counts(),initial)
 assert(all[0].berries[0].gone);assert.equal(all[0].fauna.bats[0].hide,4)
})
test('Durations update in place, infinite freezes the day clock, nightfall ends a day',()=>{
 for(const n of [120,180,300,480,600,900]){
  const g=make({cycleSeconds:n})
  assert.equal(g.maxTime,n);g.left=n*.35
  g.applyOptions({cycleSeconds:600})
  assert.equal(g.left,210)
  g.applyOptions({cycleSeconds:-1})
  tick(g,{},24000)
  assert(!g.done&&g.unlimited&&g.darkness===0)
  g.applyOptions({cycleSeconds:120});g.left=.1;tick(g,{},40)
  assert(g.done&&g.reason.includes('light'));assert.equal(g.state.deaths,1)
 }
 assert.equal(make({cycleSeconds:0}).maxTime,600)
 assert.equal(make({cycleSeconds:0,gentle:true}).maxTime,600)
})
test('Energy cells and glow pods persist through revisits, food remains scarce',()=>{
 const g=make({cycleSeconds:300})
 assert.equal(rooms.filter(r=>!r.subregion && r.region<12).flatMap(r=>r.berries).length,189)
 assert.equal(rooms.filter(r=>r.region>=12).flatMap(r=>r.berries).length,80)
 assert.equal(rooms.filter(r=>r.subregion).flatMap(r=>r.berries).length,60)
 assert(rooms.every(r=>r.berries.length<=2))
 for(const r of rooms){
  g.enter(r.region,r.index,0)
  if(r.pearl){
   stand(g,r.pearl);g.left=125;g.p.food=1;tick(g)
   assert(g.left>154&&g.p.food===g.maxLife)
  }
  for(const fruit of r.berries){stand(g,fruit);g.p.food=0;tick(g);assert(g.p.food>=1)}
  g.enter(r.region,r.index,0)
  assert(g.current.berries.every(b=>b.gone))
 }
 assert.equal(g.state.pearls.length,72)
})
test('The marked paths still lead through the timing beacon quest to the Amber Wells, with saved shelter travel',()=>{
 for(const warp of [false,true]){
  const g=make({}, {...unlocked(),camps:[1],shelters:[0],cycle:2,region:0,room:1,food:1})
  g.travel(4);assert.equal(g.region,0)
  g.enter(0,1,'shelter')
  for(let n=0;n<96&&!g.state.won;n++){
   if(g.marked){stand(g,g.marked);ride(g)}
   else{
    assert(g.current.relic);stand(g,g.current.relic);g.interact()
    if(g.region===11){
     assert.equal(g.current.subregion.id,"wells")
     assert.equal(g.scene.kind,'dive')
     for(let k=0;k<3000&&g.scene.kind==='dive';k++){
      const s=g.scene,x=s.tracks[s.gate].x
      tick(g,{left:s.x>x+18,right:s.x<x-18,down:true})
     }
     assert.equal(g.scene.kind,'route')
     tick(g,{},50);tick(g,{usePressed:true});assert.equal(g.scene.kind,'arrival')
     tick(g,{},70);tick(g,{usePressed:true});assert(!g.scene)
    }
    if(!g.state.won&&warp){
     const time=g.left;g.travel(0);assert(g.den&&g.left===time)
     stand(g,g.current.airlock);ride(g)
    }
   }
  }
  assert(g.saved.timingBeacon&&g.saved.won)
  assert.equal(g.saved.journal.ending,0)
 }
})
test('Damage, immunity, drowning, falls and the edge of the screen',()=>{
 const g=make({peaceful:false})
 g.p.invuln=0;g.fx('bite',120,441,'Shellback');g.fx('bite',120,441,'Shellback');assert.equal(g.p.food,4)
 g.p.food=1;g.p.invuln=0;g.fx('bite',120,441,'Shellback');assert(g.done&&g.reason.includes('shellback'))
 const d=make();d.enter(4,0,0);stand(d,{x:170,y:430});tick(d,{down:true},860)
 assert(d.done&&d.reason.includes('air'))
 const f=make();f.enter(3,3,0);stand(f,{x:500,y:553});tick(f,{},44)
 assert(f.done&&f.reason.includes('fell'))
 const edge=make();stand(edge,{x:10,y:40});tick(edge,{left:true},10)
 assert.equal(edge.current.id,0)
})

import {buildAtlas,route} from '../dist/atlas.js'
import {restore,fresh} from '../dist/campaign.js'

test('A new atlas reveals only the first room, and hidden doors appear only after discovery',()=>{
 const g=make()
 const a=buildAtlas(g.mapState())
 assert.equal(a.rooms.size,1);assert.equal(a.places.size,1);assert.equal(a.world.lines.length,0)
 assert.equal(a.overview.nodes.filter(o=>o.unknown).length,19)
 assert(a.overview.nodes.every(o=>!o.unknown||o.rooms.length===0))
 const all=new Set()
 for(const r of rooms)for(const e of r.exits)if(e.hidden){
  // A hidden room with two entrances must be undiscovered from either side.
  const g=make()
  g.enter(r.region,r.index,0)
  const prev=buildAtlas(g.mapState())
  assert(!prev.rooms.has(e.dest))
  assert(!prev.rooms.get(r.id).gates.some(p=>p.dest===e.dest))
  assert(g.current.exits[e.slot].secret)
  const vault=chamber(r,e)
  stand(g,e);assert.equal(g.near().text,vault?'Inspect engraving':'Inspect cracked pipe')
  if(vault){
   // Traversal tests solve the puzzle separately. Finishing it does not
   // reveal the destination in the atlas until the first trip completes.
   g.state.abilities=abilities.slice(0,abilities.indexOf(vault)).map(a=>a.id)
   tick(g,{usePressed:true})
   assert(!g.transit&&!g.state.visited.includes(e.dest))
   g.state.locks.push(vault.id)
  }
  const seal=g.near().seal
  if(seal){
   tick(g,{usePressed:true})
   assert.equal(g.current.id,r.id);assert(!g.transit)
   g.state.abilities.push(seal.id)
   g.enter(r.region,r.index,e.slot)
   assert.equal(g.near().gate.secret,seal.id!=='light')
  }
  ride(g)
  assert(g.current.hidden&&g.current.pearl);all.add(g.current.id)
  ride(g)
  assert(!g.current.exits[e.slot].secret)
  assert(buildAtlas(g.mapState()).rooms.get(r.id).gates.some(p=>p.dest===e.dest))
 }
 assert.equal(all.size,52)
 assert.deepEqual(fresh().visited,[0])
})

test('Regional loops reach all shelters, every chamber, and both ends of the high and low approaches',()=>{
 const ids=rooms.map(r=>r.id)
 assert.equal(new Set(ids).size,416)
 for(const r of rooms)if(r.index<16&&r.region<12){
  assert.equal(r.id,r.index<4?r.region*4+r.index:48+r.region*12+r.index-4)
 }
 assert.equal(rooms.filter(r=>r.shelter).length,72)
 assert.equal(rooms.filter(r=>r.pearl).length,72)
 assert.equal(new Set(rooms.map(r=>r.name)).size,416)
 assert.equal(new Set(rooms.map(r=>JSON.stringify(r.platforms))).size,416)
 const state={...fresh(),visited:ids,camps:rooms.filter(r=>r.shelter).map(r=>r.id)}
 const a=buildAtlas(state)
 assert.equal(a.world.lines.length*2,rooms.flatMap(r=>r.exits).length);assert.equal(a.overview.lines.length,30)
 assert.equal(a.world.lines.filter(({a,b})=>a.r.region!==b.r.region).length,31)
 for(const i of regions.keys()){
   const d=a.local(i)
   assert.equal(d.nodes.length,roomCount(i))
   assert.equal(d.lines.length*2,rooms.filter(r=>r.region===i).flatMap(r=>r.exits).filter(e=>e.to===i).length)
   assert.equal(d.lines.length,[20,20,20,29,20,20,29,28,49,59,20,37,17,18,18,17,17,18,18,18][i])
   assert.equal(new Set(d.nodes.map(n=>n.col+","+n.row)).size,d.nodes.length)
   assert.equal(d.nodes.filter(n=>n.r.hidden).length,2+(roomCount(i)-16)/8)
   assert.equal(d.nodes.filter(n=>n.saved).length,denIndices(i).length)
   const reached=new Set([d.nodes[0]])
   for(const n of reached)for(const {a,b} of d.lines)if(a===n||b===n)reached.add(a===n?b:a)
   assert.equal(reached.size,roomCount(i))
 }
 for(const n of a.world.nodes)if(!n.here)assert(route(a.world,n).size>0)
})

test('Old checkpoints convert to individual saved shelters. Travel and wake retain the selected room.',()=>{
 const s=restore({region:5,room:1,cycle:8,shelters:[0,3,5],pearls:[0,3],visited:[0,1,4,13,21]})
 assert.deepEqual(s.camps,[1,13,21]);assert.deepEqual(s.visited,[0,1,4,13,21])
 s.camps.push(roomId(5,6),roomId(5,11))
 const g=make({},s)
 assert(g.den);assert.equal(g.room,1)
 for(const n of [6,11,1]){
   g.travel(5,n);assert(g.den);assert.equal(g.room,n);assert.equal(g.current.index,n)
   stand(g,g.current.airlock);ride(g);assert.equal(g.current.id,roomId(5,n))
 }
 g.travel(3,6);assert(!g.den)
})

test('Movement and tunnel timings are independent and do not alter the day clock',()=>{
 const slow=make({moveSpeed:75,pipeSpeed:50,cycleSeconds:300},unlocked())
 const fast=make({moveSpeed:125,pipeSpeed:150,cycleSeconds:300},unlocked())
 for(const g of [slow,fast])tick(g,{right:true},47)
 assert(fast.p.x>slow.p.x+33)
 assert.equal(fast.left,slow.left)
 const entry=slow.current.exits.find(e=>!e.edge)
 for(const g of [slow,fast]){
   stand(g,entry);g.pass(entry);tick(g,{},38)
 }
 assert(slow.transit&&!fast.transit);assert.equal(fast.left,slow.left)
 slow.applyOptions({pipeSpeed:150})
 tick(slow,{},22)
 assert(!slow.transit);assert.equal(slow.room,entry.room)
 for(const g of [slow,fast]){
   g.enter(0,0,0);stand(g,g.current.pipes[0].path[0]);g.interact()
 }
 slow.applyOptions({pipeSpeed:50})
 const ticks=Math.ceil(fast.transit.duration*120)
 tick(slow,{},ticks);tick(fast,{},ticks)
 assert(slow.transit&&!fast.transit)
})

test('Standing still in reeds or a low tunnel hides you. Leaving cover restores vulnerability.',()=>{
 const g=make({peaceful:false})
 g.enter(0,12,0);stand(g,g.current.beds[0]);g.p.invuln=0
 tick(g,{down:true},49);assert(g.p.concealed)
 g.fx('bite',1,1,'Shellback');assert.equal(g.p.food,5)
 tick(g,{left:true});assert(!g.p.concealed)
 g.fx('bite',1,1,'Shellback');assert.equal(g.p.food,4)
 g.enter(0,0,0);stand(g,{x:363,y:471});tick(g,{down:true},45)
 assert(g.p.tunnel&&g.p.concealed)
 tick(g,{right:true},160);assert(!g.p.concealed)
})
test('Slower defaults apply once, custom pairs and the cycle timer are independent',()=>{
 const g=make({cycleSeconds:300})
 assert.equal(g.pace,.8);assert.equal(g.pipePace,.7)
 assert.deepEqual(tuning(),{moveSpeed:80,pipeSpeed:70,paceRevision:1})
 assert.deepEqual(tuning({moveSpeed:90,pipeSpeed:85,sound:false}),{...tuning(),sound:false})
 for(const pair of [[90,90],[75,85],[90,85,1]]){
  const [moveSpeed,pipeSpeed,paceRevision]=pair
  const saved=tuning({moveSpeed,pipeSpeed,paceRevision})
  assert.equal(saved.moveSpeed,moveSpeed);assert.equal(saved.pipeSpeed,pipeSpeed)
  g.applyOptions(saved)
  assert.equal(g.pace,moveSpeed/100);assert.equal(g.pipePace,pipeSpeed/100)
  assert.equal(g.left,300)
 }
})
test('A level joystick push goes prone through the opening and stands up on the other side',()=>{
 const g=make(),keys={right:true,touch:true,poleIntent:false}
 tick(g,keys,225)
 assert(g.p.tunnel&&g.p.crouching)
 tick(g,keys,195)
 assert(g.p.x>470&&!g.p.tunnel&&!g.p.crouching)
})
test('Aiming on top of poles near Saltwind Bay pipes does not trigger a transfer',()=>{
 const g=make()
 for(const [room,x,dir] of [[3,434,'left'],[4,827,'right']]){
  g.enter(6,room,0)
  const pole=g.current.poles.find(p=>p.x===x)
  stand(g,{x,y:pole.top+6})
  tick(g,{up:true,touch:true,poleIntent:true},24)
  assert(g.p.perched&&g.p.onPole===pole)
  assert.equal(g.near().gate.dir,dir)
  tick(g,{[dir]:true,touch:true,poleIntent:false},210)
  tick(g,{usePressed:true,touch:true})
  assert(g.p.perched&&g.p.onPole===pole&&!g.transit)
  assert.equal(g.p.x,x)
 }
})

test('A v16 checkpoint preserves the old shelter locker, discovery and depleted prey across a second load',()=>{
 const old=structuredClone(make().state)
 const camp=roomId(11,11)
 old.ecology.prey=old.ecology.prey.slice(0,192)
 old.ecology.prey[0].bats=1
 old.ecology.herd=old.ecology.herd.filter(h=>h.territory<192)
 Object.assign(old,{region:11,room:11,camps:[camp],shelters:[11],visited:[0,camp],seen:[0,11],
   lockers:{227:[{type:'stone',x:450,y:340}]}})
 const retained=structuredClone(old)
 const g=make({},old)
 assert(g.den)
 assert.deepEqual(old,retained)
 assert.equal(g.state.ecology.prey.length,464)
 assert.equal(g.state.ecology.prey[0].bats,1)
 assert.equal(g.current.loose.length,1)
 assert.equal(g.current.loose[0].type,'stone')
 assert.deepEqual(g.state.visited,[0,camp])
 const again=make({},g.state)
 assert.deepEqual(again.current.loose,g.current.loose)
 assert.equal(again.state.ecology.prey[0].bats,1)
})

test('Each eight-room subregion has an independent shelter, an optional energy cell and a non-secret way out',()=>{
 const groups=Map.groupBy(rooms.filter(r=>r.subregion),r=>r.subregion.id)
 assert.equal(groups.size,12)
 for(const [id,group] of groups){
  assert.equal(group.length,8,id)
  assert.equal(group.filter(r=>r.shelter).length,1,id)
  assert.equal(group.filter(r=>r.hidden&&r.pearl).length,1,id)
  const inside=new Map(group.map(r=>[r.id,r]))
  const shelter=group.find(r=>r.shelter)
  const visited=new Set([shelter.id])
  let outside=false
  for(const key of visited)for(const e of inside.get(key).exits){
   if(e.hidden)continue
   if(inside.has(e.dest))visited.add(e.dest)
   else outside=true
  }
  assert.equal(visited.size,7,id)
  assert(outside,id)
 }
})

test('Both objective trails reach the right destination from every room without loops',()=>{
 const ids=new Map(rooms.map(r=>[r.id,r]))
 for(const start of rooms)for(const timingBeacon of [false,true]){
  let r=start
  const seen=new Set()
  for(let edge;(edge=routeExit(r,timingBeacon));){
   assert(!edge.hidden,r.name+" requires a secret entrance")
   assert(!seen.has(r.id),r.name)
   seen.add(r.id)
   r=ids.get(edge.dest)
  }
  assert(r.relic,start.name)
  assert.equal(r.region,timingBeacon?11:9)
  assert.equal(r.index,timingBeacon?30:3)
 }
})
