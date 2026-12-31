import {giantPart,carapace} from './giants.js'
// Room-local wildlife. Anchors are feet coordinates in the same 960 × 540
// tile world as the player. A sleeping trap never removes a real pole.
const {sin,cos,abs,min,max,hypot,PI}=Math
const clamp=(v,a,b)=>min(b,max(a,v))
const mix=(a,b,k)=>a+(b-a)*k
const cool=(n,dt)=>max(0,n-dt)
const floorClear=(r,x,y,h=32,w=7)=>!r.platforms.some(a=>a.solid&&x+w>a.x&&x-w<a.x+a.w&&y>a.y&&y-h<a.y+a.h)
function clearRoute(r,x,y,x1,y1,h=32){
 const n=Math.ceil(hypot(x1-x,y1-y)/5)
 for(let i=0;i<=n;i++)if(!floorClear(r,mix(x,x1,i/(n||1)),mix(y,y1,i/(n||1)),h))return false
 return true
}
// Saddle route and ground beds. Each crossing has several low boarding
// points and a different silhouette. Gratings can be crossed from below.
const pastures={
 0:[[[261,324],[353,277],[525,261],[689,219],[780,287]],[[153,220,369],[241,320,417],[375,489,374],[607,673,320],[750,805,403]]],
 3:[[[194,268],[344,251],[480,199],[532,138],[621,130],[757,223]],[[137,195,380],[205,264,411],[306,365,411],[538,678,273],[687,739,411],[751,815,365]]],
 6:[[[132,164],[307,163],[450,183],[630,158],[818,161]],[[164,306,232],[318,588,232],[672,778,225]]],
 9:[[[153,192],[279,174],[353,104],[625,104],[710,176],[824,158]],[[141,207,308],[220,296,398],[270,338,234],[302,351,488],[394,626,177],[651,794,217],[738,819,378]]],
 12:[[[176,206],[243,142],[333,139],[432,58],[542,56],[651,152],[775,121]],[[150,212,391],[273,333,222],[348,478,222],[532,668,125],[681,738,311],[752,812,293]]],
 13:[null,[[83,236,159],[301,380,159],[587,697,159],[779,881,159]]]
}
const falseReeds={
 '0/4':346,'0/10':617,'1/3':349,'1/10':573,'2/4':570,'2/7':566,
 '3/7':379,'8/0':357,'8/3':576,'8/7':347,'8/12':457,'11/4':340,'11/10':549
}
// Each lure hangs from a solid ceiling, directly above an accessible ledge.
const hooks={
 '0/7':[478,181,359],'0/12':[384,256,472],'1/7':[470,92,229],
 '1/9':[487,76,216],'2/2':[471,336,456],'2/8':[671,216,401],
 '8/2':[376,140,249],'8/5':[404,159,259],'8/9':[427,79,227],
 '8/10':[247,56,290],'11/5':[347,49,228],'11/12':[371,42,164]
}
const runners=new Set(['1/0','1/8','1/13','2/10','11/0','11/8','11/13'])
const skimmers=new Set(['2/5','3/0','3/3','3/5','3/9','3/12','3/13'])
const divers={'4/3':[137,807,392,450],'6/10':[312,502,388,471],'10/7':[580,805,447,477],'10/10':[536,883,431,466],'11/7':[250,711,374,472]}
function makeCoil(r,id){
 const swim=divers[id],air=skimmers.has(id)
 if(!air&&!swim&&!runners.has(id))return
 let zone=swim
 if(!zone){
  // Only fly in a contiguous opening. Prefer routes near accessible
  // platforms over the empty ceiling above the playfield.
  let score=0
  for(const a of r.fauna.lanes){
   const l=a.l+7,h=a.r-7
   let top=a.y-18,bottom=a.y-11
   if(air)while(top>66&&top>bottom-185&&floorClear(r,(l+h)/2,top,8,(h-l)/2))top-=8
   const fit=(h-l)*(bottom-top+50)*(a.y<156?.52:1)
   if(fit>score){zone=[l,h,top+5,bottom];score=fit}
  }
 }
 if(!zone)return
 const [l,h,top,bottom]=zone
 const x=(l+h)*.5+39,y=(top+bottom)*.5
 const body=Array.from({length:13},(_,i)=>({x:x-i*7,y}))
 return {air,swim:!!swim,l,h,top,bottom,body,dir:1,speed:0,charge:0,rest:0,shock:0,step:0,angle:0}
}
export function enter(g){
 const r=g.current
 if(!r||r.den)return
 const id=r.region+'/'+r.index
 const old=r.wild
 if(old&&old.peaceful===!!g.opts.peaceful){
  if(old.walker)old.walker.rider=null
  if(old.trap){old.trap.wind=0;old.trap.grip=0}
  if(old.coil)old.coil.charge=0
  return
 }
 const s=r.wild={peaceful:!!g.opts.peaceful,age:0,patches:[]}
 const field=r.region===10&&pastures[r.index]
 if(field){
  const [route,beds]=field
  if(route){
   const [x,y]=route[0]
   s.walker={route,x,y,dir:1,pause:1.7,rider:null,stride:0,tilt:1,legs:[]}
  }
  s.patches=beds.map(([l,h,y])=>({l,h,y,grip:0,stun:0}))
 }
 if(s.peaceful)return
 const pole=r.poles.find(p=>p.x===falseReeds[id])
 const latch=hooks[id]
 if((pole||latch)&&!r.fallen?.has('trap')){
  const [x,top,bottom]=latch||[pole.x,pole.top,pole.bottom]
  s.trap={pole,x,top,bottom,wind:0,grip:0,rest:0,drop:0,loot:!pole}
 }
 if(!r.fallen?.has('coil'))s.coil=makeCoil(r,id)
}
function blast(g,x,y){
 return g.shock>0&&g.wave&&hypot(g.wave.x-x,g.wave.y-y)<g.wave.radius
}
function rock(g,test){
 const i=g.rocks.findIndex(a=>!a.physical&&!a.volley&&test(a))
 if(i<0)return false
 const [a]=g.rocks.splice(i,1)
 g.fx('hit',a.x,a.y)
 return true
}
function detach(p){
 p.floor=p.onPole=null
 p.crouching=p.perched=p.grounded=p.sliding=p.tunnel=p.swimming=false
 p.coyote=p.jumpBuffer=p.burst=p.wallGrace=p.pounce=p.charge=p.slidePose=0
 p.vx=p.vy=0
 p.grabDelay=.23
}
function moveBody(p,x,y,dt){
 const dx=x-p.x,dy=y-p.y
 p.x=p.lastX=x;p.y=p.lastY=y
 p.clock+=dt
 p.tuck=p.lean=p.balance=p.run=p.polePose=p.swimPose=0
 p.ahead=p.headroom=48
 for(let i=0;i<p.tail.length;i++){
  p.tail[i].x+=dx
  p.tail[i].y+=dy
 }
}
function hop(g,keys,vy=-445){
 const p=g.p
 detach(p)
 p.vx=(+!!keys.right-+!!keys.left)*245
 p.vy=vy
 keys.jumpPressed=false
 g.fx('jump',p.x,p.y)
}
function catchPlayer(g,keys,dt,t){
 const r=g.current,p=g.p
 t.rest=cool(t.rest,dt)
 const on=t.pole?p.onPole===t.pole:
   abs(p.x-t.x)<24&&p.y<=t.bottom+3&&p.y>t.top+32&&p.y>t.bottom-76
 const struck=!t.rest&&rock(g,a=>abs(a.x-t.x)<13&&a.y>=t.top-5&&a.y<=(t.pole?t.bottom:t.top+19+t.drop))
 if(struck||g.flashPulse>0||blast(g,t.x,t.pole?clamp(g.wave?.y??0,t.top,t.bottom):t.top+t.drop)){
  t.rest=6
  if(t.grip)hop(g,keys,-310)
  t.grip=t.wind=0
 }
 if(t.rest||!on&&!t.grip||p.invuln>0||p.hidden||g.grappling||p.concealed&&!t.grip){
  t.wind=t.grip=0;t.drop=cool(t.drop,dt*195)
  return false
 }
 const delay=(g.opts.gentle?1.12:.75)*(t.pole?1:.78)
 if(!t.wind&&!t.grip)g.fx('warn',t.x,t.top)
 if(!t.grip){
  t.wind+=dt
  if(!t.pole)t.drop=max(0,p.y-t.top-29)*clamp(t.wind/delay,0,1)**2
  g.prompt(t.pole?'The pole is moving. Jump away.':'Move away from the lure.')
  if(t.wind<delay||keys.jumpPressed)return false
  t.grip=.001
  detach(p)
 }
 // A short struggle can be broken even after the attack connects.
 if(keys.jumpPressed||keys.throwPressed){
  hop(g,keys)
  t.grip=t.wind=0;t.rest=4.2
  g.spray(p.x,p.y-12,'#ff7657',6,70)
  return false
 }
 t.grip+=dt
 if(t.grip>(g.opts.gentle?1.45:.92)){
  t.rest=5;t.grip=t.wind=0
  g.fx('bite',t.x,t.top,t.pole?'False reed':'Snarewing')
  return false
 }
 const target=t.pole?t.bottom:t.top+46
 const ny=p.y+clamp(target-p.y,-92*dt,129*dt)
 if(floorClear(r,p.x,ny))moveBody(p,p.x,ny,dt)
 if(!t.pole)t.drop=max(0,p.y-t.top-29)
 g.prompt('Jump or throw to get free.')
 return true
}
function patrol(g,keys,dt,e,t){
 const p=g.p,head=e.body[0]
 e.rest=cool(e.rest,dt);e.shock=cool(e.shock,dt)
 const x=p.x,y=p.y-(p.swimming?8:15)
 const dx=x-head.x,dy=y-head.y
 const active=!p.concealed&&!p.hidden&&p.invuln<=0&&
  (!e.swim||p.y>g.current.water)&&abs(dy)<(e.air?149:e.swim?95:29)&&abs(dx)<224&&
  x>=e.l-8&&x<=e.h+8
 const hit=!e.rest&&(rock(g,a=>e.body.some(b=>hypot(a.x-b.x,a.y-b.y)<13))||blast(g,head.x,head.y))
 if(hit||g.flashPulse>0||e.charge&&(keys.jumpPressed||keys.throwPressed||!active)){
  e.rest=hit||g.flashPulse>0?4.6:1.85;e.charge=0;e.dir=dx>0?-1:1
 }
 if(!e.rest&&!e.charge&&active&&hypot(dx,dy)<23){
  e.charge=.001;e.angle=Math.atan2(-dy,-dx)
  g.fx('warn',head.x,head.y)
 }
 const charging=e.charge>0
 if(charging){
  e.charge+=dt
  const progress=e.charge/(g.opts.gentle?1.4:.87)
  p.vx*=Math.exp(-dt*38)
  if(!p.onPole&&p.vy>0)p.vy*=Math.exp(-dt*12)
  g.prompt('Jump or throw before the shock.')
  if(progress>=1){
   e.shock=.25;e.charge=0;e.rest=3.3
   g.fx('bite',head.x,head.y,'Coil runner')
   g.spray(x,y,'#c5f8ff',12,123)
   for(const h of g.current.fauna.hunters)if(hypot(h.x-x,h.y-y)<88)h.stunned=3.4
  }
 }
 const towards=active&&!e.rest
 if(head.x>=e.h)e.dir=-1
 else if(head.x<=e.l)e.dir=1
 else if(towards&&abs(dx)>4)e.dir=Math.sign(dx)
 const speed=e.rest>3.4?0:e.rest?46:towards?(e.air?137:122):e.swim?58:48
 e.speed=mix(e.speed,e.dir*speed,1-Math.exp(-dt*10))
 e.step+=dt*e.speed*.14
 if(!charging){
  const ty=towards?y:(e.top+e.bottom)*.5+sin(t*2.4)*.44*(e.bottom-e.top)
  head.x=clamp(head.x+dt*e.speed,e.l,e.h)
  head.y=clamp(head.y+clamp(ty-head.y,-dt*116,dt*116),e.top,e.bottom)
 }else{
  head.x=mix(head.x,x+14*cos(e.angle),1-Math.exp(-dt*18))
  head.y=mix(head.y,y+14*sin(e.angle),1-Math.exp(-dt*18))
 }
 for(let i=1;i<e.body.length;i++){
  const b=e.body[i],prev=e.body[i-1]
  // Alternating lateral thrust turns the spine rather than stretching it.
  const wiggle=sin(i*.72-e.step)*dt*(e.swim?70:e.air?40:16)
  if(charging){
   const a=e.angle+i*.48,k=clamp((e.charge-i*.029)*12,0,1)
   b.x=mix(b.x,x+14*cos(a),k);b.y=mix(b.y,y+14*sin(a),k)
  }else b.y+=wiggle
  let a=Math.atan2(b.y-prev.y,b.x-prev.x)
  if(!charging&&i===1&&e.dir*(b.x-prev.x)>0)a+=e.dir*.46
  b.x=clamp(prev.x+7*cos(a),e.l-5,e.h+5)
  b.y=clamp(prev.y+7*sin(a),charging?e.top-24:e.top-5,charging?e.bottom+7:e.bottom+1)
 }
}
function routeY(route,x){
 for(let j=1;j<route.length;j++)if(x<=route[j][0]){
  const [a,b]=route[j-1],[u,v]=route[j],k=clamp((x-a)/(u-a),0,1)
  return mix(b,v,k*k*(3-2*k))
 }
 return route.at(-1)[1]
}
function walker(g,keys,dt,w,t){
 const p=g.p,r=g.current
 if(w.rider!==p||p.hidden||g.transit)w.rider=null
 w.pause=cool(w.pause,dt)
 const l=w.route[0][0],h=w.route.at(-1)[0]
 if(!w.pause){
  const speed=w.rider&&((keys.left&&w.dir<0)||(keys.right&&w.dir>0))?91:61
  w.x=clamp(w.x+w.dir*dt*speed,l,h)
  w.stride+=dt*speed/56
  if(w.x===l||w.x===h){w.dir*=-1;w.pause=1.6}
 }
 w.tilt=mix(w.tilt,w.dir,1-Math.exp(-dt*3.4))
 w.y=routeY(w.route,w.x)+2.6*sin(w.stride*PI*4)+1.4*cos(t*2.3)
 // In stance, each foot locks to a fixed point on the ground. The other
 // tripod lifts and advances over the next platform edge.
 for(let i=0;i<6;i++){
  const a=i%3-1,phase=(w.stride+(i%2)*.5)%1
  const foot=w.legs[i]??(w.legs[i]={x:w.x+a*43,y:w.y+85,phase:-1})
  if(phase<foot.phase||foot.phase<0){
   const x=w.x+a*45+w.dir*26+(i<3?10:-10)
   let y=528
   for(const q of r.platforms)if(x>=q.x&&x<=q.x+q.w&&q.y>w.y+28&&q.y<y)y=q.y
   foot.fromX=foot.x;foot.fromY=foot.y;foot.toX=x;foot.toY=y
   if(foot.phase<0){foot.x=foot.fromX=x;foot.y=foot.fromY=y}
  }
  const k=clamp(phase*2,0,1)
  foot.x=mix(foot.fromX,foot.toX,k);foot.y=mix(foot.fromY,foot.toY,k)-sin(k*PI)*22
  foot.phase=phase
 }
 const near=abs(p.x-w.x)<66&&p.y>w.y-43&&p.y<w.y+167
 if(!w.rider&&near&&!g.near()&&!p.tunnel&&!p.hidden&&clearRoute(r,p.x,p.y,w.x,w.y)){
  g.prompt('Use to ride the reed walker.')
  if(keys.usePressed){
   keys.usePressed=false
   w.rider=p;w.climb=.28;w.pause=max(w.pause,.35)
   detach(p)
   g.fx('land',w.x,w.y)
  }
 }
 if(!w.rider)return false
 if(keys.jumpPressed||keys.usePressed&&!g.near()){
  keys.usePressed=false
  w.rider=null
  hop(g,keys,keys.jumpPressed?-418:34)
  return false
 }
 if(w.climb>0){
  const k=min(1,dt/w.climb)
  moveBody(p,mix(p.x,w.x,k),mix(p.y,w.y,k),dt)
  w.climb=cool(w.climb,dt)
 }else moveBody(p,w.x,w.y,dt)
 p.facing=w.dir;p.grounded=true;p.invuln=max(p.invuln,.19)
 g.prompt('Riding · Jump to dismount')
 return true
}
function grass(g,keys,dt,a){
 const p=g.p
 const close=p.x>=a.l-2&&p.x<=a.h+2&&p.y<=a.y+4&&p.y>=a.y-21
 a.stun=cool(a.stun,dt)
 if(g.flashPulse>0||blast(g,(a.l+a.h)/2,a.y)||rock(g,b=>b.x>a.l&&b.x<a.h&&b.y>a.y-23&&b.y<a.y+2))a.stun=3
 // A hunter caught while pursuing the player gives the player a brief
 // crossing. The bed goes dormant after feeding, rather than stun-locking it.
 if(a.prey){
  if(a.prey.stunned<=0||a.stun||!g.current.fauna.hunters.includes(a.prey)){
   a.prey=null;a.stun=4
  }
  a.grip=0
  return
 }
 if(!a.stun&&!close&&hypot(p.x-(a.l+a.h)*.5,p.y-a.y)>100){
  const prey=g.current.fauna.hunters.find(h=>!h.dead&&!h.carrying&&!h.leap&&!h.stunned&&abs(h.y-a.y)<6&&h.x>a.l&&h.x<a.h)
  if(prey){
   a.prey=prey;prey.stunned=2.75;prey.pounce=prey.windup=prey.alert=0
   prey.retreat=1.5;prey.dir=prey.x<(a.l+a.h)*.5?-1:1
  }
 }
 if(!close||a.stun||p.invuln>0||p.hidden||p.concealed||g.near()){a.grip=0;return}
 if(!a.grip)g.fx('warn',p.x,a.y)
 a.grip+=dt
 if(keys.jumpPressed){a.grip=0;a.stun=1.2;return}
 if(a.grip>.18){
  p.vx*=Math.exp(-dt*34)
  g.prompt('Jump to escape the red grass.')
 }
 if(a.grip>(g.opts.gentle?1.6:.96)){
  a.stun=3.4;a.grip=0;g.fx('bite',(a.l+a.h)/2,a.y,'Red tangle')
 }
}
export function update(g,keys,dt){
 const r=g.current
 if(!r||r.den)return false
 if(!r.wild||r.wild.peaceful!==!!g.opts.peaceful)enter(g)
 const s=r.wild,t=s.age+=dt
 if(s.walker&&walker(g,keys,dt,s.walker,t))return true
 if(s.peaceful)return false
 for(const a of s.patches)grass(g,keys,dt,a)
 if(s.trap){
  const m=s.trap
  if(m.loot&&!g.p.hidden&&g.p.food<g.maxLife&&hypot(m.x-g.p.x,m.bottom-g.p.y)<19){
   g.fx('eat',m.x,m.bottom-11,'Lure');m.loot=false
  }
  if(catchPlayer(g,keys,dt,m))return true
 }
 if(s.coil)patrol(g,keys,dt,s.coil,t)
 return false
}

