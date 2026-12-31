import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign,fresh} from '../dist/campaign.js'
import {abilities} from '../dist/abilities.js'
import {regions,roomCount,makeRoom} from '../dist/world.js'

const game=()=>{
 const g=new Campaign({peaceful:true,cycleSeconds:-1,pipeSpeed:50},{...fresh(),abilities:abilities.map(a=>a.id)},()=>{})
 g.begin()
 return g
}
const step=(g,keys,n=1)=>{for(let i=0;i<n;i++)g.advance(1/120,keys)}
const opposite={left:'right',right:'left',up:'down',down:'up'}
const rooms=regions.flatMap((_,r)=>Array.from({length:roomCount(r)},(_,i)=>makeRoom(r,i)))

test('Open walks and pole shafts connect in both directions by movement alone',()=>{
 const g=game(),seen=new Set()
 for(const r of rooms)for(const gate of r.exits.filter(e=>e.edge)){
  g.enter(r.region,r.index,gate.slot)
  const old=g.current,e=old.exits[gate.slot],d=e.dir
  const label=r.name+' / '+d
  // Approach the opening on its landing, never force a grip. The upper
  // room has an access grate, the lower one a pole extending out the top.
  const x=e.x+(d==='right'?-27:d==='left'?27:0)
  const y=e.pole?(d==='down'?e.pole.top+42:e.pole.bottom):e.y
  g.place({x,y})
  g.p.food=5
  const keys={touch:true,poleIntent:!!e.pole,[d]:true}
  for(let n=0;n<1300&&g.current===old&&!g.transit&&!g.done;n++)step(g,keys)
  assert.equal(g.current.id,e.dest,label)
  const exit=g.current.exits[e.returnSlot]
  assert.equal(g.near()?.gate,exit,label)
  assert(exit.edge&&exit.dir===opposite[d],label)
  assert(!g.transit&&!g.p.hidden&&!g.done&&g.fade===1,label)
  assert.equal(g.p.food,5,label)
  assert(g.state.visited.includes(e.dest),label)
  assert.equal(g.p.x,exit.x,label)
  assert.equal(g.p.y,exit.y,label)
  if(e.pole){
   if(!g.zeroG)assert.equal(g.p.onPole,exit.pole,label)
   assert((d==='up'?-1:1)*g.p.vy>0,label)
  }else{
   assert((d==='left'?-1:1)*g.p.vx>0,label)
   assert.equal(g.p.facing,d==='left'?-1:1,label)
  }
  step(g,keys,6)
  assert.equal(g.current.id,e.dest,label)
  assert(!g.transit&&!g.done,label)
  seen.add(d)
 }
 assert.equal(seen.size,4)
})

test('Changing direction on a through-pole returns to the original room without releasing the grip',()=>{
 const g=game()
 g.enter(0,1,'shelter')
 const start=g.current,e=start.exits.find(e=>e.edge&&e.dir==='down')
 g.place({x:e.x,y:e.pole.top+42})
 step(g,{down:true},72)
 assert.equal(g.current.id,e.dest)
 assert(g.p.onPole)
 step(g,{},18)
 const y=g.p.y
 step(g,{up:true,touch:true,poleIntent:false},24)
 assert.equal(g.p.y,y)
 assert.equal(g.current.id,e.dest)
 step(g,{up:true},70)
 assert.equal(g.current,start)
 assert.equal(g.p.onPole,e.pole)
 assert(!g.transit)
})

test('An adjacent floor or falling beside the pole does not trigger a crossing',()=>{
 const g=game()
 const old=g.current,e=old.exits.find(e=>e.edge&&e.dir==='right')
 g.place({x:e.x,y:e.y+74})
 step(g,{right:true},30)
 assert.equal(g.current,old)
 assert.equal(g.p.x,old.width-7)
 g.enter(0,1,'shelter')
 const upper=g.current,down=upper.exits.find(e=>e.edge&&e.dir==='down')
 g.place({x:down.x+30,y:down.y-8})
 step(g,{down:true},12)
 assert.equal(g.current,upper)
 assert(!g.transit)
})
