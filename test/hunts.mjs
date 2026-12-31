import test from 'node:test'
import assert from 'node:assert/strict'
import {populate,makeShellback,updateFauna,stun} from '../dist/fauna.js'
import {makeRoom,roomCount} from '../dist/world.js'

function habitat(kind=0,water=600){
 const room={id:7,index:7,region:1,platforms:[{x:90,y:300,w:780,h:36,solid:true}],risk:2,danger:2,
   berries:[],pipes:[],exits:[],poles:[],water}
 populate(room)
 const f=room.fauna
 f.age=3;f.hunters=[];f.bats=[];f.midges=[];f.fish=[]
 const p={x:420,y:300,facing:1,vx:0,vy:0,food:7,invuln:0}
 const add=(type,x)=>{
   const h=makeShellback(f,f.lanes[0],type)
   for(const n of h.spine)n.x+=x-h.x
   h.x=x;h.dir=h.face=1;h.nap=0;h.traits.patience=.7
   f.hunters.push(h);return h
 }
 const h=add(kind,300),events=[]
 function run(n=1){
   for(let i=0;i<n;i++)updateFauna(room,p,1/120,(...args)=>events.push(args))
 }
 return {room,f,h,p,run,add,events}
}

test('Hunters get reproducible traits and species suited to the terrain',()=>{
 const types=new Set(),traits=new Set()
 for(let i=0;i<12;i++)for(let j=0;j<roomCount(i);j++){
   const a=makeRoom(i,j),b=makeRoom(i,j);populate(a);populate(b)
   for(const [k,h] of a.fauna.hunters.entries()){
     types.add(h.kind)
     assert.equal(h.kind,b.fauna.hunters[k].kind)
     assert.deepEqual(h.traits,b.fauna.hunters[k].traits)
     assert.equal(Object.values(h.traits).length,6)
     assert(Object.values(h.traits).every(n=>n>=0&&n<=1))
     traits.add(JSON.stringify(h.traits))
     if(h.kind===6)assert(a.water<518)
   }
 }
 assert.equal(types.size,7);assert(traits.size>20&&traits.size<45)
})

test('A glow, vibration and sound can each expose a player. Masonry blocks vision',()=>{
 const {h,room,f,p,run}=habitat(1)
 p.x=536;h.traits.vigilance=0
 run();assert.equal(h.alert,0)
 p.glowing=true;run();assert.equal(h.cue,'light')
 p.glowing=false;h.alert=0
 const block={solid:true,x:350,y:0,w:30,h:300}
 room.platforms.push(block);f.walls.push(block)
 p.x=398;run();assert.equal(h.alert,0)
 p.noise=1;run();assert.equal(h.cue,'sound')
 room.platforms.pop();f.walls.pop()
 p.noise=0;p.x=155;p.vx=101;p.grounded=true;h.dir=1
 run();assert.equal(h.cue,'vibration')
 p.concealed=true;run();assert.equal(h.alert,0)
 p.concealed=false;p.x=h.x+5;run();assert.equal(h.cue,'contact')
})

test('Lash tracks a committed point and releases the player when they jump or cling to a pole',()=>{
 for(const exit of [{vy:-440},{onPole:{}},{hidden:true}]){
   const {p,h,run}=habitat()
   run(48);assert(h.tongue?.stuck);assert(p.vx<0)
   Object.assign(p,exit);run();assert(!h.tongue)
 }
 const {p,h,run}=habitat()
 run(15);p.y-=100;run(65)
 assert(!h.tongue);assert.equal(p.vx,0)
})

test('Camouflage breaks for an ambush. A blast leap can be dodged after takeoff',()=>{
 const a=habitat(4)
 a.p.hidden=true;a.run(100)
 assert(a.h.veil>.9)
 a.p.x=351;a.p.hidden=false;a.run(26)
 assert(a.h.windup>0);assert(a.h.veil<.2)
 const b=habitat(5)
 b.p.x=487;b.run(75)
 assert(b.h.leap?.blast);assert(b.h.y<300)
 b.p.x=170
 for(let i=0;i<80&&b.h.leap;i++)b.run()
 assert(!b.h.leap);assert(Math.abs(b.h.x-487)<4);assert(!b.events.some(e=>e[0]==='bite'))
})

