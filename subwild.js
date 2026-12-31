// A resident has a territory, a separate weather clock, and an escape path.
// No simulation state or rendered objects enter the player's checkpoint.
import {french} from './locale.js'
import {paint} from './subwild-art.js'
const {sin,cos,PI,hypot,abs,min,max,exp}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const blend=(a,b,f)=>a+(b-a)*f
const towards=(a,b,d)=>a+clamp(b-a,-d,d)
const smooth=f=>f*f*(3-2*f)
const species={
 hoist:['Spindle crab','#ffc195','The spindle crab drops when its claws open. Keep moving.','Le crabe-fuseau tombe quand ses pinces s’ouvrent. Continue à avancer.'],
 rigging:['Filament eel','#9bf4dc','Pass beneath the filament eel as it swings away.','Passe sous l’anguille à filaments quand elle s’éloigne.'],
 ridge:['Shard kite','#ffc4df','The shard kite dives in a straight line. Dodge after it aims.','Le milan de verre plonge en ligne droite. Esquive après la visée.'],
 cloister:['Shear runner','#ff9677','The shear runner detects movement. Crouch and stay still.','Le coureur-cisaille détecte les mouvements. Accroupis-toi sans bouger.'],
 charcoal:['Silt crawler','#cced91','Silt crawlers track vibrations and avoid light.','Les vers de vase suivent les vibrations et fuient la lumière.'],
 wells:['Halo keeper','#ffdc82','Approach the halo keeper slowly to avoid being pushed back.','Approche lentement du gardien de l’anneau pour éviter la poussée.'],
 aerial:['Signal moth','#d3bdff','A signal moth spreads its wings before a radio burst. Hold a pole.','Le papillon-relais ouvre ses ailes avant une onde radio. Tiens une perche.'],
 lagoon:['Tide bell','#9dfbff','Swim close to the tide bell to refill your air.','Nage près de la cloche de mer pour refaire ta réserve d’air.'],
 corrosion:['Blister bloom','#ff7084','The blister bloom reaches toward noise. A flash makes it retract.','La fleur vésiculeuse réagit au bruit. Un éclair la fait reculer.'],
 prisms:['Prism shell','#ffd698','The prism shell follows a spiral. Stay out of its bright path.','Le nautile de verre suit une spirale. Évite sa trajectoire lumineuse.'],
 ferrite:['Ribbon mimic','#8ffff2','Touch the ribbon mimic to throw or boost again.','Touche le ruban-miroir pour relancer un objet ou accélérer à nouveau.'],
 switchboard:['Copper weaver','#ffa260','The copper weaver electrifies its web. Wait for the wire to fade.','L’araignée de cuivre électrifie sa toile. Attends que le fil s’éteigne.']
}
const passive=new Set(['wells','lagoon','aerial','ferrite'])
const residents=new WeakMap()

