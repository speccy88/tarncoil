import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign} from '../dist/campaign.js'
import {batLimit,step,draw} from '../dist/storm.js'
import {makeRoom,regions,denIndices} from '../dist/world.js'
import {populate} from '../dist/fauna.js'
import {shelterArt,lamps} from '../dist/passage-art.js'
const dt=1/120
const run=(g,n,keys={})=>{for(let i=0;i<n;i++)g.advance(dt,keys)}
function game(options={},save={}){
 const g=new Campaign({cycleSeconds:180,...options},save,(event,data)=>{
  if(event==='save')g.saved=structuredClone(data)
  if(event==='lost')g.reason=data
 })
 g.begin()
 return g
}
test('Small roosts alternate with full feeding grounds. The opening supports every diet.',()=>{
 let bats=0,rich=0
 for(let i=0;i<regions.length;i++){
  let local=0
  for(let j=0;j<16;j++){
   const r=makeRoom(i,j)
   populate(r)
   const n=batLimit(r,r.fauna.bats.length)
   bats+=n
   assert(n>=1&&n<=r.fauna.bats.length)
   if(r.id===0)assert(n>=5&&r.berries.length>=2)
   if(n+r.berries.length>=4)local++
  }
  assert(local>=1&&local<=8)
  rich+=local
  if(i===11){assert.equal(bats,366);assert.equal(rich,56)}
 }
 assert.equal(bats,616);assert.equal(rich,84)
})
test('A consumed bat stays gone until sleep, a picked plant skips one full cycle',()=>{
 const g=game({peaceful:true})
 const f=g.current.fauna,fruit=g.current.berries[0]
 fruit.gone=true;f.bats[0].hide=1
 run(g,230)
 assert(f.bats[0].hide>0)
 g.openDen(0,false,1);g.place(g.current.nest);g.p.food=5;run(g,284)
 assert.equal(g.state.cycle,2)
 const h=game({peaceful:true},g.saved)
 h.enter(0,0,'wake')
 assert(h.current.berries[0].gone&&h.current.berries[0].unripe)
 assert(!h.current.berries[1].gone)
 assert(h.current.fauna.bats.every(b=>!b.hide))
 h.openDen(0,false,1);h.place(h.current.nest);h.p.food=5;run(h,284)
 h.enter(0,0,'wake');assert(!h.current.berries[0].gone)
 assert.equal(h.state.cycle,3)
})
test('Default day, last 90 seconds, blackout, permanent lamp and unchanged water levels',()=>{
 const g=game({cycleSeconds:undefined,peaceful:true},{purse:{lamp:3}})
 assert.equal(g.maxTime,600);assert.equal(g.left,600)
 g.enter(6,1,0)
 const water=g.current.water
 g.left=90;assert.equal(g.darkness,0)
 g.left=45;assert.equal(g.darkness,.5)
 g.left=dt;run(g,1)
 assert.equal(g.darkness,1);assert.equal(g.state.deaths,1)
 assert.equal(g.current.water,water);assert.match(g.reason,/last light/)
 const h=game()
 h.openDen(0,false,1);h.left=.3;run(h,40)
 assert(h.done&&!h.closing)
})
test('Each hit takes exactly one fruit. Protection lasts 360 simulation ticks and carries through doors.',()=>{
 const g=game()
 g.p.invuln=0
 const hit=()=>g.fx('bite',g.p.x-3,g.p.y,'Shellback')
 assert.equal(g.p.food,5)
 hit();hit();assert.equal(g.p.food,4);assert.equal(g.p.invuln,3)
 g.enter(0,0,'wake');assert.equal(g.p.invuln,3)
 g.current.fauna.bats=[];g.current.berries=[]
 run(g,359);hit();assert.equal(g.p.food,4)
 run(g,1);hit();assert.equal(g.p.food,3)
 run(g,360);g.p.food=1;hit();assert.equal(g.p.food,0);assert(g.done)
})
test('Pre-dusk saves keep chart and days, convert old forms and hunger, and discard old trade state',()=>{
 for(const hero of ['forge','quill','tide','spark','vine']){
  const g=game({}, {hero,food:1,cycle:7,visited:[0,1,20],guilds:{},fasting:true})
  assert.equal(g.hero,'wanderer');assert.equal(g.p.food,5)
  assert.equal(g.state.cycle,7);assert(g.state.visited.includes(20))
  assert(!g.state.fasting&&!g.state.guilds)
 }
 const current=game({},{hero:'glider',food:2,lifeVersion:1})
 assert.equal(current.hero,'glider');assert.equal(current.p.food,2)
})
test('The shelter protects its occupants once the hatch begins to close, even in the final second',()=>{
 const g=game()
 g.openDen(1,false,11);g.place(g.current.nest)
 g.left=.95;g.p.food=4
 run(g,120)
 assert(g.closing>0)
 assert.equal(g.current.water,600);assert(g.left>0)
 run(g,173)
 assert(!g.done&&g.saved&&g.state.cycle===2);assert.equal(g.saved.food,5)
 run(g,480);assert.equal(g.state.cycle,2)
})
test('All shelter interiors and open, moving and sealed hatches draw with finite coordinates',()=>{
 const ctx=new Proxy({createRadialGradient(){return{addColorStop(){}}}},{get:(a,k)=>k in a?a[k]:(...v)=>v.forEach(n=>typeof n==='number'&&assert.ok(Number.isFinite(n)))})
 const g=game()
 g.left=9
 step(g,{},dt);draw(ctx,g)
 for(const i of regions.keys())for(const j of denIndices(i)){
  g.openDen(i,true,j)
  shelterArt(ctx,ctx,g.current)
  for(const value of [0,.43,.92]){
   g.closing=value
   lamps(ctx,g,1.5)
  }
 }
})