test('Pack members relay a sighting to a distant flank while solitary hunters do not',()=>{
 const {h,f,p,run,add}=habitat(3)
 const mate=add(3,768),other=add(1,824)
 run()
 assert(h.alert>0);assert(mate.alert>0)
 assert(mate.goal>p.x&&mate.goal<mate.x)
 assert.equal(mate.cue,'pack')
 assert.equal(other.alert,0);assert.equal(f.hunters.length,3)
})

test('Companions break up attacks, rivals can steal meals, and repeller pressure forces retreat',()=>{
 const a=habitat(1)
 a.h.befriended=true;a.p.x=335
 const attacker=a.add(0,321)
 attacker.carrying=true
 a.h.traits.aggression=a.h.traits.courage=1
 a.run()
 assert(attacker.stunned>0);assert(a.h.clash>0)
 const b=habitat(1),other=b.add(4,317)
 b.h.traits.aggression=b.h.traits.courage=1
 other.chew=1.5
 b.run();assert(other.stunned>0);assert(b.h.meals===1)
 const c=habitat(3)
 c.h.fleeRepeller=.4;c.p.x=348;c.run(30)
 assert(c.h.x<295);assert(c.h.fleeRepeller<.2);assert.equal(c.h.alert,0)
})

test('Only an active hostile bite identifies a hunter. Carried prey stays under the grip controller',()=>{
 for(const mode of ['stunned','dead','carrying','befriended','toDen','normal']){
   const {p,h,run,events,room}=habitat(1)
   p.x=h.x+8
   if(mode==='stunned')stun(room,h.x,h.y-8)
   else if(mode==='toDen')h.toDen={x:h.lane.l,y:h.y}
   else if(mode!=='normal')h[mode]=true
   run(40)
   const bite=events.find(e=>e[0]==='bite')
   if(mode==='normal')assert.equal(bite?.[4],h)
   else assert(!bite)
   if(mode==='carrying')assert.equal(h.x,300)
   if(mode==='toDen')assert(h.x<300)
 }
})

test('Swimmers pursue fish in open water and the meal is finite',()=>{
 const {h,p,run,f}=habitat(6,364);p.hidden=true
 run()
 assert(h.swimming&&h.y>f.water)
 const fish={x:h.x+32,y:h.y-9,vx:10,phase:0}
 f.fish.push(fish)
 run(110);assert(fish.spent);assert.equal(h.meals,1)
 run(400);assert.equal(h.meals,1)
})

test('Climbers round the wall onto the ceiling, keep joints finite and return to the ledge',()=>{
 const {h,p,run}=habitat(2)
 p.hidden=true;h.x=h.lane.r-.1;h.nap=0
 let vertical=false,inverted=false
 for(let i=0;i<1650;i++){
   run()
   if(Math.abs(Math.sin(h.angle))>.96)vertical=true
   if(Math.cos(h.angle)<-.96&&h.y>336)inverted=true
   for(const b of [...h.spine,...h.feet])assert(Number.isFinite(b.x+b.y))
 }
 assert(vertical&&inverted);assert.equal(h.y,h.lane.y);assert.equal(h.angle,0);assert.equal(h.feet.length,4)
})

test('Ceiling hunters can let go over a lower perch and bite only after landing',()=>{
 const {h,p,run,f,room,events}=habitat(2)
 const floor={x:90,y:465,w:780,h:40,solid:true}
 room.platforms.push(floor);f.walls.push(floor)
 const lower={l:97,r:863,y:465}
 f.lanes.push(lower)
 p.hidden=true;h.x=h.lane.r-.1
 for(let n=0;n<500&&!(h.climb&&Math.cos(h.angle)<-.96&&h.x<820);n++)run()
 assert(h.climb);p.x=h.x;p.y=lower.y;p.hidden=false
 run();assert(h.leap?.drop)
 run(80)
 assert.equal(h.lane,lower)
 assert(events.some(e=>e[0]==='bite'))
})
