import test from 'node:test'
import assert from 'node:assert/strict'
import * as hand from '../dist/hands.js'
import {createPlayer,stepPlayer} from '../dist/player.js'
import {makeDen,makeRoom,roomCount} from '../dist/world.js'
import {populate} from '../dist/fauna.js'

function game(hero='wanderer',state={}){
 const r={loose:[],platforms:[{x:0,y:340,w:960,h:200,solid:true}],poles:[],water:600,fauna:{hunters:[]}}
 const g={p:createPlayer(100,340),current:r,hero,state,opts:{},throwWait:0,rocks:[],t:0,
  emit(){},say(){},spray(){},near(){},prompt(){},fx(e){if(e==='eat')g.p.food++},
  offer(h){h.trust=(h.trust||0)+1}}
 g.p.grounded=true;hand.init(g);hand.enter(g)
 return g
}
function tick(g,k={},n=1){
 for(let j=0;j<n;j++){
  g.t+=1/120;g.throwWait-=1/120
  hand.step(g,k,1/120)
 }
}
const attack=g=>tick(g,{throwPressed:true})
function addHunter(g,dir=1){
 const h={x:205,y:340,kind:0,dir,uid:'test',stunned:0,
  spine:Array.from({length:17},(_,i)=>({x:205-dir*i*4,y:333}))}
 g.current.fauna.hunters.push(h);return h
}
test('Hands have a strict two-item limit. Swap, drop and retrieval conserve items.',()=>{
 const g=game()
 assert.equal(hand.active(g),'stone')
 assert(hand.take(g,'bait'));assert(!hand.take(g,'repeller'))
 assert.deepEqual(g.state.hands,['bait','stone'])
 assert(hand.swap(g));assert.equal(hand.active(g),'stone')
 assert(hand.remove(g,'bait'));assert.equal(g.p.food,0);assert(!hand.remove(g,'bait'))
 assert(hand.drop(g));assert.deepEqual(g.state.hands,[null,null])
 tick(g,{},60)
 const a=g.current.loose[0];assert.equal(a.type,'stone');assert(a.landed)
 g.p.x=a.x;tick(g,{usePressed:true})
 assert.equal(hand.active(g),'stone');assert.equal(g.current.loose.length,0)
 assert(!hand.take(g,'invalid'))
})
test('A stone is spent once and can be collected after landing. Every animal can swipe with a free hand.',()=>{
 const g=game()
 attack(g);assert.equal(g.rocks.length,1);assert(!hand.active(g))
 const a=g.rocks[0];assert.equal(a,g.current.loose[0])
 hand.take(g,'bait');attack(g);assert.equal(hand.active(g),'bait')
 hand.remove(g,'bait');tick(g,{},150)
 assert(a.landed);assert.equal(g.rocks.length,0)
 attack(g);assert.equal(g.rocks.length,0)
 g.p.x=a.x;tick(g,{usePressed:true})
 assert.equal(hand.active(g),'stone')
 for(const hero of ['wanderer','glider','galago','stoat','otter']){
  const c=game(hero),k={throwPressed:true}
  assert.equal(hand.active(c),'stone')
  hand.remove(c);tick(c,k)
  assert(!k.throwPressed&&c.p.swipe)
  assert.equal(c.rocks.length,0)
 }
})
test('A lodged spear supports player weight, is retrievable, and leaves no invisible footing',()=>{
 for(const dir of [1,-1]){
  const g=game();g.p.facing=dir
  g.p.x=dir===1?100:410
  g.current.platforms.push({solid:true,x:240,y:90,w:30,h:250})
  hand.take(g,'spear');attack(g);tick(g,{},50)
  const a=g.current.loose[0]
  assert(a.planted&&a.grip);assert.equal(g.rocks.length,0)
  assert.equal(g.current.platforms.length,3)
  const before=a.grip;hand.enter(g);tick(g)
  assert(!g.current.platforms.includes(before));assert.equal(g.current.platforms.length,3)
  g.p=createPlayer(a.x-dir*24,a.y-18)
  for(let i=0;i<35;i++)stepPlayer(g.p,g.current,{},1/120,()=>{})
  assert.equal(g.p.floor,a.grip)
  tick(g,{usePressed:true})
  assert.equal(hand.active(g),'spear');assert.equal(g.current.platforms.length,2)
  for(let i=0;i<25;i++)stepPlayer(g.p,g.current,{},1/120,()=>{})
  assert.equal(g.p.y,340)
 }
})
test('A head deflects a spear. A flank is wounded, releases its spear and can be hit again.',()=>{
 const front=game(),guard=addHunter(front,-1)
 hand.take(front,'spear');attack(front);tick(front,{},30)
 assert(!guard.wounds);assert(guard.stunned>0)
 const back=game(),h=addHunter(back)
 hand.take(back,'spear');attack(back);tick(back,{},25)
 const a=back.current.loose[0];assert.equal(a.pinned,h.uid);assert.equal(h.wounds,1)
 back.p.x=a.x;tick(back,{usePressed:true});assert.equal(hand.active(back),'spear')
 back.p.x=102;tick(back,{},65);attack(back);tick(back,{},25)
 assert(h.dead);assert(back.current.loose.some(a=>a.type==='bait'))
})
test('Bait feeds a hunter. Hand equipment breaks a hold once.',()=>{
 const g=game(),h=addHunter(g)
 hand.take(g,'bait');attack(g);tick(g,{},43)
 assert.equal(h.trust,1);assert.equal(g.current.loose.length,0)
 tick(g,{},40);assert(hand.escape(g,h));assert(h.stunned)
 assert(!hand.escape(g,h));assert.equal(g.current.loose.length,1)
})
test('Repeller drops only once from an airborne hunter, and scares small hunters only in range',()=>{
 const g=game(),h=addHunter(g)
 const v=g.current.fauna.sky={x:203,y:329,dir:-1,mode:'dive'}
 attack(g);tick(g,{},90)
 assert(v.spentRepeller);assert(!hand.knockRepeller(g,v))
 assert.equal(g.current.loose.filter(a=>a.type==='repeller').length,1)
 const a=g.current.loose.find(a=>a.type==='repeller')
 g.p.x=a.x;tick(g,{usePressed:true});tick(g)
 assert.equal(hand.active(g),'repeller');assert(h.fleeRepeller>0)
 h.fleeRepeller=0;h.kind=1;tick(g);assert.equal(h.fleeRepeller,0)
 h.kind=0;h.x=890;tick(g);assert.equal(h.fleeRepeller,0)
})
test('The same object can be stored in a specific shelter through save and reload',()=>{
 const g=game();hand.take(g,'bait')
 function shelter(g,index){
  g.current=makeDen(0,index);g.den=true;hand.enter(g)
  Object.assign(g.p,g.current.nest)
 }
 shelter(g,1);hand.drop(g);tick(g,{},50)
 const s=JSON.parse(JSON.stringify(g.state)),resumed=game('wanderer',s)
 shelter(resumed,6);assert.equal(resumed.current.loose.length,0)
 shelter(resumed,1);assert.equal(resumed.current.loose[0].type,'bait')
 resumed.p.x=resumed.current.loose[0].x;tick(resumed,{usePressed:true})
 assert.deepEqual(resumed.state.hands,['bait','stone'])
 assert.equal(resumed.state.lockers[resumed.current.id].length,0)
})
test('Room stock has clear footing and does not respawn on a revisit',()=>{
 const g=game()
 for(let region=0;region<12;region++)for(let i=0;i<roomCount(region);i++){
  const r=makeRoom(region,i)
  populate(r);g.current=r;hand.enter(g)
  assert(r.loose.length)
  for(const a of r.loose){
   assert.notEqual(a.type,'pearl')
   assert(!r.platforms.some(q=>q.solid&&a.x>q.x&&a.x<q.x+q.w&&a.y>q.y&&a.y<q.y+q.h))
   assert(!r.exits.some(p=>Math.hypot(a.x-p.x,a.y-p.y)<34))
  }
  r.loose.length=0;hand.enter(g);assert.equal(r.loose.length,0)
 }
})
test('Spear fishing pins a single fish. The shaft sinks, then bait floats free on retrieval.',()=>{
 const g=game()
 g.current.water=251
 g.current.fauna.fish=[{x:141,y:289},{x:152,y:289}]
 g.p.y=304;g.p.swimming=true;g.p.grounded=false
 hand.take(g,'spear')
 attack(g);assert.equal(g.p.noise,1);tick(g,{},115)
 const spear=g.current.loose.find(a=>a.type==='spear')
 const bait=g.current.loose.find(a=>a.type==='bait')
 assert.equal(g.current.fauna.fish.filter(a=>a.spent).length,1)
 assert(spear.landed&&spear.y===338)
 assert.equal(bait.pin,spear);assert.equal(bait.y,spear.y-6)
 g.p.x=spear.x;g.p.y=spear.y
 tick(g,{usePressed:true})
 assert.equal(hand.active(g),'spear')
 tick(g,{},60)
 assert(!bait.pin);assert(bait.y<310)
 hand.remove(g,'stone')
 g.p.y=bait.y+10;tick(g,{usePressed:true})
 assert.deepEqual(g.state.hands,['bait','spear'])
 assert.equal(g.current.loose.length,0)
})

test('Legacy equipment in hands and storage keeps its original behavior',()=>{
 const g=game('wanderer',{hands:['mask','spear'],lockers:{291:[{type:'mask',x:92,y:17}]}})
 assert.equal(hand.active(g),'repeller')
 assert.deepEqual(g.state.lockers[291],[{type:'repeller',x:92,y:17}])
 const again=game('wanderer',structuredClone(g.state))
 assert.deepEqual(again.state.hands,['repeller','spear'])
 assert.deepEqual(again.state.lockers,g.state.lockers)
})

test('Retired tokens in hands and lockers become throwable bait',()=>{
 const g=game('wanderer',{hands:['pearl','stone'],lockers:{84:[{type:'pearl',x:102,y:300}]}})
 assert.deepEqual(g.state.hands,['bait','stone'])
 assert.deepEqual(g.state.lockers[84],[{type:'bait',x:102,y:300}])
 assert(!hand.take(g,'pearl'))
})
