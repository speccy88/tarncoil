// Only the occupied room needs joints, pathfinding and collision tests.
// Every other hunter still owns a territory and competes for the same prey
// that the player will find on arrival. The atlas never sees this census.
import { regions, roomCount, makeRoom } from './world.js'
import { populate, makeShellback, shellbackLimit } from './fauna.js'
import { batLimit } from './storm.js'

const {min,max,round,hypot,abs,sin,PI}=Math
const clamp=(n,a,b)=>max(a,min(n,b))
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const tint=['#ff67ac','#bcfa51','#6ee9ff','#ffb450','#ffe4ec','#da9afa','#78ffe1']
let rooms,stock

// Generate the immutable habitat data once from precisely the same room
// plans and spawn rules as live play. No second full room cache is kept.
function survey(){
 if(rooms)return
 rooms=[];stock=[]
 for(const region of regions.keys())for(let i=0;i<roomCount(region);i++){
  const r=makeRoom(region,i)
  populate(r,region<12)
  const f=r.fauna, risk=region===7?0:r.risk
  rooms[r.id]={id:r.id,risk,region,edges:r.exits,lanes:f.lanes.length,
    bats:batLimit(r,f.bats.length),fish:f.fish.length}
  if(!risk)continue
  for(const [slot,h] of f.hunters.entries()){
   const uid=4*r.id+slot+1
   stock[uid]={uid,native:slot<shellbackLimit(r),home:r.id,slot,kind:h.kind,x:h.x,y:h.y,traits:h.traits,hunger:h.hunger??.45}
  }
 }
}
function census(){
 return {tick:0,herd:stock.filter(s=>s?.native).map(({uid,home,hunger})=>
  ({uid,room:home,hunger,territory:home,trust:0,befriended:false,wounds:0,dead:false})),
  prey:rooms.map(r=>({bats:r.bats,fish:r.fish}))}
}
export function init(g){
 survey()
 const s=g.state.ecology??=census()
 // Append new habitats without repopulating any previously depleted ones.
 // Room IDs 288..335 are reserved for the original shelters. The sparse
 // prey table therefore has holes. Never treat its length as a room count.
 for(const r of rooms)if(r){
  const prey=s.prey[r.id]??={bats:r.bats,fish:r.fish}
  if(prey.unmasked){prey.spentRepeller=true;delete prey.unmasked}
 }
 // Preserve animals that players befriended or fed on older versions,
 // including identities from former breeding dens that are now unoccupied.
 s.herd=s.herd.filter(a=>stock[a.uid]&&rooms[a.room]&&(stock[a.uid].native||a.befriended||a.trust>0))
 // A resumed save opens at the last dry checkpoint.
 for(const a of s.herd)delete a.sheltered
 g.eco={clock:0,live:null,arrival:[],byId:new Map(s.herd.map(a=>[a.uid,a])),
    population:new Int16Array(rooms.length),alarm:0}
}
function retreat(g){return !g.unlimited && g.left<=(g.opts.gentle?12:24)}
function allowed(g,a,r){
 return !g.opts.peaceful&&r.lanes&&(a.befriended||r.region<12&&
   r.risk>(g.opts.gentle?1:0)&&(!g.opts.gentle||!stock[a.uid].slot||r.risk>2))
}
function record(g,h){
 const a=g.eco.byId.get(h.uid)
 if(!a)return
 a.hunger=h.hunger??a.hunger
 a.trust=h.trust||0
 a.befriended=!!h.befriended
 a.wounds=h.wounds||0
 a.dead ||= !!h.dead
}
// A room change, hibernation or mid-cycle checkpoint flushes any local
// injuries and catches before the next interval of coarse simulation.
export function snapshot(g){
 const e=g.eco,r=e?.live
 if(!r)return
 const f=r.fauna,food=g.state.ecology.prey[r.id]
 for(const h of f.hunters)record(g,h)
 if(f.sky?.spentRepeller)food.spentRepeller=true
 if(f.sky?.wounds)food.skyWounds=f.sky.wounds
 if(f.skyKilled)food.skyKilled=true
 food.bats=f.bats.reduce((n,b)=>n+(!b.hide?1:0),0)
 food.fish=f.fish.reduce((n,b)=>n+(!b.spent?1:0),0)
}
function arrivalPoint(f,p){
 let best,score=Infinity,x
 for(const a of f.lanes){
  const tx=clamp(p.x,a.l+4,a.r-4),d=abs(a.y-p.y)*1.6+abs(tx-p.x)
  if(d<score){score=d;best=a;x=tx}
 }
 return {lane:best,x}
}
function spawn(r,a,point){
 const f=r.fauna,s=stock[a.uid]
 const {lane,x}=arrivalPoint(f,point||s)
 if(!lane)return
 const h=makeShellback(f,lane,s.kind),dx=x-h.x
 h.x=x
 for(const b of h.spine)b.x+=dx
 if(point){
  h.dir=h.face=x>480?-1:1
  h.nap=a.befriended?.15:.8
  h.lock=1.65;h.retreat=a.befriended?0:.65
  h.pounce=h.windup=h.alert=h.vx=0
  h.goal=x
  for(let i=0;i<h.spine.length;i++)h.spine[i].x=x-(i+1)*4*h.dir
 }
 h.uid=a.uid
 if(s.traits)h.traits={...s.traits}
 return h
}
// Age the cached pose on return. A hunt that began before the player left
// cannot remain frozen mid-strike for a whole cycle. Patrols cover their
// existing walkable span only, reflecting at the same physical edges.
function revisit(h,elapsed){
 if(!(elapsed>0))return
 const idle=max(0,elapsed-max(h.stunned,h.chew,h.nap))
 for(const k of ['stunned','chew','nap','lock','signal','retreat','fleeRepeller','rival','clash','call','alert']){
  if(h[k])h[k]=max(0,h[k]-elapsed)
 }
 if(!h.alert){h.raid=h.tongue=null;h.pounce=h.windup=0}
 if(idle<1||h.leap||h.climb||h.swimming||h.befriended)return
 const {l,r}=h.lane,w=r-l
 if(w<=0)return
 const travel=(h.dir>0?h.x-l:w+r-h.x)+idle*(20+h.traits.curiosity*12)
 const offset=travel%(w*2),target=l+w-abs(offset-w)
 h.dir=offset<w?1:-1
 const dx=target-h.x
 h.x=target
 for(const joint of h.spine)joint.x+=dx
 h.feet=[];h.vx=0
}
function materialize(g,r){
 const f=r.fauna,loc=rooms[r.id],old=f.hunters
 f.hunters=[]
 const prey=g.state.ecology.prey[r.id]
 if(prey.skyKilled){f.sky=null;f.skyKilled=true}
 if(f.sky){
  if(prey.spentRepeller)f.sky.spentRepeller=true
  f.sky.wounds=prey.skyWounds||0
 }
 if(g.opts.peaceful||!loc.lanes)return
 for(const a of g.state.ecology.herd){
  if(a.room!==r.id||a.dead||a.sheltered||!allowed(g,a,loc)||g.eco.arrival.some(t=>t.a===a))continue
  const cached=old.find(h=>h.uid===a.uid)
  if(cached&&f.leftAt!=null&&g.eco.live===r)revisit(cached,g.t-f.leftAt)
  const h=cached||spawn(r,a,a.mouth)
  if(!h)continue
  a.mouth=undefined
  h.trust=a.trust;h.befriended=a.befriended;h.wounds=a.wounds;h.hunger=a.hunger
  h.toDen=null;h.sheltering=0
  f.hunters.push(h)
 }
 if(g.eco.live===r)delete f.leftAt
}
export function enter(g){
 snapshot(g)
 const e=g.eco
 if(e.live)e.live.fauna.leftAt=g.t
 const r=e.live=g.den?null:g.current
 if(!r)return
 const f=r.fauna,food=g.state.ecology.prey[r.id]
 // An offscreen catch hides one actual animal, without reviving prey the
 // player has already caught. Local scarcity timers belong to the room.
 let live=f.bats.filter(b=>!b.hide).length
 for(const b of f.bats)if(!b.hide&&live>food.bats){
  b.hide=24+live*3;live--
 }
 live=f.fish.filter(b=>!b.spent).length
 for(const b of f.fish)if(!b.spent&&live>food.fish){b.spent=true;live--}
 materialize(g,r)
}
export function refresh(g){
 // Applying new settings rebuilds the fauna objects. Preserve the animal
 // identities even if the player spends a few cycles in peaceful mode.
 if(g.opts.peaceful)g.eco.arrival.length=0
 for(const r of g.cache.values())materialize(g,r)
}
export function sleep(g){
 snapshot(g)
 const s=g.state.ecology,e=g.eco
 e.live=null;e.arrival.length=0;e.alarm=0
 for(const a of s.herd){
  if(a.dead)continue
  delete a.sheltered
  a.hunger=min(1,a.hunger+.14)
 }
 for(const r of rooms){
  if(!r)continue
  // Insects re-emerge overnight. Depleted pools recover more slowly.
  const food=s.prey[r.id]
  food.bats=r.bats;delete food.nextHunt
  food.fish=min(r.fish,food.fish+3)
 }
}

