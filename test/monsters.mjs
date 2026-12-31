import assert from 'node:assert/strict'
import test from 'node:test'
import {makeRoom,regions,roomCount} from '../dist/world.js'
import {targets} from '../dist/combat.js'
import {dive} from '../dist/hands.js'
import {Campaign} from '../dist/campaign.js'
import {statue} from '../dist/abilities.js'
import {populate} from '../dist/fauna.js'
import {enter,draw,update,hurt,species} from '../dist/monsters.js'
function create(r){
 const events=[],g={p:{x:74,y:386,vx:0,vy:0},current:r,shrine:statue(r),opts:{},threat:0,
  fx:a=>events.push(a),emit:(_,a)=>events.push(a),spray:()=>{},events}
 populate(r)
 enter(g)
 return g
}
function trial(kind){
 for(let id=401;id<1300;id++){
  const r={region:kind<8?12+kind:[17,19,16,18][kind-8],id,index:8,
   width:1248,height:740,top:-200,platforms:[{x:50,y:386,w:1198,h:40,solid:true}],
   poles:[],berries:[],water:600,exits:[],pipes:[]}
  const g=create(r)
  if(r.beasts[0]?.kind!==kind)continue
  r.beasts=r.beastRoster=[r.beasts[0]]
  const m=r.beasts[0]
  m.x=m.home=600
  g.p.x=m.x+(kind===9?0:kind===3?43:92)
  return [g,m]
 }
 assert.fail('No test habitat for '+species[kind].name)
}
function run(g,n){
 for(let i=0;i<n;i++)update(g,1/120)
}
test('Hostile residents are varied and reachable, with no spawn camping or crowding',()=>{
 const kinds=new Set(),districts=new Set()
 let elite=0,double=0,quiet=0
 for(const region of regions.keys())for(let i=0;i<roomCount(region);i++){
  const r=makeRoom(region,i)
  const g=create(r)
  assert(r.beasts.length<=2)
  if(!r.beasts.length)quiet++
  if(r.beasts.length===2)double++
  if(r.region>=12&&r.hidden)assert(r.beasts[0].elite)
  for(const m of r.beasts){
   kinds.add(m.kind);districts.add(region)
   if(m.elite){elite++;assert.equal(m.maxHp,5)}
   for(const a of [...r.exits,r.shelter,...r.pipes.flatMap(p=>[p.path[0],p.path.at(-1)])].filter(Boolean))
    assert(Math.hypot(m.x-a.x,m.y-a.y+16)>=100)
  }
  for(let frame=0;frame<220;frame++){
   if(r.beasts.length)Object.assign(g.p,{x:r.beasts[0].home+14,y:r.beasts[0].floor})
   update(g,1/60)
   for(const m of r.beasts){
    assert(m.x>=m.l&&m.x<=m.h&&m.y>=r.top&&m.y<m.floor)
    assert(!r.platforms.some(a=>a.solid&&m.x>a.x&&m.x<a.x+a.w&&m.y>a.y&&m.y<a.y+a.h))
   }
  }
 }
 assert.equal(kinds.size,12)
 assert.equal(districts.size,regions.length)
 assert.equal(elite,16)
 assert(double>0&&double<45&&quiet>100)
})
test('All twelve species give a warning before attack, follow through and recover',()=>{
 for(const k of species.keys()){
  const [g,m]=trial(k)
  run(g,120)
  assert.deepEqual(g.events,[])
  run(g,36)
  assert.equal(m.mode,'warning',m.name)
  assert.deepEqual(g.events,['warn'])
  const target=m.tx
  g.p.x=m.x-220
  run(g,18)
  assert.equal(m.tx,target)
  g.p.x=target
  for(let n=0;n<220&&m.mode!=='attack';n++)run(g,1)
  assert.equal(m.mode,'attack',m.name)
  // The moth deliberately shoots around the line of sight. Step into one
  // of the two different paths to check contact, rather than the safe gap.
  if(k===10){
   assert.equal(g.current.bolts.length,2)
   const b=g.current.bolts[0]
   g.p.x=b.x+b.vx*.36;g.p.y=b.y+15+b.vy*.36
  }
  run(g,146)
  assert.equal(m.mode,'rest',m.name)
  assert(g.events.includes('bite'),m.name+' had no attack')
 }
})
test('Detection, warning and collision respect solid walls, cover, invulnerability, and God mode',()=>{
 for(const k of [0,1,2,6,8,11]){
  const [g,m]=trial(k)
  g.p.concealed=true
  run(g,155)
  assert.deepEqual(g.events,[])
  g.p.concealed=false
  g.current.platforms.push({x:m.x+39,y:0,w:3,h:386,solid:true})
  run(g,22)
  assert.deepEqual(g.events,[])
  g.current.platforms.pop()
  g.god=true
  run(g,450)
  assert(!g.events.includes('bite'))
  assert(g.events.includes('warn'))
 }
})
test('Hits interrupt lunges, dead enemies never attack or respawn on revisits, and peaceful toggles are reversible',()=>{
 for(const k of species.keys()){
  const [g,m]=trial(k)
  run(g,163)
  assert(hurt(g,m,1,1))
  assert(m.stunned>0&&m.hit>0&&m.mode==='rest')
  assert.equal(m.maxHp-m.hp,1)
  g.opts.peaceful=true;enter(g)
  assert.deepEqual(g.current.beasts,[])
  assert(!hurt(g,m,1,-1))
  draw(null,g)
  g.opts.peaceful=false;enter(g)
  assert.equal(g.current.beasts[0],m)
  assert.equal(m.maxHp-m.hp,1)
  run(g,160)
  g.current.bolts.push({owner:m})
  assert(hurt(g,m,2,-1))
  assert(m.dead&&m.hp===0)
  assert(!hurt(g,m,4,-1))
  assert.equal(g.events.filter(a=>a==='defeat').length,1)
  assert.equal(g.current.bolts.length,0)
  run(g,200)
  assert(!g.events.includes('bite'))
  enter(g)
  assert.equal(g.current.beasts.length,0)
 }
})
test('Holding Down while falling strikes each species once and rebounds, including on touch',()=>{
 for(const k of species.keys()){
  const [g,m]=trial(k)
  const keys={down:true,touch:k%2===0}
  Object.assign(g.p,{x:m.x,y:m.y-m.radius-6,vy:248})
  update(g,1/60,keys,dive,targets)
  assert.equal(m.hp,m.maxHp-2)
  assert(g.p.vy<0&&g.p.invuln>0&&g.current.rebound)
  assert(g.events.includes('jump'))
  for(let i=0;i<18;i++)update(g,1/60,keys,dive,targets)
  assert.equal(m.hp,m.maxHp-2)
  assert(!g.current.rebound)
 }
})
test('Aerial strikes cannot start on poles, through grates or during ordinary movement',()=>{
 for(const blocked of ['keys','pole','grate','wall','rise','attached','grounded','swimming','drop']){
  const [g,m]=trial(0)
  Object.assign(g.p,{x:m.x+7,y:m.y-m.radius-8,vy:260})
  if(blocked==='pole')g.current.poles.push({x:m.x+3,top:m.y-19,bottom:m.y-3})
  if(['grate','wall'].includes(blocked))g.current.platforms.push({x:m.x-6,w:16,y:m.y-10,h:2,solid:blocked==='wall'})
  if(blocked==='rise')g.p.vy=-220
  if(blocked==='attached')g.p.onPole={}
  g.p.swimming=blocked==='swimming'
  g.p.grounded=blocked==='grounded'
  g.p.drop=blocked==='drop'?.1:0
  update(g,1/60,{down:blocked!=='keys'},dive,targets)
  assert.equal(m.hp,m.maxHp,blocked)
 }
})
test('Campaign applies downward attacks to established enemies in rooms without new species',()=>{
 const g=new Campaign({cycleSeconds:400},null,()=>{})
 g.begin()
 g.enter(0,12,0)
 assert.equal(g.current.beasts.length,0)
 const target=[...targets(g)].find(q=>q.key==='hunter')
 assert(target)
 Object.assign(g.p,{x:target.x,y:target.y-target.radius-10,vy:276})
 g.advance(1/120,{down:true,touch:true})
 assert(g.current.rebound&&g.p.vy<0&&target.m.wounds>0)
})
