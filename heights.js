import {remember} from './combat.js'
// Three specialized environments. Positions use the player's foot point except
// for animals, which use the centre of the thorax. Time is measured in seconds.
const {hypot, sin, cos, min, max, abs, ceil, floor, round, PI} = Math
const clamp = (x,a,b) => min(b,max(a,x))
const dist = (a,b) => hypot(a.x-b.x,a.y-b.y)
const chest = p => ({x:p.x,y:p.y-(p.tunnel?9:16)})
const move = (x,y,s) => x+clamp(y-x,-s,s)
const field = (r,x,y,w=3,h=w) => x>=w && x<=(r.width??960)-w && y>=(r.top??0)+h && y<=540-h &&
  !r.platforms.some(q=>q.solid && q.x<x+w && q.x+q.w>x-w && q.y<y+h && q.y+q.h>y-h)
const portals = r => [...r.exits,r.relic,r.shelter,...r.pipes.flatMap(w=>[w.path[0],w.path.at(-1)])].filter(Boolean)
function sight(r,a,b,margin=0){
  const dx=b.x-a.x, dy=b.y-a.y
  for(const q of r.platforms) {
    if(!q.solid || min(a.x,b.x)>=q.x+q.w+margin || max(a.x,b.x)<=q.x-margin ||
       min(a.y,b.y)>=q.y+q.h+margin || max(a.y,b.y)<=q.y-margin) continue
    const x1=dx?(q.x-margin-a.x)/dx:-Infinity, x2=dx?(q.x+q.w+margin-a.x)/dx:Infinity
    const y1=dy?(q.y-margin-a.y)/dy:-Infinity, y2=dy?(q.y+q.h+margin-a.y)/dy:Infinity
    if(max(0,min(x1,x2),min(y1,y2)) < min(1,max(x1,x2),max(y1,y2)))return false
  }
  return true
}
function columns(r,x,w=5) {
  const blocks=r.platforms.filter(q=>q.solid && q.x<x+w && q.x+q.w>x-w).sort((a,b)=>a.y-b.y)
  const spans=[]
  let top=0
  for(const q of blocks) {
    if(q.y-top>22) spans.push([top,q.y])
    top=max(top,q.y+q.h)
  }
  if(540-top>22) spans.push([top,540])
  return spans
}
function rng(seed) {
  return () => (seed=Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296
}
export function enter(g){
  const r=g.current
  g.zeroG=false
  g.grappling=false
  g.heights=null
  if(!r || r.den || g.den || r.region<7 || r.region>9) return
  const s=g.heights={room:r,age:0,player:g.p,ports:portals(r),rand:rng(r.id*981+17)}
  if(r.region===7){caveSetup(g,s);remember(r,s,'spiders','sweepers')}
  if(r.region===8) anchorSetup(s)
  if(r.region===9) {
    g.zeroG=true
    driftSetup(s)
  }
}
export function update(g,k,dt) {
  const s=g.heights
  if(!s || g.current!==s.room || g.den || g.p.hidden || g.transit) return false
  if(s.player!==g.p) {
    // Shortcuts can replace the player body without a room change.
    s.player=g.p
    s.rope=null
    g.grappling=false
  }
  s.age+=dt
  if(s.room.region===7) { caveStep(g,s,k,dt); return false }
  if(s.room.region===8) return swing(g,s,k,dt)
  drift(g,s,k,dt)
  return true
}

// Small species can pass through cracks at least one body width wide. A
// reverse breadth-first search gives the colony a route around solid pillars.
const N=80, H=45, TILE=12
const cell = (x,y) => clamp(floor(y/TILE),0,H-1)*N+clamp(floor(x/TILE),0,N-1)
const gridPos = i => ({x:i%N*TILE+6,y:floor(i/N)*TILE+6})
function navGrid(r) {
  const open = new Uint8Array(N*H)
  for(let i=0;i<open.length;i++) {
    const a=gridPos(i)
    open[i]=a.y<r.water-4 && field(r,a.x,a.y,5)
  }
  return {open,to:new Int16Array(N*H),queue:new Int16Array(N*H),stamp:0}
}
function route(nav,p) {
  const {to,open,queue}=nav
  let src=cell(p.x,p.y)
  if(!open[src]){
    let best=100
    for(let i=0;i<open.length;i++)if(open[i]){
      const d=dist(gridPos(i),p)
      if(d<best){best=d;src=i}
    }
  }
  to.fill(-1)
  let end=1
  queue[0]=src
  to[src]=src
  for(let j=0;j<end;j++){
    const a=queue[j]
    for(let k=0;k<4;k++){
      const b=k===0?a+1:k===1?a-1:k===2?a+N:a-N
      if(!open[b] || to[b]>=0 || (k<2 && floor(a/N)!==floor(b/N))) continue
      to[b]=a
      queue[end++]=b
    }
  }
}
function approachPrey(s,a,p) {
  if(sight(s.room,a,p,3.5))return p
  const next=s.nav.to
  let i=cell(a.x,a.y)
  if(next[i]<0){
    for(const offset of [-1,1,N,-N,-N-1,-N+1,N-1,N+1]){
      if(next[i+offset]>=0 && sight(s.room,a,gridPos(i+offset),3)) {i+=offset;break}
    }
  }
  let dest=null
  for(let j=0;j<10 && next[i]>=0;j++){
    i=next[i]
    const b=gridPos(i)
    if(!sight(s.room,a,b,3))break
    dest=b
  }
  return dest
}
function caveSetup(g,s) {
  const {room:r,rand}=s
  s.motes=[]
  s.spiders=[]
  s.sweepers=[]
  s.flash=0
  s.cool=0
  s.hunger=0
  s.scatter=0
  s.blind=0
  // Hanging seed lanterns escape up their silken threads if approached fast.
  for(let x=75;x<940;x+=54+floor(rand()*38)){
    const spans=columns(r,x,13).filter(([a,b])=>min(b,r.water)-a>83)
    if(!spans.length) continue
    const [top,base]=spans[floor(rand()*spans.length)]
    if(s.motes.some(m=>abs(x-m.x)<130)) continue
    const depth=min(base,r.water)-top
    s.motes.push({x,y:top+depth*.65,ax:x,top,len:min(depth-27,80+rand()*130),ph:rand()*6})
  }
  if(!r.risk)return
  if(r.index===3) {
    s.sweepers=[0,1,2].map(i=>({x:-140-i*150,y:73,dir:1,cool:0,lock:0,stab:0,i,v:315}))
    return
  }
  const lanes=(r.fauna?.lanes||[]).slice().sort((a,b)=>
    (b.r-b.l)-(a.r-a.l) + .4*(abs(b.r+b.l-2*g.p.x)-abs(a.r+a.l-2*g.p.x)))
  const lane=lanes[0] || {l:410,r:500,y:295}
  const count=8+(r.index%3)*2
  s.nav=navGrid(r)
  for(let i=0;i<count;i++){
    s.spiders.push({x:lane.l+(lane.r-lane.l)*(.15+rand()*.7),y:lane.y-7-rand()*17,vx:0,vy:0,phase:rand()*6})
  }
}
function burst(g,s,player) {
  s.flash=.56
  s.scatter=2.7
  s.hunger=0
  s.blind=3.4
  if(player)s.cool=5.5
  g.fx('hit',g.p.x,g.p.y-15)
  for(const a of s.sweepers){a.lock=a.stab=0}
  for(const a of s.spiders) {
    const angle=a.phase+(a.x<g.p.x?PI:0)
    a.vx=cos(angle)*185 + Math.sign(a.x-g.p.x)*52
    a.vy=sin(angle)*185
  }
}
function caveStep(g,s,k,dt){
  const p=g.p,b=chest(p)
  const available=!g.near()
  for(const m of s.motes){
    const flee=dist(m,b)<87 && hypot(p.vx,p.vy)>100
    m.x=m.ax+5*sin(1.4*s.age+m.ph)
    m.y=move(m.y,m.top+(flee?19:m.len)+sin(s.age*2+m.ph)*5,dt*(flee?170:29))
  }
  const held=!!(g.state.glowbug||g.lantern)
  s.cool=max(0,s.cool-dt)
  s.blind=max(0,s.blind-dt)
  s.flash=max(0,s.flash-dt)
  s.scatter=max(0,s.scatter-dt)
  if(g.flashPulse>0 && !s.pulsing)burst(g,s,false)
  s.pulsing=g.flashPulse>0
  const near=s.motes.find(m=>dist(m,b)<67 && sight(s.room,b,m))
  if(available && !g.state.glowbug && near){
    g.prompt('Use to carry a glowbug')
    if(k.usePressed) {
      k.usePressed=false
      g.state.glowbug=true
      s.motes.splice(s.motes.indexOf(near),1)
      g.fx('drop',p.x,p.y)
      g.say('Use the glowbug away from a pipe to scatter spiders and blind patrols.',4)
    }
  } else if(available && held && !g.opts.peaceful) {
    if(!s.cool && (s.age<5 || s.hunger>3 || s.sweepers.length)) g.prompt('Use to release a light pulse')
    if(k.usePressed) {
      k.usePressed=false
      if(!s.cool) burst(g,s,true)
      else g.say('Light recharges in '+ceil(s.cool)+' s',.8)
    }
  } else if(available && !held && s.age<7)g.prompt('Approach hanging lights slowly')
  if(g.opts.peaceful)return
  if(s.spiders.length) colony(g,s,b,dt,held)
  if(s.sweepers.length) patrol(g,s,b,dt)
}
function colony(g,s,b,dt,held){
  const p=g.p
  const head=s.spiders[0]
  if(s.age>=s.nav.stamp){ route(s.nav,b); s.nav.stamp=s.age+.18 }
  const light=s.motes.find(m=>dist(head,m)<72)
  const d=dist(head,b)
  const protectedSpot=s.room.shelter && dist(s.room.shelter,p)<62
  const aware=!p.concealed && !protectedSpot && p.y<s.room.water+12 && !s.scatter && s.age>1.5
  s.hunger=clamp(s.hunger+(aware && d<230?dt:-dt*.55),0,20)
  const aggressive=s.hunger>(g.opts.gentle?11:7)
  let linked=1
  for(let i=0;i<s.spiders.length;i++) {
    const a=s.spiders[i],prev=s.spiders[i-1]
    const target=prev||b
    const range=dist(a,target)
    const path=i?(range<32?target:approachPrey(s,a,target)):aware?approachPrey(s,a,b):null
    const haunted=!aggressive&&!i&&(light || held&&d<105)
    const speed=(!i?(g.opts.gentle?56:83)+(aggressive?54:0):180)
    let u=0,v=0
    if(haunted){
      const l=light||b
      u=(a.x-l.x)*1.7;v=(a.y-l.y)*1.7
    }else if(path){
      const x=path.x-a.x, y=path.y-a.y
      const factor=clamp((range-(i?10:2))*(i?13:7),-50,speed)/max(1,hypot(x,y))
      u=x*factor;v=y*factor
    }else{
      u=sin(s.age*2+a.phase)*16
      v=cos(s.age*2+a.phase)*12
    }
    if(i && range<19 && linked===i)linked++
    const damp=s.scatter>1.75?1.95:13
    if(s.scatter>0)u=v=0
    a.vx+=(u-a.vx)*(1-Math.exp(-damp*dt))
    a.vy+=(v-a.vy)*(1-Math.exp(-damp*dt))
    const x=a.x+a.vx*dt,y=a.y+a.vy*dt
    if(field(s.room,x,a.y))a.x=x
    else a.vx*=-.53
    if(y<s.room.water-3 && field(s.room,a.x,y))a.y=y
    else a.vy*=-.53
  }
  if(!aware || linked<4)return
  if(d<115)g.threat=max(g.threat,aggressive?.94:.55)
  if(d<19 && !p.invuln && sight(s.room,head,b)){
    g.fx('bite',head.x,head.y,'Spider colony')
    s.hunger=0
    s.scatter=1.5
  }
}
// The upper patrol rail has three moving carriages. Each one scans through the
// arches below it and pauses for a moment before extending its cutting jaws.
function patrol(g,s,b,dt) {
  const p=g.p
  const speed=g.opts.gentle?205:307
  for(const a of s.sweepers) {
    a.cool=max(0,a.cool-dt)
    a.y=76+sin(s.age*3+a.i)*7
    const free=!p.concealed&&!p.tunnel&&!p.invuln&&sight(s.room,a,b,3)
    if(s.blind>0){a.lock=a.stab=0}
    else if(a.stab>0){
      a.stab=max(0,a.stab-dt)
      if(free && a.stab<.33 && a.stab>.11 && abs(p.x-a.x)<26 && b.y<=a.end+9){
        g.fx('bite',a.x,a.y,'Rail cutter')
        a.stab=0
      }
    }else if(a.lock>0){
      a.lock=max(0,a.lock-dt)
      if(!free||abs(p.x-a.x)>76) {a.lock=0;a.cool=.75}
      else if(!a.lock){
        a.stab=.46
        a.end=scanFloor(s.room,a)
        a.cool=1.35
      }
    }else if(free && abs(a.x-p.x)<51 && !a.cool && b.y>a.y-22){
      a.lock=g.opts.gentle?.77:.5
      a.dir=Math.sign(b.x-a.x)||a.dir
      g.fx('warn',a.x,a.y)
    }
    if(a.lock)a.x=move(a.x,b.x,dt*132)
    else if(!a.stab)a.x+=a.dir*speed*dt*(s.blind?.3:1)
    if(a.x>1200 && a.dir>0 || a.x< -240&&a.dir<0) {
      a.dir=-a.dir
      a.x=a.dir>0?-350-a.i*120:1310+a.i*120
    }
  }
}
function scanFloor(r,a) {
  let base=494
  for(const q of r.platforms)if(q.solid&&q.y>a.y&&a.x>=q.x-3&&a.x<=q.x+q.w+3)base=min(base,q.y-3)
  return base
}

// Flight and suspended movement use conservative swept collision tests in
// small time steps. A narrow opening folds the body but never moves the feet
// through stone. Thin walkways can be passed downwards with Down.
function integrate(p,r,dt,down,zero) {
  const oldX=p.x,oldY=p.y
  const full=zero?27:32
  let x=clamp(p.x+p.vx*dt,7,(r.width??960)-7)
  const canFold=zero && field(r,x,p.y-9,7,9)
  let h=canFold || p.tunnel ? 18:full
  for(const q of r.platforms) {
    if(!q.solid || p.y-h>=q.y+q.h-.001 || p.y<=q.y+.001)continue
    if(p.x+7<=q.x+.001 && x+7>q.x)x=q.x-7
    if(p.x-7>=q.x+q.w-.001 && x-7<q.x+q.w)x=q.x+q.w+7
  }
  if(abs((x-oldX)-p.vx*dt)>.01)p.vx*=zero?-.16:0
  p.x=x
  if(field(r,x,p.y-full/2,7,full/2)) h=full
  let y=clamp(p.y+p.vy*dt,(r.top??0)+h,zero?533:620)
  let floorHit=null
  for(const q of r.platforms) {
    if(x+7<=q.x+.001||x-7>=q.x+q.w-.001)continue
    if(q.solid && p.y-h>=q.y+q.h-.001 && y-h<q.y+q.h) y=q.y+q.h+h
    if((q.solid || !down) && p.y<=q.y+.001 && y>=q.y && p.vy>=0) {
      y=q.y; floorHit=q
    }
  }
  if(abs(y-oldY-p.vy*dt)>.01)p.vy*=!floorHit&&zero?-.16:0
  p.y=y
  p.grounded=!!floorHit
  p.floor=floorHit
  p.headroom=min(48,p.y-(r.top??0))
  p.ahead=32
  for(const q of r.platforms) {
    if(!q.solid || q.y>=y)continue
    if(x+7>q.x+.001 && x-7<q.x+q.w-.001)p.headroom=min(p.headroom,y-q.y-q.h)
    else if(y-h<q.y+q.h){
      const d=p.facing>0?q.x-x:x-q.x-q.w
      if(d>=0)p.ahead=min(p.ahead,d)
    }
  }
  p.tunnel=p.crouching=p.headroom<full-.001
}
function animate(p,r,dt,zero) {
  p.clock+=dt
  p.onPole=null
  p.perched=p.sliding=false
  p.swimming=p.wet=p.y>r.water+9
  p.swimPose=move(p.swimPose,zero&&!p.grounded?.67:0,6*dt)
  p.lean=move(p.lean,clamp(abs(p.vx)/260,0,1),6*dt)
  p.tuck=p.tunnel?1:move(p.tuck,0,9*dt)
  p.run=p.balance=p.polePose=p.slidePose=p.squash=0
  p.wallGrace=p.coyote=p.kick=p.jumpBuffer=p.charge=p.burst=p.drop=p.pounce=0
  p.stride+=dt*(3+hypot(p.vx,p.vy)*.019)
  p.lastX=p.x;p.lastY=p.y
  let x=p.x-4*p.facing,y=p.y-7
  for(let i=0;i<15;i++){
    const pt=p.tail[i]??(p.tail[i]={x,y})
    if(i) {
      const u=(pt.x-x)*.92-p.vx*.002-p.facing*.45
      const v=(pt.y-y)*.92-p.vy*.002+(zero?.23*sin(p.clock*3-i*.33):.56)
      const k=3.05/max(.01,hypot(u,v))
      if(field(r,x+u*k,y+v*k,1.5)){x+=u*k;y+=v*k}
    }
    pt.x=x;pt.y=y
  }
}
function anchorSetup(s) {
  const {room:r}=s
  s.seeds=[]
  // Hang pairs of silk moths above the deepest open shafts. Use masonry on
  // either side of an opening when available, or the open sky in a canyon.
  for(let x=64;x<=920;x+=52) {
    for(const [top,bottom] of columns(r,x,18)){
      if(bottom-top<123)continue
      const y=top+26
      if(s.seeds.some(a=>hypot((a.x-x)*.9,a.y-y)<136))continue
      if(s.ports.some(a=>hypot(a.x-x,a.y-20-y)<41))continue
      s.seeds.push({x,y,ox:x,oy:y,ph:s.rand()*6,top})
    }
  }
}
function swing(g,s,k,dt) {
  const r=s.room,p=g.p,b=chest(p)
  const dx=Number(!!k.right)-Number(!!k.left),dy=Number(!!k.down)-Number(!!k.up)
  let best=Infinity
  s.target=null
  for(const a of s.seeds){
    a.x=a.ox+sin(s.age*.92+a.ph)*7
    a.y=a.oy+sin(s.age*1.8+a.ph)*4
    const d=dist(a,b),ahead=(dx||p.facing)*(a.x-p.x)
    if(b.y-a.y<39 || d>289 || !sight(r,b,a,1))continue
    const score=d-ahead*.6+(ahead< -20?88:0)
    if(score<best){best=score;s.target=a}
  }
  const free=!g.near()
  if(s.rope){
    if((free && k.usePressed) || k.jumpPressed || p.onPole || !sight(r,b,s.rope.a,.25)) {
      s.rope=null;g.grappling=false
      if(k.jumpPressed && !p.onPole){
        p.vx=clamp(p.vx+dx*98,-447,447)
        p.vy=min(-415,p.vy-143)
        p.burst=.28;p.kick=.1;p.grabDelay=.22;p.rise=0
        p.grounded=false;p.floor=null
        k.jumpPressed=false
        g.fx('jump',p.x,p.y)
      }else if(free)k.usePressed=false
      return false
    }
    if(free)g.prompt('Up or down to reel · Jump to release')
  }else if(free && s.target && !p.onPole && !p.tunnel) {
    g.prompt('Use to catch a silk moth')
    if(k.usePressed){
      k.usePressed=false
      const a=s.target
      s.rope={a,length:clamp(dist(a,b)-13,33,287)}
      g.grappling=true
      g.fx('drop',a.x,a.y)
      p.vy=min(-132,p.vy)
    }
  }
  if(!s.rope)return false
  const {a}=s.rope
  if(dx)p.facing=dx
  const duration=dt*(g.pace||1), n=max(1,ceil(duration*144)), t=duration/n
  for(let i=0;i<n;i++) {
    const u=p.x-a.x,v=p.y-16-a.y
    const d=max(.01,hypot(u,v))
    s.rope.length=clamp(s.rope.length+dy*141*t,33,287)
    p.vx=clamp(p.vx+(dx*722-p.vx*.43)*t,-478,478)
    p.vy=min(564,p.vy+897*t)
    // The line only pulls when taut, allowing a free upward arc until
    // gravity takes over. Reel speed is independent of the simulation step.
    const away=(p.vx*u+p.vy*v)/d
    const tension=clamp(away+23*(d-s.rope.length),0,1200)
    p.vx-=u/d*tension
    p.vy-=v/d*tension
    integrate(p,r,t,dy>0,false)
  }
  animate(p,r,duration,false)
  return true
}
function driftSetup(s) {
  const {room:r,rand}=s
  s.boost=0
  s.arc=null
  s.scrap=[]
  for(let i=0;i<156&&s.scrap.length<32;i++) {
    const x=40+rand()*880,y=45+rand()*419
    if(!field(r,x,y,9))continue
    s.scrap.push({x,y,vx:rand()*22-11,vy:rand()*18-9,spin:rand()*2-1,angle:rand()*PI,size:1+rand()*4})
  }
  // Select an uninterrupted conductive span, avoiding gates, pipe mouths,
  // and the quest chamber. The capacitors visibly charge before discharge.
  if(r.subregion||[1,3,6,11,14,15].includes(r.index))return
  let best=-1
  for(let x=153;x<=810;x+=41)for(const [a,b] of columns(r,x,15)){
    const length=b-a
    if(length<86 || length>247)continue
    if(s.ports.some(z=>abs(x-z.x)<98 && a-48<z.y&&z.y<b+64))continue
    const score=length-abs(x-480)*.27
    if(score>best){best=score;s.arc={x,top:a+8,bottom:b-8,phase:0}}
  }
}
function drift(g,s,k,dt) {
  const r=s.room,p=g.p
  const dx=Number(!!k.right)-Number(!!k.left),dy=Number(!!k.down)-Number(!!k.up)
  const duration=dt*(g.pace||1), n=max(1,ceil(duration*130)), t=duration/n
  const wet=p.y>r.water+8
  s.boost=max(0,s.boost-dt)
  if(dx)p.facing=dx
  if(k.jumpPressed && !s.boost) {
    const norm=hypot(dx,dy)||1
    p.vx=clamp(p.vx*.5+(dx||(!dy?p.facing:0))*277/norm,-357,357)
    p.vy=clamp(p.vy*.5+dy*277/norm,-357,357)
    s.boost=.54
    g.fx('jump',p.x,p.y)
  }
  for(let i=0;i<n;i++) {
    const drag=wet?3.2:1.06
    const ax=(dx*p.vx<0?738:383),ay=(dy*p.vy<0?738:383)
    const magnitude=max(1,hypot(dx,dy))
    p.vx+=(dx*ax/magnitude-p.vx*drag)*t
    p.vy+=(dy*ay/magnitude-p.vy*drag)*t
    const cap=wet?159:s.boost>.25?375:225
    const speed=hypot(p.vx,p.vy)
    if(speed>cap){p.vx*=cap/speed;p.vy*=cap/speed}
    integrate(p,r,t,dy>0,true)
  }
  animate(p,r,duration,true)
  const b=chest(p)
  for(const q of s.scrap){
    q.angle+=dt*q.spin
    if(dist(q,b)<19){
      q.vx=clamp((q.x-b.x)*3+p.vx*.25,-90,90)
      q.vy=clamp((q.y-b.y)*3+p.vy*.25,-90,90)
      q.spin+=clamp((p.vx-q.vx)*dt*.03,-.6,.6)
    }
    q.spin=clamp(q.spin,-3,3)
    const x=q.x+q.vx*dt,y=q.y+q.vy*dt
    if(field(r,x,q.y,5))q.x=x
    else q.vx*=-.91
    if(field(r,q.x,y,5))q.y=y
    else q.vy*=-.91
  }
  if(s.arc && !g.opts.peaceful){
    const a=s.arc, prev=a.phase
    a.phase=s.age%(g.opts.gentle?7:5.7)
    if(prev<2.8&&a.phase>=2.8)g.fx('pulse',a.x,a.top)
    if(prev<4.1&&a.phase>=4.1)g.fx('hit',a.x,a.bottom)
    if(a.phase>=4.1 && a.phase<=4.91 && abs(a.x-p.x)<16 && p.y>=a.top-4 && p.y-28<=a.bottom && !p.invuln){
      g.fx('bite',a.x,a.bottom,'Live conductor')
    }
  }
  if(s.age<5.2&&!g.near())g.prompt('Steer to drift · Jump to boost')
}

// All drawings share the 960 by 540 sprite plane, including the WebGPU path.
function line(c,col,width,...pts){
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.stroke()
}
function oval(c,col,x,y,w,h=w,angle=0){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,PI*2);c.fill()
}
function glow(c,col,x,y,r,strength=.5){
  const grad=c.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,col)
  grad.addColorStop(1,col+'00')
  const a=c.globalAlpha
  c.globalAlpha=a*strength;c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=a
}
function ring(c,col,x,y,r,width=1){
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,PI*2);c.stroke()
}
function lantern(c,x,y,t,ready) {
  const light=ready?'#ffd694':'#8bc1d7'
  glow(c,light,x,y,27+sin(t*4)*2,.48)
  for(const d of [-1,1]) {
    const a=d*sin(t*10)*.48
    oval(c,'#332633',x+d*4,y-3,2,6,a+d*.59)
    oval(c,'#ffc692',x+d*4,y-3,.9,4.9,a+d*.59)
    line(c,'#ead2ae',.9,x+d*2,y-3,x+d*7,y-6+2*sin(t*5))
  }
  oval(c,'#221a2b',x,y,4.9,6.8)
  oval(c,light,x,y+1,3.8,5)
  oval(c,'#fff6d6',x-.5,y,2.3,3.8)
  line(c,'#221a2b',1,x-3,y+3,x+3,y+3)
}
function colonyDraw(c,s) {
  for(let i=s.spiders.length-1;i>=0;i--){
    const a=s.spiders[i],prev=s.spiders[i-1],t=s.age*(s.scatter?8:23)+a.phase
    const eye=s.hunger>7?'#ff754b':'#f4b29a'
    if(prev && dist(prev,a)<19)line(c,'#332c40',4,prev.x,prev.y,a.x,a.y)
    c.save();c.translate(round(a.x),round(a.y));c.rotate(Math.atan2(a.vy,a.vx))
    for(let k=-2;k<2;k++)for(const side of [-1,1]){
      const dx=k*2+1,leg=sin(t+side+k*2)
      line(c,'#150e22',1.8,dx,0,dx*1.9+leg*1.5,5*side,dx*2.25-leg,side*(8+leg*2))
      line(c,'#9588a4',.8,dx,side*2,dx*1.9+leg*1.5,side*5)
    }
    oval(c,'#1a1022',-1,0,6,4.8)
    oval(c,'#4e425f',-2,-1,3,2.4)
    oval(c,eye,2,-1,1.1)
    oval(c,eye,2,1,1.1)
    if(!i)glow(c,eye,4,0,12,.5)
    c.restore()
  }
}
function carriage(c,a,s) {
  if(a.x< -55||a.x>1015)return
  const {x,y,dir}=a
  const end=scanFloor(s.room,a)
  const metal='#131122',edge='#8f829b',core=s.blind?'#71ecf0':a.lock||a.stab?'#ff573e':'#ffba60'
  const blink=s.blind>0&&sin(s.age*17)<.4
  if(!s.blind){
    const g=c.createLinearGradient(x,y,x,end)
    g.addColorStop(0,core+'76');g.addColorStop(1,core+(a.lock?'44':'10'))
    c.fillStyle=g;c.beginPath();c.moveTo(x-2,y);c.lineTo(x-25,end);c.lineTo(x+25,end);c.lineTo(x+2,y);c.fill()
    line(c,core+(a.lock?'ef':'58'),a.lock?2:1,x,y,x,end)
    oval(c,core+'75',x,end,18,2)
  }
  c.save();c.translate(round(x),round(y));c.scale(dir,1)
  for(const d of [-1,1]){
    line(c,metal,4,7*d,-7,11*d,-21,18*d,41-y)
    line(c,edge,1,7*d-1,-7,11*d-1,-21,18*d-1,41-y)
    oval(c,metal,d*18,41-y,6,6)
    ring(c,edge,d*18,41-y,4)
    oval(c,metal,d*11,-21,4)
    oval(c,'#c5b8c3',d*11,-21,1.5)
  }
  const stab=a.stab?clamp(min((.46-a.stab)*8,a.stab*8),0,1):0
  const drop=stab*((a.end??end)-y-27)
  if(stab){
    line(c,metal,7,0,4,0,drop)
    line(c,edge,2.4,-1,4,-1,drop)
    for(let i=19;i<drop;i+=26)line(c,metal,4,-6,i,6,i)
  }
  for(const d of [-1,1]){
    const tooth=stab?1.7:a.lock?22:12
    line(c,metal,6,8*d,3,11*d,drop+11,tooth*d,drop+25)
    line(c,'#e1d9bc',2,9*d,drop+8,tooth*d,drop+25)
  }
  oval(c,metal,0,-2,21,12)
  oval(c,'#504862',-4,-5,15,6)
  line(c,edge,2,-17,-5,-8,-10,6,-10,17,-6)
  for(let i=0;i<3;i++)line(c,metal,2,-13+i*5,0,-11+i*5,-5)
  oval(c,metal,9,0,9)
  if(!blink){
    glow(c,core,9,0,a.lock?42:24,.65)
    ring(c,core,9,0,6,1.4)
    oval(c,core,9,0,3.8)
    oval(c,'#fff5d2',10,-1,1.8)
  }
  c.restore()
}
function caveDraw(c,g,s) {
  const t=s.age,p=g.p
  for(const m of s.motes){
    line(c,'#e2bb907a',.9,m.ax,m.top,m.x,m.y-4)
    glow(c,'#ffc07d',m.x,m.y,76,.24)
    lantern(c,m.x,m.y,t+m.ph,true)
  }
  if(!g.opts.peaceful){
    colonyDraw(c,s)
    if(s.sweepers.length){
      line(c,'#121021',8,0,41,960,41)
      line(c,'#857997',1,0,38,960,38)
      for(let i=3;i<960;i+=16)line(c,'#716786',1,i,41,i+4,41)
      for(const a of s.sweepers)carriage(c,a,s)
    }
  }
  if(g.state.glowbug && !p.hidden){
    const x=p.x-14*p.facing,y=p.y-(p.crouching?10:22)+sin(t*4)*2
    line(c,'#feb57c',1,p.x,p.y-8,x,y)
    lantern(c,x,y,t,!s.cool)
  }
}
let mask
function caveShade(c,g,s,habitat){
  const {p}=g,t=s.age
  if(!mask) {
    const surface=typeof document!=='undefined'?document.createElement('canvas'):
      typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(480,270):null
    if(!surface)return
    surface.width=480;surface.height=270
    mask=surface.getContext('2d')
    mask.scale(.5,.5)
  }
  const m=mask
  m.globalCompositeOperation='source-over'
  m.clearRect(0,0,960,540)
  m.fillStyle='#060410'
  m.fillRect(0,0,960,540)
  m.globalCompositeOperation='destination-out'
  const view=c.getTransform?.(),dx=view?.e??0,dy=view?.f??0
  const light=(x,y,r,a)=>glow(m,'#ffffff',x+dx,y+dy,r,a)
  const lit=g.lantern||g.state.glowbug||g.state.abilities?.includes('light')
  const radius=(lit?282:143)+4*sin(t*3.3)
  light(p.x,p.y-17,radius,1)
  light(p.x,p.y-17,radius*.55,1)
  light(p.x,p.y-17,42,1)
  for(const z of s.ports)light(z.x,z.y-9,46,.62)
  // A few local bioluminescent sources preserve the dark room between lamps.
  // These small openings affect the light mask only, never enemy perception.
  for(const b of s.room.berries)if(!b.gone)light(b.x+3,b.y-18,31,.83)
  if(habitat?.art.image)for(const a of habitat.parts){
    if(a.plant)light(a.x+a.w*.5,a.y+a.h*.51,a.h*.96,.47)
    else if(a.slot===7)light(a.x+a.w*.5,a.y+a.h*.49,a.h*.75,.49)
    else if(a.slot===6)light(a.x+a.w*.5,a.y+a.h*.45,a.h*.60,.36)
  }
  if(habitat?.moth)light(habitat.moth.x,habitat.moth.y,46,.7)
  if(g.beacon) light(g.beacon.x,g.beacon.y-18,60,.82)
  for(const z of s.motes)light(z.x,z.y,112+sin(t*3+z.ph)*5,.94)
  if(!g.opts.peaceful) {
    for(const a of s.sweepers){
      light(a.x,a.y,149,.9)
      if(!s.blind) {
        const end=scanFloor(s.room,a)
        for(let y=a.y+40;y<=end;y+=40)light(a.x,y,56,.64)
      }
    }
    if(s.spiders.length)light(s.spiders[0].x,s.spiders[0].y,58,.72)
  }
  if(s.flash && g.opts.flashes!==false)light(p.x,p.y-16,620,s.flash/.56)
  c.globalAlpha=g.opts.peaceful?.72:s.room.index===3?.77:.895
  c.drawImage(m.canvas,-dx,-dy,960,540)
  c.globalAlpha=1
  if(lit&&!p.hidden)glow(c,'#ffb866',p.x,p.y-19,141,.17)
  if(s.flash) {
    const u=1-s.flash/.56
    ring(c,'#86efec',p.x,p.y-15,20+u*306,1.5*(1-u))
    ring(c,'#cdfff5',p.x,p.y-15,13+u*270,1.2*(1-u))
  }
}
function sailDraw(c,g,s) {
  const t=s.age
  for(const a of s.seeds){
    const {x,y}=a
    const active=s.rope?.a===a
    if(active && !g.p.hidden) {
      const b=chest(g.p)
      line(c,'#211f28',3.7,x,y,b.x,b.y)
      line(c,'#a5f7db',1.45,x,y,b.x,b.y)
      for(let i=0;i<5;i++){
        const u=(i*.2+t*.61)%1
        oval(c,'#ffffcd',x+(b.x-x)*u,y+(b.y-y)*u,1.5)
      }
    }else{
      line(c,'#89b7a3',1,x,y,x+2,y+9,x+2+sin(t*3+a.ph)*5,y+18)
      if(a===s.target && !g.near() && !s.rope && !g.p.hidden) {
        ring(c,'#b4fbc4d9',x,y,15+2*sin(t*5))
        glow(c,'#89ffe1',x,y,28,.53)
      }
    }
    if(a.top)line(c,'#89b7a3',1,a.ox,a.top,x,y-4)
    for(const side of [-1,1]){
      const flap=sin(t*(active?23:7)+a.ph)
      const k=side*(.38+flap*.55)
      oval(c,'#20182c',x+side*7,y-2,9,4,k)
      oval(c,'#88c6ab',x+side*8,y-3,7,2.6,k)
      oval(c,'#eaffe1',x+side*8,y-4,5,.85,k)
    }
    oval(c,'#112531',x,y,5,7)
    oval(c,active?'#fffdb2':'#83ecbf',x,y+1,2.4,4.5)
    oval(c,'#fffacb',x,y-3,2,1.4)
  }
}
function electricDraw(c,g,s) {
  for(const d of s.scrap){
    const w=d.size,x=round(d.x),y=round(d.y)
    c.save();c.translate(x,y);c.rotate(d.angle)
    c.fillStyle='#241a34';c.fillRect(-w,-w*.5,w*2,w)
    c.fillStyle='#cda3ba';c.fillRect(-w,-w*.5,w*2,1)
    c.fillStyle=d.spin>0?'#80f8e6':'#ffd8af';c.fillRect(w-1,-1,2,2)
    c.restore()
  }
  const a=s.arc
  if(!a || g.opts.peaceful)return
  const {x,top,bottom,phase}=a
  const charged=phase>=4.1&&phase<=4.91, warn=phase>=2.8&&phase<4.1
  const charge=charged?1:warn?(phase-2.8)/1.3:0
  const hot=charged?'#8cfff3':warn?'#ffc079':'#c6b0cb'
  for(const y of [top,bottom]){
    glow(c,hot,x,y,23+32*charge,.36+charge*.45)
    oval(c,'#21142e',x,y,11,7)
    ring(c,hot,x,y,5,1.2)
    oval(c,hot,x,y,3.5)
    if(warn)ring(c,hot,x,y,18-charge*9,1.3)
  }
  if(warn){
    c.setLineDash([4,6]);line(c,hot,1.5,x,top,x,bottom);c.setLineDash([])
  }
  if(charged) {
    const points=[x,top]
    const frame=g.opts.flashes===false?0:floor(s.age*16)
    for(let y=top+7;y<bottom;y+=9)points.push(x+sin(y*17+frame)*8,y)
    points.push(x,bottom)
    line(c,'#4bccee65',13,...points)
    line(c,'#3dd7dd',4,...points)
    line(c,'#ddffff',1.7,...points)
  }
  if(s.boost>.26&&!g.p.hidden){
    const p=g.p
    line(c,'#d6f2ff70',2,p.x,p.y-11,p.x-p.vx*.08,p.y-11-p.vy*.08)
  }
}
export function draw(c,g) {
  const s=g.heights
  if(!s || g.current!==s.room || g.den)return
  c.save()
  if(s.room.region===7)caveDraw(c,g,s)
  if(s.room.region===8)sailDraw(c,g,s)
  if(s.room.region===9)electricDraw(c,g,s)
  c.restore()
}
export function overlay(c,g,habitat){
  const s=g.heights
  if(!s || g.current!==s.room || g.den || s.room.region!==7)return
  c.save();caveShade(c,g,s,habitat);c.restore()
}