// Find the widest strip with room for each animal to move. Try shorter clearances
// on tightly enclosed floors. Juveniles also use one-way grates as roosts.
function territory(r,id){
 let best=null,score=-Infinity
 const ports=[...r.exits,r.shelter,r.relic,...r.pipes.flatMap(p=>[p.path[0],p.path.at(-1)])].filter(Boolean)
 const ground=id==='cloister'||id==='charcoal'
 for(const a of r.platforms){
  if(a.y<62||a.y>535||a.w<45||a.eraDeck)continue
  for(const h of [175,123,79,48]){
   if(a.y<h+4)continue
   let spans=[[max(15,a.x),min(945,a.x+a.w)]]
   for(const b of r.platforms){
    if(!b.solid||b.y>=a.y||b.y+b.h<=a.y-h)continue
    spans=spans.flatMap(([l,u])=>b.x>=u||b.x+b.w<=l?[[l,u]]:[[l,b.x],[b.x+b.w,u]])
   }
   for(const [l,u] of spans){
    const w=u-l,x=(u+l)/2,y=a.y
    if(w<42)continue
    const flooded=y>=r.water+20,shore=id==='lagoon'
    const danger=ports.some(p=>abs(x-p.x)<70&&abs(y-p.y)<52)
    const value=min(w,390)*(ground?1.45:.68)+h*(ground?.45:1.18)-abs(x-480)*.29-abs(y-323)*.13
      -(danger?72:0)+(flooded?(shore?145:-100):0)+sin((r.id*3+x+y)*.82)*26
    if(value>score){
     let roof=0
     for(const b of r.platforms)if(b.solid&&b.x<x+10&&b.x+b.w>x-10&&b.y+b.h<=y-h)roof=max(roof,b.y+b.h)
     best={l:l+14,r:u-14,w:w-28,x0:x,y0:y-h*.55,base:y,top:y-h,h,roof,ports}
     score=value
    }
   }
  }
 }
 return best
}
function create(r){
 const id=r.subregion.id
 const a=territory(r,id)
 if(!a||!species[id])return null
 return {
  ...a,id,name:species[id][0],color:species[id][1],passive:passive.has(id),
  age:0,phase:(r.id*1.752)%6,x:a.x0,y:a.y0,face:r.id%2?1:-1,stride:0,
  source:a.x0+a.w*(r.id%2?1:-1)*.28,jet:0,clock:0,active:0,
  stun:0,recharge:1.55,wind:0,attack:0,arm:0,stretch:0,look:0,
  charge:0,vx:0,vy:0,effect:0,track:[],sampling:0
 }
}
function resident(g){
 const r=g.current
 if(!r?.subregion||r.den||g.den)return null
 if(!residents.has(r))residents.set(r,create(r))
 const m=residents.get(r)
 if(m&&!m.passive)r.localEnemy=m
 return m?.dead?null:m
}
function close(a,x,y){return hypot(x-a.x,y-a.y)}
function discourage(g,s){
 if(s.stun||s.passive)return
 const i=g.rocks.findIndex(a=>!a.physical&&!a.volley&&close(a,s.x,s.y)<22)
 const blast=g.shock>0&&g.wave&&close(s,g.wave.x,g.wave.y)<g.wave.radius
 const flash=(g.flashPulse>0||g.heights?.flash>0)&&close(s,g.p.x,g.p.y)<244
 if(i<0&&!blast&&!flash)return
 let duration=2.8
 if(i>=0){
  const [a]=g.rocks.splice(i,1)
  if(a.type==='spear')duration=5
  g.fx('hit',a.x,a.y)
 }
 g.spray(s.x,s.y,s.color,7,71)
 s.stun=duration;s.wind=s.attack=s.arm=s.charge=s.stretch=0;s.recharge=duration+.9
}
function alert(g,s,dt,trigger,aimTime,attackTime,rest){
 if(s.wind>0){
  s.wind=max(0,s.wind-dt)
  s.charge=1-s.wind/s.aimTime
  if(!s.wind){
   s.attack=attackTime;s.ax=s.x;s.ay=s.y
   s.recharge=attackTime+rest;s.charge=0
  }
 }else if(s.attack>0)s.attack=max(0,s.attack-dt)
 else if(trigger&&!s.recharge){
  s.aimTime=s.wind=aimTime*(g.opts.gentle?1.55:1)
  s.tx=clamp(g.p.x,s.l,s.r)
  s.ty=clamp(g.p.y-15,s.top+14,s.base-12)
  g.fx('warn',s.x,s.y)
 }
 return s.attack?1-s.attack/attackTime:0
}
function wound(g,s){
 g.fx('bite',s.x,s.y,s.name)
 s.recharge=4.2;s.wind=s.attack=s.charge=0
}
function tail(s,dt,x,y,spacing,n){
 // Constrain trailing segments to the previous joint after damped integration.
 for(let i=0;i<n;i++){
  const j=s.track[i]??={x:x-spacing*s.face,y:y+1,vx:0,vy:0}
  const dx=x-j.x,dy=y-j.y,d=hypot(dx,dy)||1
  const oldX=j.x,oldY=j.y
  j.x=x-spacing*dx/d;j.y=y-spacing*dy/d
  const drag=exp(-dt*11)
  j.vx=(j.x-oldX)/dt*drag;j.vy=(j.y-oldY)/dt*drag
  x=j.x;y=j.y;j.x+=j.vx*dt;j.y+=j.vy*dt
 }
}
function track(s,dt,x,y,speed){
 const d=close(s,x,y),speedLimit=min(1,dt*speed/max(1,d))
 s.x+=(x-s.x)*speedLimit;s.y+=(y-s.y)*speedLimit
}
function move(g,s,dt,near,canHit){
 const p=g.p,px=p.x,py=p.y-(p.crouching?8:16),t=s.age,q=t+s.phase
 const {x0,y0,base,top,w,h}=s
 const prev=s.x,dx=px-s.x,dy=py-s.y,d=hypot(dx,dy)
 const inLane=near&&px>s.l-9&&px<s.r+9&&py>=top&&py<base
 const noisy=p.noise>.18||abs(p.vx)>55||abs(p.vy)>92
 const pace=g.opts.gentle?.73:1
 const target=clamp(px,s.l,s.r)
 let hit=false
 switch(s.id){
  case 'hoist':{
   const f=alert(g,s,dt,inLane&&abs(px-x0)<43,.56,.88,2.9)
   s.stretch=smooth(min(1,f*5,(1-f)*1.94))
   s.x=x0+sin(q*1.7)*min(6,w*.14)
   s.y=top+20+(h-36)*s.stretch+3*cos(q*1.9)
   hit=s.stretch>.45&&abs(s.x-px)<21&&abs(s.y-py)<22
   break
  }
  case 'rigging':{
   // Gravity-driven swing on a fixed-length filament.
   s.vy+=(-4.5*sin(s.look)-.3*s.vy+.92*sin(t*2.02+s.phase))*dt
   s.look=clamp(s.look+s.vy*dt,-1.15,1.15)
   const len=h*.68
   s.x=x0+sin(s.look)*min(w*.48,len);s.y=top+10+cos(s.look)*len
   const f=alert(g,s,dt,inLane&&d<89,.76,.73,3.8)
   s.arm=sin(f*PI)
   hit=s.arm>.32&&close(s,px,py)<25+22*s.arm
   tail(s,dt,s.x,s.y,5,9)
   break
  }
  case 'ridge':{
   const f=alert(g,s,dt,inLane&&d<260&&py>top+31,.75,.93,2.1)
   if(s.attack){
    const u=smooth(min(1,f*2.9))
    s.x=blend(s.ax,s.tx,u);s.y=blend(s.ay,s.ty,u)-max(0,f-.54)*h*.62
    hit=close(s,px,py)<20
   }else if(!s.wind)track(s,dt,x0+w*.41*sin(q*1.7),top+min(32,h*.36)+6*cos(q*3),95*pace)
   break
  }
  case 'cloister':{
   const f=alert(g,s,dt,inLane&&d<240&&py>base-59&&(noisy||s.scan),.65,.82,2.7)
   s.y=base-23+2*cos(s.stride*2)
   if(s.attack){
    s.x=towards(s.x,s.tx,dt*437*pace)
    s.arm=sin(PI*f)
    hit=!p.crouching&&abs(s.x+16*s.face-px)<28&&abs(s.y-py)<24
   }else if(!s.wind){
    s.arm=0;s.x=towards(s.x,x0+w*.42*sin(q),dt*65)
   }else s.face=dx>0?1:-1
   break
  }
  case 'charcoal':{
   const afraid=p.glowing&&inLane&&d<160
   const f=alert(g,s,dt,!afraid&&inLane&&noisy&&py>base-47&&d<125,.54,1.35,2.3)
   s.x=towards(s.x,afraid?(dx<0?s.r:s.l):s.attack?target:x0+sin(q*.9)*w*.35,dt*(afraid?120:s.attack?138*pace:28))
   s.y=base-8-12*sin(f*PI)
   hit=!afraid&&s.attack&&close(s,px,py)<19
   tail(s,dt,s.x,s.y,5,11)
   break
  }
  case 'wells':{
   s.x=x0+cos(q*.67)*min(w*.32,37);s.y=y0+sin(t*1.9)*h*.11
   s.arm=towards(s.arm,inLane&&noisy&&d<112?1:0,dt*1.8)
   if(canHit&&s.arm>.77&&inLane&&d<95&&!p.onPole){
    p.vx+=dt*445*dx/max(10,d);p.vy+=dt*445*dy/max(10,d)
   }
   break
  }
  case 'aerial':{
   s.x=x0+w*.39*sin(q*1.46)
   s.y=y0+h*.23*cos(q*2.92)
   s.arm=clamp(s.clock-.04,0,.4)*2.5
   if(canHit&&!p.grounded&&s.jet>.45&&inLane&&abs(d-s.jet*105)<14&&!p.onPole&&!p.crouching){
    p.vx+=dt*(dx>0?1:-1)*470
   }
   break
  }
  case 'lagoon':{
   const help=inLane&&p.swimming&&g.air<g.maxAir*.8
   const surface=clamp(g.current.water+12,top+16,base-18)
   track(s,dt,help?target:x0+w*.4*sin(q),help?py:min(base-18,surface)+6*sin(q*3),help?108:39)
   if(help&&d<33&&!s.recharge){
    g.air=g.maxAir;s.recharge=5;s.effect=1
    g.spray(s.x,s.y,s.color,9,55);g.fx('pulse',s.x,s.y)
   }
   break
  }
  case 'corrosion':{
   const f=alert(g,s,dt,inLane&&d<205&&(noisy||d<83),.86,1.14,2.8)
   s.x=x0+sin(q*3)*3;s.y=top+19+sin(q*4)*3
   s.stretch=min(1,f*4,(1-f)*2.2)
   s.tipX=blend(s.x,s.tx??s.x,s.stretch);s.tipY=blend(s.y,s.ty??s.y,s.stretch)
   hit=s.stretch>.32&&hypot(px-s.tipX,py-s.tipY)<20
   break
  }
  case 'prisms':{
   s.look+=dt*(s.attack?4:1.5)
   const f=alert(g,s,dt,inLane&&d<122,.79,1.62,2)
   const radius=.14+.29*sin(PI*f)
   s.x=x0+cos(s.look)*w*radius;s.y=y0+sin(s.look)*h*radius*.78
   hit=s.attack&&close(s,px,py)<22
   break
  }
  case 'ferrite':{
   // Circular buffer sampled at 16 Hz replays the player's path 1.5 s late.
   s.sampling-=dt
   if(s.sampling<=0){
    s.sampling+=1/16
    s.track.push({x:target,y:clamp(py,top+14,base-14)})
    if(s.track.length>25)s.track.shift()
   }
   const ghost=s.track[0]
   track(s,dt,inLane?ghost.x:x0+cos(q)*w*.27,inLane?ghost.y:y0+sin(q*2)*h*.24,178)
   if(inLane&&d<24&&!s.recharge){
    g.throwWait=0
    if(g.heights)g.heights.boost=0
    s.recharge=3;s.effect=1
    g.spray(s.x,s.y,s.color,5,42)
   }
   break
  }
  case 'switchboard':{
   s.x=x0+w*.45*sin(q*1.56)
   s.y=y0+5*sin(s.stride*2)
   const f=alert(g,s,dt,inLane&&abs(py-y0)<47,.9,.65,2.15)
   s.arm=sin(PI*f)
   hit=s.arm>.26&&inLane&&abs(py-y0)<14
   break
  }
 }
 s.stride+=abs(s.x-prev)*.104
 if(abs(s.x-prev)>dt*4)s.face=s.x>prev?1:-1
 if(hit&&inLane&&canHit)wound(g,s)
}

