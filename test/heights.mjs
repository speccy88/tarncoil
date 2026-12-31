import * as env from '../dist/heights.js'
import {makeRoom,roomCount} from '../dist/world.js'
import {populate} from '../dist/fauna.js'
import {createPlayer} from '../dist/player.js'
import assert from 'node:assert/strict'
const context=new Proxy({canvas:{},globalAlpha:1,createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get(t,k){return t[k]??(()=>{})}})
globalThis.OffscreenCanvas=class{getContext(){return context}}
function start(r,i){
 const room=makeRoom(r,i)
 populate(room)
 const {x,y}=room.exits[0]
 const g={p:createPlayer(x,y),current:room,opts:{peaceful:false},state:{},threat:0,hits:0,fx(x){if(x==='bite')this.hits++},say(){},prompt(){},near(){return false}}
 env.enter(g)
 return g
}
let dark=0,grapples=0,hazards=0
let seed=100
function rng(){return(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
for(let r=7;r<=9;r++)for(let i=0;i<roomCount(r);i++){
 const g=start(r,i)
 const s=g.heights
 if(r===7){
    dark++;assert(s.motes.length>0)
    let m=s.motes[0]
    g.p.x=m.x;g.p.y=m.y+16
    env.update(g,{usePressed:true},1/60)
    assert(g.state.glowbug)
    env.update(g,{usePressed:true},1/60)
    assert(s.cool>0&&s.flash>0)
 }
 if(r===8){
    assert(s.seeds.length>0)
    const a=s.seeds[0]
    g.p.x=a.x;g.p.y=a.y+86
    env.update(g,{usePressed:true},1/60)
    if(g.grappling)grapples++
    else console.log('anchor unlatched',r,i)
    assert(g.grappling)
    const y=g.p.y
    for(let i=0;i<45;i++)env.update(g,{up:true},1/60)
    assert(g.p.y<y)
    env.update(g,{jumpPressed:true},1/60)
    assert(!g.grappling&&g.p.vy<0)
 }
 if(r===9) {
    assert(g.zeroG)
    if(s.arc){
      hazards++
      g.p.x=s.arc.x
      g.p.y=(s.arc.top+s.arc.bottom)/2+14
      s.age=4.3
      env.update(g,{},1/60)
      assert(g.hits>0)
    }
 }
 let k={}
 for(let j=0;j<940;j++){
    if(j%40===0)k={up:rng()<.5,down:rng()<.3,left:rng()<.6,right:rng()<.5,jumpPressed:rng()<.2}
    env.update(g,k,1/60)
    k.jumpPressed=false
    const p=g.p
    assert(Number.isFinite(p.x+p.y+p.vx+p.vy))
    if(r===9){
      assert(p.x>=7&&p.x<=g.current.width-7)
      assert(p.y<=534&&p.y>g.current.top)
      for(const q of g.current.platforms) {
       if(q.solid && p.x+7>q.x+.01 && p.x-7<q.x+q.w-.01 && p.y>q.y+.01 && p.y-18<q.y+q.h-.01)
       {console.log('blocked',g.current.name,p.x,p.y,q);process.exit(1)}
      }
    }
    if(j%53===0){env.draw(context,g);env.overlay(context,g)}
 }
 g.opts.peaceful=true
 const hits=g.hits
 for(let j=0;j<800;j++)env.update(g,{},1/60)
 assert(g.hits===hits)
}
console.log({dark,grapples,hazards})
for(let i of [3,5,10]){
 let g=start(7,i)
 let a=g.heights.spiders[0]
 if(i===3){g.p.x=280;g.p.y=460}
 else {g.p.x=a.x+10;g.p.y=a.y+14}
 for(let j=0;j<650;j++)env.update(g,{},1/60)
 console.log('unsafe',i,g.hits)
 assert(g.hits)
 g=start(7,i)
 if(i===3){g.p.x=148;g.p.y=460}
 else {g.p.x=a.x+10;g.p.y=a.y+12; g.p.concealed=true}
 for(let j=0;j<650;j++)env.update(g,{},1/60)
 console.log('safe',i,g.hits)
 assert(!g.hits)
}
