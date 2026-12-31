import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign,restore} from '../dist/campaign.js'
import {createPlayer,stepPlayer} from '../dist/player.js'
import {equip,forms} from '../dist/forms.js'

const solid=(x,y,w,h)=>({x,y,w,h,solid:true})
const floor=solid(0,450,1200,80)
const jump={jump:true,jumpPressed:true}
const species=['glider','galago','stoat','otter']
function fixture(id,y=450,scene={}){
 const p=createPlayer(140,y)
 const g={p,state:{}}
 equip(g,id)
 const room={platforms:[floor],water:600,poles:[],...scene}
 function tick(keys={},frames=1){
  for(let i=0;i<frames;i++)stepPlayer(p,room,{...keys,jumpPressed:i===0&&!!keys.jumpPressed},1/120)
  return p
 }
 return {p,g,room,tick}
}

test('Embertail is the default, and all newcomers retain their selection without unlocking gates',()=>{
 assert.equal(forms.wanderer.name,'Embertail')
 for(const id of species){
  const state=restore({hero:id})
  const g=new Campaign({peaceful:true,cycleSeconds:-1},state,()=>{})
  g.begin()
  assert.equal(g.p.hero,id)
  assert.equal(restore(g.state).hero,id)
  assert.deepEqual(g.p.abilities,[])
  const gate=g.current.exits.find(e=>e.room===12||e.to===1||e.to===12)
  g.place(gate)
  assert.equal(g.near().seal.id,'leap')
  g.advance(1/120,{usePressed:true})
  assert(!g.transit&&!g.p.hidden)
  assert.equal(g.current.id,0)
 }
})

for(const touch of [false,true]){
 const input=touch?'touch':'keyboard'
 test('Sail glides only on descent, can steer, and folds on release or landing via '+input,()=>{
  const {p,tick}=fixture('glider')
  tick({...jump,touch},15)
  assert(p.vy<0&&!p.gliding)
  tick({jump:true,right:true,touch},65)
  assert(p.gliding&&p.vy>0&&p.vy<100&&p.vx>0)
  tick({jump:true,left:true,touch},35)
  assert(p.gliding&&p.vx<0)
  tick({touch},10)
  assert(!p.gliding&&p.vy>180)
  tick({...jump,touch},95)
  assert(p.grounded&&!p.gliding)
  const pond=fixture('glider',280,{water:290})
  pond.tick({...jump,touch},40)
  assert(pond.p.swimming&&!pond.p.gliding)
 })
 test('Kito can spring higher from floors and poles, shorten a jump, and respect ceilings via '+input,()=>{
  const held={...jump,touch}
  const baseline=fixture('wanderer').tick(held,60)
  const high=fixture('galago').tick(held,60)
  assert(high.y<baseline.y-60)
  const short=fixture('galago')
  short.tick(held,3)
  short.tick({touch},30)
  assert(short.p.y>high.y+100)
  const pole={x:140,top:280,bottom:450}
  const perch=fixture('galago',280,{poles:[pole]})
  perch.tick({up:true,poleIntent:true,touch},5)
  assert(perch.p.perched)
  perch.tick(held,60)
  assert(!perch.p.onPole&&perch.p.y<105)
  const roof=fixture('galago',450,{platforms:[floor,solid(90,330,150,20)]})
  for(let i=0;i<72;i++)assert(roof.tick({touch,jump:true,jumpPressed:i===0}).y>=382)
 })
 test('Thimble sprints briefly, stops at walls and crawls through narrow gaps via '+input,()=>{
  const running={touch,right:true}
  const {p,tick}=fixture('stoat')
  tick(running,15)
  assert(p.dashing&&p.vx>340)
  tick(running,45)
  assert(!p.dashing&&p.vx===256)
  tick({touch},20)
  tick({touch,left:true},15)
  assert(p.dashing&&p.vx< -340)
  tick({...jump,touch,left:true})
  assert(!p.dashing&&!p.grounded)
  const wall=fixture('stoat',450,{platforms:[floor,solid(190,340,100,110)]})
  wall.tick(running,40)
  assert.equal(wall.p.x,183)
  assert(!wall.p.dashing)
  const passage={platforms:[floor,solid(185,340,250,90)]}
  const crawl={...running,down:!touch}
  const stoat=fixture('stoat',450,passage).tick(crawl,65)
  const panda=fixture('wanderer',450,passage).tick(crawl,65)
  assert(stoat.tunnel&&stoat.crouching&&stoat.x>panda.x+26)
 })
 test('Lutra dives and surges with a cooldown, keeps surface jumps, and has 12 seconds of air via '+input,()=>{
  const water={platforms:[],water:160}
  const {g,p,tick}=fixture('otter',174,water)
  assert.equal(g.maxAir,12)
  tick({...jump,touch,down:true})
  tick({touch},19)
  assert(p.swimming&&p.paddle>0&&p.vy>300&&p.x===140)
  tick({touch,right:true},17)
  assert(p.vx>400&&p.paddle>0)
  tick({touch,right:true},6)
  tick({...jump,touch,right:true})
  assert.equal(p.paddle,0)
  tick({touch,down:true},40)
  tick({...jump,touch,up:true},34)
  assert(p.swimming&&p.paddle>0&&p.vy< -240)
  equip(g,'wanderer')
  assert.equal(p.paddle,0)
  assert.equal(g.maxAir,6)
  const surface=fixture('otter',174,water).tick({...jump,touch},3)
  assert(!surface.swimming&&surface.vy< -500&&surface.paddle===0)
 })
}
