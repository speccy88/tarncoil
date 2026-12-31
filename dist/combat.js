// A shot follows a ballistic path after release. Only the initial velocity
// is corrected, and only towards an exposed hostile in the requested cone.
import {clearSight} from './fauna.js'
import {hurt} from './monsters.js'
const {abs,hypot,min,max,sign}=Math
const clamp=(x,l,h)=>max(l,min(h,x))

// Swarms and rail patrols are rebuilt on entry. Tag individuals at spawn,
// before any entries can be removed, so cleared rooms stay clear until sleep.
export function remember(r,s,...groups){
 for(const key of groups){
  for(const [i,m] of s[key].entries())m.spawn=key+i
  if(r.fallen)s[key]=s[key].filter(m=>!r.fallen.has(m.spawn))
 }
}
function* cluster(s,key,radius,hp){
 for(const m of s?.[key]||[]){
  const {x,y}=m.nodes?.at(-1)||m
  yield {m,key,owner:s,x,y,radius,hp}
 }
}
export function* targets(g,probe=g.p){
 if(g.opts?.peaceful||g.den)return
 const r=g.current,f=r.fauna,w=r.wild,t=r.tides,s=g.heights
 const v=f?.sky
 if(v&&!v.dead)yield {key:'sky',m:v,x:v.x,y:v.y,radius:27,hp:5}
 for(const m of r.beasts||[])if(!m.dead)yield {key:'monster',m,x:m.x,y:m.y,radius:m.radius+3}
 for(const m of f?.hunters||[])if(!m.dead&&!m.befriended)
  yield {key:'hunter',m,x:m.x,y:m.y-9,radius:16,hp:m.kind===1?6:4}
 const a=r.localEnemy
 if(a&&!a.dead&&!a.passive)yield {key:'resident',m:a,x:a.x,y:a.y,radius:21,hp:3}
 if(w?.trap){
  const m=w.trap
  yield {key:'trap',owner:w,m,x:m.x,y:clamp(probe.y,m.top,m.pole?m.bottom:m.top+19+m.drop),radius:13,hp:2}
 }
 if(w?.coil){
  const m=w.coil,{x,y}=m.body[0]
  yield {key:'coil',owner:w,m,x,y,radius:14,hp:3}
 }
 if(t){
  for(const [key,radius,hp] of [['bell',24,4],['maw',32,6],['skip',17,2],['reed',18,2]]){
   const m=t[key]
   if(m&&!m.transit){
    const {x,y}=m.nodes?.at(-1)||m
    yield {key,owner:t,m,x,y,radius,hp}
   }
  }
  yield* cluster(t,'arms',18,2)
  yield* cluster(t,'mites',9,1)
 }
 if(s?.room===r){
  yield* cluster(s,'spiders',9,1)
  yield* cluster(s,'sweepers',19,4)
 }
}
export function aim(g,a,k){
 const dir=sign(a.vx),tilt=k.up?-1:k.down?1:0
 let best=Infinity,vy=a.vy
 for(const q of targets(g,a)){
  const dx=(q.x-a.x)*dir,dy=q.y-a.y,miss=abs(dy-tilt*dx)
  if(dx<10||dx>340||miss>14+q.radius*.5+dx*(tilt?.4:.24))continue
  const score=dx+2*miss
  if(score>=best||!clearSight(g.current,a.x,a.y,q.x,q.y))continue
  const time=dx/abs(a.vx)
  const gravity=g.zeroG?0:a.y>g.current.water?185:a.type==='spear'?165:560
  const residual=dy-time*(a.vy+time*gravity*.5)
  vy=abs(residual)<q.radius*.52?a.vy:clamp(dy/time-time*gravity*.5+clamp(q.m.vy||0,-58,58),-640,640)
  best=score
 }
 a.vy=vy
}
export function collides(q,a){
 const dx=q.x-a.x,dy=q.y-a.y
 if(q.key==='hunter'){
  if(abs(dx)<=16&&abs(dy)<14)return true
  if(abs(dx)>80||abs(dy)>68)return false
  return q.m.spine?.some((n,i)=>i<13&&hypot(n.x-a.x,n.y-a.y)<(i<7?11:7))
 }
 if(hypot(dx,dy)<=q.radius)return true
 if(q.key==='coil')return q.m.body.some(n=>hypot(n.x-a.x,n.y-a.y)<13)
 if(q.key==='bell')return q.m.arms.some(arm=>hypot(arm.nodes[arm.n].x-a.x,arm.nodes[arm.n].y-a.y)<17)
 return false
}
export function hitOther(g,q,damage,dir){
 const {m,owner,key,x,y,hp}=q
 if(key==='monster')return hurt(g,m,damage,dir)
 m.wounds=(m.wounds||0)+damage
 // Break holds, interrupt telegraphed attacks and preserve the alarm raised
 // by a struck rake. Do not stun nearby members of the same species.
 m.rest=2.65
 m.charge=m.wind=m.hold=m.grip=0
 if(key==='arms')owner.alarm=4
 if(key==='maw')m.state='patrol'
 if(key==='skip'){m.state='hunt';m.vx*=.1;m.vy=0}
 if(key==='bell'){
  m.listen=0;m.approach=null
  for(const a of m.arms){a.foot=null;a.rest=2.7;a.hold=0}
 }
 if(key==='resident'){m.stun=2.8;m.attack=m.arm=m.stretch=0;m.recharge=3.7}
 if(key==='sweepers'){m.stab=m.lock=0;m.cool=2.5}
 if(m.wounds>=hp){
  m.dead=true
  ;(g.current.fallen??=new Set()).add(m.spawn||key)
  if(Array.isArray(owner?.[key]))owner[key]=owner[key].filter(v=>v!==m)
  else if(owner)delete owner[key]
  g.spray(x,y,m.color||'#a2efe7',22,123)
 }
 return true
}
