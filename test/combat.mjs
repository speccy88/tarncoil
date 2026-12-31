import test from 'node:test'
import assert from 'node:assert/strict'
import * as hands from '../dist/hands.js'
import * as forms from '../dist/forms.js'
import * as monsters from '../dist/monsters.js'
import * as heights from '../dist/heights.js'
import {roomCount,regions} from '../dist/world.js'
import {Campaign} from '../dist/campaign.js'

function room(hero='wanderer',width=960,y=360){
 const p={x:100,y,facing:1,grounded:true,food:0}
 const r={width,top:-300,loose:[],water:600,bolts:[],beasts:[],fauna:{hunters:[],bats:[]},
  platforms:[{x:0,y,w:width,h:90,solid:true}]}
 const g={p,current:r,t:0,hero,opts:{},throwWait:0,rocks:[],state:{hands:[null,null]},events:[],
  emit(a,b){g.events.push(b)},say(){},spray(){},near(){},prompt(){},fx(e){if(e==='eat')p.food++}}
 hands.init(g);forms.equip(g,hero)
 return g
}
function add(g,x=213,hp=2){
 const m={kind:0,x,y:g.p.y-17,radius:13,hp,maxHp:hp,home:x,base:g.p.y-17}
 const r=g.current
 r.beasts.push(m);r.beastRoster=r.beasts
 return m
}
function beat(g,k={},dt=1/60){
 g.t+=dt;g.throwWait-=dt
 hands.step(g,k,dt)
}
function fire(g,type,dir={},n=36){
 if(type)assert(hands.take(g,type))
 beat(g,{throwPressed:true,...dir})
 for(let j=0;j<n;j++)beat(g)
}
test('A stone hurts a new predator, an empty-hand attack finishes it, and it stays dead on re-entry',()=>{
 const g=room(),m=add(g)
 fire(g,'stone')
 assert.equal(m.hp,1)
 assert.equal(g.rocks.length,0)
 assert(g.current.loose.some(a=>a.type==='stone'))
 g.p.x=m.x-41
 fire(g)
 assert(m.dead)
 assert.equal(g.events.filter(e=>e==='defeat').length,1)
 monsters.enter(g)
 assert.equal(g.current.beasts.length,0)
})
test('Swipes respect direction and cooldown. Hits cannot pass through masonry or harm companions.',()=>{
 const g=room(),m=add(g,137)
 const friend={x:118,y:360,kind:0,befriended:true,wounds:0}
 g.current.fauna.hunters.push(friend)
 g.p.facing=-1;fire(g);assert.equal(m.hp,2)
 g.p.facing=1
 g.current.platforms.push({x:122,w:4,y:300,h:60,solid:true})
 fire(g);assert.equal(m.hp,2)
 g.current.platforms.pop()
 fire(g,null,{},0);fire(g,null,{},0)
 assert.equal(m.hp,1)
 g.opts.peaceful=true
 hands.shock(g,110,352,100);assert.equal(m.hp,1)
 g.opts.peaceful=false;hands.shock(g,110,352,100)
 assert(m.dead)
 assert.equal(friend.wounds,0)
 assert(!friend.stunned)
})
test('Aiming assistance reaches an elevated target in an extended room without leaving a phantom shot',()=>{
 const g=room('wanderer',1480,-118)
 g.p.x=1050
 const m=add(g,1235)
 m.y-=40
 fire(g,'spear')
 assert(m.dead);assert.equal(g.rocks.length,0)
 assert(g.current.loose[0].x>960)
})
test('Thin walls block fast shots. Defeating an enemy never adds life.',()=>{
 const h=room('otter'),a=add(h,160,1)
 h.current.platforms.push({x:119,y:252,w:2,h:108,solid:true})
 assert(hands.take(h,'stone'))
 beat(h,{throwPressed:true},.1);assert.equal(a.hp,1)
 h.current.platforms.pop();h.throwWait=0
 fire(h,'spear')
 assert(a.dead);assert.equal(h.p.food,0)
})
test('The old flying hunter drops only one repeller before defeat. Friendly ferries remain safe.',()=>{
 const g=room()
 const v=g.current.fauna.sky={x:136,y:346,dir:1,mode:'aim'}
 g.current.tides={fin:{x:134,y:346},skip:{x:143,y:344,vx:0,vy:0},mites:[],arms:[]}
 for(let j=0;j<5;j++)fire(g)
 assert(v.dead&&g.current.fauna.skyKilled)
 assert.equal(g.current.fauna.sky,null)
 assert.equal(g.current.loose.filter(a=>a.type==='repeller').length,1)
 assert(!g.current.tides.skip)
 assert(!g.current.tides.fin.wounds)
})
test('A cleared spider colony stays cleared when the patrol simulation is reconstructed',()=>{
 const g=new Campaign({cycleSeconds:300},null,()=>{})
 g.begin()
 for(let i=0;i<15&&!g.heights?.spiders?.length;i++)g.enter(7,i,0)
 const spiders=g.heights.spiders
 assert(spiders.length)
 for(const a of spiders)hands.shock(g,a.x,a.y,10)
 assert(g.heights.spiders.length<spiders.length)
 const n=g.heights.spiders.length
 heights.enter(g)
 assert.equal(g.heights.spiders.length,n)
})
test('The new shellback census keeps every species and fewer than a fifth as many individuals',()=>{
 const g=new Campaign({cycleSeconds:300},null,()=>{})
 g.begin()
 const {herd}=g.state.ecology
 assert(herd.length>20&&herd.length<234*.2)
 const kinds=new Set()
 for(const r of regions.keys())for(let i=0;i<roomCount(r);i++){
  g.enter(r,i,0)
  if(r>=12)assert.equal(g.current.fauna.hunters.length,0)
  for(const h of g.current.fauna.hunters)kinds.add(h.kind)
 }
 assert.equal(kinds.size,7)
})
test('Campaign throws connect with ground and air predators at short range throughout the new regions',()=>{
 const g=new Campaign({cycleSeconds:-1},null,()=>{})
 g.begin()
 const ground=new Set(),air=new Set()
 for(let r=12;r<regions.length;r++)for(let i=0;i<roomCount(r);i++){
  g.enter(r,i,0)
  const b=g.current.beasts?.find(m=>m.x-m.l>67||m.h-m.x>67)
  if(!b)continue
  const dir=b.x-b.l>b.h-b.x?1:-1
  g.place({x:b.x-65*dir,y:b.floor},dir)
  g.state.hands=['stone',null];g.throwWait=0
  const up=b.floor-b.y>52
  g.advance(1/120,{throwPressed:true,up})
  for(let n=0;n<30;n++)g.advance(1/120,{})
  assert(b.hp<b.maxHp,g.current.name+' / '+b.name)
  const kinds=up?air:ground
  kinds.add(b.kind)
 }
 assert(ground.size>=3&&air.size>=3)
})
