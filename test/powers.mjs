import test from 'node:test'
import assert from 'node:assert/strict'
import {createPlayer,stepPlayer} from '../dist/player.js'
import * as forms from '../dist/forms.js'

const solid=(x,y,w,h)=>({x,y,w,h,solid:true})
const ground=solid(0,400,1500,140)
const jump={jump:true,jumpPressed:true}
const reach={up:true,touch:true,poleIntent:true}
const dt=1/120
function fixture(abilities=[],x=100,y=400,options={}){
 const p=createPlayer(x,y)
 p.abilities=abilities
 const room={water:600,platforms:[ground],poles:[],...options}
 const tick=(keys={},n=1)=>{
  for(let i=0;i<n;i++)stepPlayer(p,room,i&&keys.jumpPressed?{...keys,jumpPressed:false}:keys,dt)
  return p
 }
 return {p,room,tick}
}

test('Leap adds one airborne jump and rearms only on landing or a new grip',()=>{
 for(const enabled of [false,true]){
  const {p,tick}=fixture(enabled?['leap']:[])
  tick(jump,49)
  const y=p.y
  tick(jump,14)
  if(!enabled){assert(p.y>y&&p.vy>0);continue}
  assert(p.y<y-35&&p.vy<0&&p.leapFlash>0)
  tick({jump:true},38)
  const vy=p.vy
  tick(jump)
  assert(p.vy>vy&&p.vy>0)
  tick({},110)
  assert(p.grounded)
  tick(jump,49);tick(jump)
  assert(p.vy<-480)
 }
 const pole={x:100,top:90,bottom:400}
 const {p,tick}=fixture(['leap'],100,300,{poles:[pole]})
 p.leapSpent=true
 tick(reach)
 assert.equal(p.onPole,pole)
 tick(jump,45);tick(jump)
 assert(p.vy<-480)
})

test('Each animal needs the permanent Leap for a second jump',()=>{
 for(const hero of Object.keys(forms.forms))for(const upgraded of [false,true]){
  const {p,tick}=fixture(upgraded?['leap']:[],100,320)
  p.hero=hero
  tick(jump,8)
  assert.equal(!!p.leapSpent,upgraded,hero)
  assert.equal(p.vy<0,upgraded,hero)
 }
})

test('Rush needs a run-up and keeps speed on a jump, but stops on turns, wall contact and crouching',()=>{
 const plain=fixture(),fast=fixture(['rush'])
 const run={right:true}
 plain.tick(run,66);fast.tick(run,66)
 assert.equal(fast.p.x,plain.p.x)
 plain.tick(run,36);fast.tick(run,36)
 assert(fast.p.vx>plain.p.vx*1.3)
 const a=plain.p.x,b=fast.p.x
 plain.tick({...run,...jump},84);fast.tick({...run,...jump},84)
 assert(fast.p.x-b>plain.p.x-a+54)
 fast.tick({left:true})
 assert.equal(fast.p.rushTime,0)
 const wall=fixture(['rush'],100,400,{platforms:[ground,solid(450,200,50,200)]})
 wall.tick(run,220)
 assert.equal(wall.p.x,443)
 assert.equal(wall.p.rushTime,0)
 const low=fixture(['rush'])
 low.tick(run,100);low.tick({down:true,right:true},30)
 assert(low.p.crouching&&low.p.vx===102&&!low.p.rushTime)
})

test('Hook pulls only airborne climbers, keeps touch precision and needs a clear path',()=>{
 const near={x:166,top:100,bottom:400},far={x:17,top:60,bottom:400}
 const poles=[far,near]
 const base=fixture([],100,270,{poles})
 base.tick(reach,30)
 assert.equal(base.p.onPole,null)
 const f=fixture(['hook'],100,270,{poles})
 f.tick(reach,4)
 assert.equal(f.p.hook,near)
 assert(f.p.x>100&&f.p.x<140&&!f.p.onPole)
 f.tick(reach,40)
 assert.equal(f.p.onPole,near)
 assert.equal(f.p.x,near.x)
 f.tick({left:true},36)
 assert.equal(f.p.onPole,near)
 f.tick({...jump,left:true})
 assert(!f.p.onPole)
 const stopped=fixture(['hook'],100,270,{poles})
 stopped.tick(reach,2);stopped.tick()
 assert(!stopped.p.hook&&!stopped.p.onPole)
 const wall=fixture(['hook'],100,270,{poles:[near],platforms:[ground,solid(126,100,2,300)]})
 wall.tick(reach,32)
 assert.equal(wall.p.x,100)
 assert(!wall.p.hook&&!wall.p.onPole)
 const floor=fixture(['hook'],139,400,{poles})
 floor.tick(reach,45)
 assert.equal(floor.p.x,139)
 const diagonal=fixture(['hook'],100,270,{poles})
 diagonal.tick({...reach,poleIntent:false},15)
 assert.equal(diagonal.p.x,100)
 const remote=fixture(['hook'],100,270,{poles:[{...near,x:220}]})
 remote.tick(reach,28)
 assert.equal(remote.p.x,100)
})

test('Gills help the swimmer in both axes and preserve the Lutra advantage',()=>{
 const swim=(abilities,hero)=>{
  const {p,tick}=fixture(abilities,100,242,{water:200})
  p.hero=hero
  return tick({right:true,down:true},48)
 }
 const normal=swim([]),faster=swim(['gill']),otter=swim(['gill'],'otter')
 assert(normal.x<faster.x&&normal.y<faster.y)
 assert(faster.x<otter.x&&faster.y<otter.y)
})
