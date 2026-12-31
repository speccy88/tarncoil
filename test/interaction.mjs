import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign} from '../dist/campaign.js'
import {prompt} from '../dist/grip.js'

const dt=1/120
function make(saved){
 const g=new Campaign({peaceful:false,cycleSeconds:-1},saved,(k,t)=>{
  if(k==='lost')g.cause=t
  if(k==='save')g.checkpoint=structuredClone(t)
 })
 g.begin()
 return g
}
function caught(){
 const g=make()
 g.enter(0,2,0)
 const h=g.current.fauna.hunters[0]
 g.place({x:h.x-8,y:h.y})
 g.p.food=2;g.p.invuln=0
 g.fx('bite',h.x,h.y,'Shellback',h)
 assert.equal(g.p.food,1);assert.equal(g.p.invuln,3)
 assert(g.p.captured&&h.carrying&&g.capture.h===h)
 return {g,h}
}
test('A bite opens an escape window, then drags an idle player to a den exactly once',()=>{
 const {g,h}=caught(),start=h.x,goal=g.capture.goal
 assert.match(prompt(g),/Throw to escape/)
 for(let i=0;i<150;i++)g.advance(dt,{})
 assert(Math.abs(h.x-start)>20&&Math.abs(g.p.x-h.x)<20&&!g.done)
 assert(!g.near())
 for(let i=0;i<960;i++)g.advance(dt,{})
 assert(Math.hypot(h.x-goal.x,h.y-goal.y)<6)
 assert.equal(g.state.deaths,1)
 assert.equal(g.p.food,0);assert.match(g.cause,/shellback/)
})
test('Opposing the drag and tapping jump breaks a grip with empty hands',()=>{
 const {g,h}=caught(),dir=g.capture.dir
 g.state.hands=[null,null]
 for(let i=0;i<130&&g.capture;i++)g.advance(dt,{left:dir>0,right:dir<0,jumpPressed:i%26===0})
 assert(!g.p.captured&&!h.carrying&&!g.done&&g.p.invuln>0&&g.p.vy<0)
 assert.equal(g.capture,null)
})
test('Switching hands in a grip permits a bait rescue, then trust survives reload',()=>{
 const {g,h}=caught()
 g.state.hands[1]='bait'
 g.advance(dt,{swapPressed:true})
 g.advance(dt,{throwPressed:true})
 assert.equal(h.trust,1)
 assert(!g.capture&&g.state.hands.includes('stone')&&!g.state.hands.includes('bait'))
 g.offer(h);g.offer(h)
 assert(h.befriended)
 g.save()
 const resumed=make(g.checkpoint)
 resumed.enter(0,2,0)
 const ally=resumed.current.fauna.hunters.find(a=>a.uid===h.uid)
 assert(ally?.befriended&&ally.trust===3)
})
test('A stone, outside interference or peaceful mode can release a grip',()=>{
 for(const mode of ['stone','stun','peace']){
  const {g,h}=caught()
  if(mode==='stun')h.stunned=1
  if(mode==='peace')g.applyOptions({peaceful:true})
  g.advance(dt,{throwPressed:mode==='stone'})
  assert(!g.p.captured&&!h.carrying&&!g.done)
  if(mode==='stone')assert(!g.state.hands.includes('stone'))
  if(mode==='peace')assert.equal(g.current.fauna.hunters.length,0)
 }
})
test('A bell anemone plants its arms and keeps a stable contact while it moves',()=>{
 const g=make()
 g.enter(5,8,0)
 const b=g.current.tides.bell
 let ticks=0
 for(let i=0;i<480;i++){
  g.advance(dt,{})
  for(const a of b.arms)if(a.foot?.attached){
   const tip=a.nodes[a.n]
   assert(Math.hypot(tip.x-a.foot.x,tip.y-a.foot.y)<5)
   ticks++
  }
 }
 assert(ticks>40)
})
