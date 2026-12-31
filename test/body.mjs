import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPlayer,stepPlayer,articulate} from '../dist/player.js'

const ground={x:0,y:400,w:960,h:180,solid:true}
const wall={x:390,y:240,w:38,h:160,solid:true}
function setup(x,y,solids=[],poles=[]){
 const p=createPlayer(x,y)
 const r={platforms:[ground,...solids],poles,water:600}
 const tick=(keys={},n=1)=>{
   for(let i=0;i<n;i++)stepPlayer(p,r,i?{...keys,jumpPressed:false}:keys,1/120)
   return p.body
 }
 return {p,r,tick}
}
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

test('The weighted torso reacts to braking and the tail retains momentum',()=>{
 const light=setup(150,400),full=setup(150,400)
 full.p.load=2
 full.p.hands=['spear','repeller']
 for(const f of [light,full]){f.tick({},60);f.tick({right:true},7)}
 assert(full.p.vx<light.p.vx)
 for(const f of [light,full])f.tick({right:true},23)
 assert.equal(full.p.vx,light.p.vx)
 const b=full.p.body
 assert(b.paws[0].x>full.p.x+8&&b.paws[1].x<full.p.x-6)
 assert(b.chest.invMass<light.p.body.chest.invMass)
 for(const f of [light,full])f.tick({},7)
 assert(full.p.vx>light.p.vx)
 assert(b.head.x-full.p.x>b.headX)
 assert.equal(length(full.p.tail[0],b.pelvis),0)
 const tip=full.p.tail.at(-1)
 assert(Math.abs(tip.vx)>15)
 full.tick({},90)
 assert(Math.abs(b.head.x-full.p.x-b.headX)<.2)
})

test('Feet stay planted on a running step and hands alternate pole contacts',()=>{
 const {p,tick}=setup(240,400,[],[{x:380,top:183,bottom:400}])
 let steps=0,grips=0
 tick({right:true},11)
 for(let i=0;i<51;i++){
   const j=p.body.feet.find(f=>f.planted)
   const old=j?.x
   tick({right:true})
   if(j?.planted&&j.x===old)steps++
 }
 assert(steps>30)
 tick({up:true},5)
 assert(p.onPole)
 for(let i=0;i<80;i++){
   const j=p.body.paws.find(f=>f.planted)
   const old=j?.y
   tick({up:true})
   if(j?.planted&&j.y===old)grips++
   for(const paw of p.body.paws) assert.equal(paw.x,p.onPole.x)
 }
 assert(grips>49)
 tick({up:true},125)
 assert(p.perched&&p.body.feet.every(f=>f.planted&&Math.abs(f.x-p.x)<=3))
})

test('The head, shoulders and pelvis clear solid walls and a prone passage',()=>{
 const boxes=[[8.1,6.8],[4.9,4.9],[5.6,5.6]]
 for(const height of [0,18,24]){
   const lintel={...wall,h:wall.h-height}
   const {p,tick}=setup(345,400,[lintel])
   for(let i=0;i<158;i++){
     const b=tick({right:true,touch:true})
     for(const [idx,j] of [b.head,b.chest,b.pelvis].entries()){
       const [a,d]=boxes[idx]
       assert(j.x+a<=lintel.x+.001||j.x-a>=lintel.x+lintel.w-.001||
         j.y-d>=lintel.y+lintel.h-.001||j.y+d<=lintel.y+.001)
       assert(j.y+d<=ground.y+.001)
     }
     assert(length(b.head,b.chest)<=11.6)
     assert(length(b.pelvis,b.chest)<=12.5)
   }
   assert(height?p.x>435:p.x===383)
 }
})

test('Captured limbs struggle while the external grip controls translation',()=>{
 const {p,r,tick}=setup(330,340)
 tick({},8)
 p.captured=true
 const x=p.x,y=p.y
 tick({jumpPressed:true,jump:true,right:true},6)
 assert.equal(p.x,x);assert.equal(p.y,y)
 const initial=p.body.paws[0].y-p.y
 for(let i=0;i<25;i++){
   p.clock+=1/120
   p.x-=1.5
   articulate(p,r,1/120)
 }
 assert(Math.abs(p.body.paws[0].y-p.y-initial)>1)
 assert.equal(length(p.tail[0],p.body.pelvis),0)
 for(let i=1;i<p.tail.length;i++)assert(length(p.tail[i-1],p.tail[i])<=3.051)
})

test('Jaw grip moves the same articulated torso used by the renderer until release',async()=>{
 const {seize,drag}=await import('../dist/grip.js')
 const {poseForDrawing}=await import('../dist/body.js')
 const {r,p,tick}=setup(340,400)
 tick({},35)
 const hunter={x:346,y:400,dir:1,uid:'aha',lane:{l:100,r:720,y:400},phase:0}
 r.fauna={hunters:[hunter]}
 const g={p,current:r,opts:{},emit(){},say(){},spray(){}}
 assert(seize(g,hunter))
 const oldX=p.x
 for(let frame=0;frame<120;frame++){
   drag(g,{},1/120)
   assert(p.captured)
   assert.equal(poseForDrawing(p,p.clock),p.body)
   assert(length(hunter,p.body.chest)<=23)
   assert(length(p.body.head,p.body.chest)<=11)
   assert.equal(length(p.tail[0],p.body.pelvis),0)
 }
 assert(Math.abs(p.x-oldX)>18)
 hunter.stunned=2
 drag(g,{},1/120)
 assert(!p.captured&&!g.capture&&p.vy<0)
 const releaseY=p.y;tick({},12)
 assert(p.y<releaseY-9)
})

test('Embertail keeps the red panda rings and dark tail tip while running and climbing',async()=>{
 const {drawPlayer}=await import('../dist/player.js')
 const {forms}=await import('../dist/forms.js')
 const hero='wanderer'
 const pole={x:310,top:95,bottom:400}
 assert(Object.hasOwn(forms,hero))
 const {p,tick}=setup(310,400,[],[pole])
 p.hero=hero
 function draw(player){
   const colors=new Set()
   let n=0,edge=Infinity,lowest=-Infinity,tipY=-Infinity
   drawPlayer({save(){},restore(){},fillRect(x,y,w,h){
     assert([x,y,w,h].every(Number.isFinite))
     colors.add(this.fillStyle)
     n+=w*h;edge=Math.min(x,edge);lowest=Math.max(y,lowest)
     if(this.fillStyle==='#35232a')tipY=Math.max(y,tipY)
   }},player)
   return {n,colors,edge,lowest,tipY}
 }
 tick({up:true},74)
 const climb=draw(p)
 assert(p.onPole&&!p.perched)
 assert(climb.tipY>p.y+26&&climb.lowest-climb.tipY<5,hero)
 assert(climb.colors.has('#df864b')&&climb.colors.has('#ad492e'),hero)
 assert.equal(draw({...p,hidden:true}).n,0)
 tick({up:true},210)
 tick({right:true,jump:true,jumpPressed:true},18)
 const leap=draw(p)
 assert(leap.colors.has('#ffffff')&&leap.colors.has('#35232a'),hero)
 tick({right:true},145)
 const running=draw(p)
 assert(running.n>350&&running.edge<p.x-25)
 const rest=draw({...p,tuck:1,sleeping:true})
 assert(!rest.colors.has('#ffffff')&&rest.edge>p.x-20)
})
