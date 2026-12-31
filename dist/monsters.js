// New predators live with the actual room object. Changing rooms or
// switching to exploration mode never brings a defeated guard back to life.
// A fresh cycle reconstructs the room and its population together.
const {min,max,hypot,abs,sin,cos,PI}=Math
const clamp=(x,l,h)=>min(h,max(l,x))
const mix=(a,b,t)=>a+(b-a)*t
const separated=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const attackable=g=>!g.p.concealed&&!g.p.hidden&&!g.p.invuln&&!g.capture&&!g.transit&&!g.den&&!g.god&&!g.opts.peaceful&&!g.done
function roll(id,salt){
 let a=Math.imul(id+947,salt*37+73927)
 a=Math.imul(a^(a>>>13),0x85ebca77)
 return ((a^(a>>>16))>>>0)/4294967296
}
// Split a platform into lanes at every intervening wall. A lane includes
// enough headroom for the animal's whole attack, even at the map edges.
function lanes(r,head,pad){
 const out=[]
 for(const p of r.platforms){
  if(p.w<pad*2+18||p.y-head<(r.top||0)||p.y>min(524,r.water+5))continue
  let parts=[[max(p.x+pad,pad+8),min(p.x+p.w-pad,(r.width||960)-pad-8)]]
  for(const q of r.platforms){
   if(!q.solid||q.y>=p.y||q.y+q.h<=p.y-head)continue
   const a=q.x-pad,b=q.x+q.w+pad
   parts=parts.flatMap(([l,h])=>a>=h||b<=l?[[l,h]]:[[l,a],[b,h]].filter(([u,v])=>u<v))
   if(!parts.length)break
  }
  for(const [l,h] of parts)if(h-l>=18)out.push({l,h,floor:p.y})
 }
 return out
}
// Geometry rather than distance alone decides when a hunter can see, spit
// or connect with a player. Tests include narrow walls between two ledges.
function clear(r,x,y,u,v,w=0,grates=false){
 const dx=u-x,dy=v-y
 for(const p of r.platforms){
  if(!p.solid&&!grates)continue
  const l=p.x-w,h=p.x+p.w+w,t=p.y-w,b=p.y+(p.h||1)+w
  if(max(x,u)<=l||min(x,u)>=h||max(y,v)<=t||min(y,v)>=b)continue
  if(!dx||!dy)return false
  if(max(0,((dx>0?l:h)-x)/dx,((dy>0?t:b)-y)/dy)
      <min(1,((dx>0?h:l)-x)/dx,((dy>0?b:t)-y)/dy))return false
 }
 return true
}
function portals(r){
 return [...r.exits,r.shelter,r.relic,...r.pipes.flatMap(p=>[p.path[0],p.path.at(-1)])].filter(Boolean)
}
function facing(a,dx){if(abs(dx)>.5)a.dir=dx>0?1:-1}
function recover(m,t){
 m.mode='rest';m.timer=t
 m.vx=m.vy=0
}
export function enter(g){
 const r=g.current
 if(!r||r.den)return
 r.bolts=[];r.rebound=null
 if(g.opts.peaceful){r.beasts=[];return}
 r.beastRoster??=populate(g,r)
 r.beasts=r.beastRoster.filter(a=>!a.dead)
 if(g.opts.gentle&&r.beasts.length>1)r.beasts.length=1
 for(const m of r.beasts){
  if(separated(m,g.p)<112){
   m.x=m.home;m.y=m.base
  }
  recover(m,1.05)
  m.safe=1.25
  sprite(m.kind)
 }
}
export function hurt(g,m,damage,dir=0){
 if(g.opts.peaceful||g.den||m.dead||!g.current.beasts?.includes(m)||!(damage>0))return false
 m.hp=max(0,m.hp-damage)
 m.hit=.22;m.stunned=m.elite?.19:.33;m.gauge=2.3
 m.knock=Math.sign(dir||m.x-g.p.x)*min(115,damage*60)
 recover(m,m.stunned+.28)
 if(m.hp===0){
  m.dead=true
  g.current.bolts=(g.current.bolts||[]).filter(b=>b.owner!==m)
 }
 g.spray(m.x,m.y,species[m.kind].color,m.dead?24:6,m.dead?141:85)
 if(m.dead)g.emit('sound','defeat')
 else g.fx('hit',m.x,m.y)
 return true
}
// Name, colour of the warning, sprite extent, patrol speed, sight range,
// warning duration, damaging interval, and preferred overhead clearance.
export const species=[
 ['Azure stag','#7adbff',55,36,35,228,.63,.52,48],
 ['Mantis shrimp','#6dffee',59,34,28,226,.54,.46,48],
 ['Barb hornet','#ffca62',59,45,58,288,.83,.18,136],
 ['Cinder crab','#ff8d5a',58,38,21,125,.84,.27,56],
 ['Frost ray','#a7ebff',72,40,50,266,.74,.86,165],
 ['Spore bell','#fc9dff',43,55,24,258,.94,.4,152],
 ['Watch drone','#ff726f',48,39,33,321,1.05,.19,132],
 ['Bone cricket','#ffe6ae',53,32,38,219,.7,.54,57],
 ['Canopy frog','#ffaaae',49,37,21,196,.51,.56,138],
 ['Spindle spider','#ffc8b8',47,45,35,130,.64,.83,184],
 ['Moon moth','#ffedaf',64,47,49,267,.92,.25,163],
 ['Iron coil','#fcad67',43,43,22,245,.79,.82,62]
].map(([name,color,w,h,pace,range,tell,duration,head],id)=>({name,color,w,h,pace,range,tell,duration,head,air:[2,4,5,6,9,10].includes(id)}))
// Each district has a small pool of locally adapted residents. The first
// animal in each of the new regions also guards the main secret chamber.
const natives=[
 [0,8,2,9],[6,11,0,2],[2,3,11,7],[4,10,2,9],
 [1,5,8,7],[8,5,9,11],[1,4,5,10],[9,10,7,11],
 [2,6,4,11],[6,10,5,9],[0,8,2,7],[7,9,3,11],
 [0,8,2,9],[1,5,4,8],[2,11,6,7],[3,11,7,6],
 [4,10,2,0],[5,8,9,10],[6,1,5,11],[7,9,10,11]
]
function habitat(r,g,kind,elite,avoid){
 const s=species[kind],scale=elite?1.43:1
 const width=s.w*scale,height=s.h*scale
 const barriers=portals(r)
 const shy=[...barriers,g.shrine,g.beacon,...r.berries,...avoid].filter(Boolean)
 const center=elite&&r.pearl?r.pearl:{x:(r.width||960)*(.29+.42*roll(r.id,37+kind)),y:(r.top||0)+(r.height||540)*.58}
 const footprint=Math.ceil(width*.45)
 let best=-Infinity,spot
 const wanted=s.head*(elite?1.08:1)
 for(const head of [wanted,Math.max(height+9,s.air?76:49),height*.86+4]){
  for(const q of lanes(r,head,footprint)){
   const floor=q.floor
   const land=floor-height*.44
   const base=s.air?min(land,floor-head*.68):land
   for(let i=0;i<5;i++){
    const x=mix(q.l,q.h,(.5+i)/5),y=base
    const d=min(300,...shy.map(a=>hypot(x-a.x,y-a.y)))
    if(d<68||barriers.some(a=>hypot(x-a.x,y-a.y+16)<101)||avoid.some(a=>hypot(x-a.x,y-a.y)<250))continue
    const score=min(300,q.h-q.l)*.47+d*.24-(elite?1.1:.37)*hypot(x-center.x,y-center.y)
    if(score<=best)continue
    best=score
    spot={x,y,l:q.l,h:q.h,base,land,home:x,floor,roof:floor-head+height*.42,head}
   }
  }
  if(spot)break
 }
 if(!spot)return
 const hp=elite?5:[0,3,11].includes(kind)?3:2
 const a={...spot,w:width,hSprite:height,radius:scale*min(20,min(s.h,s.w)*.42),kind,elite,
  name:s.name,dir:spot.x>center.x?-1:1,phase:roll(r.id,kind+53)*PI*2,age:0,
  hp,maxHp:hp,dead:false,hit:0,knock:0,stunned:0,safe:1.25,gauge:0,vx:0,vy:0,spin:0,stride:0,shots:0}
 if(kind===9){
  a.anchor=r.top||0
  for(const p of r.platforms)if(p.solid&&p.y+p.h<a.base&&a.home>p.x&&a.home<p.x+p.w)a.anchor=max(a.anchor,p.y+p.h)
 }
 recover(a,1.1)
 return a
}
function populate(g,r){
 const frontier=r.region>=12,elite=frontier&&r.hidden
 if(!natives[r.region]||r.id===0||r.id===1||r.relic||r.den||(!frontier&&r.hidden))return []
 const hostile=r.fauna?.hunters?.some(h=>!h.dead&&!h.befriended)
 const chance=(r.fauna?.sky?.mode||hostile) ? .10 : r.subregion ? .22 : frontier ? .87 : r.shelter ? .46 : .74
 if(!elite&&roll(r.id,12)>chance)return []
 const pool=natives[r.region]
 const index=frontier&&(elite&&r.index===14||r.index===0)?0:Math.floor(roll(r.id,21)*pool.length)
 const out=[]
 for(let i=0;i<pool.length&&!out.length;i++){
  const a=habitat(r,g,pool[(index+i)%pool.length],elite,out)
  if(a)out.push(a)
 }
 if(out.length&&!elite&&!hostile&&!r.shelter&&!r.subregion&&roll(r.id,61)<(frontier?.17:.09)){
  const b=habitat(r,g,pool[(index+1)%pool.length],false,out)
  if(b)out.push(b)
 }
 return out
}
const ease=x=>x*x*(3-2*x)
function move(m,dx){
 const fresh=m.x+dx
 m.x=clamp(fresh,m.l,m.h)
 return fresh!==m.x
}
function patrol(m,s,dt){
 const flight=s.air?sin(m.phase+m.age*2.8)*min(8,(m.land-m.roof)*.32):0
 const y=clamp(m.base+flight,m.roof,m.land)
 m.y+=clamp(y-m.y,-117*dt,117*dt)
 const speed=s.pace*(.72+.26*cos(m.phase+m.age*2.2))
 if(m.kind===9){
  m.x=clamp(m.home+sin(m.age*.96+m.phase)*15,m.l,m.h)
 }else if(m.kind===8||m.kind===7){
  if(move(m,dt*speed*m.dir*max(0,cos(m.age*4.8))))m.dir*=-1
 }else if(move(m,dt*speed*m.dir))m.dir*=-1
}
function aim(g,m,s,pace){
 m.mode='warning';m.timer=m.duration=s.tell/pace
 m.tx=g.p.x+clamp((g.p.vx||0)*(m.kind===8?.18:.07),-26,26)
 m.ty=g.p.y-(g.p.crouching?8:15)
 if(!clear(g.current,m.x,m.y,m.tx,m.ty)){m.tx=g.p.x;m.ty=g.p.y-13}
 m.ax=m.x;m.ay=m.y
 facing(m,m.tx-m.x)
 m.theta=Math.atan2(m.ty-m.y,m.tx-m.x)
 if(m.kind===6){
  // Find the laser's first impact. Commit to this exact sight line so it
  // remains possible to dodge even during the fastest cycle.
  let l=0,h=s.range+50
  const dx=cos(m.theta),dy=sin(m.theta)
  for(let i=0;i<10;i++){
   const t=(l+h)/2
   if(clear(g.current,m.x,m.y,m.x+t*dx,m.y+t*dy,1))l=t
   else h=t
  }
  m.beam=l
 }
 g.emit('sound','warn')
}
function spit(r,m,delta,speed,gravity=0){
 const a=m.theta+delta
 r.bolts.push({owner:m,x:m.x,y:m.y,vx:cos(a)*speed,vy:sin(a)*speed,gravity,ttl:1.8})
}
function release(g,m,s,pace){
 m.mode='attack';m.timer=m.duration=s.duration/pace;m.shots=0
 m.target=clamp(m.tx,m.l,m.h)
 switch(m.kind){
 case 1:spit(g.current,m,0,255*pace);break
 case 2:spit(g.current,m,0,350*pace);break
 case 5:for(const d of [-.39,0,.39])spit(g.current,m,d,119*pace,34);break
 case 10:for(const d of [-.21,.21])spit(g.current,m,d,181*pace);break
 case 11:m.charge=m.dir;break
 }
 if(m.elite&&[2,10].includes(m.kind)){
  for(const d of [-.32,.32])spit(g.current,m,d,247*pace)
 }
 if([7,8,11].includes(m.kind))g.spray(m.x,m.floor,s.color,5,52)
}
function strike(g,m,s,dt,pace){
 const u=clamp(1-m.timer/m.duration,0,1),p=g.p
 const body=p.y-(p.crouching?8:15)
 let reach=m.radius*.79+9,active=false
 switch(m.kind){
 case 0: // Straight charge, including a short skid at the edge.
  if(move(m,m.dir*343*dt*pace*min(1,6*(1-u))))m.timer=0
  active=true;break
 case 1: // Paired water jets on a single sight line.
  if(!m.shots&&u>.44){m.shots=1;spit(g.current,m,0,313*pace)}
  break
 case 3: // Claws sweep the ground. Leap over their horizontal reach.
  reach=m.radius+(m.elite?72:51)*min(1,sin(u*PI)*1.6)
  active=abs(body-m.y)<m.radius+13&&(p.x-m.x)*m.dir>-m.radius
  break
 case 4: // Bank across the target, then coast up and away.
  m.x=clamp(mix(m.ax,m.tx+m.dir*51,ease(u)),m.l,m.h)
  m.y=clamp(mix(m.ay,m.ty,sin(PI*u)),m.roof,m.land)
  active=u>.14&&u<.88;break
 case 6:{
  const dx=p.x-m.ax,dy=body-m.ay,x=cos(m.theta),y=sin(m.theta)
  const d=dx*x+dy*y
  reach=m.beam+1
  active=d>0&&d<m.beam&&abs(dx*y-dy*x)<11
  break
 }
 case 7: // Travel is harmless until the visible heap of dust erupts.
  m.x=mix(m.ax,m.target,ease(min(1,u/.59)))
  m.y=m.base-max(0,sin((u-.58)*PI/.42))*min(35,m.base-m.roof)
  active=u>.57;reach+=6;break
 case 8:
  m.x=mix(m.ax,m.target,u)
  m.y=m.land-4*u*(1-u)*min(101,m.land-m.roof)
  active=true;break
 case 9:{
  const f=ease(min(1,u/.42,(1-u)/.47))
  m.y=mix(m.ay,m.land,f);active=f>.27
  break
 }
 case 11:
  if(move(m,m.charge*282*dt*pace)){
   m.charge*=-1
   if(m.shots++)m.timer=0
  }
  active=true;break
 }
 if(active&&!m.contacted&&attackable(g)&&hypot(m.x-p.x,m.y-body)<reach&&
  clear(g.current,m.x,m.y,p.x,body)){
  m.contacted=true;g.fx('bite',m.x,m.y,m.name)
 }
}
function think(g,m,dt,pace){
 const p=g.p,s=species[m.kind],x=m.x,y=m.y
 m.age+=dt
 m.safe=max(0,m.safe-dt);m.timer=max(0,m.timer-dt)
 m.hit=max(0,m.hit-dt);m.stunned=max(0,m.stunned-dt);m.gauge=max(0,m.gauge-dt)
 if(m.stunned){
  move(m,m.knock*dt);m.knock*=Math.exp(-dt*10)
  m.y+=clamp(m.base-m.y,-100*dt,100*dt)
 }else if(m.mode==='warning'){
  if(!m.timer){
   m.contacted=false;release(g,m,s,pace)
  }
 }else if(m.mode==='attack'){
  strike(g,m,s,dt,pace)
  if(!m.timer)recover(m,(m.elite?1.04:1.63)/pace)
 }else if(m.timer>0){
  // Return to the original flight band after an interrupted dive.
  m.y+=clamp(m.base-m.y,-91*dt,91*dt)
 }else{
  patrol(m,s,dt)
  const dx=p.x-m.x,dy=p.y-14-m.y
  const allowed=s.air||m.kind===8||m.kind===1||abs(dy)<52
  const visible=!p.hidden&&!p.concealed&&!g.transit&&!m.safe&&(!p.invuln||g.god)
  if(visible&&allowed&&hypot(dx,dy)<s.range&&(m.kind!==9||abs(dx)<m.radius+13)&&
    (m.kind!==9||dy>0)&&clear(g.current,m.x,m.y,p.x,p.y-14))aim(g,m,s,pace)
 }
 const step=m.x-x
 m.vx=step/dt;m.vy=(m.y-y)/dt
 m.stride+=abs(step)*.21
 if(m.kind===11)m.spin+=step/(m.hSprite*.43)
 if(m.mode==='attack'||m.mode==='warning')g.threat=max(g.threat||0,.54)
}
// A deliberate downward stroke must start in open air. Pole capture and
// normal landings have priority because player physics has already run.
function dive(g,keys,damage,targets){
 const r=g.current,p=g.p
 if(!keys.down||keys.up||!(p.vy>90)||p.grounded||p.onPole||p.perched||p.hook||
  p.swimming||p.tunnel||p.hidden||p.captured||g.capture||g.transit||g.zeroG||p.drop>0)return
 for(const q of [...targets(g)]){
  const dx=q.x-p.x,dy=q.y-p.y
  if(q.m.dead||dy<1||dy>q.radius+14||abs(dx)>q.radius+8||hypot(dx,dy)>q.radius+16)continue
  if(q.key==='trap'&&p.y>=q.m.top)continue
  if(!clear(r,p.x,p.y,q.x,q.y,2,true))continue
  if(r.poles.some(a=>{
   if(a.bottom<p.y||a.top>q.y)return false
   const x0=p.x+dx*max(0,(a.top-p.y)/dy),x1=p.x+dx*min(1,(a.bottom-p.y)/dy)
   return a.x>=min(x0,x1)-4&&a.x<=max(x0,x1)+4
  }))continue
  if(!damage(g,q))continue
  p.vy=-510;p.rise=-.12;p.grabDelay=.18
  p.coyote=p.jumpBuffer=p.burst=p.kick=0
  p.invuln=max(.25,p.invuln||0)
  r.rebound={x:p.x,y:p.y+3,age:0}
  g.spray(p.x,p.y,'#e7ffff',13,133);g.fx('jump',p.x,p.y)
  break
 }
}
export function update(g,dt,keys={},damage,targets){
 const r=g.current
 if(!r||g.den||g.opts.peaceful||g.done||!dt)return
 if(r.rebound&&(r.rebound.age+=dt)>.23)r.rebound=null
 if(damage&&targets)dive(g,keys,damage,targets)
 if(!r.beasts?.length)return
 const pace=g.opts.gentle?.74:1
 for(const m of r.beasts){
  if(m.dead)continue
  think(g,m,dt,pace)
  if(g.done)return
 }
 for(let i=r.bolts.length-1;i>=0;i--){
  const a=r.bolts[i],x=a.x,y=a.y
  a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=a.gravity*dt;a.ttl-=dt
  if(a.ttl<=0||a.x<0||a.x>r.width||a.y<r.top||a.y>540||!clear(r,x,y,a.x,a.y,2)){
   r.bolts.splice(i,1);continue
  }
  const py=g.p.y-(g.p.crouching?8:15)
  if(attackable(g)&&hypot(a.x-g.p.x,a.y-py)<13&&clear(r,a.x,a.y,g.p.x,py)){
   r.bolts.splice(i,1);g.fx('bite',a.x,a.y,a.owner.name)
   if(g.done)return
  }
 }
}
const sprites=new Map()
function sprite(id){
 if(typeof Image==='undefined')return
 if(!sprites.has(id)){
  const img=new Image()
  img.decoding='async'
  img.src='assets/beasts/'+id+'.png'
  sprites.set(id,img)
 }
 const img=sprites.get(id)
 return img.complete&&img.naturalWidth>0?img:null
}
function ring(c,color,x,y,d,width=1){
 c.beginPath();c.strokeStyle=color;c.lineWidth=width
 c.arc(x,y,d,0,PI*2);c.stroke()
}
function arc(c,color,w,x,y,a,b,u,v){
 c.strokeStyle=color;c.lineWidth=w
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);c.stroke()
}
function line(c,color,w,x,y,u,v){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function glow(c,color,x,y,d){
 const a=c.createRadialGradient(x,y,0,x,y,d)
 a.addColorStop(0,color+'ea');a.addColorStop(.36,color+'6a');a.addColorStop(1,color+'00')
 c.fillStyle=a;c.fillRect(x-d,y-d,d*2,d*2)
}
const ink='#120f21'
function articulated(c,m,img,w,h,kind,t,charge){
 // A separate hind wing pivots on the thorax behind the fixed forewing.
 // Only the feathered/membranous portion of the source plate is used.
 if((kind===2||kind===10||kind===4)&&img){
  const v=kind===10?.59:kind===4?.48:.42
  const beat=kind===2?36:kind===4?5:13
  c.save()
  c.translate((v-.5)*w,-h*.09)
  c.rotate(.08+(.29+charge*.17)*sin(t*beat))
  c.translate((.5-v)*w,h*.09)
  c.beginPath();c.moveTo(-w*.5,-h*.5)
  c.lineTo((v-.5)*w,-h*.5)
  c.lineTo((v-.5)*w,-h*.04)
  c.lineTo(-w*.5,kind===10?h*.03:-h*.13)
  c.closePath();c.clip();c.globalAlpha=.71
  c.drawImage(img,-w*.5,-h*.5,w,h)
  c.restore()
 }
 if(kind===5||kind===4){
  // Streaming filaments are jointed at the trailing edge, lagging the body.
  for(let i=0;i<4;i++){
   const x=kind===5?(i-1.5)*w*.13:-w*.26,y=kind===5?3:1
   const u=kind===5?x-w*.21:m.w*-.57,v=kind===5?min(m.floor-m.y-1,h*.46+i*2):8-i*4
   const drift=sin(t*3+i)*5
   arc(c,i%2?'#cfb0eb':'#4f3769',.63,x,y,u-drift+2,y+(v-y)*.61,u+drift,v)
  }
 }
 if([0,1,3,7,9].includes(kind)){
  const stride=m.stride
  for(let i=0;i<4;i++){
   const f=(i-1.5)*.119,step=sin(stride+PI*i*.68)
   const ax=w*(f-(kind===9?0:kind===7?.05:.15)),ay=0
   const knee=ax+w*f*.46+step*3,ky=h*(.1-.11*charge)
   const foot=ax+w*f*.31+step*4,fy=h*(kind===1?.26:.43)-max(0,cos(stride+PI*i*.68))*5
   line(c,ink,1.7,ax,ay,knee,ky)
   arc(c,ink,1.35,knee,ky,knee+(foot-knee)*.75,fy*.4,foot,fy)
   line(c,species[kind].color+'9f',.54,knee,ky,knee+(foot-knee)*.44,fy*.59)
  }
 }
}
// Warnings are attached to the attacker or its future contact point.
// They never track the player after the tell starts.
function warning(c,m,s,q){
 const x=m.x,y=m.y,col=s.color
 if(m.kind===6){
  const u=x+cos(m.theta)*m.beam,v=y+sin(m.theta)*m.beam
  if(m.mode==='warning'){
   c.save();c.setLineDash([4,5]);line(c,col+'bc',1.2,x,y,u,v);c.restore()
  }else{
   line(c,col+'63',9,x,y,u,v);line(c,col,4,x,y,u,v);line(c,'#fff4cd',1.7,x,y,u,v)
  }
  glow(c,col,u,v,8+q*6)
 }else if(m.kind===3){
  c.save();c.translate(x,y);c.scale(m.dir,.58)
  const offset=m.elite?72:51
  c.beginPath();c.arc(0,0,m.radius+offset,-.76,.76)
  c.strokeStyle=m.mode==='warning'?col+'83':col;c.lineWidth=m.mode==='warning'?1.5:5;c.stroke()
  c.restore()
 }else if(m.kind===7||m.kind===8){
  const u=m.mode==='warning'?clamp(m.tx,m.l,m.h):m.target
  line(c,col,2,u-9,m.floor-2,u+9,m.floor-2)
  glow(c,col,u,m.floor-2,12)
 }else if(m.kind===9){
  line(c,col+'77',1,x,y,x,m.floor)
  glow(c,col,x,m.floor,16)
 }else if(m.mode==='warning'&&[1,2,5,10].includes(m.kind)){
  const end=36+q*23
  for(const a of m.kind===5?[-.39,0,.39]:m.kind===10?[-.21,.21]:[0]){
   const d=m.theta+a
   line(c,col+'bb',1.4,x,y,x+cos(d)*end,y+sin(d)*end)
  }
 }
 if(m.mode==='warning'){
  const d=m.radius+16-q*9
  c.strokeStyle=col;c.lineWidth=1.5
  c.beginPath();c.arc(x,y,d,-PI/2,-PI/2+PI*2*q);c.stroke()
  glow(c,col,x,y,(1.7+.63*q)*d)
 }
}
function paint(c,m){
 const k=m.kind,s=species[k],img=sprite(k),t=m.age+m.phase
 const w=m.w,h=m.hSprite
 const q=m.mode==='warning'?1-m.timer/m.duration:0
 const f=m.mode==='attack'?1-m.timer/m.duration:0
 if(k===9){
  line(c,'#131225d0',2,m.home,m.anchor,m.x,m.y)
  line(c,'#d0d7d89c',.9,m.home+1,m.anchor,m.x+1,m.y)
 }
 if(m.elite)glow(c,s.color,m.x,m.y,w*(.72+sin(t*3)*.08))
 if(q>0||f>0)warning(c,m,s,q)
 c.save()
 c.translate(m.x,m.y)
 if(k===7&&f>0&&f<.65){
  c.beginPath();c.rect(-w,-h,w*2,m.floor-m.y);c.clip()
  for(let i=0;i<9;i++){
   const a=t*6+i*2.7
   c.fillStyle=i%2?'#d6ac78':'#493346'
   c.fillRect(w*.41*sin(a),m.floor-m.y-abs(sin(a*.36))*13,2+i%3,2)
  }
  c.translate(0,h*.64*min(1,f*12,(.65-f)*16))
 }
 if(k===11)c.rotate(m.spin)
 c.scale(m.dir,1)
 c.translate(-q*3+(m.hit>0?sin(m.hit*55)*2:0),s.air?0:-abs(sin(m.stride))*.9)
 const angle=s.air?clamp(m.vy*.0015,-.33,.4)+.04*sin(t*3):-.08*q
 if(k!==11)c.rotate(angle)
 articulated(c,m,img,w,h,k,t,q)
 if(img)c.drawImage(img,-w*.5,-h*.5,w,h)
 else {
  c.fillStyle=ink;c.beginPath();c.ellipse(0,0,w*.31,h*.33,.05,0,2*PI);c.fill()
  glow(c,s.color,w*.15,-2,7)
 }
 if(k===6){
  glow(c,s.color,w*.38,-h*.04,5+q*16)
  for(let i=-1;i<=1;i+=2){
   const x=w*.08*(i+1)
   line(c,'#81edfa88',1.1,x,h*.24,x-2,h*.32+sin(t*23+i)*2)
  }
 }
 if(k===0||k===1||k===10){
  for(let i=0;i<2;i++){
   const drift=sin(t*3.8+i*1.3)
   const x=w*(.40+i*.1),y=-h*(.45-i*.13)+drift*3
   arc(c,ink,.53,w*.18,-h*.09,w*.29,-h*.54+drift*3,x,y)
   glow(c,s.color,x,y,1.3+q*3)
  }
 }
 if(k===8&&q>0){
  glow(c,s.color,w*.29,-h*.035,q*11)
 }
 if(k===3&&f>0){
  for(const i of [-1,1]){
   const x=(m.elite?79:59)*sin(PI*f),y=i*17*(1-sin(f*PI))
   arc(c,ink,6,w*.22,0,x*.74,i*14,x,y)
   arc(c,'#ed8c43',3,w*.22,0,x*.74,i*14,x,y)
   glow(c,'#ff944a',x,y,9)
  }
 }
 if(m.hit>0)glow(c,'#fff2df',0,0,m.radius*2*m.hit/.22)
 c.restore()
 if(m.gauge>0||m.elite){
  const y=m.y-h*.54-5
  for(let i=0;i<m.maxHp;i++){
   const x=m.x+(i-(m.maxHp-1)*.5)*6
   c.fillStyle=ink;c.fillRect(x-3,y-2,6,5)
   c.fillStyle=i<m.hp?m.elite?'#ffdea5':s.color:'#584957';c.fillRect(x-2,y-1,4,3)
  }
 }
}
export function draw(c,g){
 const r=g.current
 if(g.opts.peaceful||g.den||(!r?.beasts?.length&&!r?.rebound))return
 c.save();c.imageSmoothingEnabled=true;c.lineCap='round'
 for(const m of r.beasts||[])if(!m.dead)paint(c,m)
 for(const b of r.bolts||[]){
  const col=species[b.owner.kind].color
  const k=b.owner.kind===2?.055:.031
  glow(c,col,b.x,b.y,10)
  line(c,ink,5,b.x,b.y,b.x-b.vx*k,b.y-b.vy*k)
  line(c,col,3,b.x,b.y,b.x-b.vx*k,b.y-b.vy*k)
  line(c,'#fff6dc',1.6,b.x,b.y,b.x-b.vx*k*.46,b.y-b.vy*k*.46)
 }
 if(r.rebound){
  const {x,y,age}=r.rebound,f=age/.23
  const d=23+16*f
  c.globalAlpha*=1-f
  glow(c,'#84e6ff',x,y,25)
  for(const dir of [-1,1]){
   const u=x+d*dir
   arc(c,'#85e7ff',4,x,y+6,u,y+3,u+dir*3,y-16+9*f)
   arc(c,'#ffffea',1.8,x,y+6,u,y+3,u+dir*3,y-16+9*f)
  }
 }
 c.restore()
}