// The simulation clock and stable identity determine the decisions so
// reloading a checkpoint does not reroll a predator or reset its territory.
function chance(uid,t,offset=0){
 let n=(Math.imul(uid,0x7f4a7c15)^Math.imul(t,0x9e3779b1)^offset)>>>0
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
function queue(g,a,edge,path,delay,entry){
 const e=g.eco,from=a.room,to=edge?edge.dest:from
 const target=edge?rooms[to].edges[edge.returnSlot]:path.at(-1)
 a.room=to;a.mouth={x:target.x,y:target.y}
 const lengths=path.map((p,i)=>i?dist(p,path[i-1]):0)
 e.arrival.push({a,from,to,path,lengths,length:lengths.reduce((u,v)=>u+v,0),target,
   age:0,delay,entry,announced:false})
}
function move(g,a,edge){
 const e=g.eco,r=g.cache.get(a.room)
 // A cached animal is either in its old room or moving, never in both.
 if(r)r.fauna.hunters=r.fauna.hunters.filter(h=>h.uid!==a.uid)
 e.population[a.room]--;e.population[edge.dest]++
 if(e.live?.id===edge.dest)queue(g,a,edge,[edge],1.45,0)
 else{
  a.room=edge.dest
  const m=rooms[a.room].edges[edge.returnSlot]
  a.mouth={x:m.x,y:m.y}
 }
}
function offscreen(g){
 const s=g.state.ecology,e=g.eco,t=++s.tick,storm=retreat(g)
 const counts=e.population
 counts.fill(0)
 for(const a of s.herd)if(!a.dead)counts[a.room]++
 for(const a of s.herd){
  if(a.dead||a.room===e.live?.id||e.arrival.some(q=>q.a===a))continue
  const r=rooms[a.room],spec=stock[a.uid]
  if(!allowed(g,a,r))continue
  if(storm){
   // Return through an actual gate if the den is within reach. Otherwise
   // hunker in the present room, rather than teleporting across the map.
   if(!a.sheltered){
    const home=r.edges.find(q=>q.dest===a.territory)
    if(home&&e.live?.id!==home.dest)move(g,a,home)
    a.sheltered=true
   }
   continue
  }
  if(a.sheltered)delete a.sheltered
  const food=s.prey[r.id],u=a.uid,traits=spec.traits
  a.hunger=min(1,a.hunger+.031)
  if(a.hunger>.67&&chance(u,t)<.048-(a.wounds>0?.018:0)&&(food.nextHunt||0)<=t){
   if(spec.kind===6&&food.fish>1){food.fish--;a.hunger-=.45;food.nextHunt=t+18}
   else if(food.bats>max(1,Math.ceil(r.bats*.5))){food.bats--;a.hunger-=.38;food.nextHunt=t+38}
   if(food.nextHunt>t&&a.room!==a.territory)a.territory=r.id
  }
  if(a.hunger<.43&&counts[a.room]===1)a.territory=a.room
  // Tame hunters wait at the passage. Hungry solitary hunters leave
  // crowded rooms, social ones are more willing to share feeding grounds.
  if(a.befriended||chance(u,t,9)>.025+.06*(traits?.curiosity??.5)+a.hunger*.056)continue
  const crowd=.74-.44*(traits?.sociability??.5)
  // Hungry animals range farther. Sated animals and injured ones prefer
  // familiar cover, and some territories change hands after a good hunt.
  const range=a.hunger*(1-.32*min(2,a.wounds))
  const value=id=>{
   const p=s.prey[id]
   return (p.bats+(spec.kind===6?p.fish*.75:0))*a.hunger*.45-
    counts[id]*crowd+(id===a.territory?.91-.51*range:0)+(id===spec.home?.24:0)
  }
  let best=value(r.id)+crowd+.36,way
  for(const x of r.edges){
   const dest=rooms[x.dest]
   if(!allowed(g,a,dest)||spec.kind===6&&!dest.fish||counts[x.dest]>=(g.opts.gentle?1:3))continue
   if(x.dest===e.live?.id&&(g.transit||g.grace>0||e.alarm>0||!r.risk))continue
   const v=value(x.dest)+chance(u,t,x.dest+40)*(.66+.48*range)
   if(v>best){way=x;best=v}
  }
  if(way){
   if(way.dest===e.live?.id)e.alarm=8
   move(g,a,way)
   if(a.hunger<.48&&counts[a.room]===1)a.territory=a.room
  }
 }
}

// Leave the shelter hatch and peaceful starting rooms safe. An alert hunter
// goes through the actual mouth and can be evaded by hiding at the other end.
// When the player doubles back, the hunter finishes its own trip independently.
export function depart(g,n){
 if(g.opts.peaceful||g.den||retreat(g)||!['gate','shortcut'].includes(n.type))return
 const r=g.current,edge=n.type==='gate'?n.gate:null
 const path=edge?[edge]:n.first?n.pipe.path:n.pipe.path.slice().reverse()
 const dst=rooms[edge?edge.dest:r.id],f=r.fauna
 const playerTime=g.transit?.duration??(edge ? .39 : clamp(path.reduce((d,p,i)=>i?d+dist(p,path[i-1]):0,0)/440,.48,1.5))
 const speed=g.pipePace||.7
 let escort=false,pursued=false
 // At most one pursuer and one ally. Other pack members defend the entrance.
 for(const h of f.hunters.slice().sort((l,r)=>dist(l,n.gate)-dist(r,n.gate))){
  const a=g.eco.byId.get(h.uid)
  if(!a||h.dead||h.stunned||h.toDen||h.carrying)continue
  record(g,h)
  if(!allowed(g,a,dst)||h.kind===6&&!dst.fish)continue
  const d=dist(h,n.gate)
  if(a.befriended){
   if(escort)continue
   escort=true
  }else{
   if(pursued||h.fleeRepeller>0||h.chew>0||g.p.concealed||!(h.alert>0||h.pounce>0&&Number.isFinite(h.goal)))continue
   if(d>155+90*(h.traits?.aggression??.5)||abs(h.y-n.gate.y)>111)continue
   pursued=true
  }
  const after=a.befriended?.42:(g.opts.gentle?2.2:1.36)+min(.7,d/240)
  const entry={x:h.x,y:h.y}
  queue(g,a,edge,path,playerTime/speed+after,entry)
  f.hunters.splice(f.hunters.indexOf(h),1)
  g.eco.alarm=8
 }
}
function passages(g,dt){
 const e=g.eco,q=e.arrival
 for(let i=q.length-1;i>=0;i--){
  const a=q[i],s=a.a
  a.age+=dt
  const arriving=e.live?.id===a.to
  if(arriving&&!a.announced&&!g.transit&&a.delay-a.age<1.65){
   a.announced=true
   if(!s.befriended&&!retreat(g)){
    g.emit('sound','warn')
    if(a.entry)g.say('A hunter followed. Move away from the pipe or hide.',2)
    g.threat=max(g.threat,.53)
   }
  }
  if(a.age<a.delay)continue
  q.splice(i,1)
  if(retreat(g)){s.sheltered=true;continue}
  if(!arriving||s.dead||!allowed(g,s,rooms[a.to]))continue
  const h=spawn(e.live,s,a.target)
  if(!h)continue
  h.trust=s.trust;h.befriended=s.befriended;h.wounds=s.wounds;h.hunger=s.hunger
  s.mouth=undefined
  e.live.fauna.hunters.push(h)
  g.spray(a.target.x,a.target.y-11,tint[h.kind],6,37)
  g.emit('sound','land')
 }
}
function den(h){
 const side=String(h.uid).split('').reduce((n,c)=>n+c.charCodeAt(0),0)%2
 return {x:side?h.lane.r-7:h.lane.l+7,y:h.lane.y}
}
function seekCover(g,dt,storm){
 const r=g.eco.live
 if(!r)return
 const active=r.fauna.hunters
 for(let i=active.length-1;i>=0;i--){
  const h=active[i],a=g.eco.byId.get(h.uid)
  if(!a)continue
  record(g,h)
  if(a.dead)continue
  if(!storm){h.toDen=null;h.sheltering=0;continue}
  if(!h.toDen||h.denLane!==h.lane){h.toDen=den(h);h.denLane=h.lane;h.sheltering=0}
  if(h.carrying||h.leap||h.climb||h.stunned||dist(h,h.toDen)>12)continue
  h.sheltering=(h.sheltering||0)+dt
  if(h.sheltering<.38)continue
  active.splice(i,1)
  a.sheltered=true
  g.spray(h.x,h.y-3,'#928996',5,22)
 }
}
export function step(g,dt){
 if(g.opts.peaceful)return
 const e=g.eco,storm=retreat(g)
 if(e.storm&&!storm){
  for(const a of g.state.ecology.herd)delete a.sheltered
  if(e.live)materialize(g,e.live)
 }
 e.storm=storm
 e.alarm=max(0,e.alarm-dt)
 passages(g,dt)
 seekCover(g,dt,storm)
 e.clock+=dt
 while(e.clock>=2){
  e.clock-=2
  snapshot(g)
  offscreen(g)
 }
}
export function describe(g){
 if(g.opts.peaceful)return 'Peaceful mode keeps hunters away.'
 const e=g.eco,at=e.live?.id,near=e.live?.exits||[]
 let here=0,adjacent=0,friends=0
 for(const a of g.state.ecology.herd){
  if(a.dead||!allowed(g,a,rooms[a.room]))continue
  if(a.befriended){friends++;continue}
  if(a.sheltered)continue
  if(a.room===at)here++
  else if(near.some(x=>x.dest===a.room))adjacent++
 }
 const count=here===1?'1 hunter':here+' hunters'
 return (g.den?'Hunters cannot enter the shelter':count+' here · '+adjacent+' in connected rooms')+' · '+friends+' befriended'
}
function dot(c,x,y,size,ink){
 c.fillStyle=ink;c.fillRect(round(x-size/2),round(y-14-size/2),size,size)
}
// Red-rimmed ripples identify an occupied pipe before its mouth opens.
// A tame hunter uses green. On a local shortcut the trail follows every bend.
export function draw(c,g){
 if(!g.eco||g.den||g.opts.peaceful)return
 const id=g.current.id
 c.save()
 for(const h of g.current.fauna.hunters){
  if(!h.toDen||h.dead)continue
  const {x,y}=h.toDen
  c.fillStyle='#0c101d';c.strokeStyle='#98705a';c.lineWidth=1.7
  c.beginPath();c.arc(x,y,14,PI,PI*2);c.fill();c.stroke()
  for(let i=-2;i<=2;i++){
   c.fillStyle='#56505a';c.fillRect(x-1+i*4,y-10+abs(i)*2,2,5)
  }
 }
 for(const a of g.eco.arrival){
  const friend=a.a.befriended,ink=friend?'#a0ffd2':'#ff8669'
  const body=tint[stock[a.a.uid].kind]
  if(id===a.from&&a.entry){
   // Navigate toward the mouth, then snake along the polyline.
   for(let j=6;j>=0;j--){
    const t=(a.age-j*.035)/a.delay
    if(t<0)continue
    const p=a.path
    let v=a.entry,w=p[0],u=t/.26
    if(u>1){
     if(p.length<2)continue
     let d=(t-.26)/.74*a.length
     for(let i=1;i<p.length;i++){
      if(d>a.lengths[i]){d-=a.lengths[i];continue}
      v=p[i-1];w=p[i];u=d/(a.lengths[i]||1);break
     }
    }
    dot(c,v.x+(w.x-v.x)*u,v.y+(w.y-v.y)*u,7-j,j>1?'#33253d':body)
   }
  }
  if(id!==a.to)continue
  const {x,y}=a.target
  c.strokeStyle=ink;c.lineWidth=1.5
  c.beginPath();c.arc(x,y-14,17+sin(a.age*11)*2,0,2*PI);c.stroke()
  dot(c,x-5,y,4,body);dot(c,x+5,y,4,body)
 }
 c.restore()
}
