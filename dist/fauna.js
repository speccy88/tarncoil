// Every room has its own deterministic ecosystem. Positions are in world pixels,
// with the ground plane of each perch measured at the feet of its occupants.
import {giantPart} from './giants.js'
const { sin, cos, abs, min, max, hypot, round, PI, exp } = Math;
const clamp = (x, a, b) => max(a, min(x, b));
const lerp = (a, b, u) => a + (b - a) * u;
const sCurve = u => u*u*(3-2*u);
const dist2 = (x, y, a, b) => (a-x)**2 + (b-y)**2;
const pick = (f, a) => a[Math.floor(rand(f)*a.length)];
function rand(f) {
  f.seed = (Math.imul(1664525, f.seed) + 1013904223) >>> 0;
  return f.seed / 4294967296;
}
const varieties = [
  // scales, cheek, dorsal highlights, spines, walk speed
  ['#ef369a','#9c205f','#ffaddb',6,1],
  ['#a2dd4c','#47742f','#d8fd88',3,.83],
  ['#42c9ed','#294e9b','#a5f5ff',5,1.14],
  ['#ff983c','#b44536','#ffe187',8,.94],
  ['#f8e7dc','#876e93','#fffffc',4,1.06],
  ['#aa77ff','#6d358f','#e9c9ff',10,1.1],
  ['#12bda3','#0c716d','#aefff1',7,1]
];
// Split walkable spans at masonry and crawlways. Small animals still have
// access to the player's food perches, but hunters cannot enter a crawlspace.
function openSpans(room,ceiling,clearance,pad){
 const lanes=[]
 for (const {x,y,w} of room.platforms) {
   if(y<(room.top||0)+70||y>ceiling+8||w<40)continue
   let pieces=[[max(pad,x+6),min((room.width||960)-pad,x+w-6)]]
   function cut(left,right){
    pieces=pieces.flatMap(([a,b])=>right<=a||left>=b?[[a,b]]:[[a,left],[right,b]].filter(([l,r])=>r-l>=32))
   }
   for(const block of room.platforms){
    if(block.solid&&block.y<y&&block.y+block.h>y-clearance)cut(block.x-10,block.x+block.w+10)
   }
   if(clearance===32){
    const s=room.shelter
    if(s&&abs(s.y-y)<48)cut(s.x-74,s.x+74)
   }
   for(const [l,r] of pieces)if(r-l>=32)lanes.push({l,r,y})
 }
 return lanes
}
function occupied(f,x,y){return f.walls.some(p=>x>p.x-2&&x<p.x+p.w+2&&y>p.y-2&&y<p.y+p.h+2)}
function chooseRoost(f,b) {
  const a=pick(f,f.roosts);
  b.ax=clamp(a.x+(.13+rand(f)*.74)*a.w,45,f.width-45);
  b.ay=clamp(a.y-25-rand(f)*43,f.top+41,f.air);
  b.travel=2.5+rand(f)*5.2;
}
export function traitsFor(seed){
  const source={seed};
  return {aggression:rand(source),courage:rand(source),curiosity:rand(source),
    sociability:rand(source),patience:rand(source),vigilance:rand(source)};
}
export function makeShellback(f,lane,kind) {
  const x=lerp(lane.l,lane.r,.28+.44*rand(f)), dir=x<480?1:-1;
  return {x,y:lane.y,dir,face:dir,turn:0,vx:0,lane,kind,phase:rand(f)*6,alert:0,
    traits:traitsFor(f.seed),hunger:.35+rand(f)*.45,feet:[],angle:0,veil:0,wounds:0,
    nap:.6+rand(f)*1.7,patience:3+rand(f)*4,lock:0,windup:0,
    pounce:0,stunned:0,retreat:0,chew:0,leap:null,signal:0,
    // A short chain gives the tail weight during a turn, jump, or sudden stop.
    spine:Array.from({length:17},(_,i)=>({x:x-(i+1)*4*dir,y:lane.y-8}))};
}
// Reed beds occupy real walkable spans. Never place them across gates,
// poles, fruit, or the point where an arriving player regains control.
function reedBeds(room,lanes){
 const avoid=[...room.exits,...room.berries,room.shelter,room.pearl,room.relic,
  ...room.pipes.flatMap(p=>[p.path[0],p.path.at(-1)])].filter(Boolean)
 const beds=[]
 for(const lane of [...lanes].sort((a,b)=>(b.r-b.l)-(a.r-a.l))){
  if(lane.y>room.water)continue
  for(let j=0;j<8;j++){
   const x=round(lerp(lane.l+22,lane.r-22,((room.id*31+j*43)%103)/103)),y=lane.y
   if(avoid.some(p=>abs(p.x-x)<65&&abs(p.y-y)<46)||room.poles.some(p=>abs(p.x-x)<32&&p.top<y&&p.bottom>=y-30))continue
   if(beds.some(p=>hypot(p.x-x,p.y-y)<200))continue
   beds.push({x,y})
   break
  }
  if(beds.length===2)break
 }
 return beds
}
// Breeding dens, not a roll in every unsafe room. Most have a single
// resident. All seven species still have a native habitat.
const dens=[
 [2,12],[3,9,13],[2,7,10],[0,5,12],[3,8,11],[5,9],
 [3,10],[],[4,9,13],[],[2,7,10],[4,7,10]
]
export function shellbackLimit(room){
 if(!dens[room.region]?.includes(room.index))return 0
 return room.region===3&&room.index===0||
  room.danger>1&&[1,2,3,8,10].includes(room.region)&&(room.index+room.region*5)%4===0?2:1
}
export function populate(room,catalog=false) {
  let seed=46501;
  for(const c of String(room.id)) seed=(Math.imul(31,seed)+c.charCodeAt(0))>>>0;
  const water=room.water ?? 600, danger=room.danger||0;
  const f=room.fauna={seed,age:0,width:room.width||960,top:room.top||0,danger,water,air:clamp(water-13,85,495),
    bats:[],hunters:[],midges:[],fish:[],sky:null,
    walls:room.platforms.filter(p=>p.solid),lanes:openSpans(room,water,32,97).filter(a=>a.r-a.l>=50),
    roosts:openSpans(room,water,64,37).map(({l,r,y})=>({x:l,y,w:r-l}))};
  room.beds=room.risk?reedBeds(room,f.lanes):[]
  if (!f.roosts.length) f.roosts=[{x:60,w:840,y:min(425,f.air)}];
  // Keep one bat in easy reach near each group of platforms.
  const count=room.id===0?8:room.region===9?2:[3,5,4,6][(room.id+room.region)%4];
  for(let i=0;i<count;i++) {
    const b={phase:rand(f)*6.28,vx:0,vy:0,hide:0,flee:0};
    chooseRoost(f,b);
    if (i<3) {
      const target=(i+.5)*f.width/3;
      const a=f.roosts.reduce((a,v)=>abs(v.x+v.w/2-target)-.25*v.y < abs(a.x+a.w/2-target)-.25*a.y?v:a);
      b.ax=clamp(target,a.x+17,a.x+a.w-17); b.ay=clamp(a.y-24,f.top+41,f.air);
    }
    b.x=b.ax; b.y=b.ay; f.bats.push(b);
  }
  for(let i=0;i<15;i++) f.midges.push({
    x:rand(f)*(f.width-24)+12,y:lerp(f.top+34,f.air,Math.sqrt(rand(f))),phase:rand(f)*6.28,
    vx:0,vy:0,hide:0
  });
  if (water<518) {
    for(let i=0;i<9;i++) f.fish.push({
      x:rand(f)*f.width,y:lerp(water+12,537,rand(f)),vx:(rand(f)>.5?1:-1)*19,phase:rand(f)*6.28
    });
  }
  let options=f.lanes.filter(l=>l.r-l.l>84);
  if (!options.length) options=f.lanes.slice();
  const limit=catalog?2:shellbackLimit(room)
  if (limit && danger>0 && options.length) {
    options.sort((a,b)=> (b.r-b.l+.34*b.y)-(a.r-a.l+.34*a.y));
    // Different niches dominate the spires, coastal shelves, pipes and open fields.
    const all=room.index+room.region*5;
    const pack=danger>1 && [1,2,3,8,10].includes(room.region)&&all%4===0;
    const wet=water<480 && [4,5,6].includes(room.region);
    const kind=wet?6:pack?3:danger===1?[0,1,1,4][all%4]:
      [2,3,8].includes(room.region)?[2,5,4,5,2][all%5]:[1,0,2,4,5][all%5];
    const a=kind===2?climbingLedge(f,options):options[Math.floor(rand(f)*min(2,options.length))];
    f.hunters.push(makeShellback(f,a,kind));
    const other=options.filter(v=>abs(v.y-a.y)>68 || abs(v.l+v.r-a.l-a.r)>530);
    if (limit>1 && danger>=2 && (other.length||pack)) {
      const next=pack?3:[1,4,0,1,5,2,0][kind];
      const choices=other.length?other:options;
      const h=makeShellback(f,next===2?climbingLedge(f,choices):pick(f,choices),next);
      if(pack&&h.lane===a) h.x=a.r-10;
      f.hunters.push(h);
    }
  }
  if (danger>=3&&[2,3,6,8,10].includes(room.region)) f.sky={x:690,y:86,phase:0,mode:'circle',clock:8+rand(f)*4,dir:-1};
}
function visible(room,p) {
  const s=room.shelter;
  return !p.hidden && !p.concealed && !(p.invuln>0) && p.x>95 && p.x<865 && p.y<room.fauna.water+21 &&
    (!s || dist2(s.x,s.y,p.x,p.y)>73*73) &&
    !room.exits?.some(e=>e.slot>1 && dist2(e.x,e.y,p.x,p.y)<32**2);
}
// Segment against the solid walls only. Gratings do not block vision.
export function clearSight(room,x,y,tx,ty){
 const vx=tx-x,vy=ty-y
 for(const a of room.platforms){
  if(!a.solid)continue
  const loX=a.x,hiX=a.x+a.w,loY=a.y,hiY=a.y+a.h
  if(Math.max(x,tx)<=loX||Math.min(x,tx)>=hiX||Math.max(y,ty)<=loY||Math.min(y,ty)>=hiY)continue
  const left=vx?(loX-x)/vx:-Infinity,right=vx?(hiX-x)/vx:Infinity
  const top=vy?(loY-y)/vy:-Infinity,bottom=vy?(hiY-y)/vy:Infinity
  if(max(0,min(left,right),min(top,bottom))<min(1,max(left,right),max(top,bottom)))return false
 }
 return true
}
function scatter(b,x,y) {
  const m=1/max(1,hypot(b.x-x,b.y-y));
  b.vx=146*(b.x-x)*m; b.vy=105*(b.y-y)*m-34; b.flee=.68;
}
function daze(h,x) {
  h.tongue=null;h.raid=null;h.veil=0;
  h.stunned=3.6; h.alert=h.pounce=h.windup=h.chew=h.nap=h.vx=0;
  h.dir=x>h.x?-1:1; h.retreat=1.6; h.lock=2.6;
}
export function stun(room,x,y) {
  const f=room.fauna;
  if (!f) return false;
  let hit=false;
  for(const b of f.bats) if(!b.hide && dist2(b.x,b.y,x,y)<95**2) scatter(b,x,y);
  for(const h of f.hunters) {
    if (h.dead || h.befriended || h.stunned>0 || dist2(h.x-h.dir*11,h.y-8,x,y)>36**2) continue;
    daze(h,x); hit=true;
  }
  const v=f.sky;
  if(v && v.mode!=='rise' && dist2(v.x,v.y,x,y)<48**2) {
    rise(v); v.stun=1; hit=true;
  }
  return hit;
}
function updateBats(f,p,dt,fx) {
  const t=f.age;
  for(const m of f.midges) {
    if (m.hide>0) {m.hide=max(0,m.hide-dt); continue;}
    const near=dist2(m.x,m.y,p.x,p.y-10)<26**2 && !p.hidden;
    m.vx+=(near?(m.x-p.x)*10:24*cos(t*1.6+m.phase)+12*sin(t*7+m.phase))*dt;
    m.vy+=(near?-115:20*sin(t*2.8+m.phase)+12*cos(t*4.2))*dt;
    m.vx*=exp(-1.25*dt); m.vy*=exp(-1.25*dt);
    m.x=(f.width+m.x+m.vx*dt)%f.width;
    m.y=clamp(m.y+m.vy*dt,f.top+20,f.air);
  }
  for(const b of f.bats) {
    if (b.hide>0) {
      b.hide=max(0,b.hide-dt);
      if (!b.hide) {
        chooseRoost(f,b); b.x=b.ax<f.width/2?5:f.width-5; b.y=b.ay; b.vx=b.vy=0;
      }
      continue;
    }
    b.travel-=dt;
    if (b.travel<0) chooseRoost(f,b);
    const u=b.phase+t*1.87;
    if (b.flee>0) {
      b.flee=max(0,b.flee-dt); b.vx*=exp(-1.65*dt); b.vy*=exp(-1.65*dt);
    } else {
      // A bat will break formation to pick off a passing midge.
      let tx=b.ax+42*cos(u*.69)+14*sin(u*2.4), ty=b.ay+17*sin(u)+5*cos(u*3.2);
      for(const m of f.midges) if(!m.hide && dist2(b.x,b.y,m.x,m.y)<44**2) {
        tx=m.x; ty=m.y;
        if(dist2(tx,ty,b.x,b.y)<6**2) {m.hide=7+rand(f)*14; m.x=rand(f)*(f.width-30);}
        break;
      }
      b.vx=lerp(b.vx,clamp((tx-b.x)*3.4,-87,87),1-exp(-6*dt));
      b.vy=lerp(b.vy,clamp((ty-b.y)*3.4,-80,80),1-exp(-6*dt));
      for(const h of f.hunters) if(!h.dead && !h.carrying && !h.toDen && !h.stunned && !h.chew && h.hunger>.15 && dist2(h.x,h.y-10,b.x,b.y)<26**2) {
        if (dist2(h.x+h.dir*6,h.y-10,b.x,b.y)<14**2) {
          b.hide=15; feed(h); h.chew=2.2; h.pounce=h.alert=h.windup=0;
        } else if (h.pounce<=0) scatter(b,h.x,h.y);
      }
    }
    b.x=clamp(b.x+b.vx*dt,4,f.width-4); b.y=clamp(b.y+b.vy*dt,f.top+15,f.air);
    if(!b.hide && !p.hidden && !p.captured && !(p.invuln>0) && p.food<(p.maxLife??5) && dist2(p.x,p.y-12,b.x,b.y)<19**2 && !occupied(f,b.x,b.y)) {
      b.hide=17+rand(f)*13; fx('eat',b.x,b.y,'Glow gnat');
    }
  }
  for (const a of f.fish) {
    if(a.spent)continue;
    if (!p.hidden && dist2(p.x,p.y-7,a.x,a.y)<70**2) a.vx=a.x<p.x?-105:105;
    a.vx=lerp(a.vx,Math.sign(a.vx)*(17+5*sin(t+a.phase)),1-exp(-1.2*dt));
    a.x+=a.vx*dt; if(a.x<-15) a.x=f.width+15; else if(a.x>f.width+15) a.x=-15;
  }
}
// Feet plant in world coordinates during stance and release on the next half-stride.
// The spine follows the head's path through a corner before the hind legs turn.
function spine(h,dt,t) {
  if(h.face!==h.dir) {h.turn=.36; h.face=h.dir;}
  h.turn=max(0,h.turn-dt);
  const cs=cos(h.angle),sn=sin(h.angle),d=h.dir;
  let x=h.x, y=h.y-(h.stunned?4:8);
  for(let i=0;i<h.spine.length;i++) {
    const n=h.spine[i], bend=sin(h.phase*.69-i*.46+t*1.3);
    const offset=-sin(i*.48)*1.3+min(i,9)*.21+bend*min(h.swimming?5:2.1,i*.38);
    if(h.turn>0&&!h.climb) {
      const angle=PI*sCurve(clamp((h.turn+i*.017-.334)/.13,0,1));
      n.x=x-d*4*cos(angle); n.y=y-3.9*sin(angle)+clamp(offset,-.9,.9);
    } else {
      const speed=h.climb?2.3:14;
      const k=1-exp(-speed*dt);
      const back=d*(i+1)*4;
      n.x+=(h.x-back*cs-offset*sn-n.x)*k*(h.climb?1:.22);
      n.y+=(h.y-8-back*sn+offset*cs-n.y)*k;
    }
    const dx=n.x-x,dy=n.y-y,len=hypot(dx,dy);
    if(len>.01) {n.x=x+4*dx/len; n.y=y+4*dy/len;}
    x=n.x; y=n.y;
  }
  for(let j=0;j<4;j++){
    const hip=h.spine[j%2?7:1],phase=h.phase+(j===0||j===3?0:PI);
    const walking=!h.leap&&!h.swimming&&!h.stunned;
    const stride=walking?clamp(abs(h.vx)/28,0,1):0;
    const swing=sin(phase)>0, forward=d*((j%2?-3:3)+(swing?-cos(phase):5/7)*7*stride);
    const down=walking?7-max(0,sin(phase))*stride*5:2+sin(phase)*1.2;
    const tx=hip.x+forward*cs-down*sn, ty=h.climb?hip.y+forward*sn+down*cs:h.y-8+down;
    const toe=h.feet[j]??={x:tx,y:ty};
    if(!walking||swing||!toe.set||hypot(toe.x-hip.x,toe.y-hip.y)>14){
      const k=!toe.set||!walking?1:1-exp(-32*dt);
      toe.x+=k*(tx-toe.x);toe.y+=k*(ty-toe.y);
    }
    toe.set=walking&&!swing;
  }
}
function feed(h) {
  h.hunger=max(0,h.hunger-.53); h.meals=(h.meals||0)+1;
  h.chew=2.2;h.windup=h.pounce=h.alert=0;h.tongue=null;
}
// An exposed block can support a climb down the side and along the underside.
// Trace both corners before departure to avoid clipping adjacent masonry.
function route(f,lane,side){
  const edge=side>0?lane.r:lane.l;
  const q=f.walls.find(a=>a.y===lane.y&&abs((side>0?a.x+a.w:a.x)-edge)<=9);
  if(!q||q.h<16||q.w<50||q.y+q.h+24>=min(f.water,540))return null;
  const out=(side>0?q.x+q.w:q.x)-edge+side*9,end=q.y+q.h+16;
  const path=[{x:edge,y:q.y},{x:edge+out,y:q.y},{x:edge+out,y:end},
    {x:edge-side*min(q.w-22,126),y:end}];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    for(let j=0,n=Math.ceil(hypot(b.x-a.x,b.y-a.y)/5);j<=n;j++){
      const x=lerp(a.x,b.x,j/n),y=lerp(a.y,b.y,j/n)-8;
      if(x<12||x>948||occupied(f,x,y)||occupied(f,x+4,y+4)||occupied(f,x-4,y-4))return null;
    }
  }
  return path;
}
function climbingLedge(f,options){
  return options.find(q=>route(f,q,1)||route(f,q,-1))||options[0];
}
// Let go only if an actual perch will catch the climber. This also anchors
// later grabs to the landing lane, keeping dragged prey out of the block.
function descend(room,h,p){
  if(h.lock||h.toDen||h.befriended||h.fleeRepeller||h.stunned||p.hidden||
    p.y<h.y+14||abs(p.x-h.x)>49||cos(h.angle)>-.9)return false;
  let lane=null;
  for(const q of room.fauna.lanes){
    if(q.y<h.y+12||q.y>h.y+235||q.l>h.x||q.r<h.x||lane&&q.y>=lane.y)continue;
    if(clearSight(room,h.x,h.y-8,h.x,q.y-8))lane=q;
  }
  if(!lane||abs(lane.y-p.y)>61)return false;
  h.leap={x:h.x,y:h.y,tx:h.x,to:lane,clock:0,height:0,drop:true};
  h.climb=null;h.alert=.83;h.lock=1.8;h.vx=0;
  return true;
}
function climb(h,dt){
  const s=h.climb,b=s.path[s.i],dx=b.x-h.x,dy=b.y-h.y;
  const dist=hypot(dx,dy),pace=h.stunned?0:h.alert||h.toDen?96:53;
  if(!pace)return;
  const distance=min(pace*dt,dist);
  const angle=Math.atan2(dy*h.dir,dx*h.dir);
  if(dist>.1)h.angle+=Math.atan2(sin(angle-h.angle),cos(angle-h.angle))*(1-exp(-21*dt));
  h.x+=distance*dx/max(.001,dist);h.y+=distance*dy/max(.001,dist);
  h.phase+=distance*.2;h.vx=h.dir*pace;
  if(distance>=dist){
    if(s.i===s.path.length-1){s.step=-1;h.dir=-h.dir;h.face=h.dir}
    else if(!s.i){h.climb=null;h.angle=h.vx=0;h.lock=1.65;return}
    s.i+=s.step;
  }
}
// Sight is directional. A moving silhouette, loose stones, the glow of a lamp,
// contact and vibration through a shared floor are separate cues.
function sense(room,h,p) {
  const f=room.fauna;
  if(f.age<1.8||p.hidden||p.concealed||p.invuln>0||h.befriended)return '';
  if(!visible(room,p)&&!(h.swimming&&p.swimming&&p.x>95&&p.x<865&&
    (!room.shelter||dist2(room.shelter.x,room.shelter.y,p.x,p.y)>73**2)))return '';
  const dx=p.x-h.x,dy=p.y-h.y,d=hypot(dx,dy),k=h.traits;
  const moving=clamp((abs(p.vx||0)+abs(p.vy||0)*.25)/152,0,1);
  const noise=clamp(p.noise||0,0,1);
  const forward=h.dir*(dx*cos(h.angle)+dy*sin(h.angle))>0;
  const sight=(126+f.danger*27+85*k.vigilance+moving*65+(p.glowing?94:0))
    *(forward?1:.46)*(p.crouching&&!p.glowing?.56:1);
  const clear=d<=max(25,sight)&&clearSight(room,h.x,h.y-8,p.x,p.y-11);
  if(clear&&d<21)return 'contact';
  if(clear&&d<sight)return p.glowing?'light':moving>.2?'motion':'sight';
  if(p.grounded&&!p.crouching&&abs(dy)<3&&p.x>=h.lane.l&&p.x<=h.lane.r&&
     moving>.3&&d<175+145*k.vigilance)return 'vibration';
  if(noise>.02&&d<noise*(260+130*k.curiosity))return 'sound';
  return '';
}
function alert(room,h,p,fx){
  const cue=sense(room,h,p);
  if(!cue)return '';
  if(!h.alert&&!h.signal){fx('warn',h.x,h.y-12,'Shellback');h.signal=5}
  h.cue=cue;h.goal=p.x;h.goalY=p.y;
  h.alert=.55+h.traits.patience*1.45;
  if(h.kind===3)for(const mate of room.fauna.hunters){
    if(mate===h||mate.kind!==3||mate.dead||mate.stunned||mate.befriended||mate.toDen||
       mate.carrying||mate.fleeRepeller||mate.retreat||mate.pounce||mate.windup)continue;
    if(hypot(h.x-mate.x,h.y-mate.y)>540+375*mate.traits.sociability)continue;
    mate.goal=p.x+(h.x<p.x?1:-1)*(34+30*mate.traits.sociability);
    mate.goalY=p.y;mate.cue='pack';mate.alert=.8+mate.traits.sociability;
    mate.nap=0;mate.call=.35;h.call=.35;
  }
  return cue;
}
function contact(room,h,p,fx) {
  if(h.befriended||h.fleeRepeller||h.dead||h.carrying||h.toDen||h.stunned||h.nap||h.climb||h.leap||
     h.chew||h.retreat>0||h.windup>.3||!(h.alert>0||h.pounce>0)||room.fauna.age<2)return;
  const x=h.x+cos(h.angle)*h.dir*7,y=h.y-8+sin(h.angle)*h.dir*7;
  if(hypot(x-p.x,y-(p.y-11))>=16||!sense(room,h,p)||!clearSight(room,h.x,h.y-8,p.x,p.y-11))return;
  h.dir=p.x<h.x?-1:1; h.retreat=1.8; h.windup=h.pounce=h.alert=h.vx=0; h.lock=2.6;
  h.tongue=null;h.veil=0;
  fx('bite',h.x,h.y-9,'Shellback',h);
}
// A leap is committed to a specific point. The player can dodge after takeoff.
function chaseLeap(f,h,px,py,blast=false) {
  const lane=h.lane,side=px>h.x?1:-1;
  if(h.lock>0||(!blast&&abs(h.x-(side>0?lane.r:lane.l))>13))return false;
  const to=f.lanes.find(v=>(blast||v!==lane)&&abs(v.y-py)<38&&abs(v.y-h.y)<(blast?142:90)&&
    px>v.l-16&&px<v.r+16&&abs(clamp(px,v.l+8,v.r-8)-h.x)<(blast?274:156));
  if(!to)return false;
  const height=blast?71:46;
  for(let i=1;i<14;i++){
    const u=i/14;
    if(occupied(f,lerp(h.x,clamp(px,to.l+10,to.r-10),u),lerp(h.y,to.y,u)-sin(u*PI)*height-9))return false;
  }
  h.leap={x:h.x,y:h.y,tx:clamp(px,to.l+10,to.r-10),to,clock:0,height,blast};
  h.dir=side; h.windup=h.pounce=0; h.lock=blast?3.8:2.2;
  return true;
}
function lash(h,room,p,dt){
  const s=h.tongue;
  if(!s)return;
  s.age+=dt;
  if(h.stunned||h.befriended||h.toDen||h.fleeRepeller||p.hidden||p.concealed||s.age>.98||
     !clearSight(room,h.x,h.y-8,s.x,s.y)){h.tongue=null;return}
  const reach=clamp((s.age-.23)/.14,0,1);
  if(!s.stuck){
    s.x=lerp(h.x,h.tongue.tx,reach);s.y=lerp(h.y-8,h.tongue.ty,reach);
    if(reach>0&&p.invuln<=0&&hypot(s.x-p.x,s.y-p.y+12)<16)s.stuck=true;
    if(!s.stuck&&s.age>.47)h.tongue=null;
  }else{
    s.x=p.x;s.y=p.y-12;
    if(p.onPole||p.perched||p.vy< -365||p.invuln>0||hypot(h.x-p.x,h.y-p.y)>184){h.tongue=null;return}
    if(!p.tunnel){
      p.vx=clamp(p.vx+(h.x-p.x)*dt*56,-235,235);
      p.vy=clamp(p.vy+(h.y-p.y)*dt*31,-295,400);
    }
    h.alert=1;h.goal=p.x;h.pounce=.16;
  }
}
// Pick an uninterrupted flooded lane. Vertical movement must stay inside
// that lane's open water so fish behind a bulkhead cannot attract a hunter.
function pool(f,h){
  let best=null,score=0;
  for(let y=f.water+20;y<527;y+=24){
    let start=100;
    for(let x=start;x<=868;x+=8){
      if(x<860&&!occupied(f,x,y-8)&&!occupied(f,x,y-14)&&!occupied(f,x,y-1))continue;
      const value=(x-start)-abs((x+start)*.5-h.x)*.15-(y-f.water)*.3;
      if(x-start>=70&&value>score){score=value;best={l:start+6,r:x-10,y}}
      start=x+8;
    }
  }
  if(best){
    h.lane=best;h.x=clamp(h.x,best.l,best.r);h.y=best.y;h.swimming=true;
    for(const [i,n] of h.spine.entries()){n.x=h.x-h.dir*4*(i+1);n.y=h.y-8}
  }
  h.poolChecked=true;
}
function swim(h,room,p,dt,fx){
  const f=room.fauna,a=h.lane;
  const fish=f.fish.find(b=>!b.spent&&b.x>a.l&&b.x<a.r&&abs(b.y-a.y)<62&&
    abs(b.x-h.x)<165&&clearSight(room,h.x,h.y-8,b.x,b.y));
  let tx=h.dir>0?a.r:a.l,ty=a.y+9*sin(f.age*2+h.phase*.1);
  if(h.befriended){tx=p.x-p.facing*54;ty=p.y}
  else if(h.alert){tx=h.goal;ty=h.goalY??a.y}
  else if(fish&&h.hunger>.21){tx=fish.x;ty=fish.y+8}
  if(h.fleeRepeller||h.retreat){tx=h.x<p.x?a.l:a.r;ty=a.y}
  if(h.toDen){tx=h.toDen.x;ty=h.toDen.y}
  ty=clamp(ty,max(f.water+8,a.y-64),min(a.y+64,529));
  const power=h.stunned||h.chew?0:h.nap?.16:h.alert||h.toDen?1:.63;
  h.vx=lerp(h.vx,clamp((tx-h.x)*4,-171,171)*power,1-exp(-6*dt));
  if(abs(h.vx)>1)h.dir=Math.sign(h.vx);
  const x=clamp(h.x+h.vx*dt,a.l,a.r),y=h.y+clamp(ty-h.y,-18,18)*min(1,dt*5)*power;
  if(abs(x-tx)<4||x===a.l||x===a.r)h.dir=h.x<(a.r+a.l)/2?1:-1;
  if(occupied(f,x,y-8)||occupied(f,x,y-2)||occupied(f,x,y-14)){
    h.y+=(a.y-h.y)*min(1,dt*6);
  }else {h.x=x;h.y=y}
  h.phase+=(2+abs(h.vx)*.063)*dt;
  if(fish&&power>=.6&&h.hunger>.15&&hypot(fish.x-h.x,fish.y-h.y+8)<15){
    fish.spent=true;feed(h);fx('splash',h.x,h.y);
  }
}
function contest(f,p,fx){
  for(let i=0;i<f.hunters.length;i++){
    const a=f.hunters[i];
    if(a.dead||a.stunned||a.rival||a.toDen||a.fleeRepeller)continue;
    for(let j=i+1;j<f.hunters.length;j++){
      const b=f.hunters[j];
      if(b.dead||b.stunned||b.rival||b.toDen||b.fleeRepeller||a.befriended&&b.befriended||
         a.kind===3&&b.kind===3&&!a.befriended&&!b.befriended)continue;
      const rivalry=a.chew||b.chew||a.carrying||b.carrying||a.alert&&b.alert||
        a.befriended&&(b.alert||b.pounce)||b.befriended&&(a.alert||a.pounce);
      if(!rivalry||hypot(a.x-b.x,a.y-b.y)>38)continue;
      if(!clearSight({platforms:f.walls},a.x,a.y-8,b.x,b.y-8))continue;
      const strength=h=>h.traits.aggression*.6+h.traits.courage*.4+(h.kind===1?.33:0)
         +(h.befriended?.38:0)-(h.carrying?.45:0)-(h.wounds||0)*.25+rand(f)*.17;
      const [winner,loser]=strength(a)>=strength(b)?[a,b]:[b,a];
      winner.rival=loser.rival=4.2;
      winner.clash=loser.clash=.39;
      if(loser.chew){feed(winner);loser.chew=0}
      daze(loser,winner.x);loser.stunned=1.8;loser.retreat=2.1;
      winner.dir=loser.x>=winner.x?1:-1;winner.nap=.58;winner.pounce=winner.windup=0;
      if(!p.hidden)fx('hit',loser.x,loser.y-7);
      break;
    }
  }
}
function escort(h,f,p){
  const foe=f.hunters.find(b=>b!==h&&!b.dead&&!b.stunned&&!b.befriended&&
      (b.alert||b.carrying||b.pounce||b.tongue)&&hypot(b.x-p.x,b.y-p.y)<235);
  const dest=foe||p;
  const x=dest.x-(foe?0:(p.facing||1)*54);
  if(abs(h.x-x)<10)return 0;
  h.dir=x>h.x?1:-1;
  chaseLeap(f,h,x,dest.y,h.kind===5);
  return h.dir*(foe?162:clamp(abs(x-h.x)*2,20,123));
}
function moveShellback(room,h,p,dt,fx) {
  const f=room.fauna,t=f.age,g=f.danger,a=h.lane;
  if(h.kind===6&&!h.poolChecked&&f.water<518)pool(f,h);
  const dx=p.x-h.x,dy=p.y-h.y;
  const k=h.traits;
  const speed=varieties[h.kind][4]*max(.43,1-(h.wounds||0)*.17);
  h.hunger=min(1,h.hunger+.008*dt);
  for(const key of ['signal','lock','stunned','fleeRepeller','rival','clash','call','nap','chew','retreat','alert']){
    if(h[key])h[key]=max(0,h[key]-dt);
  }
  if(h.carrying){h.veil=0;h.climb=null;h.angle=0;spine(h,dt,t);return}
  if(p.concealed||h.toDen||h.befriended||h.fleeRepeller||h.stunned){
    h.alert=h.pounce=h.windup=0;h.raid=null;h.tongue=null;
  }
  const fleeing=h.toDen||h.fleeRepeller||h.retreat;
  const active=!h.befriended&&!fleeing&&!h.chew&&!h.stunned&&!h.leap;
  const cue=active?alert(room,h,p,fx):'';
  const sight=cue&&cue!=='sound'&&cue!=='vibration';
  const ambush=active&&h.kind===4&&!h.windup&&!h.pounce&&!h.lock&&(!sight||abs(dx)>109);
  h.veil=clamp(h.veil+dt*(ambush?1.7:-6),0,1);
  if(cue&&h.nap&&(cue==='contact'||cue==='vibration'||cue==='sound'||k.vigilance>.54))h.nap=0;
  if(h.leap){
    const j=h.leap,u=min(1,j.clock+=dt*(j.blast?2.12:j.drop?2.65:1.72));
    h.x=lerp(j.x,j.tx,u);h.y=lerp(j.y,j.to.y,j.drop?u*u:u)-sin(u*PI)*j.height;
    if(j.drop)h.angle*=exp(-13*dt);
    h.phase+=dt*9;
    if(u>=1){
      h.lane=j.to;h.leap=null;h.vx=h.angle=0;
      if(j.blast||j.drop){
        h.dir=dx<0?-1:1;h.pounce=.12;h.alert=.24;
      }else h.nap=.22;
    }
  }else if(h.stunned){
    h.vx=0;
  }else if(h.climb){
    if(!sight||!descend(room,h,p))climb(h,dt);
  }else if(h.swimming){
    swim(h,room,p,dt,fx);
  }else{
    let desired=0;
    if(h.toDen||h.fleeRepeller){
      const x=h.toDen?h.toDen.x:h.x<p.x?a.l:a.r;
      if(abs(h.x-x)>1)h.dir=x>h.x?1:-1;
      desired=clamp((x-h.x)*15,-130,130);
    }else if(h.chew)desired=0;
    else if(h.retreat>0)desired=h.dir*64;
    else if(h.befriended)desired=p.hidden?0:escort(h,f,p);
    else if(h.tongue)lash(h,room,p,dt);
    else if(h.pounce>0){
      h.pounce=max(0,h.pounce-dt);desired=h.dir*(170+g*31)*speed;
      if(!h.pounce){h.nap=.66;h.lock=1.65;h.alert=0;h.vx*=.3}
    }else if(h.windup>0){
      h.windup=max(0,h.windup-dt);
      if(!h.windup){
        if(h.raid&&chaseLeap(f,h,h.raid.x,h.raid.y,true)){
          fx('hit',h.x,h.y);h.alert=.68;
        }else if(!h.raid){h.pounce=.36;h.vx=h.dir*139}
        else h.lock=.72;
        h.raid=null;
      }
    }else if(!h.nap){
      if(ambush){
        if(abs(dx)>5)h.dir=dx>0?1:-1;
        h.patience-=dt;
        if(h.patience<=0){h.lock=2.1;h.patience=4+5*k.patience}
      }else if(h.alert>0){
        if(abs(h.goal-h.x)>5)h.dir=h.goal>h.x?1:-1;
        desired=h.dir*(36+12*g+k.aggression*24)*speed;
        if(!sight&&abs(h.goal-h.x)<6)desired=0;
        if(h.wounds&&k.courage<.35&&!h.lock){
          h.dir=dx<0?1:-1;h.retreat=1.2;h.lock=3.2;
        }else if(sight&&h.kind===0&&!h.lock&&abs(dx)<146&&abs(dy)<75&&hypot(dx,dy)>62){
          h.tongue={tx:p.x,ty:p.y-12,x:h.x,y:h.y-8,age:0};h.lock=3.8;desired=0;
        }else if(sight&&h.kind===5&&!h.lock&&abs(dx)>68&&abs(dx)<248&&abs(dy)<112){
          h.raid={x:p.x,y:p.y};h.windup=.55;desired=0;
        }else if(sight&&abs(dx)<67+g*6&&abs(dy)<32&&!h.lock){
          h.windup=h.kind===4?.32:.66-g*.064-k.aggression*.12;desired=0;
        }else if(sight&&g>=2)chaseLeap(f,h,p.x,p.y);
      }else{
        h.patience-=dt;
        if(h.patience<=0){h.nap=.5+rand(f)*1.8;h.patience=1.4+k.patience*4}
        const rival=f.hunters.find(b=>b!==h&&!b.dead&&!b.stunned&&(b.carrying||b.chew)&&
          abs(b.y-h.y)<26&&abs(b.x-h.x)<145&&h.hunger>.28&&!(h.kind===3&&b.kind===3));
        const bat=h.hunger>.17&&f.bats.find(b=>!b.hide&&b.x>a.l&&b.x<a.r&&abs(b.y-h.y)<32&&abs(b.x-h.x)<118);
        if(rival||bat){
          const prey=rival||bat;
          h.dir=prey.x>h.x?1:-1;desired=h.dir*(rival?93:47);
          if(!rival&&abs(prey.x-h.x)<52&&!h.lock)h.windup=.26;
        }else desired=h.dir*(20+k.curiosity*12)*speed;
      }
    }
    h.vx=lerp(h.vx,desired,1-exp(-(h.windup?19:10)*dt));
    h.x+=h.vx*dt;h.phase+=abs(h.vx)*dt*.203;
    if(h.x<=a.l||h.x>=a.r){
      h.x=clamp(h.x,a.l,a.r);h.vx=0;
      const side=h.x===a.l?-1:1;
      if(h.kind===2&&!h.lock&&!fleeing&&!h.leap&&h.dir===side){
        const path=route(f,a,side);
        if(path)h.climb={path,i:1,step:1};
      }
      if(!h.climb&&!fleeing&&h.alert<=0&&h.windup<=0)h.dir=-side;
    }
  }
  contact(room,h,p,fx);
  spine(h,dt,t);
}
function rise(v) {
  v.mode='rise'; v.sx=v.x; v.sy=v.y; v.clock=0;
}
function overhead(room,x,y) {
  return room.platforms.some(a=>a.x-4<x && a.x+a.w+4>x && a.y<y-16);
}
function moveSkyhammer(room,v,p,dt,fx) {
  const f=room.fauna;
  v.phase+=dt*(v.mode==='rise'?8:4.4);
  if(v.mode==='circle') {
    v.x+=dt*70*v.dir; v.y=86+sin(f.age*.82)*16;
    if(v.x<108 || v.x>852) v.dir=v.x<480?1:-1;
    v.clock-=dt;
    if(v.clock<=0) {
      const b=f.bats.find(a=>!a.hide && a.y>144 && !overhead(room,a.x,a.y));
      const l=f.hunters.find(h=>!h.dead && !h.stunned && !h.leap && !overhead(room,h.x,h.y));
      const prey=l && (!b || rand(f)<.58) ? l : b;
      const target=visible(room,p) && p.y>125 && !overhead(room,p.x,p.y)
        && (rand(f)<.72 || !prey) ? p : prey;
      if(!target) {v.clock=2;return;}
      v.mode='aim'; v.sx=v.x; v.sy=v.y; v.clock=0;
      v.tx=target===l ? clamp(l.x+l.vx*1.7,l.lane.l,l.lane.r) : clamp(target.x+target.vx*.28,110,850);
      v.ty=target.y-(target===p?12:target===l?8:0);
      if(overhead(room,v.tx,v.ty)) v.tx=target.x;
      if(target===p) fx('warn',v.x,v.y,'Skyhammer');
    }
  } else if(v.mode==='aim') {
    const u=min(1,(v.clock+=dt)/1.7);
    v.x=lerp(v.sx,v.tx,sCurve(u)); v.y=lerp(v.sy,74,u)+sin(v.phase)*4;
    if(u>=1) {v.mode='dive'; v.clock=0;v.sy=v.y;}
  } else if(v.mode==='dive') {
    const u=min(1,(v.clock+=dt)/.84);
    v.y=lerp(v.sy,v.ty,sCurve(u));
    const b=f.bats.find(a=>!a.hide && dist2(a.x,a.y,v.x,v.y)<17**2);
    const l=f.hunters.find(h=>!h.dead && !h.stunned && dist2(h.x-h.dir*9,h.y-8,v.x,v.y)<24**2);
    if(b) {b.hide=18;rise(v);}
    else if(l) {daze(l,v.x);rise(v);}
    else if(visible(room,p) && dist2(v.x,v.y,p.x,p.y-11)<19**2) {
      rise(v); fx('bite',v.x,v.y,'Skyhammer');
    } else if(u>=1) rise(v);
  } else {
    const u=min(1,(v.clock+=dt)/1.56);
    v.y=lerp(v.sy,86+sin(f.age*.82)*16,sCurve(u)); v.stun=max(0,(v.stun||0)-dt);
    if(u===1) {v.mode='circle'; v.clock=8+rand(f)*7; v.dir=v.x>480?-1:1;}
  }
}
export function updateFauna(room,p,dt,fx=()=>{}) {
  const f=room.fauna;
  if (!f) return;
  f.age+=dt;
  updateBats(f,p,dt,fx);
  for(const h of f.hunters) if(!h.dead) moveShellback(room,h,p,dt,fx);
  if(f.hunters.length>1)contest(f,p,fx);
  if(f.sky) moveSkyhammer(room,f.sky,p,dt,fx);
}

