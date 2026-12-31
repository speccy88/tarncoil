import assert from 'node:assert/strict'
import {makeRoom,roomCount} from '../dist/world.js'
import {createPlayer,stepPlayer} from '../dist/player.js'
import {enter,update,draw} from '../dist/tides.js'
function game(i,j,peaceful=false){
 const g={opts:{peaceful},current:makeRoom(i,j),p:createPlayer(333,220),fx(ev,x,y,a){if(ev==='bite')g.hit=a},spray(){},say(){},near(){return null},emit(){},prompt(t){g.hint=t},threat:0,air:4,rocks:[]}
 enter(g)
 return g
}
const ctx=new Proxy({createRadialGradient(){return{addColorStop(){}}}},{get:(a,k)=>k in a?a[k]:(...v)=>v.forEach(x=>typeof x==='number'&&assert.ok(Number.isFinite(x)))})
const dt=1/60
let pipes=0
for(const i of [4,5,6])for(let j=0;j<roomCount(i);j++){
 const g=game(i,j),r=g.current,s=r.tides
 enter(g)
 const solid=(x,y,b=0)=>r.platforms.some(q=>q.solid&&x+b>q.x&&x-b<q.x+q.w&&y+b>q.y&&y-b<q.y+q.h)
 for(const a of [s.fin,s.bell,s.reed,s.skip,s.school,...s.arms].filter(Boolean)){
   assert(!solid(a.x,a.y),'bad spawn '+i+' '+j)
 }
 for(const [x,y]of s.air)assert(!solid(x,y+12,7),'bad air '+i+' '+j)
 for(const p of r.pipes.filter(a=>a.siphon)){
   pipes++
   for(const e of [p.path[0],p.path.at(-1)]){
     assert(!solid(e.x,e.y-9,8))
     assert(solid(e.x,e.y+1))
     assert(e.y>r.water+25)
   }
 }
 for(let n=0;n<420;n++){
   g.p.x=480+Math.sin(n/120)*190
   g.p.y=Math.min(450,r.water+10)
   g.p.vx=95
   update(g,{},dt)
   if(n%30===0)draw(ctx,g)
 }
 const peaceful=game(i,j,true)
 const ps=peaceful.current.tides
 assert(!ps.maw&&!ps.bell&&!ps.skip&&!ps.reed&&!ps.mites.length&&!ps.arms.length)
 if(i===6&&!r.subregion)assert(ps.fin)
}
assert.equal(pipes,5)
{
 const g=game(6,4,true),f=g.current.tides.fin
 g.p=createPlayer(f.x,f.y);const k={usePressed:true}
 update(g,k,dt)
 assert(f.ride&&!k.usePressed)
 const keys={right:true}
 for(let i=0;i<28;i++){
   update(g,keys,dt)
   stepPlayer(g.p,g.current,keys,dt)
 }
 assert(g.p.vx>250)
 update(g,{jumpPressed:true},dt)
 assert(g.p.vy<-620&&!f.ride)
}
{
 const g=game(4,0)
 g.p=createPlayer(386,413)
 update(g,{},dt)
 assert(g.air>=6)
 const s=g.current.tides
 s.safe=0;g.p=createPlayer(s.school.x,s.school.y+11)
 for(let i=0;i<120;i++)update(g,{},dt)
 assert(s.mites.some(m=>m.grip)&&g.p.vy>10)
 update(g,{jumpPressed:true},dt)
 assert(s.mites.every(m=>!m.grip))
}
{
 const g=game(5,0)
 g.current.tides.safe=0
 g.p=createPlayer(247,320)
 for(let i=0;i<90;i++)update(g,{},dt)
 assert(g.disarmed>0)
}
{
 const g=game(6,7),s=g.current.tides
 s.safe=0
 g.p=createPlayer(s.maw.x+145,s.maw.y+11)
 for(let i=0;i<180;i++)update(g,{},dt)
 assert.equal(g.hit,'Dredger')
}
{
 const g=game(6,4),s=g.current.tides
 s.safe=0
 g.p=createPlayer(s.reed.x,s.reed.y-101)
 for(let i=0;i<90;i++)update(g,{},dt)
 assert.equal(g.hit,undefined)
 g.p.vx=110
 for(let i=0;i<90;i++)update(g,{},dt)
 assert.equal(g.hit,'Snare reed')
}
{
 const g=game(5,8),s=g.current.tides
 s.safe=0
 g.p=createPlayer(s.bell.x+85,s.bell.y+11);g.p.vx=120
 for(let i=0;i<180;i++)update(g,{},dt)
 assert.equal(g.hit,'Bell anemone')
}
console.log('Wet region tests passed')