// The air column is a second rhythm. It can change momentum, never teleport,
// unseat an animal rider, detach a pole grip or force a standing player to walk.
function field(g,s,dt,near,canHit){
 const p=g.p,dx=p.x-s.source,dy=s.base-p.y,dir=s.source>s.x0?-1:1
 const period=6+(g.current.id%6)*.36
 s.clock=(s.age/period+.2+.17*sin(s.phase))%1
 s.jet=clamp((s.clock-.62)/.38,0,1)
 s.scanX=blend(s.l,s.r,s.jet)
 s.scan=s.jet>0&&abs(p.x-s.scanX)<25
 const force=sin(s.jet*PI)*(g.opts.gentle?.55:1)
 if(!canHit||!near||!force||p.onPole||p.tunnel||p.sliding||p.kick||
  g.grappling||p.x<s.l||p.x>s.r||dy<0||dy>s.h)return
 const floating=!p.grounded||p.swimming||g.zeroG
 const d=hypot(dx,p.y-s.y0),k=dt*force
 switch(s.id){
  case 'hoist':if(floating&&abs(dx)<34)p.vy-=k*370;break
  case 'rigging':if(floating&&abs(dx)<51)p.vy+=k*223;break
  case 'ridge':if(floating)p.vx+=k*175*dir;break
  case 'charcoal':if(abs(dx)<40&&dy<64&&!g.warmth)p.vx*=exp(-k*7);break
  case 'wells':if(floating&&d<61)p.vy+=k*271;break
  case 'lagoon':if(p.swimming)p.vx+=k*dir*(g.hero==='otter'?32:183);break
  case 'corrosion':if(d<53){p.vx*=exp(-k*2);p.vy*=exp(-k*2)}break
  case 'prisms':if(floating&&d<95){
   const f=k*1.15*dir,x=p.vx
   p.vx-=f*p.vy;p.vy+=f*x
  }break
  case 'ferrite':if(floating&&d<92){
   const ghost=s.track[0]
   if(ghost){p.vx+=k*(ghost.x-p.x);p.vy+=k*(ghost.y-p.y)}
  }break
  case 'switchboard':if(floating&&abs(dx)<37)p.vx+=k*220*dir;break
 }
}
export function update(g,dt){
 if(!dt||g.done||g.scene||g.capture||g.transit||g.p.hidden)return
 const s=resident(g)
 if(!s)return
 const p=g.p,active=!g.opts.peaceful||s.passive
 s.age+=dt;s.recharge=max(0,s.recharge-dt);s.effect=max(0,s.effect-dt*1.5)
 const near=!p.concealed&&!p.tunnel&&s.age>1.25&&!(g.grace>0)&&
  !s.ports.some(e=>abs(e.x-p.x)<49&&abs(e.y-p.y)<45)
 const canHit=!g.god&&!g.opts.peaceful&&near&&!p.invuln
 field(g,s,dt,near,canHit)
 if(!active)return
 if(near&&g.opts.hints!==false&&!(g.hintTime>0)&&!g.god&&!g.opts.peaceful&&
    abs(p.x-s.x0)<s.w*.5+150&&abs(p.y-s.y0)<190){
  g.subwildHints??=new Set()
  if(!g.subwildHints.has(s.id)){
   g.subwildHints.add(s.id)
   g.say(species[s.id][french?3:2],3.5)
  }
 }
 discourage(g,s)
 if(s.stun){s.stun=max(0,s.stun-dt);return}
 move(g,s,dt,near,canHit)
}
export function draw(c,g){
 const s=resident(g)
 if(!s)return
 c.save()
 c.lineCap=c.lineJoin='round'
 paint(c,s,!g.opts.peaceful||s.passive)
 c.restore()
}
