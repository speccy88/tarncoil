import {targets,aim,collides,hitOther} from './combat.js'
import {clearSight} from './fauna.js'
// Hand slots hold item kinds. A room owns an item whenever it leaves the
// player's hands, including in flight. The shelter list is part of the save.
const {min,max,hypot,abs,round,sin,cos,atan2,PI}=Math
const clamp=(x,a,b)=>max(a,min(x,b))
const sizes={stone:4,spear:2,repeller:8,bait:5}
const valid=t=>Object.hasOwn(sizes,t)
const armed=t=>t==='stone'||t==='spear'
export function init(g){
 const s=g.state
 const slots=Array.isArray(s.hands)?s.hands:['stone',null]
 // Convert the old equipment ID before validating the saved hand slots.
 const item=t=>t==='mask'?'repeller':t==='pearl'?'bait':t
 s.hands=g.p.hands=[0,1].map(i=>item(slots[i])).map(t=>valid(t)?t:null)
 s.lockers??={}
 for(const [id,list] of Object.entries(s.lockers)){
  // Keep good inventory when a previous version left an incomplete slot.
  if(!Array.isArray(list)){delete s.lockers[id];continue}
  s.lockers[id]=list.filter(a=>a&&valid(item(a.type))&&Number.isFinite(a.x)&&Number.isFinite(a.y))
  for(const a of s.lockers[id])a.type=item(a.type)
 }
}
export const active=g=>g.state.hands[0]
export function take(g,type){
 const hands=g.state.hands
 if(!valid(type)||!hands.includes(null))return false
 if(hands[0])hands[1]=hands[0]
 hands[0]=type
 return true
}
export function remove(g,type=active(g)){
 const slots=g.state.hands,i=slots.indexOf(type)
 if(!valid(type)||i<0)return false
 if(i===0)slots[0]=slots[1]
 slots[1]=null
 return true
}
export function swap(g){
 const slots=g.state.hands
 if(!slots.some(Boolean))return false
 slots.reverse()
 g.pickup=slots[0]?'Ready · '+slots[0]:'Free hand'
 g.pickupTime=1.1
 return true
}
const looseItem=(type,x,y,vx,vy)=>({type,x,y,vx,vy,angle:0,age:0,physical:true,landed:false,thrown:false})
export function toss(g,type,x,y,vx=0,vy=0){
 if(!valid(type))return null
 const a=looseItem(type,x,y,vx,vy)
 ;(g.current.loose??=[]).push(a)
 return a
}
function floorDrop(g,type,vx,vy){
 const p=g.p
 // Spawn inside the player collider so a player against a wall never drops
 // an object inside the masonry. The initial impulse separates the object.
 const a=toss(g,type,p.x,p.y-(p.tunnel||p.crouching?9:14),vx,vy)
 a.angle=type==='spear'?.25:0
 return a
}
export function drop(g){
 const type=active(g)
 if(g.transit||g.closing||!remove(g,type))return false
 floorDrop(g,type,g.p.facing*94,-33)
 g.pickup='Dropped · '+type;g.pickupTime=1.2
 return true
}
function clear(r,x,y){
 return !r.platforms.some(q=>q.solid&&x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h)
}
function stockRoom(g,r){
 r.loose=[]
 const occupied=[...r.exits,...r.berries,...r.pipes.flatMap(t=>[t.path[0],t.path.at(-1)]),
  ...r.supplies||[],r.relic,r.shelter,r.pearl,g.beacon,g.nestling].filter(Boolean)
 const sites=[]
 for(const q of r.fauna?.roosts||[]){
  for(let i=16;i<=q.w-12;i+=29){
   const x=round(q.x+i),y=q.y
   if(x<38||x>(r.width||960)-38||y>524||y<(r.top||0)+48||!clear(r,x,y-6))continue
   if(!occupied.some(a=>hypot(a.x-x,a.y-y)<43))sites.push({x,y})
  }
 }
 function place(type,x,y){
  const a=toss(g,type,x,y-sizes[type])
  a.landed=true;a.age=1
  a.angle=type==='spear'?-0.06:0
  for(let j=sites.length-1;j>=0;j--)if(hypot(sites[j].x-x,sites[j].y-y)<69)sites.splice(j,1)
 }
 if(r.id===0)place('spear',270,441)
 const types=['stone']
 if(r.id!==0&&(r.risk>=2||r.id%3!==2))types.push('spear')
 if(r.id===0||r.id%5===2||r.water<500&&r.id%3===0)types.push('bait')
 if(r.risk>=2)types.push('stone')
 for(const [i,type] of types.entries()){
  if(!sites.length)break
  const site=sites[(r.id*191+i*137+29)%sites.length]
  place(type,site.x,site.y)
 }
}
export function enter(g){
 const r=g.current
 g.p.hands=g.state.hands
 if(r.den)r.loose=(g.state.lockers[r.id]??=[])
 else if(!r.loose)stockRoom(g,r)
 // A planted spear belongs to the dynamic layer. Detach the foothold before
 // the static terrain is cached and reattach on the first simulation tick.
 for(const a of r.loose)if(a.planted)unclip(r,a)
}
function unclip(r,a){
 if(!a.grip)return
 const i=r.platforms.indexOf(a.grip)
 if(i>=0)r.platforms.splice(i,1)
 a.grip=null
}
function attach(r,a){
 if(a.grip)return
 a.grip={x:a.x-(a.dir===1?41:0),y:a.y,w:41,h:2,solid:false,spearGrip:true}
 r.platforms.push(a.grip)
}
function unregister(g,a){
 const i=g.rocks.indexOf(a)
 if(i>=0)g.rocks.splice(i,1)
 a.thrown=false
}
function forget(g,a){
 unregister(g,a)
 const items=g.current.loose,i=items.indexOf(a)
 if(i>=0)items.splice(i,1)
 unclip(g.current,a)
}
export function nearest(g){
 const p=g.p,r=g.current
 let best=null,d=32
 for(const a of r.loose||[]){
  if(a.thrown||a.pin||a.age<.15)continue
  const x=a.planted?a.x-a.dir*21:a.x
  const length=hypot(x-p.x,a.y-(p.y-10))
  if(length>d)continue
  // Do not reach through a wall or grab a spear from its buried end.
  if(!clear(r,(p.x+x)*.5,(p.y-10+a.y)*.5)||a.planted&&(p.x-a.x)*a.dir>0)continue
  best=a;d=length
 }
 return best
}
export function knockRepeller(g,v=g.current.fauna?.sky){
 if(!v||v.spentRepeller||g.opts.peaceful)return false
 v.spentRepeller=true
 toss(g,'repeller',v.x,v.y,v.dir*60||60,-75)
 g.spray(v.x,v.y,'#ffdb9a',12,100)
 g.say('The repeller fell. Carry it to repel smaller hunters.',3)
 return true
}
function stop(h,time){
 h.stunned=max(h.stunned||0,time)
 h.lock=max(h.lock||0,time)
 h.alert=h.pounce=h.windup=h.vx=0
}
function wound(g,h,amount=1){
 h.wounds=(h.wounds||0)+amount
 stop(h,amount===1?3.1:2.5)
 if(h.wounds>=(h.kind===1?3:2)){
  h.dead=true;g.emit('sound','defeat');g.spray(h.x,h.y-9,'#ffd288',20,110)
  toss(g,'bait',h.x,h.y-10,-h.dir*28,-37)
 }
}
export function escape(g,h){
 const t=active(g)
 if(!h||(!armed(t)&&t!=='bait')||g.throwWait>0||g.disarmed>0||!remove(g,t))return false
 if(t==='bait')g.offer(h)
 else{
  floorDrop(g,t,-g.p.facing*103,-82)
  wound(g,h,t==='spear'?1:.5)
  g.fx('hit',h.x,h.y)
 }
 g.throwWait=.55
 return true
}
function launch(g,keys){
 const t=active(g)
 if(!!keys.left!==!!keys.right)g.p.facing=keys.left?-1:1
 keys.throwPressed=false
 if(g.throwWait>0||g.den)return
 if(g.disarmed>0){
  g.say('Your grip is slipping.',1.1)
  return
 }
 if(!t){
  slash(g,keys)
  return
 }
 const p=g.p,dir=p.facing,up=!!keys.up,down=keys.down&&(!p.grounded||t==='spear'&&g.current.water<540&&!p.tunnel)
 const speed=t==='spear'?684:t==='stone'?530:t==='bait'?320:270
 const vy=up?-speed*.75:down?speed*.64:t==='spear'?-40:-88
 const a=floorDrop(g,t,speed*dir*(up||down?.69:1),vy)
 remove(g,t)
 if(armed(t))aim(g,a,keys)
 a.angle=atan2(a.vy,a.vx);a.thrown=true
 // Other local creatures detect throws through the shared projectile list.
 // The room retains the object once their hit code removes the projectile.
 if(armed(t))g.rocks.push(a)
 p.noise=1
 g.throwWait=t==='spear'?.61:.48
 g.emit('sound','throw')
}
function glance(g,a,quiet=false){
 unregister(g,a)
 a.vx*=-.17;a.vy=-89;a.angle=.24
 if(quiet)return
 g.fx('hit',a.x,a.y)
 g.spray(a.x,a.y,'#ffd995',6,92)
}
function armored(h,a){
 return h.dir*a.vx<0&&abs(a.vx)>abs(a.vy)*.68&&!(h.stunned>0)&&
  (a.x-h.x)*h.dir>=-6&&abs(a.y-(h.y-9))<14
}
function target(g,a){
 const f=g.current.fauna
 if(!f)return false
 if(a.type==='bait'){
  for(const h of f.hunters){
   if(h.dead||hypot(a.x-h.x,a.y-h.y+9)>26)continue
   g.offer(h);forget(g,a);return true
  }
  return false
 }
 if(!armed(a.type))return false
 if(attack(g,a)){
  if(a.thrown)glance(g,a,true)
  return true
 }
 // A fired spear can take one fish. The barb holds it below the surface
 // until the shaft is removed, then it floats up for a second pickup.
 if(a.type==='spear'&&a.y>=g.current.water){
  const fish=f.fish?.find(b=>!b.spent&&hypot(b.x-a.x,b.y-a.y)<13&&clear(g.current,b.x,b.y))
  if(fish){
   fish.spent=true
   unregister(g,a)
   a.vx*=.08;a.vy=80
   const catchItem=toss(g,'bait',a.x,a.y-6)
   catchItem.pin=a
   g.fx('splash',a.x,a.y)
   g.say('Fish caught. Recover the spear, then collect the bait.',2.8)
   return true
  }
 }
 return false
}
function damage(g,q,a){
 const {m,key}=q
 const n=a.type==='spear'||a.type==='dive'?2:1,dir=Math.sign(a.vx)
 if(key==='hunter'){
  if(a.type==='spear'&&armored(m,a)){
   stop(m,.52)
   g.say('The spear bounced. Stun the hunter or aim behind its head.',2.7)
  }else{
   wound(g,m,n/2)
   if(a.type==='stone')m.dir=dir
   if(a.type==='spear'&&!m.dead&&m.uid!=null){
    unregister(g,a)
    a.pinned=m.uid;a.dx=a.x-m.x;a.dy=a.y-m.y;a.freeIn=3.8
    a.vx=a.vy=0
   }
  }
 }else if(key==='sky'){
  knockRepeller(g,m)
  m.mode='rise';m.sx=m.x;m.sy=m.y;m.clock=0;m.stun=1
  m.wounds=(m.wounds||0)+n
  if(m.wounds>=q.hp){
   m.dead=true;g.current.fauna.sky=null;g.current.fauna.skyKilled=true
   g.spray(m.x,m.y,'#f7cd8a',26,141)
  }
 }else if(!hitOther(g,q,n,dir))return false
 if(key!=='monster'){
  if(m.dead&&key!=='hunter')g.emit('sound','defeat')
  m.gaugeUntil=g.t+1.2
  g.fx('hit',a.x,a.y);g.spray(a.x,a.y,'#ffce86',9,86)
 }
 return true
}
// Projectiles stop on the first hostile target.
export function attack(g,a){
 for(const q of targets(g,a)){
  if(!collides(q,a)||!damage(g,q,a))continue
  return true
 }
 return false
}
export function dive(g,q){
 if(g.opts.peaceful||q.m.dead||q.m.befriended)return false
 return damage(g,q,{x:q.x,y:q.y,vx:q.x-g.p.x,type:'dive'})
}
export function shock(g,x,y,radius,omit){
 for(const q of targets(g,{x,y})){
  if(q.m===omit||hypot(q.x-x,q.y-y)>radius||!clearSight(g.current,x,y,q.x,q.y))continue
  damage(g,q,{x:q.x,y:q.y,vx:q.x-x})
 }
}
function slash(g,k){
 const p=g.p,x=p.x,y=p.y-(p.tunnel||p.crouching?8:13),dir=p.facing
 const tilt=k.up?-1:k.down?1:0
 p.swipe={t:g.t,dir,tilt}
 p.noise=1;g.throwWait=.38;g.emit('sound','throw')
 for(const q of targets(g,{x,y})){
  const dx=(q.x-x)*dir,dy=q.y-y
  if(hypot(dx,dy)>44+q.radius||dx< -q.radius||abs(dy-tilt*24)>25+q.radius)continue
  if(clearSight(g.current,x,y,q.x,q.y))damage(g,q,{x:q.x,y:q.y,vx:dir,type:'claw'})
 }
}
function land(g,a,y){
 const wasFlying=a.thrown
 if(wasFlying)unregister(g,a)
 if(a.vy>117&&a.type==='stone'){
  a.vy*=-.28;a.vx*=.56
 }else{
  a.vx=a.vy=a.angle=0
  a.landed=true
 }
 a.y=y
 if(wasFlying)g.fx('hit',a.x,a.y)
}
function move(g,a,dt){
 const r=g.current
 a.age+=dt
 if(a.pin){
  if(r.loose.includes(a.pin)){
   a.x=a.pin.x;a.y=a.pin.y-6
   return
  }
  delete a.pin
  a.vy=-50
 }
 if(a.planted){attach(r,a);return}
 if(a.pinned!=null){
  const h=r.fauna?.hunters.find(h=>h.uid===a.pinned)
  if(h&&!h.dead&&(a.freeIn-=dt)>0){a.x=h.x+a.dx;a.y=h.y+a.dy;return}
  delete a.pinned
 }
 if(a.thrown&&armed(a.type)&&!g.rocks.includes(a)){
  a.thrown=false;a.vx*=-.12;a.vy=-48
 }
 const wet=a.y>r.water,float=wet&&['repeller','bait'].includes(a.type)
 if(a.landed&&!float)return
 a.landed=false
 const radius=sizes[a.type],spear=a.type==='spear'
 const sub=max(1,Math.ceil((abs(a.vx)+abs(a.vy))*dt/4)),step=dt/sub
 for(let i=0;i<sub;i++){
  const accel=float?-355:g.zeroG&&!r.den?0:wet?185:spear&&a.thrown?165:560
  a.vy=clamp(a.vy+accel*step,-660,700)
  if(wet){
   a.vx*=Math.exp(-step*(a.thrown?1.8:5))
   a.vy*=Math.exp(-step*3.3)
  }
  let x=a.x+a.vx*step,y=a.y+a.vy*step
  const side=spear&&a.thrown?0:radius
  if(x<side||x>(r.width||960)-side){
   x=clamp(x,side,(r.width||960)-side)
   if(a.thrown)glance(g,a)
   else a.vx*=-.35
  }
  for(const q of r.platforms){
   if(q.spearGrip)continue
   const left=q.x-side,right=q.x+q.w+side
   if(x<=left||x>=right||y<=q.y-radius||y>=q.y+q.h+radius)continue
   if(a.y<=q.y-radius&&a.vy>0){
    a.x=x;land(g,a,q.y-radius);y=a.y;break
   }
   if(!q.solid)continue
   if((a.x<=left&&a.vx>0)||(a.x>=right&&a.vx<0)){
    const dir=a.vx>0?1:-1
    x=dir===1?left:right
    if(spear&&a.thrown&&abs(a.vx)>158&&abs(a.vx)>abs(a.vy)*.62){
     unregister(g,a)
     Object.assign(a,{dir,planted:true,x,y:round(y),angle:dir===1?0:PI,vx:0,vy:0})
     attach(r,a)
     g.spray(x,y,'#ffde96',8,84);g.fx('hit',x,y)
     g.say('Jump onto the spear. Interact to pull it free.',2.4)
     return
    }
    if(a.thrown)glance(g,a)
    else a.vx*=-.25
   }else if(a.vy<0&&a.y>=q.y+q.h){
    y=q.y+q.h+radius;a.vy*=-.28
   }
  }
  if(a.landed)return
  if(a.vy<0&&y<(r.top||0)+radius){y=(r.top||0)+radius;a.vy*=-.28}
  a.x=x;a.y=y
  if(a.thrown&&target(g,a))return
  if(wet&&y>=532){land(g,a,532);return}
  if(y>562){forget(g,a);return}
 }
 if(spear&&a.thrown)a.angle=atan2(a.vy,a.vx)
 else a.angle+=dt*(spear?2.6:6)*Math.sign(a.vx)
 if(a.age>3&&a.thrown)unregister(g,a)
}
export function step(g,k,dt){
 const p=g.p,r=g.current
 p.hands=g.state.hands
 for(let i=r.loose.length-1;i>=0;i--)move(g,r.loose[i],dt)
 if(!g.den&&p.hands.includes('repeller')){
  for(const h of r.fauna.hunters)if(!h.befriended&&h.kind!==1&&hypot(h.x-p.x,h.y-p.y)<270)h.fleeRepeller=.4
 }
 if(p.hidden||g.transit||g.closing)return
 if(!g.near()||g.den&&g.inNest()){
  const a=nearest(g)
  if(a){
   const room=p.hands.includes(null)
   g.prompt(room?(a.planted||a.pinned!=null?'Retrieve ':'Pick up ')+a.type:'Hands full · drop an item first')
   if(k.usePressed){
    k.usePressed=false
    if(take(g,a.type)){
     forget(g,a);g.pickup='Ready · '+a.type;g.pickupTime=1.3
     g.emit('sound','confirm')
    }else g.say('Drop an item to free a hand.',1.4)
   }
  }
 }
 if(k.throwPressed)launch(g,k)
}