// Bone and wing silhouettes are snapped to the same logical pixel grid as the terrain.
const ink='#130d21', dark='#24172e', sheen='#45304e';
function path(c,pts) {
  c.beginPath(); c.moveTo(round(pts[0]),round(pts[1]));
  for(let i=2;i<pts.length;i+=2) c.lineTo(round(pts[i]),round(pts[i+1]));
}
function shape(c,col,...pts) { path(c,pts); c.closePath(); c.fillStyle=col; c.fill(); }
function thread(c,col,w,...pts) { path(c,pts); c.strokeStyle=col; c.lineWidth=w; c.stroke(); }
function dot(c,col,x,y,w=1,h=w) { c.fillStyle=col; c.fillRect(round(x),round(y),w,h); }
function drawBat(c,b,t) {
  const x=round(b.x),y=round(b.y);
  const flap=sin(t*23+b.phase*4), tip=7*flap, wing=9-2*abs(flap);
  for(const s of [-1,1]) {
    shape(c,ink,x,y+1,x+s*3,y-2+tip*.45,x+s*wing,y-3+tip,
      x+s*6,y+1+tip*.73,x+s*4,y+tip*.4,x+s*3,y+2+tip*.23);
  }
  dot(c,ink,x-1,y-2,3,5); dot(c,'#c1fff0',x+(b.vx>0?1:-1),y-1,1,2);
  dot(c,dark,x,y+3);
}
function leg(c,h,i,sign,near,col,shine) {
  const hip=h.spine[i],dir=h.dir,toe=h.feet[(near?2:0)+(i===7?1:0)];
  if(!toe)return;
  // Two fixed limb lengths intersect around the planted foot. Front and hind
  // knees flex in opposite directions and the feet grip inverted surfaces.
  const dx=toe.x-hip.x,dy=toe.y-hip.y,d=max(.1,hypot(dx,dy));
  const bend=sign*dir*Math.sqrt(max(.01,7.5**2-(d*.5)**2));
  const kx=hip.x+dx*.5+dy*bend/d,ky=hip.y+dy*.5-dx*bend/d;
  const x=toe.x,y=toe.y;
  thread(c,near?dark:ink,3,hip.x,hip.y,kx,ky,x,y);
  thread(c,near?col:ink,2,x,y,x+cos(h.angle)*3*dir,y+sin(h.angle)*3*dir);
  if(near){
    dot(c,shine,kx-1,ky-1,2,1);
    dot(c,col,x+cos(h.angle)*4*dir,y+sin(h.angle)*4*dir);
  }
}
function tells(c,h,t,col,shine){
  const x=h.x,y=h.y-8,s=h.tongue,j=h.leap;
  if(s){
    if(s.age<.23){
      for(let i=1;i<=5;i++)dot(c,shine,lerp(x,s.tx,i/6),lerp(y,s.ty,i/6),2);
    }else{
      thread(c,'#66244e',3,x,y,(x+s.x)*.5,(y+s.y)*.5+(s.stuck?1:6),s.x,s.y);
      thread(c,'#faa6cb',1,x,y,(x+s.x)*.5,(y+s.y)*.5+(s.stuck?1:6),s.x,s.y);
      dot(c,'#ffd4c9',s.x-2,s.y-1,5,4);
    }
  }
  if(h.raid||j?.blast){
    const u=j?j.clock:1-h.windup/.55;
    const radius=j?8+32*u:4+u*9;
    for(let i=0;i<10;i++){
      const a=i*2.4+t*3;
      dot(c,i%2?shine:col,(j?.x??x)+radius*cos(a),(j?.y??y)-radius*abs(sin(a)),2,2);
    }
  }
  if(h.call>0||h.clash>0){
    const size=h.clash?5+(1-h.clash/.39)*14:6+(1-h.call/.35)*8;
    for(let i=-1;i<2;i++){
      const a=i*.58-1.57;
      thread(c,h.clash?'#fffacf':shine,1.5,x+size*cos(a),y+size*sin(a)-7,x+(size+4)*cos(a),y+(size+4)*sin(a)-7);
    }
  }
  if(h.befriended){
    const v=y-17+2*sin(t*3);
    thread(c,'#b1fff1',1.5,x-4,v,x,v+3,x+4,v);
  }
}
function drawShellback(c,h,t) {
  const [col,shade,shine,spikes]=varieties[h.kind], points=h.spine;
  c.save();
  tells(c,h,t,col,shine);
  c.globalAlpha*=1-(h.veil||0)*.78;
  const breath=sin(t*3.7+h.phase*.21)*.68;
  const jaw=h.stunned?1:h.carrying||h.tongue?5:h.pounce?8:h.windup?6+sin(h.windup*34):h.chew?3+sin(t*21)*2:h.alert?2:0;
  const eyeY=h.y-(h.stunned?5:h.windup?13:h.nap>0?7:10)+breath;
  leg(c,h,1,-1,false,col,shine); leg(c,h,7,1,false,col,shine);
  // Tapered dorsal ridges and a flexible body wrapping the simulated spine.
  const top=[],bottom=[];
  for(let i=0;i<points.length;i++){
    const a=points[i], r=i<6?5.2+sin(i*.66)*.95:Math.max(.5,(17-i)*.44);
    const b=points[i-1]||{x:h.x,y:eyeY};
    const len=max(.01,hypot(a.x-b.x,a.y-b.y));
    const nx=(a.y-b.y)*h.dir/len,ny=(b.x-a.x)*h.dir/len;
    top.push(a.x-nx*r,a.y-ny*r); bottom.unshift(a.x+nx*r*.8,a.y+ny*r*.8);
    if(i<spikes){
      const spread=(spikes-i)*.75+1.8;
      const height=r+spread*(h.stunned?.28:h.alert?1.4:.94);
      const endX=a.x-ny*h.dir*spread*(1+.22*sin(t*5-i))-nx*height;
      const endY=a.y-ny*height+nx*h.dir*spread;
      shape(c,shade,a.x-nx*r+2*ny,a.y-ny*r+2*nx,endX,endY,a.x-nx*r-2*ny,a.y-ny*r-2*nx);
      thread(c,col,1,a.x-nx*r,a.y-ny*r,endX,endY);
    }
  }
  shape(c,ink,h.x,eyeY-4,...top,...bottom,h.x+3*h.dir,eyeY+5);
  thread(c,sheen,1,...top.slice(0,28));
  for(let i=0;i<points.length;i++) {
    const a=points[i];
    if(i%2===1 || i>12) dot(c,i%3?shade:col,a.x,a.y-1,i<6?2:1,i<9?2:1);
    if(i<7) dot(c,i%3?col:shine,a.x,a.y-4,2,1);
    if(i===16) dot(c,col,a.x,a.y,2,1);
  }
  leg(c,h,1,-1,true,col,shine); leg(c,h,7,1,true,col,shine);
  for(let i=0;i<(h.wounds||0);i++){
    const a=points[2+i*3];
    if(a)thread(c,'#ea685e',2,a.x-1,a.y+2,a.x+2,a.y-3);
  }
  c.save(); c.translate(round(h.x),round(eyeY)); c.rotate(h.angle); c.scale(h.dir,1);
  if(h.windup) c.rotate(-.16);
  if(jaw>1){
    shape(c,ink,-3,0,12,-1,10,3+jaw,-3,3);
    thread(c,'#ef676e',1,-3,1,7,jaw*.58+1);
    for(let i=1;i<=10;i+=3) {
      shape(c,'#fff9cc',i,-.5,i+2,-.5,i+.36,2);
      if(jaw>4) dot(c,'#fff9cc',i,i*jaw*.066+1,1,2);
    }
  }
  shape(c,shade,-7,1,0,1,12,1+jaw,9,4+jaw,3,5+jaw*.41,-5,5);
  thread(c,col,2,-3,4,5,4+jaw*.76,10,3+jaw);
  shape(c,ink,-10,-2,-6,-7,2,-7,9,-4,14,-2,13,1,-5,2);
  shape(c,col,-9,-3,-6,-6,1,-6,8,-4,13,-2,12,0,-2,0,-6,3);
  shape(c,shade,-8,-2,-5,-4,0,-3,-2,1,-6,3);
  thread(c,shine,1,-6,-6,-1,-6,5,-4);
  dot(c,ink,10,-2,2,1);
  dot(c,ink,-3,-4,5,3);
  if(!h.stunned && t%4.2>.1) dot(c,h.alert?'#fff4ba':shine,-1,-4,2,2);
  if(!jaw && !h.stunned && (t+h.kind)%3.7<.34)
    thread(c,col,1,11,1,19,2+sin(t*40),22,1+sin(t*42));
  if(h.stunned) {
    for(let i=0;i<4;i++) {
      const u=t*4+i*PI*.5;
      dot(c,shine,7*cos(u),-10+2*sin(u),2,1);
    }
  }
  c.restore();c.restore();
  if(h.veil>.5)dot(c,'#ffeeba',h.x,eyeY-3,2,1);
}
// The upper coverts overlap the flight feathers. Both pivots are driven by
// the bird's wingbeat, with the distal joint trailing the shoulder.
function flightWing(c,v,d,wing,fold) {
  const phase=v.phase+d*.07, beat=sin(phase)
  const arm=lerp(-.38+.46*beat,-1.21,fold)
  const wrist=lerp(-.07+.58*sin(phase-.72),-1.22,fold)
  c.save(); c.scale(d,1); c.translate(7,-19)
  c.save(); c.translate(27*cos(arm),27*sin(arm)); c.rotate(wrist)
  c.drawImage(wing,-7,-10,88,34)
  c.restore()
  c.rotate(arm)
  c.drawImage(wing,-3,-10,54,27)
  c.restore()
}
function raptorHead(c,v,body,alert) {
  c.drawImage(body,-24,-38,48,52)
  if(v.spentRepeller){
    // The porcelain face is a removable item. The exposed beak has a
    // single light, unlike the two tracking eyes of the repeller.
    // Continue the mantle feathers over the sockets of the lost repeller.
    for(const d of [-1,1]){
      c.save(); c.scale(d,1)
      c.beginPath(); c.moveTo(-1,-27)
      c.quadraticCurveTo(7,-23,13,-25)
      c.bezierCurveTo(10,-13,4,-4,1,6)
      c.lineTo(-1,6); c.closePath(); c.clip()
      const w=body.width,h=body.height
      c.drawImage(body,.7*w,.36*h,.18*w,.36*h,-2,-27,16,34)
      c.restore()
    }
    const beak=c.createLinearGradient(-7,-15,7,-14)
    beak.addColorStop(0,'#281827'); beak.addColorStop(.38,'#b55553')
    beak.addColorStop(.54,'#742e3a'); beak.addColorStop(1,'#170f1f')
    c.fillStyle=beak
    c.beginPath(); c.moveTo(0,-21)
    c.bezierCurveTo(-12,-18,-5,-3,1,4)
    c.bezierCurveTo(-1,-3,13,-17,0,-21); c.fill()
    const eye=c.createRadialGradient(0,-15,0,0,-15,6)
    eye.addColorStop(0,'#ffffea'); eye.addColorStop(.25,'#fff1aa')
    eye.addColorStop(.38,alert?'#ff3212':'#ff9464')
    eye.addColorStop(.64,'#2d111a'); eye.addColorStop(1,'#2d111a00')
    c.fillStyle=eye; c.fillRect(-6,-21,12,12)
    return
  }
  if(alert) for(const d of [-1,1]){
    const x=6.4*d,y=-18.4,r=8+sin(v.phase*2)*1.6
    const glow=c.createRadialGradient(x,y,0,x,y,r)
    glow.addColorStop(0,'#fff2bf'); glow.addColorStop(.18,'#ff4726')
    glow.addColorStop(.45,'#ff2106ac'); glow.addColorStop(1,'#ff180000')
    c.fillStyle=glow; c.fillRect(x-r,y-r,2*r,2*r)
  }
}
function drawSkyhammer(c,v) {
  const diving=v.mode==='dive', poised=v.mode==='aim', s=sin(v.phase);
  c.save(); c.translate(round(v.x),round(v.y));
  if(v.stun>0) c.rotate(s*v.stun*.32);
  const wing=giantPart('pinion'),body=giantPart('raptor')
  if(wing&&body){
    const fold=diving?1:poised?sCurve(clamp((v.clock-1.40)/.30,0,1)):
      v.mode==='rise'&&!v.stun?1-sCurve(min(1,v.clock/.24)):0
    c.imageSmoothingEnabled=true
    c.imageSmoothingQuality='high'
    for(const d of [-1,1])flightWing(c,v,d,wing,fold)
    raptorHead(c,v,body,poised||diving)
    c.restore()
    return
  }
  for(const d of [-1,1]) {
    c.save(); c.scale(d,1);
    const ex=diving?16:39+5*s, ey=diving?-46:-36+s*15;
    const tx=diving?47:91-abs(s)*8, ty=diving?-97:ey+7+sin(v.phase-.7)*27;
    // Each articulated wing carries a fan of individually flexing primaries.
    for(let k=0;k<9;k++) {
      const u=k/8, wx=lerp(ex,tx,u), wy=lerp(ey,ty,u);
      const reach=17+12*u+sin(k*2.3)*4;
      const endX=wx+reach*(diving?.5:u-.14);
      const endY=wy+reach*(diving?-.32:1.1-.8*u+sin(v.phase-.2*k)*.24);
      shape(c,k%2?dark:ink,wx-6,wy-3,wx+5,wy-2,endX,endY,endX-4,endY-5);
      if(k%3===0) thread(c,sheen,1,wx,wy,endX,endY);
    }
    shape(c,ink,0,-19,ex-3,ey-6,tx,ty-3,tx,ty+4,ex+4,ey+6,5,-9);
    thread(c,sheen,2,3,-20,ex-2,ey-5,tx-5,ty-3);
    thread(c,'#a76a5f',1,13,-18,ex,ey-1,ex+11,lerp(ey,ty,.25));
    for(let k=0;k<4;k++){
      const x=7+k*4;
      thread(c,k%2?ink:dark,2,x,-19,x+3,-5,x+5*sin(v.phase*.6+k),2+sin(v.phase+k)*6);
    }
    c.restore();
  }
  shape(c,ink,-18,-18,-12,-31,0,-38,13,-32,18,-18,11,-6,3,0,-6,-4,-15,-7);
  shape(c,sheen,-12,-24,-3,-33,7,-32,13,-24,2,-27,-5,-23);
  for(const d of [-1,1]) {
    thread(c,ink,3,6*d,-15,12*d,-5,10*d,6,7*d,9);
    dot(c,'#c7aa7a',12*d,-17,2,5);
  }
  if(v.spentRepeller){
    shape(c,ink,-10,-12,0,-17,10,-12,5,1,2,8,-6,0);
    shape(c,'#983e46',-7,-11,0,-14,6,-9,0,0);
    thread(c,'#ff866a',2,-6,-8,0,-5,6,-8);
    dot(c,'#fff0c8',-1,-8,3,3);
    c.restore();return;
  }
  shape(c,'#b7846d',-10,-13,-5,-16,3,-16,10,-11,7,2,2,10,-3,7,-7,2);
  shape(c,'#f2e0ba',-9,-12,0,-15,9,-12,6,-2,1,9,-5,1);
  shape(c,'#ac7b62',1,-14,8,-10,5,-1,1,8);
  for(const d of [-1,1]){
    dot(c,ink,4*d-2,-9,4,6);dot(c,poised||diving?'#ff4625':'#ffb138',4*d-1,-8,2,3);
  }
  dot(c,ink,-1,0,2,4);
  c.restore();
}
export function drawFauna(c,room,t) {
  const f=room.fauna;
  if (!f) return;
  t=t??f.age;
  c.save();
  c.lineJoin='round'; c.lineCap='round';
  for(const a of f.fish) {
    if(a.spent)continue;
    const x=a.x,y=a.y+sin(2*t+a.phase)*3,d=Math.sign(a.vx);
    if(room.platforms.some(q=>x>q.x && x<q.x+q.w && y>=q.y && y<=q.y+q.h)) continue;
    shape(c,'#131125ad',x+6*d,y,x,y-2,x-8*d,y+sin(9*t)*2,x,y+2);
    dot(c,'#92eff3',x+3*d,y-1);
  }
  for(const m of f.midges) if(!m.hide&&!occupied(f,m.x,m.y)) {
    const blink=sin(t*3+m.phase);
    dot(c,'#42394ac0',m.x,m.y,2,1);
    dot(c,blink>.3?'#feffd9':'#83f7cd',m.x+1,m.y-1,1,2);
    if(blink>.85) dot(c,'#aaffceaf',m.x+2,m.y-3);
  }
  if(f.sky) drawSkyhammer(c,f.sky);
  for(const b of f.bats) if(!b.hide&&!occupied(f,b.x,b.y)) drawBat(c,b,t);
  for(const h of f.hunters) if(!h.dead) drawShellback(c,h,t);
  c.restore();
}
