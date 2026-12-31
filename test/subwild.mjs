import {test} from 'node:test'
import assert from 'node:assert/strict'
import {draw,update} from '../dist/subwild.js'
import {subregions} from '../dist/subregions.js'
import {makeRoom} from '../dist/world.js'

function context(){
 const finite=(...values)=>{
  for(const v of values)if(typeof v==='number')assert(Number.isFinite(v),'Creature canvas coordinates must stay finite')
 }
 return new Proxy({
  depth:0,globalAlpha:1,save(){this.depth++},restore(){this.depth--},
  createRadialGradient(...args){finite(...args);return {addColorStop(){}}},
  translate(x,y){finite(x,y);this.body={x,y}}
 },{get:(o,k)=>o[k]??finite})
}
function stage(room,opts={}){
 return {current:room,grace:0,opts,p:{x:480,y:300,vx:0,vy:0},hits:0,warns:0,air:1,maxAir:6,
   hintTime:-1,say(s){this.tip=s},fx(k){if(k==='bite')this.hits++;if(k==='warn')this.warns++},spray(){},rocks:[]}
}
function chamber(id,opts){
 return stage({id:31,subregion:{id},platforms:[{x:340,y:300,w:280,h:34,solid:true}],
  exits:[],pipes:[],water:id==='lagoon'?209:600},opts)
}
function run(g,frames){
 for(let i=0;i<frames;i++)update(g,1/120)
}
test('All subregion layouts have a resident with a finite motion path',()=>{
 const tips=new Set()
 for(const subregion of subregions){
  for(let local=0;local<subregion.count;local++){
   const g=stage(makeRoom(subregion.region,subregion.start+local))
   const c=context()
   for(let i=0;i<32;i++){
    run(g,30)
    draw(c,g)
    assert.equal(c.depth,0)
    assert(c.body.x>0&&c.body.x<960&&c.body.y>0&&c.body.y<540)
    g.p.x=c.body.x;g.p.y=c.body.y+13;g.p.vx=96
    g.p.swimming=g.p.y>g.current.water
   }
   if(g.tip)tips.add(g.tip)
  }
 }
 assert.equal(tips.size,12)
})
test('Gate protection, concealment and peaceful mode prevent new creature damage. God mode never receives knockback.',()=>{
 for(const s of subregions){
  for(const kind of ['god','peaceful','gate','cover']){
   const g=chamber(s.id,{peaceful:kind==='peaceful'})
   g.god=kind==='god'
   if(kind==='gate')g.current.exits.push({x:480,y:300})
   g.p.concealed=kind==='cover'
   g.p.vx=100
   run(g,1800)
   assert.equal(g.hits,0,s.id)
   if(!g.god)assert.equal(g.warns,0)
   assert.equal(g.p.vx,100)
   assert.equal(g.p.vy,0)
  }
 }
})
test('An aimed projectile stuns a spindle crab before it can drop',()=>{
 const g=chamber('hoist'),c=context()
 run(g,200)
 assert.equal(g.warns,1)
 draw(c,g)
 g.rocks=[{...c.body,type:'stone'}]
 run(g,160)
 assert.equal(g.rocks.length,0)
 assert.equal(g.hits,0)
 run(g,520)
 assert(g.hits>0)
})
test('Tide bells refill a diver’s air, ribbon mimics reset throwing cooldowns and let a swimmer boost again',()=>{
 const lagoon=chamber('lagoon',{peaceful:true})
 lagoon.p.y=246;lagoon.p.swimming=true
 run(lagoon,430)
 assert.equal(lagoon.air,lagoon.maxAir)
 const memory=chamber('ferrite')
 memory.heights={boost:.4}
 memory.throwWait=2;memory.p.y=240
 run(memory,480)
 assert.equal(memory.throwWait,0)
 assert.equal(memory.heights.boost,0)
})