// Original pixel silhouettes. The spear rotates about its tip in flight and
// the supporting length of its embedded shaft is identical to the collision.
const glyph={
 stone:[
  '   #####  ',
  '  #WWWAA# ',
  ' #WAAABB# ',
  '#AAAABBBC#',
  '#BBBBBBCC#',
  ' #BBCCCC# ',
  '  ######  '],
 bait:[
  '       #  ',
  '  #   #B# ',
  ' #A###B#  ',
  '#WAAAW##  ',
  '#WAABBA## ',
  ' #ABCAAW# ',
  '  ##ACBA# ',
  '   #BCB#  ',
  '    ###   '],
 repeller:[
  ' #             # ',
  ' ##           ## ',
  ' #W#   ###   #W# ',
  ' #WA###AWA###AW# ',
  '  #WWWAACAAWWW#  ',
  '  #AAAAACAAAAA#  ',
  ' #AB##ABCBA##BA# ',
  ' #A####AWA####A# ',
  ' #B###CAWAC###B# ',
  '  #BAAABWBAAAB#  ',
  '   #B#ABWBA#B#   ',
  '   ## #AWA# ##   ',
  '      #AWA#      ',
  '      #BA#       ',
  '       ##        ']
}
const pigments={
 stone:['#fff0ce','#d3b693','#917369','#564657'],
 bait:['#ffe9b9','#ffa664','#df6351','#8d3750'],
 repeller:['#fffef4','#ffddac','#b48a76','#b7554c']
}
const marks={}
for(const [name,grid] of Object.entries(glyph)){
 const [W,A,B,C]=pigments[name],ink={'#':'#120f21',W,A,B,C}
 const rows=marks[name]=[]
 for(const [i,row] of grid.entries())for(let j=0;j<row.length;){
  const x=j,k=row[j++]
  while(j<row.length&&k===row[j])j++
  if(ink[k])rows.push([ink[k],x-(row.length>>1),i-(grid.length>>1),j-x])
 }
}
function icon(c,type,x,y,angle=0,held=false,tip=false){
 if(!type)return
 c.save();c.translate(round(x),round(y));if(angle)c.rotate(angle)
 if(type==='spear'){
  if(!tip)c.translate(held?32:20,0)
  c.fillStyle='#100e1d';c.fillRect(-42,-2,41,4);c.fillRect(-11,-3,8,6)
  c.fillStyle='#c09a73';c.fillRect(-41,-1,34,2)
  c.fillStyle='#f9d39b';c.fillRect(-40,-1,21,1)
  c.fillStyle='#64788c';c.fillRect(-10,-2,6,5)
  c.fillStyle='#bde6fb';c.fillRect(-10,-2,5,3);c.fillRect(-5,-1,4,3)
  c.fillStyle='#fdffff';c.fillRect(-10,-1,8,1);c.fillRect(-2,0,3,1)
  c.fillStyle='#d14f36';c.fillRect(-17,-2,6,4);c.fillRect(-36,-2,3,4)
  c.fillStyle='#ffbc66';c.fillRect(-16,-2,1,3);c.fillRect(-13,-2,1,3)
 }else{
  for(const [color,xx,yy,w] of marks[type]){c.fillStyle=color;c.fillRect(xx,yy,w,1)}
 }
 c.restore()
}
function drawCombat(c,g){
 const p=g.p,v=p.swipe
 if(v&&g.t-v.t<.23&&!p.hidden&&!g.den){
  const u=(g.t-v.t)/.23
  c.save();c.translate(p.x,p.y-(p.tunnel||p.crouching?8:13))
  c.scale(v.dir,1);c.rotate(v.tilt*.82+u*.95-.48)
  c.globalAlpha=(1-u)*.9;c.lineCap='round'
  for(const r of [43,36]){
   c.beginPath();c.arc(0,0,r,-.98,.65+u*.45)
   c.strokeStyle='#6ac9e2';c.lineWidth=4*(1-u);c.stroke()
   c.strokeStyle='#edffff';c.lineWidth=2*(1-u);c.stroke()
  }
  c.restore()
 }
 for(const q of targets(g)){
  const m=q.m
  if(!(m.gaugeUntil>g.t)||!q.hp)continue
  const life=q.hp-(m.wounds||0)*(q.key==='hunter'?2:1)
  const x=round(q.x-q.hp*2),y=round(q.y-q.radius-7)
  c.fillStyle='#140f1b';c.fillRect(x-1,y-1,q.hp*4+1,4)
  c.fillStyle='#ffbf80'
  for(let j=0;j<life;j++)c.fillRect(x+j*4,y,3,2)
 }
}
export function draw(c,g){
 const p=g.p,r=g.current,t=g.t
 c.save()
 drawCombat(c,g)
 for(const a of r.loose||[]){
  const tip=a.planted||a.thrown||a.pinned!=null
  const angle=a.type==='spear'||a.type==='stone'?a.angle:0
  icon(c,a.type,a.x,a.y,angle,false,tip)
  if(!a.landed&&!a.planted&&!a.pinned)continue
  const x=a.x+(a.planted?-a.dir*10:a.type==='spear'?13:0)
  const y=a.y-sizes[a.type]-3
  const f=cos(t*2.8+x*.21)
  if(f>.71){
   c.globalAlpha=(f-.71)*3.3;c.fillStyle='#fff7cd'
   c.fillRect(round(x)-1,round(y),3,1);c.fillRect(round(x),round(y)-1,1,3)
   c.globalAlpha=1
  }
 }
 if(!p.hidden&&!g.closing){
  if(p.concealed)c.globalAlpha=.52
  for(let i=1;i>=0;i--){
   const type=g.state.hands[i]
   if(!type)continue
   const paw=p.body?.paws?.[i],side=p.facing*(i?-1:1)
   const x=paw?.x??(p.x+side*10),y=paw?.y??(p.y-(p.tunnel?7:13))
   const angle=p.crouching||p.tunnel||p.swimming?-.04:-1.12+.075*sin(3*t)
   const theta=side===1?angle:PI-angle
   icon(c,type,x,y,type==='spear'?theta:0,true)
  }
 }
 c.restore()
}
