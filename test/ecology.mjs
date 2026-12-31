import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign} from '../dist/campaign.js'
import {makeRoom,roomCount,regions} from '../dist/world.js'
import {updateFauna} from '../dist/fauna.js'
import * as ecology from '../dist/ecology.js'

const rooms=[]
for(const r of regions.keys())for(let i=0;i<roomCount(r);i++){
 const room=makeRoom(r,i)
 rooms[room.id]=room
}
function game(save=null,opts={}){
 const g=new Campaign({cycleSeconds:300,...opts},save,(event,data)=>{
  if(event==='save')g.saved=JSON.parse(JSON.stringify(data))
  if(event==='sound'&&data==='warn')g.warning=true
 })
 g.begin()
 return g
}
function alarm(g,gate){
 const h=g.current.fauna.hunters[0]
 h.x=gate.x+15;h.y=gate.y;h.alert=1;h.nap=0
 g.place(gate,1)
 return h
}
test('Offscreen ecology follows real exits without charting unseen rooms or duplicating hunters',()=>{
 const g=game()
 const {herd,prey}=g.state.ecology
 assert.equal(prey.filter(Boolean).length,rooms.filter(Boolean).length)
 assert.equal(new Set(herd.map(a=>a.uid)).size,herd.length)
 const before=structuredClone(prey)
 const from=herd.map(a=>a.room)
 let changes=0
 for(let t=0;t<90;t++){
  const prev=herd.map(a=>a.room)
  ecology.step(g,2)
  for(const [i,a] of herd.entries()){
   assert(0<=a.hunger&&a.hunger<=1)
   if(a.room===prev[i])continue
   changes++
   assert(rooms[prev[i]].exits.some(e=>e.dest===a.room))
   assert(rooms[a.room].risk>0)
  }
 }
 assert(changes>0)
 assert(herd.some((a,i)=>a.territory!==from[i]))
 assert(prey.some((p,i)=>p.fish<before[i].fish))
 const id=prey.findIndex((p,i)=>p.bats<before[i].bats)
 assert(id>=0&&prey[id].bats>=1)
 assert.deepEqual(g.state.visited,[0]);assert.equal(g.cache.size,1)
 g.enter(rooms[id].region,rooms[id].index,0)
 assert.equal(g.current.fauna.bats.filter(b=>!b.hide).length,prey[id].bats)
 for(const r of rooms)if(r)g.enter(r.region,r.index,0)
 const live=[...g.cache.values()].flatMap(r=>r.fauna.hunters)
 assert.equal(live.length,herd.length)
 assert.equal(new Set(live.map(h=>h.uid)).size,herd.length)
})
test('A pursuing hunter uses the matching return pipe, gives warning and arrives only once',()=>{
 const g=game()
 g.enter(0,12,0)
 const source=g.current,gate=source.exits[0],h=alarm(g,gate)
 h.wounds=1;h.trust=2
 g.pass(gate)
 assert.equal(g.eco.arrival.length,1)
 assert(!source.fauna.hunters.includes(h))
 while(g.transit)g.advance(1/120,{})
 assert.equal(g.current.id,gate.dest)
 const inbound=g.eco.arrival[0],mouth=g.current.exits[gate.returnSlot]
 assert.equal(inbound.target.x,mouth.x);assert.equal(inbound.target.y,mouth.y)
 const match=()=>g.current.fauna.hunters.filter(a=>a.uid===h.uid)
 assert.equal(match().length,0)
 for(let i=0;i<50;i++)g.advance(1/120,{})
 assert(g.warning);assert.equal(match().length,0)
 for(let i=0;i<150;i++)g.advance(1/120,{})
 assert.equal(match().length,1)
 const a=match()[0]
 assert.equal(a.wounds,1);assert.equal(a.trust,2)
 assert.deepEqual(a.traits,h.traits)
 assert.equal(a.kind,h.kind)
 assert(!g.capture)
 g.enter(0,12,0);assert.equal(match().length,0)
 g.enter(gate.to,gate.room,gate.returnSlot);assert.equal(match().length,1)
})
test('An ally follows a shortcut in either direction. Stunned hunters and hidden prey do not trigger pursuit.',()=>{
 for(const first of [true,false]){
  const g=game()
  g.enter(0,12,0)
  const r=g.current,pipe=r.pipes[0]
  const gate=first?pipe.path[0]:pipe.path.at(-1)
  const h=alarm(g,gate)
  const n={type:'shortcut',pipe,gate,first}
  h.stunned=2;ecology.depart(g,n)
  h.stunned=0;g.p.concealed=true;ecology.depart(g,n)
  assert.equal(g.eco.arrival.length,0)
  g.p.concealed=false;h.befriended=true;h.trust=3;h.alert=0
  g.startPipe(n)
  assert.equal(g.eco.arrival[0].path[0],gate)
  while(g.transit)g.advance(1/120,{})
  assert(!r.fauna.hunters.includes(h))
  assert.equal(g.current,r)
  ecology.step(g,.6)
  const ally=r.fauna.hunters.find(a=>a.uid===h.uid)
  assert(ally.befriended&&ally.trust===3)
  assert.match(ecology.describe(g),/1 befriended/)
 }
})
test('A shelter checkpoint retains death, wounds, trust, personality and a lost repeller',()=>{
 const g=game()
 g.enter(3,0,0)
 const [friend,rival]=g.current.fauna.hunters
 Object.assign(friend,{wounds:1,trust:3,befriended:true})
 rival.dead=true
 g.current.fauna.sky.spentRepeller=true
 g.openDen(3,false,1);g.place(g.current.nest);g.p.food=5
 for(let i=0;i<300;i++)g.advance(1/120,{})
 assert(g.saved)
 const resumed=game(g.saved)
 resumed.enter(3,0,0)
 const f=resumed.current.fauna
 const survivor=f.hunters.find(h=>h.uid===friend.uid)
 assert(survivor.befriended&&survivor.wounds===1&&survivor.trust===3)
 assert.deepEqual(survivor.traits,friend.traits)
 assert(!f.hunters.some(h=>h.uid===rival.uid))
 assert(f.sky.spentRepeller)
 resumed.applyOptions({peaceful:true})
 assert.equal(resumed.current.fauna.hunters.length,0)
 resumed.applyOptions({peaceful:false})
 assert(resumed.current.fauna.sky.spentRepeller)
 assert.deepEqual(resumed.current.fauna.hunters.map(h=>h.uid),[friend.uid])
})
test('Storm retreat leads to shelter, protects safe rooms and reverses when the clock is extended',()=>{
 const g=game()
 g.enter(0,12,0)
 const gate=g.current.exits.find(e=>e.dest===0)
 const h=alarm(g,gate)
 ecology.depart(g,{type:'gate',gate})
 assert.equal(g.eco.arrival.length,0)
 h.x=(h.lane.l+h.lane.r)/2;h.y=h.lane.y
 g.left=23
 for(let i=0;i<600;i++){
  ecology.step(g,1/120)
  updateFauna(g.current,{hidden:true,x:20,y:30},1/120)
 }
 assert.equal(g.current.fauna.hunters.length,0)
 assert(g.state.ecology.herd.every(a=>a.sheltered))
 g.left=52;ecology.step(g,1/120)
 assert.equal(g.current.fauna.hunters[0].uid,h.uid)
 assert(!g.current.fauna.hunters[0].toDen)
})
test('Revisiting a lane expires old attacks and stun without creating a new personality',()=>{
 const g=game()
 g.enter(0,12,0)
 const before=g.current.fauna.hunters[0]
 before.stunned=1.8;before.alert=1;before.windup=.45
 const x=before.x
 g.enter(0,0,0)
 g.t+=4
 g.enter(0,12,0)
 const h=g.current.fauna.hunters[0]
 assert.equal(h.uid,before.uid)
 assert.equal(h.stunned+h.alert+h.windup,0)
 assert.notEqual(h.x,x)
 assert(h.x>=h.lane.l&&h.x<=h.lane.r)
})
test('Peaceful mode clears an active pursuit. Gentle mode keeps quiet approaches safe.',()=>{
 const g=game()
 g.enter(0,12,0)
 const gate=g.current.exits[0],h=alarm(g,gate)
 g.pass(gate);assert(g.eco.arrival.length)
 g.applyOptions({peaceful:true})
 assert.equal(g.eco.arrival.length,0)
 while(g.transit)g.advance(1/120,{})
 assert.equal(g.current.fauna.hunters.length,0)
 g.applyOptions({peaceful:false,gentle:true})
 assert.equal(g.current.fauna.hunters.length,0)
 g.applyOptions({gentle:false})
 assert.equal(g.current.fauna.hunters.filter(a=>a.uid===h.uid).length,1)
})
