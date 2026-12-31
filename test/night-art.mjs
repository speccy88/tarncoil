import {test} from 'node:test'
import assert from 'node:assert/strict'
import {drawNight,nightFrame,signal} from '../dist/dusk-art.js'

const camera={x:360,y:-204}
const g={p:{x:745,y:-50},current:{id:14,shelter:{x:910,y:174}},state:{},darkness:.52}

test('Darkness tracks the player and cabin in raised rooms, leaving story scenes and unlimited days clear',()=>{
 const n=nightFrame(g,0,camera)
 assert.equal(n.x,385)
 assert.equal(n.y,137)
 assert.deepEqual(n.window,{x:550,y:333})
 assert(nightFrame({...g,den:true},0,camera))
 for(const opt of [{darkness:0},{god:true},{unlimited:true},{scene:{kind:'talk'}}]){
  assert.equal(nightFrame({...g,...opt},0,camera),null)
 }
})

test('Each lantern level extends the radius 25 percent but no purchase prevents blackout',()=>{
 for(let level=0;level<=2;level++){
  const state={purse:{lantern:level}}
  let last=Infinity,shade=0
  for(let i=1;i<=90;i++){
   const room={...g,darkness:i/90}
   const plain=nightFrame(room,10,camera)
   const f=nightFrame({...room,state},10,camera)
   assert(Math.abs(f.radius/plain.radius-1-level*.25)<1e-10)
   assert(f.radius<last&&f.shade>=shade)
   last=f.radius;shade=f.shade
   if(i===90)assert.equal(f.fade,0)
   if(i<=86)assert.equal(f.fade,1)
  }
 }
})

test('The two-pulse signal and organic shadow contours stay finite and the overlay leaves the scene intact',()=>{
 for(const n of [0,3.6,36]){
  assert(signal(n+.18)>.99&&signal(n+.9)>.99)
  assert.equal(signal(n+.5),0)
 }
 const copy=structuredClone(g)
 let depth=0,curves=0
 const ctx=new Proxy({
  save(){depth++},restore(){assert(--depth>=0)},
  createRadialGradient(...p){assert(p.every(Number.isFinite));return {addColorStop(){}}}
 },{
  get(o,key){return o[key]||((...p)=>{
   if(key==='bezierCurveTo')curves++
   if(key!=='fill')assert(p.every(Number.isFinite),key)
  })},
  set(o,key,v){
   if(key==='globalAlpha')assert(v>=0&&v<=1)
   o[key]=v;return true
  }
 })
 drawNight(ctx,null)
 assert.equal(curves,0)
 for(let i=0;i<=15;i++)drawNight(ctx,nightFrame(g,.18+i*.35,camera))
 assert.equal(depth,0)
 assert(curves>10)
 assert.deepEqual(g,copy)
})
