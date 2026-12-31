import {strict as assert} from 'node:assert'
import test from 'node:test'
import {makeRoom,regions,roomCount} from '../dist/world.js'
import {populate,updateFauna} from '../dist/fauna.js'
import {createPlayer,stepPlayer} from '../dist/player.js'
import {enter,update,draw,nextCycle,describe} from '../dist/climate.js'
const sink=function(...args){for(const v of args){if(typeof v==='number')assert(Number.isFinite(v))}}
const canvas=new Proxy({createRadialGradient(...args){sink(...args);return {addColorStop:sink}}},{get(o,k){return o[k]||sink}})
function make(index,id,peaceful=false,age=0){
 const r=makeRoom(index,id);populate(r)
 const g={region:index,current:r,p:createPlayer(360,157),state:{},opts:{peaceful},grace:0,pace:1,hero:'wanderer',prompt:sink,say:sink,emit:sink,near(){return null},fx(name){if(name==='bite')if(--this.p.food===0)this.lose(arguments[5])},lose(text){this.done=text}}
 for(let i=0;i<age;i++)nextCycle(g)
 g.p.food=2;enter(g);return g
}
function tick(g,secs){for(let n=0;n<secs*60;n++)update(g,{},1/60)}
test('All climates and era ledges draw across each room and are stable on reentry',()=>{
 let decks=0;const kinds=new Set()
 for(let age of [0,3,6]){
 for(let i=0;i<regions.length;i++)for(let j=0;j<roomCount(i);j++){
 const g=make(i,j,false,age),r=g.current,f=r.climateField
 assert.ok(describe(g).length)
 kinds.add(f.kind)
 if(f.deck)decks++
 if(f.kind==='ash')assert(f.vents.length)
 if(f.kind==='spores')assert(f.beds.length)
 assert.equal(r.platforms.filter(a=>a.eraDeck).length,Number(!!f.deck))
 enter(g)
 assert.equal(r.platforms.filter(a=>a.eraDeck).length,Number(!!f.deck))
 for(let n=0;n<20;n++){
  update(g,{},1/60)
  stepPlayer(g.p,r,{},1/60)
  updateFauna(r,g.p,1/60)
 }
 draw(canvas,g)
 assert(Number.isFinite(g.p.x)&&Number.isFinite(g.p.y))
 }
 }
 assert(kinds.size===7);assert(decks>=250)
})
test('Freeze exposure, cover recovery, footprints, thermal wrap and accessibility',()=>{
 const g=make(3,0)
 g.p.x=400;g.p.y=g.current.top+33
 tick(g,8)
 assert(g.exposure.value>.22)
 const a=g.current.climateField.drifts[0]
 assert(a.depth>1)
 g.p.x=a.x;g.p.y=a.y;g.p.grounded=true;g.p.crouching=true;g.p.tunnel=true
 tick(g,8)
 assert.equal(g.exposure.value,0)
 assert(a.depth<1)
 g.p.x=400;g.p.y=g.current.top+33;g.p.tunnel=false;g.p.grounded=false;g.warmth=6
 tick(g,4)
 assert.equal(g.exposure.value,0)
 g.warmth=0;g.opts.peaceful=true;tick(g,90)
 assert.equal(g.p.food,2)
 assert.equal(g.exposure.value,0)
 g.opts.peaceful=false;tick(g,22)
 assert(g.p.food===1)
})
test('Current responds to depth, swimming ability, grip and peace',()=>{
 const g=make(6,0)
 g.current.platforms=[]
 g.p.y=g.current.water+61;g.p.swimming=true
 tick(g,1)
 const x=g.p.x
 assert(abs(x-360)>9)
 g.p.onPole={};tick(g,1);assert.equal(g.p.x,x)
 g.p.onPole=null;g.opts.peaceful=true
 tick(g,1);assert.equal(g.p.x,x)
 function abs(x){return Math.abs(x)}
})
test('Spread follows actual roads, surviving saves and stopping at a filter',()=>{
 const g=make(5,0), f=g.current.climateField
 assert.equal(f.level,2)
 nextCycle(g)
 assert.equal(g.state.climate.levels[1],1)
 g.state=JSON.parse(JSON.stringify(g.state))
 enter(g)
 assert.equal(f.level,3)
 Object.assign(g.p,f.sites[0])
 const keys={usePressed:true}
 update(g,keys,1/60)
 assert.equal(keys.usePressed,false)
 assert.equal(f.level,-1)
 draw(canvas,g)
 for(let k=0;k<12;k++)nextCycle(g)
 assert.equal(g.state.climate.levels[5],-1)
})
test('Toxic clouds and steam jets are timed and damaging',()=>{
 for(let [i,j] of [[1,2],[5,0]]){
 const g=make(i,j), f=g.current.climateField
 const point=f.vents[0]||f.beds[0]
 g.p.x=point.x;g.p.y=point.y
 let on=false,off=false
 for(let t=0;t<780;t++){
  update(g,{},1/60)
  if(f.jet>0)on=true;else off=true
 }
 if(i===1)assert(on&&off)
 assert(g.p.food<2)
 }
})