// Canvas art at world resolution. Feather vanes, antennae, feet and voltage
// paths respond directly to each animal's current physical state.
const ink='#12121f'
function stroke(c,col,w,...p){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function oval(c,x,y,w,h,col,rot=0){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,rot,0,2*PI);c.fill()
}
function wing(c,x,y,u,v,w,col){
 const xx=-(v-y)*w,yy=(u-x)*w
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+xx,y+yy,u,v)
 c.quadraticCurveTo(u-xx,v-yy,x,y);c.fillStyle=col;c.fill()
}
function halo(c,x,y,r,col){
 const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col+'b2');q.addColorStop(1,col+'00')
 c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r)
}
function drawTrap(c,a,t,p){
 const {x,top,bottom}=a
 if(a.pole){
  const bloom=a.rest?.045:a.grip?1:a.wind?min(1,a.wind*3):.08+.06*sin(t*3)
  const y=a.grip?p.y-12:bottom-10
  stroke(c,ink,3,x,top+1,x,bottom)
  stroke(c,a.rest?'#474154':'#813f50',1,x-1,top+2,x-1,bottom)
  for(let i=0;i<bottom-top-5;i+=13){
   const v=top+i+6
   const d=sin(i*4+t*3)
   for(const side of [-1,1]){
    const length=(9+6*d)*bloom
    const h=v+7-15*bloom
    wing(c,x,v,x+side*(2+length),h,.4,ink)
    wing(c,x,v,x+side*(1+length*.9),h-1,.24,a.rest?'#46404a':a.wind?'#f44458':'#ad394b')
    if(a.wind)oval(c,x+side*(1+length*.9),h-1,1.3,1.3,'#ffc983')
   }
  }
  if(a.wind)halo(c,x,y,24,'#d3233e')
  if(a.grip)for(let i=-2;i<=2;i++)stroke(c,'#f44150',2,x,y+i*3,p.x+13*cos(i*3.3),y+i*5-3,p.x,y+i*3-5)
  return
 }
 const y=top+6+a.drop
 if(a.loot){
  const glowX=x+2*sin(t*2),glowY=bottom-11
  if(!a.rest)stroke(c,'#ffd7ad42',.85,x,y,glowX,glowY)
  halo(c,glowX,glowY,17,'#ffa73a')
  oval(c,glowX,glowY,5,7,'#612632')
  oval(c,glowX-1,glowY-1,3.6,5,'#ff984d')
  oval(c,glowX-2,glowY-3,1.3,2,'#fff2bb')
 }
 if(a.drop>0)stroke(c,'#ead6ad',1,x,top,x,y)
 const f=a.rest?.08:a.wind?1:.28+.05*sin(t*3)
 for(let i=0;i<3;i++){
  for(const d of [-1,1]){
   const size=11+i*4
   const sx=x+d*(size+f*5),sy=y+f*(i-1)*9-4
   const ex=x+d*(size-6*f),ey=sy+f*(12+i*5)
   stroke(c,ink,3,x+d*4,y,sx,sy,ex,ey,ex-d*(4+3*f),ey+1)
   stroke(c,'#76545a',1,x+d*3,y-1,sx,sy)
   if(a.wind)stroke(c,'#f27141',1,ex,ey,ex-d*6,ey+1)
  }
 }
 oval(c,x,y,13,7,ink);oval(c,x,y-2,10,4,'#412a37')
 for(const d of [-1,1]){
  wing(c,x,y,x+15*d,y+sin(t*3)*2-4,.29,'#59414b')
  oval(c,x+d*4,y+4,2,1.2,a.rest?'#453946':a.wind?'#fff7a2':'#e97843')
 }
}
function drawCoil(c,e,t,flash){
 const tint=e.swim?'#3ee2eb':e.air?'#a2fd80':'#ffac4e'
 const dim=e.swim?'#137b9b':e.air?'#5b8550':'#a44342'
 const segments=e.body
 const spark=e.charge>0||e.shock>0
 for(let i=segments.length-1;i>=0;i--){
  const a=segments[i],b=segments[i?i-1:1]
  const angle=Math.atan2((b.y-a.y)*(i?1:-1),(b.x-a.x)*(i?1:-1))
  const x=a.x,y=a.y,k=sin(i*1.25-e.step),w=i>9?4:5.4
  c.save();c.translate(x,y);c.rotate(angle)
  if(i===0||i===segments.length-1){
   const d=i?-1:1
   for(const side of [-1,1]){
    const v=side*(7+sin(t*5)*3)
    stroke(c,ink,1.6,0,0,9*d,v,17*d,v+side*2)
    oval(c,17*d,v+side*2,1.8,1.5,tint)
    stroke(c,dim,2,4*d,2*side,8*d,4*side,10*d,2*side)
   }
  }
  for(const d of [-1,1]){
   const len=(e.swim?8:11)*d
   stroke(c,ink,1.5,1,0,k*3+1,len*.56,k*5-4,len)
   if(e.swim)wing(c,0,0,-11+k*3,len,.35,'#4ccacfad')
   if(e.air&&i>0&&i<11&&i%2===1){
    const u=-14+k*4,v=d*(15+8*sin(t*22+i*.48))
    wing(c,0,0,u,v,.31,'#ceffb7a3')
    stroke(c,'#516a66',1,0,0,u,v)
   }
  }
  oval(c,0,0,5.4,w+1.3,ink)
  oval(c,.6,-.2,3.8,w-1,e.rest?'#3d3a51':dim)
  const live=!e.rest&&((i+Math.floor(t*9))%5!==0||spark)
  if(live||e.shock)stroke(c,spark?'#f8ffdf':tint,2,0,-w+2,1,-1,0,w-2)
  if(!i)oval(c,2,-2,1.5,1.5,e.rest?dim:'#f9ffdf')
  c.restore()
 }
 const head=segments[0]
 if(spark){
  halo(c,head.x,head.y,e.shock?53:29,tint)
  const phase=flash?Math.floor(t*23)*1.14:1
  for(let i=1;i<segments.length;i+=3){
   const a=segments[i],b=segments[(i+6)%segments.length]
   stroke(c,tint,2,a.x,a.y,mix(a.x,b.x,.65)+8*cos(i+phase),mix(a.y,b.y,.5)+7*sin(i*2+phase),b.x,b.y)
  }
  if(e.shock){
   c.strokeStyle=tint;c.lineWidth=2;c.globalAlpha=e.shock*3
   c.beginPath();c.arc(head.x,head.y,(.27-e.shock)*225,0,PI*2);c.stroke();c.globalAlpha=1
  }
 }
}
function drawGrass(c,a,p,t,peaceful){
 if(a.prey)p=a.prey
 const l=a.l,h=a.h,y=a.y,w=h-l
 const factor=peaceful?.53:a.stun?.22:1
 const col=peaceful?'#719079':a.stun?'#925365':'#e13f4e'
 for(let i=0;i<w;i+=4){
  const x=l+i
  const length=8+(i*97+3*y)%22
  const sway=sin(t*2.3+i*.052)*5+cos(i)*4
  const near=a.grip||a.prey?max(0,1-abs(p.x-x)/48):0
  const u=mix(x+sway,p.x+sin(i)*8,near)
  const v=mix(y-length*factor,p.y-18+sin(i*9)*7,near)
  stroke(c,'#441d34',2.6,x,y,x+sway*.42,y-(y-v)*.53,u,v)
  stroke(c,col,1.5,x+sway*.42,y-(y-v)*.53,u,v,u-1,v+3)
  if(!(i%12))oval(c,u,v,1.4,1.3,peaceful?'#dda772':'#ffab70')
 }
}
function drawWalker(c,w,t){
 const x=w.x,y=w.y,d=w.tilt
 const body=giantPart('meadow'),shell=giantPart('limb')
 c.save();c.imageSmoothingEnabled=true
 const leg=(foot,i)=>{
  const ax=x+(i%3-1)*29,ay=y+21
  const dy=max(1,foot.y-ay),f=i<3?-1:1,sign=i%3===0?-1:i%3===2?1:f
  const jx=mix(ax,foot.x,.47)+sign*(14+min(11,dy*.07)),jy=ay+.35*dy
  const kx=mix(jx,foot.x,.69)-11*sign,ky=ay+.72*dy
  if(shell){
   carapace(c,shell,kx,ky,foot.x,foot.y,6)
   carapace(c,shell,jx,jy,kx,ky,9)
   carapace(c,shell,ax,ay,jx,jy,12)
   return
  }
  const legCol=f<0?'#282434':'#513649'
  stroke(c,ink,7,ax,ay,jx,jy,kx,ky)
  stroke(c,legCol,4,ax,ay,jx,jy,kx,ky)
  stroke(c,ink,4,kx,ky,foot.x,foot.y,foot.x+7*sign,foot.y)
  stroke(c,'#a2735e',1.2,ax,ay-2,jx,jy-2,kx-2,ky)
  oval(c,jx,jy,5,5,ink);oval(c,jx,jy,3,2,legCol)
  oval(c,kx,ky,4,4,ink);oval(c,kx,ky,1.6,1.4,'#db8f58')
  wing(c,kx,ky,kx+sign*8,ky-15,.35,ink)
 }
 for(let i=0;i<6;i++)leg(w.legs[i],i)
 if(body){
  c.translate(x,y)
  c.scale(d>=0?1:-1,1)
  c.rotate(.018*sin(t*2.6))
  c.drawImage(body,-58,-17,134,60)
  halo(c,61,12,8,'#ffbb54')
 }else oval(c,x,y+15,48,16,ink)
 c.restore()
 stroke(c,ink,5,x-18,y+1,x+18,y+1)
 stroke(c,'#fec271',1.5,x-17,y,x+17,y)
}
export function draw(ctx,g){
 const r=g.current,s=r?.wild
 if(!s||r.den)return
 ctx.save()
 ctx.lineJoin='round';ctx.lineCap='round'
 const calm=g.opts.peaceful,t=s.age
 for(const a of s.patches)drawGrass(ctx,a,g.p,t,calm)
 if(s.walker?.legs.length===6)drawWalker(ctx,s.walker,t)
 if(!calm){
  if(s.trap)drawTrap(ctx,s.trap,t,g.p)
  if(s.coil)drawCoil(ctx,s.coil,t,g.opts.flashes)
 }
 ctx.restore()
}
