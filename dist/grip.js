// A bite establishes a constraint between the jaws and the player's torso.
// Each animal has a local burrow at the sheltered end of its hunting ledge.
import {articulate} from './player.js'
import {escape,active} from './hands.js'
const {min,max,abs,sin,hypot}=Math
const clamp=(n,l,u)=>max(l,min(u,n))
function den(h){
 const a=h.lane
 const right=(h.uid??h.kind).toString().split('').reduce((s,c)=>s+c.charCodeAt(0),0)%2
 return {x:right?a.r-7:a.l+7,y:a.y}
}
export function offer(g,h){
 if(!h||h.dead)return false
 h.trust=min(3,(h.trust||0)+1)
 h.hunger=0;h.chew=1.9;h.tongue=null
 h.windup=h.pounce=h.vx=h.alert=0
 h.retreat=1.6;h.lock=2.7;h.befriended=h.trust===3
 if(h.befriended)h.wounds=max(0,(h.wounds||0)-1)
 g.say(h.befriended?'This hunter will follow and defend you.':'The hunter accepted food. Trust '+h.trust+' / 3.',3)
 g.emit('sound',h.befriended?'shelter':'eat')
 g.spray(h.x,h.y-13,'#a8edc3',6,42)
 return true
}
export function seize(g,h){
 if(!h||!h.lane||h.stunned||h.befriended||h.dead||h.toDen||h.carrying||g.capture)return false
 const p=g.p,goal=den(h)
 h.carrying=true;h.leap=null;h.tongue=null;h.windup=h.pounce=h.vx=0
 g.capture={h,goal,t:0,effort:0,lock:0,jerk:0,dir:goal.x>h.x?1:-1}
 p.captured=true;p.grounded=p.perched=p.concealed=p.sliding=false;p.onPole=null
 g.rope=null;g.grappling=false;p.vx=p.vy=0
 g.hurt=.75;g.threat=1;g.hintTime=0;g.hideTime=0
 g.spray(p.x,p.y-10,'#ffd5ae',8,65)
 return true
}
export function release(g,reason){
 if(!g.capture)return
 const {h,dir}=g.capture,p=g.p
 h.carrying=false;h.lock=2.8;h.retreat=2;h.alert=0
 if(!h.befriended)h.stunned=max(h.stunned||0,1.4)
 p.captured=false;p.invuln=max(p.invuln,0);p.grabDelay=.31;p.vx=-dir*142;p.vy=-176;p.kick=.15
 g.capture=null;g.grace=.3
 if(reason){g.say(reason,2);g.emit('sound','land')}
}
export function drag(g,k,dt){
 const a=g.capture,{p}=g,{h,goal}=a
 if(h.dead||h.befriended||h.stunned>0||h.toDen||!h.carrying||g.opts.peaceful||!g.current.fauna.hunters.includes(h)){
  release(g,'The hunter let go.');return
 }
 a.t+=dt;a.lock-=dt;a.jerk=max(0,a.jerk-dt);g.threat=1
 if(k.throwPressed&&escape(g,h)){
  release(g,h.befriended?'The hunter let go and will follow you.':'You escaped its jaws.');return
 }
 const pull=(+!!k.right- +!!k.left)*a.dir<0
 if(k.jumpPressed&&a.lock<=0){
  a.effort+=g.opts.gentle?.33:pull?.28:.215
  a.lock=.14;a.jerk=.16;g.emit('sound','jump')
  g.spray(p.x,p.y-9,'#f5cbab',4,48)
 }
 // Holding away assists a thumb that cannot tap rapidly while steering.
 a.effort+=dt*(pull?.17:-.018)
 a.effort=clamp(a.effort,0,1)
 if(a.effort>=.999){
  release(g,'You broke free.');return
 }
 const moved=a.t>.28
 const speed=moved?(pull?36:60)*(a.jerk>0?.18:1)*(g.opts.gentle?.76:1):0
 const x=h.x,y=h.y
 h.x+=clamp(goal.x-x,-speed*dt,speed*dt)
 h.y+=clamp(goal.y-y,-speed*dt,speed*dt)
 h.vx=(h.x-x)/dt;h.phase+=abs(h.x-x)*.19
 // The animal backs into its den, with its prey facing the open lane.
 h.dir=-a.dir
 const dx=h.dir*(10+sin(a.t*15)*1.5+22*a.jerk)
 const aim=clamp(h.x+dx,h.lane.l-2,h.lane.r+2)
 const lift=3+sin(a.t*18)*1.5+24*a.jerk
 const tx=p.x+(aim-p.x)*min(1,dt*22),ty=p.y+(h.y-lift-p.y)*min(1,dt*22)
 p.vx=(tx-p.x)/dt;p.vy=(ty-p.y)/dt;p.x=tx;p.y=ty
 p.clock+=dt;p.facing=a.dir;p.tuck=.73;p.crouching=true
 articulate(p,g.current,dt)
 if(a.t>=(g.opts.gentle?5.7:3.7)&&hypot(h.x-goal.x,h.y-goal.y)<6){
  h.hunger=0
  release(g,'The hunter let go.')
  // Being bitten again after the escape window costs one more fruit.
  g.fx('bite',h.x,h.y,'Shellback')
 }
}
export function prompt(g){
 const a=g.capture
 if(!a)return ''
 const gear=active(g)
 const use=gear==='bait'?'Throw bait':gear==='spear'||gear==='stone'?'Throw to escape':''
 return (use?use+' or tap Jump':'Tap Jump')+' · Pull '+(a.dir>0?'left':'right')
}
export function draw(c,g){
 if(g.den)return
 c.save()
 for(const h of g.current.fauna.hunters){
  if(!h.lane||h.dead)continue
  if(h.trust>0&&!h.carrying&&hypot(h.x-g.p.x,h.y-g.p.y)<232){
   c.fillStyle='#0d272bc2';c.fillRect(h.x-10,h.y-32,20,7)
   for(let i=0;i<3;i++){
    c.fillStyle=i<h.trust?'#9bffc6':'#598389'
    c.fillRect(h.x-8+i*6,h.y-30,4,3)
   }
  }
 }
 const a=g.capture
 if(a){
  const {goal}=a,p=g.p
  c.translate(Math.round(goal.x),Math.round(goal.y))
  c.fillStyle='#090918';c.beginPath();c.arc(0,0,16,Math.PI,2*Math.PI);c.fill()
  c.strokeStyle='#cf8061';c.lineWidth=2;c.stroke()
  c.fillStyle='#654133';for(let i=-2;i<=2;i++)c.fillRect(i*5,-10+abs(i)*2,2,5)
  c.translate(Math.round(p.x-goal.x),Math.round(p.y-goal.y))
  c.fillStyle='#120e1a';c.fillRect(-27,-43,54,7)
  c.fillStyle='#9f5c54';c.fillRect(-25,-41,50,3)
  c.fillStyle='#acf3da';c.fillRect(-25,-41,Math.floor(a.effort*50),3)
 }
 c.restore()
}
