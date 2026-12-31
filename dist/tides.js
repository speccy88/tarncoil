import {remember} from './combat.js'
import {remove,toss} from './hands.js'
import {giantPart} from './giants.js'
// Wet districts. Locations are tied to the individual pool geometry (feet coordinates).
const {sin,cos,hypot,min,max,PI,abs}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const sign=x=>x<0?-1:1
const fresh=(x,y)=>({x,y,vx:0,vy:0,rest:0})
// Gas bells under intact ceilings trap breathable air. In open channels a stream
// of bubbles marks a fissure beneath the silt.
const bells={
  4:{0:[[386,390]],1:[[512,413]],2:[[313,367],[726,358]],3:[[664,393]],4:[[235,398]],
     5:[[254,353],[530,364],[751,388]],7:[[520,395]],8:[[336,395],[528,418],[742,333]],
     10:[[425,447]],12:[[324,361],[622,397]],14:[[498,388]]},
  6:{0:[[692,418]],2:[[422,337],[590,388]],3:[[364,358],[612,376]],
     5:[[541,442]],7:[[223,307],[729,362]],8:[[566,466]],9:[[403,399]],
     10:[[535,435]],12:[[606,370],[144,417]],14:[[485,351]]}
}
const swarms={
  4:{0:[535,390],2:[605,347],4:[443,446],5:[447,355],7:[654,408],
     8:[651,366],10:[762,467],12:[474,387]},
  6:{0:[312,334],5:[723,366],8:[294,420],13:[352,441]}
}
const rakes={0:[[251,391],[706,379]],2:[[449,503],[531,503]],3:[[224,490],[437,490],[764,490]],
  4:[[365,475],[696,475]],7:[[234,482],[523,482]],8:[[350,490],[608,490]],9:[[403,466],[665,466]],
  10:[[421,490],[695,490]],11:[[236,488],[763,488]],12:[[210,480],[473,480],[689,480]],13:[[394,485],[673,485]]}
const reeds={0:[586,490],1:[704,480],3:[272,493],4:[655,485],5:[353,485],8:[263,399],
  9:[560,366],12:[679,489],13:[560,486]}
const bellsquid={1:[617,349],3:[567,315],5:[195,387],6:[679,376],7:[349,276],8:[575,266],
  9:[396,401],10:[481,362],12:[449,379],13:[622,352]}
// Open hunting lanes, bounds account for the width of each mouth. The long
// tail vanishes behind the edge of the passage as the animal turns.
const maws={2:[416,860,425],3:[104,447,431],7:[63,690,347],12:[415,730,410]}
// Shallow open-water lures that can give a swimmer a lift.
const ferries={0:[228,313],1:[171,424],2:[265,295],3:[208,331],4:[510,361],5:[718,291],
  6:[533,402],7:[471,278],8:[230,382],9:[273,333],10:[417,424],11:[509,464],
  12:[324,217],13:[367,401],14:[468,266],15:[171,440]}
const skimmers={0:[663,302],2:[200,257],4:[344,367],6:[662,405],9:[282,331],13:[797,404]}

function arm(x,y,n,length,phase=0) {
  return {x,y,n,length,phase,rest:0,hold:0,nodes:Array.from({length:n+1},(_,i)=>({x,y:y-i*length/n}))}
}
function creatures(g,r) {
  const shore=r.region===6, dump=r.region===5, i=r.index
  const s={peaceful:!!g.opts.peaceful,air:bells[r.region]?.[i]||[],t:0,mites:[],arms:[],alarm:0,safe:1.35,shaken:0}
  if(shore&&ferries[i])s.fin={...fresh(...ferries[i]),home:fresh(...ferries[i]),dir:1}
  if(r.hidden||s.peaceful)return s
  if(swarms[r.region]?.[i]){
    const [x,y]=swarms[r.region][i]
    s.school={x,y}
    for(let j=0;j<(g.opts.gentle?4:7);j++)s.mites.push({...fresh(x+cos(j*2)*13,y+sin(j*2)*11),angle:j*2.4})
  }
  if(dump){
    for(const [x,y] of rakes[i]||[])s.arms.push(arm(x,y-2,12,166,x*.03))
    if(bellsquid[i]){
      const [x,y]=bellsquid[i]
      s.bell={...fresh(x,y),home:{x,y},arms:[0,1,2,3,4].map(j=>arm(x,y,9,106+j%3*13,j*1.257))}
    }
  }
  if(shore){
    if(reeds[i])s.reed=arm(reeds[i][0],reeds[i][1]-1,14,clamp(reeds[i][1]-r.water+32,95,227))
    if(skimmers[i])s.skip={...fresh(...skimmers[i]),home:fresh(...skimmers[i]),state:'hunt',dir:1}
    if(maws[i]){
      const [left,right,y]=maws[i]
      s.maw={x:(left+right)/2,left,right,y,dir:i%2?1:-1,state:'patrol',rest:1}
    }
  }
  remember(r,s,'mites','arms')
  for(const key of ['bell','maw','skip','reed'])if(r.fallen?.has(key))delete s[key]
  return s
}
export function enter(g){
  const r=g.current
  if(r.den||![4,5,6].includes(r.region))return
  if(!r.tides||r.tides.peaceful!==!!g.opts.peaceful)r.tides=creatures(g,r)
  const s=r.tides
  s.safe=1.35
  if(s.fin){s.fin.ride=false;s.fin.owner=null}
  for(const a of s.mites)a.grip=false
}

function free(r,x,y,size=1){
  return x>size&&x<960-size&&y>size&&y<540-size&&!r.platforms.some(q=>q.solid&&x+size>q.x&&x-size<q.x+q.w&&y+size>q.y&&y-size<q.y+q.h)
}
// Test the entire line segment against solid blocks. Thin bars and one-way
// ledges pass light, sound and the narrow feelers of these animals.
function clear(r,a,b) {
  for(const q of r.platforms){
    if(!q.solid)continue
    const dx=b.x-a.x,dy=b.y-a.y
    let lo=0,hi=1
    if(!dx){if(a.x<q.x||a.x>q.x+q.w)continue}
    else{const l=(q.x-a.x)/dx,h=l+q.w/dx;lo=max(lo,min(l,h));hi=min(hi,max(l,h))}
    if(!dy){if(a.y<q.y||a.y>q.y+q.h)continue}
    else{const l=(q.y-a.y)/dy,h=l+q.h/dy;lo=max(lo,min(l,h));hi=min(hi,max(l,h))}
    if(lo<hi)return false
  }
  return true
}
function seek(r,o,target,v,dt,water,size,rate=4) {
  const dx=target.x-o.x,dy=target.y-o.y,sc=v/max(18,hypot(dx,dy))
  const blend=1-Math.exp(-dt*rate)
  o.vx+=(dx*sc-o.vx)*blend;o.vy+=(dy*sc-o.vy)*blend
  const x=o.x+o.vx*dt,y=max(water,o.y+o.vy*dt)
  if(free(r,x,o.y,size))o.x=x;else o.vx*=-.5
  if(free(r,o.x,y,size))o.y=y;else o.vy*=-.5
}
// Follow the target from the end joint, then restore the base constraint.
// Adjacent segments bend independently when the tip changes direction.
function reach(a,target,speed,dt,r) {
  let p=a.nodes[a.n],d=dist(p,target),f=min(1,speed*dt/max(d,.01))
  p.x+=(target.x-p.x)*f;p.y+=(target.y-p.y)*f
  const len=a.length/a.n
  for(let i=a.n-1;i>=0;i--){
    let k=a.nodes[i],w=min(1,len/max(.01,dist(k,p)))
    k.x=p.x+(k.x-p.x)*w;k.y=p.y+(k.y-p.y)*w;p=k
  }
  p.x=a.x;p.y=a.y
  for(let i=1;i<=a.n;i++){
    let k=a.nodes[i],w=min(1,len/max(.01,dist(k,p)))
    k.x=p.x+(k.x-p.x)*w;k.y=p.y+(k.y-p.y)*w
    if(!free(r,k.x,k.y,0)){k.x=p.x;k.y=p.y}
    p=k
  }
  return p
}
function splash(g,a,col='#a3faff'){
  g.spray(a.x,a.y,col,5)
  g.emit('sound','splash')
}
function drawIn(p,root,speed) {
  if(p.onPole||p.concealed)return
  const n=speed/max(12,dist(p,root))
  p.vx=(root.x-p.x)*n
  p.vy=(root.y-p.y)*n
}
function stone(g,a,reach){
  const i=g.rocks.findIndex(k=>!k.physical&&!k.volley&&dist(a,k)<reach)
  if(i<0)return false
  const k=g.rocks.splice(i,1)[0]
  g.spray(k.x,k.y,'#f3cf86',7);g.emit('sound','hit')
  return true
}
function school(g,r,s,hunt,body,keys,dt) {
  if(!s.school)return
  const p=g.p,t=s.t
  const alert=hunt&&body.y>r.water-1&&dist(s.school,body)<250
  let attached=0
  s.shaken-=dt
  for(const m of s.mites){
    m.rest-=dt
    if(m.grip&&(!hunt||p.y<=r.water+6||s.fin?.ride||p.onPole||keys.jumpPressed)){
      m.grip=false;m.rest=1.6
      m.vx=cos(m.angle)*133;m.vy=100
      if(keys.jumpPressed&&s.shaken<0){splash(g,p);s.shaken=.6}
    }
    if(m.grip){
      m.x=body.x+cos(m.angle+t*.3)*7;m.y=body.y+sin(m.angle+t*.3)*8
      attached++
    }else{
      const hungry=alert&&m.rest<=0&&clear(r,m,body)
      const x=s.school.x+cos(t*.8+m.angle)*47,y=s.school.y+sin(t*.6+m.angle)*26
      seek(r,m,hungry?body:{x,y},hungry?(r.region===4?114:150):32,dt,r.water+3,1.5,hungry?5:2)
      if(hungry&&dist(m,body)<13)m.grip=true
    }
  }
  if(attached){
    // Oppose buoyancy with each body. Jump kicks attached mites away.
    p.vy=max(p.vy,attached*32-35)
    p.vx*=Math.exp(-attached*.54*dt)
    g.threat=max(g.threat,.55)
    g.prompt('Jump to shake off the swarm')
  }
}
function ferry(g,r,s,body,keys,dt){
  const a=s.fin,p=g.p,t=s.t
  if(!a)return
  a.rest-=dt
  if(!a.ride){
    const near=p.y>=r.water&&a.rest<=0&&dist(body,a)<173&&clear(r,body,a)
    const target=near?{x:body.x+12*p.facing,y:body.y+13}:{x:a.home.x+105*sin(t*1.2),y:a.home.y+14*cos(t*1.9)}
    seek(r,a,target,near?135:62,dt,r.water+7,6)
    if(abs(a.vx)>4)a.dir=sign(a.vx)
    if(!near||p.onPole||dist(a,body)>58||g.near())return
    g.prompt('Use to ride the sailfin')
    if(!keys.usePressed)return
    keys.usePressed=false;a.ride=true;a.owner=p;a.speed=85
    splash(g,a)
  }else if(a.owner!==p||p.onPole||p.y<r.water-3||keys.usePressed||keys.jumpPressed){
    if(a.owner===p&&keys.jumpPressed&&!p.onPole&&p.y<r.water+42&&!p.tunnel){
      p.vy=-675;p.vx=a.dir*min(393,a.speed+100);p.burst=.23;p.grabDelay=.22
      p.swimming=false;p.jumpBuffer=0;keys.jumpPressed=false
      splash(g,p)
    }else if(keys.usePressed&&!g.near())keys.usePressed=false
    a.ride=false;a.owner=null;a.rest=.85;a.vx=-120*a.dir;a.vy=75
    if(!free(r,a.x,a.y,6)){a.x=a.home.x;a.y=a.home.y}
    return
  }
  g.prompt('Steer to swim · Jump near the surface to launch · Use to release')
  const dx=+!!keys.right- +!!keys.left,dy=+!!keys.down- +!!keys.up
  if(dx&&dx!==a.dir){a.dir=dx;a.speed=90}
  a.speed=min(354,a.speed+dt*420)
  p.vx=(dx?1:dy?.12:.52)*a.dir*a.speed
  p.grabDelay=.1
  if(dy)p.vy=dy>0?220:-232
  a.x=p.x+7*a.dir;a.y=max(r.water+6,p.y+6)
}
function rake(g,r,s,a,hunt,body,dt){
  a.rest-=dt
  const tip=a.nodes[a.n],t=s.t+a.phase
  if(stone(g,tip,24)){
    s.alarm=4;a.rest=2.6
    g.say('The other rakes heard the impact.',2)
  }
  const alarm=s.alarm>0
  const aware=hunt&&a.rest<=0&&dist(a,body)<a.length+14&&clear(r,a,body)
  const goal=aware?body:{x:a.x+sin(t*1.8)*29,y:a.y-(a.rest>0?10:85+cos(t*1.55)*42)}
  reach(a,goal,aware?alarm?380:177:105,dt,r)
  a.awake=aware
  if(aware&&dist(tip,body)<18){
    if(alarm)g.fx('bite',tip.x,tip.y,'Rake colony')
    else{
      g.disarmed=4.5
      if(g.state?.hands?.includes('stone')&&remove(g,'stone')){
        toss(g,'stone',a.x,a.y-10,sign(a.x-480)*48,-76)
        g.say('The rake pulled your stone down to its base.',2.4)
      }else g.say('The rake numbed your hands. Move away to recover.',2.4)
      g.emit('sound','hit')
    }
    a.rest=3.5
  }
}
// A bell can hear a disturbance through a duct even when the masonry
// blocks direct travel. It must reach the inlet before folding its limbs.
function slip(g,r,b,body,noise,dt){
  b.wait=max(0,(b.wait||0)-dt)
  if(b.tube){
    const a=b.tube,step=a.path[a.i],d=dist(step,b),u=min(1,dt*190/max(.001,d))
    b.x+=(step.x-b.x)*u;b.y+=(step.y-b.y)*u
    for(const limb of b.arms){
      limb.foot=null
      for(const joint of limb.nodes){joint.x=b.x;joint.y=b.y}
    }
    if(u>=1&&++a.i===a.path.length){
      b.tube=null;b.wait=6;b.rest=1.3;b.home={x:b.x,y:b.y}
      g.spray(b.x,b.y,'#d598ff',11);g.emit('sound','gate')
    }
    return true
  }
  if(!b.wait&&b.rest<=0&&noise&&!b.approach){
    for(const pipe of r.pipes){
      const path=pipe.path.map(pt=>({...pt})),a=path[0],z=path.at(-1)
      a.y-=18;z.y-=18
      if(!free(r,a.x,a.y,15)||!free(r,z.x,z.y,15))continue
      if(dist(z,b)<dist(a,b))path.reverse()
      const mouth=path[0],exit=path.at(-1)
      if(dist(mouth,b)<208&&dist(exit,body)<141&&dist(body,b)>dist(mouth,b)+65&&clear(r,b,mouth)){
        b.approach={path,limit:3.3};break
      }
    }
  }
  if(b.approach){
    const mouth=b.approach.path[0]
    if(dist(mouth,b)<18){
      b.tube={path:b.approach.path,i:0}
      b.approach=null;b.vx=b.vy=b.listen=0
      g.emit('sound','gate');return true
    }
    if((b.approach.limit-=dt)<0||b.rest>0){b.wait=3;b.approach=null}
  }
  return false
}
// The bell braces a pair of its arms on nearby faces and poles. A planted
// tip remains fixed in room space until the body overtakes it or the limb
// approaches its extension limit. The remaining arms are free to catch prey.
function plant(r,b,a,goal){
  const angle=Math.atan2(goal.y-b.y,goal.x-b.x)+(a.phase<1?-1:1)*.91
  const px=b.x+cos(angle)*a.length*.85,py=b.y+sin(angle)*a.length*.85
  let best,score=Infinity
  function consider(x,y){
    const d=hypot(x-b.x,y-b.y)
    if(d<27||d>a.length*.94)return
    const value=hypot(x-px,y-py)
    if(value>=score||!free(r,x,y,0)||!clear(r,b,{x,y}))return
    if(b.arms.some(q=>q.foot&&hypot(q.foot.x-x,q.foot.y-y)<36))return
    score=value;best={x,y,time:0}
  }
  for(const q of r.platforms){
    const x=clamp(px,q.x,q.x+q.w),y=clamp(py,q.y,q.y+q.h)
    consider(x,q.y-1)
    if(q.solid){
      consider(x,q.y+q.h+1)
      consider(q.x-1,y);consider(q.x+q.w+1,y)
    }
  }
  for(const pole of r.poles)consider(pole.x,clamp(py,pole.top,pole.bottom))
  return best
}
function brace(r,b,a,goal,dt){
  a.scan=(a.scan||0)-dt
  if(!a.foot&&a.scan<=0){
    a.foot=plant(r,b,a,goal)
    a.scan=.28
  }
  const pad=a.foot
  if(!pad)return false
  pad.time+=dt
  const d=dist(pad,b)
  if(d>a.length||pad.time>1.25||!clear(r,b,pad)){
    a.foot=null;a.scan=.12
    return false
  }
  const tip=reach(a,pad,325,dt,r)
  if(dist(tip,pad)<5){
    pad.attached=true
    tip.x=pad.x;tip.y=pad.y
    const x=pad.x-b.x,y=pad.y-b.y
    // Only pull toward useful anchors. Do not accelerate through a wall.
    const force=min(1,(x*(goal.x-b.x)+y*(goal.y-b.y))/max(1,d*dist(goal,b)))
    const stretch=min(1,max(0,d/a.length-.28))
    const impulse=dt*max(0,force)*stretch*248/max(1,d)
    b.vx+=x*impulse;b.vy+=y*impulse
  }
  return true
}
function tendrils(g,r,s,hunt,body,dt){
  const b=s.bell,p=g.p,t=s.t
  b.rest-=dt;b.listen=(b.listen||0)-dt
  const noise=hypot(p.vx,p.vy)>90||g.throwWait>.45||p.noise>.55
  if(slip(g,r,b,body,hunt&&noise,dt))return
  if(stone(g,b,26)){b.rest=3;b.listen=0;b.approach=null}
  if(hunt&&noise&&b.rest<0&&dist(b,body)<285){
    b.last={...body};b.listen=1.7
    g.threat=max(g.threat,.43)
  }
  const aware=b.listen>0
  const goal=b.approach?b.approach.path[0]:aware?b.last:{x:b.home.x+sin(t*.81)*53,y:b.home.y+sin(t*.65)*75}
  seek(r,b,goal,b.rest>0?15:b.approach?104:aware?84:32,dt,0,16)
  for(const a of b.arms){
    a.x=b.x;a.y=b.y
    a.rest-=dt
    const theta=a.phase+t*.53+.3*sin(a.phase+t*2.4),radius=b.rest>0?39:a.length
    const found=hunt&&a.rest<=0&&b.rest<0&&(aware||dist(a.nodes[a.n],body)<19||a.hold>0)&&clear(r,b,body)
    if(!found&&!b.approach&&a.rest<=0&&b.rest<=0&&(a===b.arms[0]||a===b.arms[3])){
      if(brace(r,b,a,goal,dt)){
        if(stone(g,a.nodes[a.n],18)){a.foot=null;a.rest=2.7}
        continue
      }
    }else a.foot=null
    const aim=found&&dist(body,b)<a.length+30?body:{x:b.x+cos(theta)*radius,y:b.y+sin(theta)*radius}
    const tip=reach(a,aim,found?272:140,dt,r)
    if(stone(g,tip,18)){a.rest=2.7;a.hold=0;continue}
    if(found&&dist(tip,body)<16){
      a.hold+=dt;drawIn(p,b,183)
      if(a.hold>.39||dist(b,body)<27){
        g.fx('bite',tip.x,tip.y,'Bell anemone')
        b.rest=2.6;a.hold=0;b.listen=0
      }
    }else a.hold=0
  }
}
function kelp(g,r,s,hunt,body,dt){
  const a=s.reed,p=g.p,t=s.t
  a.rest-=dt
  if(stone(g,a.nodes[a.n],22))a.rest=2.4
  const tense=abs(p.vx)+abs(p.vy)>72
  a.awake=hunt&&a.rest<=0&&(tense||a.hold>0)&&dist(a,body)<a.length+9&&clear(r,a,body)
  const goal=a.awake?body:{x:a.x+sin(t*1.73)*24,y:a.y-(a.rest>0?27:a.length*.8+11*cos(t))}
  const tip=reach(a,goal,a.awake?261:101,dt,r)
  if(a.awake&&dist(tip,body)<19){
    a.hold+=dt
    drawIn(p,a,159)
    if(a.hold>.44){
      g.fx('bite',tip.x,tip.y,'Snare reed');a.rest=2.7;a.hold=0
    }
  }else a.hold=0
}
function skipper(g,r,s,hunt,body,dt){
  const a=s.skip,t=s.t
  a.rest-=dt
  if(stone(g,a,22)){a.rest=2.65;a.state='hunt';a.vx*=.1;a.vy=0}
  const found=hunt&&dist(a,body)<220&&clear(r,a,body)
  if(a.state==='hunt'){
    // Skippers follow the player out of the pool. On dry ground they make
    // shorter, lower hops and turn back toward the surface when left alone.
    const dry=a.y<r.water
    if(dry){
      const dx=(found?body:a.home).x-a.x
      if(free(r,a.x,a.y+4,6)){
        a.vy=min(280,a.vy+dt*750)
        if(free(r,a.x,a.y+a.vy*dt,6))a.y+=a.vy*dt
      }else{
        a.vy=0
        if(a.rest<=0&&(!found||abs(dx)>135)){
          a.state='pounce';a.rest=.67
          a.vx=sign(dx)*172;a.vy=-186;a.dir=sign(dx)
          return
        }
      }
    }else seek(r,a,found?body:{x:a.home.x+56*cos(t*1.8),y:a.home.y+21*sin(t)},a.rest>0?40:88,dt,r.water+6,7)
    if(abs(a.vx)>1)a.dir=sign(a.vx)
    if(a.rest<0&&found&&dist(a,body)<155){
      a.state='brace';a.rest=.55;a.aim={...body};a.dir=sign(body.x-a.x)
    }
  }else if(a.state==='brace'&&a.rest<0){
    a.state='pounce';a.rest=.78
    a.vx=(a.aim.x-a.x)*2.6;a.vy=(a.aim.y-a.y)*2.6-142
    if(a.aim.y<r.water)splash(g,a)
  }else if(a.state==='pounce'){
    a.vy+=dt*754
    const x=a.x+a.vx*dt,y=a.y+a.vy*dt
    if(free(r,x,y,6)){a.x=x;a.y=y}else a.rest=0
    if(hunt&&dist(a,body)<26){
      g.fx('bite',a.x,a.y,'Brine skipper');a.rest=0
    }
    if(a.rest<=0){a.state='hunt';a.rest=a.y<r.water?.7:2;a.vx=a.vy=0}
  }
}
function giant(g,r,s,hunt,body,dt){
  const a=s.maw
  a.rest-=dt
  const ahead=(body.x-a.x)*a.dir
  const danger=hunt&&ahead>-5&&ahead<285&&abs(a.y-body.y)<65&&body.y>r.water+25&&clear(r,a,body)
  if(a.state==='patrol'){
    a.x+=dt*a.dir*50
    if(danger&&a.rest<=0){
      a.state='open';a.rest=.88
      g.emit('sound','warn')
    }
  }else if(a.state==='open'){
    g.threat=max(g.threat,.95)
    if(a.rest<=0){a.state='rush';a.rest=.74}
  }else if(a.state==='rush'){
    a.x+=dt*a.dir*418
    if(danger&&ahead<63&&abs(a.y-body.y)<40){
      g.fx('bite',a.x,a.y,'Dredger')
      splash(g,body);a.rest=0
    }
    if(a.rest<=0){a.state='patrol';a.rest=3}
  }
  if(a.x<=a.left+29||a.x>=a.right-29){
    a.dir=a.x<a.left+30?1:-1
    a.x=clamp(a.x,a.left+30,a.right-30)
    a.state='patrol';a.rest=.7
  }
}
export function update(g,keys,dt) {
  const r=g.current,p=g.p
  if(!r.tides||p.hidden||g.den)return
  if(r.tides.peaceful!==!!g.opts.peaceful)enter(g)
  const s=r.tides,body={x:p.x,y:p.y-11}
  s.t+=dt
  s.safe-=dt;s.alarm-=dt
  for(const [x,y] of s.air){
    if(abs(p.x-x)<=28&&body.y>=y-2&&body.y<y+32){
      g.air=max(g.air,g.maxAir||6);g.prompt('Trapped air · Breathe here')
    }
  }
  const hunt=s.safe<=0&&!p.concealed&&!(p.invuln>0)
  if(s.fin)ferry(g,r,s,body,keys,dt)
  if(s.peaceful)return
  school(g,r,s,hunt,body,keys,dt)
  for(const a of s.arms)rake(g,r,s,a,hunt,body,dt)
  if(s.bell)tendrils(g,r,s,hunt,body,dt)
  if(s.reed)kelp(g,r,s,hunt,body,dt)
  if(s.skip)skipper(g,r,s,hunt,body,dt)
  if(s.maw)giant(g,r,s,hunt,body,dt)
}

const ink='#0d0a1b',cyan='#79ffea',red='#ff5366',bone='#ffffd0'
function line(c,col,w,...xy){
  c.beginPath();c.moveTo(xy[0],xy[1])
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
  c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function poly(c,col,...xy){
  c.beginPath();c.moveTo(xy[0],xy[1])
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
  c.fillStyle=col;c.fill()
}
function oval(c,col,x,y,a,b){
  c.beginPath();c.ellipse(x,y,a,b,0,0,PI*2);c.fillStyle=col;c.fill()
}
function beam(c,col,x,y,r){
  const gr=c.createRadialGradient(x,y,0,x,y,r)
  gr.addColorStop(0,col+'7d');gr.addColorStop(1,col+'00')
  c.fillStyle=gr;c.fillRect(x-r,y-r,2*r,2*r)
}
function filament(c,a,t,col,kind){
  const tip=a.nodes[a.n]
  let prev=a
  for(let j=1;j<=a.n;j++){
    const n=a.nodes[j],width=(kind==='rake'?8:6)-j/a.n*4
    line(c,ink,width,prev.x,prev.y,n.x,n.y)
    if(kind==='reed'){
      const dir=j%2?1:-1
      poly(c,'#42676a',n.x,n.y,n.x+dir*10,n.y-15+sin(t*3+j)*5,prev.x,prev.y)
    }
    if(j%3===0||kind==='rake'){
      line(c,j%3===0?col:'#8f6451',1.4,prev.x-1,prev.y,n.x-1,n.y)
      oval(c,ink,n.x,n.y,2.8,3)
      oval(c,col,n.x-1,n.y,1.4,1.3)
    }
    prev=n
  }
  if(kind==='bell'&&a.foot?.attached){
    oval(c,ink,tip.x,tip.y,5,4)
    oval(c,'#f5d389',tip.x,tip.y,3,2)
  }
  if(kind==='rake'){
    oval(c,ink,a.x,a.y,13,6)
    oval(c,ink,tip.x,tip.y,7,6)
    const d=a.awake?11:6
    for(const f of [-1,1])line(c,col,2,tip.x+f*4,tip.y,tip.x+f*d,tip.y-9,tip.x+f*(d-3),tip.y-15)
    oval(c,col,tip.x,tip.y-3,3,2)
  }else if(kind==='reed'){
    for(let i=-2;i<=2;i++)line(c,col,i===0?2.4:1.7,tip.x,tip.y,tip.x+6*i,tip.y-15+sin(t*3+i*2)*4)
    oval(c,ink,tip.x,tip.y,6,8);oval(c,col,tip.x,tip.y-3,4,3)
  }else oval(c,col,tip.x,tip.y,2.3,2.3)
}
function platedTail(c,scale,t,signal){
  // The overlapping scutes follow the tangent of the swimmer's spine.
  // A soft underlayer seals the gaps as the tail changes direction.
  for(let j=15;j>=2;j--){
    const u=j/15,phase=t*3-j*.58,x=-j*16,y=sin(phase)*u*18
    const h=32-26*u,w=53-24*u
    const angle=Math.atan2(.58*u*18*cos(phase)-1.2*sin(phase),16)
    c.save()
    c.translate(x,y);c.rotate(angle)
    oval(c,ink,0,0,w*.39,h*.58)
    c.drawImage(scale,-w*.53,-h*1.2,w,h*2.3)
    c.restore()
  }
  for(let j=15;j>=3;j-=2){
    const y=sin(t*3-j*.58)*(j/15)*18
    const flicker=.85+.15*sin(t*4-j*.72)
    oval(c,signal,-j*16-3,y-1,1.8*flicker,1.2*flicker)
  }
}
function illustratedJaws(c,jaw,scale,wide,signal){
  // The two tooth rows interlock at rest. A shorter mandible pivots
  // independently under its cheek plate, leaving the throat open.
  c.save()
  c.rotate(wide*.44-.071)
  c.scale(1,-1)
  c.drawImage(jaw,-35,-29,92,41)
  if(scale)c.drawImage(scale,-36,-29,38,32)
  else oval(c,ink,-7,-10,5,3)
  c.restore()
  c.save()
  c.rotate(.071-wide*.46)
  c.drawImage(jaw,-42,-36,103,51)
  beam(c,signal,-10,-12,22)
  oval(c,signal,-10,-12,3,2.4)
  oval(c,bone,-10,-12,1,1.8)
  c.restore()
}
function dredger(c,a,t){
  c.save();c.beginPath();c.rect(a.left,a.y-52,a.right-a.left,104);c.clip()
  c.translate(a.x,a.y);c.scale(a.dir,1)
  const wide=a.state==='open'?clamp((.9-a.rest)*2,0,1):a.state==='rush'?1:0
  const signal=wide>0?red:'#70d7dc'
  const scale=giantPart('scale'),jaw=giantPart('jaw')
  c.imageSmoothingEnabled=true
  if(scale)platedTail(c,scale,t,signal)
  else for(let j=15;j>=0;j--){
    const u=j/15,x=-j*16,y=sin(t*3-j*.58)*u*18,w=31-26*u
    poly(c,ink,x+8,y,x-5,y-w*1.5,x-21,y-w*.35,x-12,y+w*1.35,x+9,y)
    oval(c,ink,x,y,24,w)
    line(c,'#373250',2,x+4,y-w+3,x-8,y-w*.68,x-13,y+w*.19)
    if(j%2)oval(c,signal,x-4,y-3,2.5,1.8)
  }
  if(jaw){
    illustratedJaws(c,jaw,scale,wide,signal)
    c.restore()
    return
  }
  for(const d of [-1,1]){
    c.save();c.rotate(d*wide*.39);c.scale(1,d)
    poly(c,'#110d20',-9,0,53,0,59,13,28,25,-8,31,-37,14)
    poly(c,'#443e56',-3,4,53,4,55,10,28,14)
    for(let j=0;j<6;j++){
      const x=8+j*8
      poly(c,'#a1a28e',x,5,x+8,5,x+3,-5)
    }
    line(c,'#787786',2,8,17,30,17,55,10)
    c.restore()
  }
  beam(c,signal,-14,-11,23);oval(c,signal,-14,-11,6,4);oval(c,bone,-12,-12,2,2)
  c.restore()
}
function animal(c,a,t,fin){
  c.save()
  c.translate(a.x,a.y);c.scale(a.dir,1)
  const beat=sin(t*(a.ride?22:9)),col=fin?cyan:a.state==='brace'?red:'#f89275'
  if(fin){
    beam(c,col,0,0,30)
    for(let i=0;i<7;i++){
      const y=sin(t*8-i*.65)*i*.75
      oval(c,'#072134',-i*4,y,6,7-i*.8)
      oval(c,col,-i*4,y-2,1.4,1)
    }
    poly(c,'#4e9eae',-22,0,-34,-7+beat*6,-31,beat*5,-34,8+beat*5)
    if(a.ride)for(let i=0;i<5;i++)line(c,'#bcfff2aa',1,-32-i*5,i*2-5+beat*6,-58-i*5,i*3-8+beat*4)
    poly(c,'#60eacd',-10,-3,3,-5,-5,-17,-20,-11+beat*4)
    poly(c,'#42c1b9',-7,5,2,3,-11,15+beat*4,-18,9)
  }else{
    const d=a.state==='brace'?12:sin(t*9)*7
    for(const f of [-1,1]){
      line(c,ink,4,0,f*3,-11+d*.45,f*11,-20+d,f*7,-25,f*12)
      line(c,col,1,-12+d*.45,f*11,-20+d,f*7)
    }
    oval(c,ink,-8,0,11,7)
    line(c,col,2,-11,-6,-21,-2,-31,beat*5,-42,beat*9)
  }
  oval(c,ink,6,0,12,8);oval(c,col,9,-2,6,3.4);oval(c,bone,11,-3,2,2)
  c.restore()
}
export function draw(c,g){
  const s=g.current?.tides
  if(!s||g.den)return
  const t=s.t
  c.save();c.lineJoin='round';c.lineCap='round'
  for(const [x,y] of s.air){
    beam(c,cyan,x,y+11,38)
    poly(c,'#abfff52b',x-27,y,x+27,y,x+28,y+12,x+15,y+21,x-16,y+20,x-28,y+12)
    line(c,'#abfff5b5',1.4,x-29,y+9,x-21,y+15,x-8,y+19+sin(t*4)*1.4,x+18,y+17,x+29,y+8)
    for(let j=0;j<7;j++){
      const u=(t*.62+j/7)%1
      oval(c,'#bdfff6b0',x+sin(t*2+j*9)*19,y+17+(1-u)*15,1.8-u,2.1-u)
    }
  }
  if(s.maw)dredger(c,s.maw,t)
  for(const a of s.arms)filament(c,a,t,s.alarm>0?red:'#ffc378','rake')
  if(s.bell?.tube){
    const b=s.bell,a=b.tube.path.at(-1)
    beam(c,'#da87ff',a.x,a.y,23+9*sin(t*8))
    for(let i=0;i<5;i++)oval(c,i?'#bc69dc':'#fff9cf',b.x+3*cos(t*9+i),b.y+3*sin(t*9+i),3-i*.34,3-i*.34)
  }else if(s.bell){
    const b=s.bell,col=b.listen>0?'#ffc373':'#c491ee'
    for(const a of b.arms)filament(c,a,t,col,'bell')
    const cap=giantPart('bell')
    if(cap){
      c.save()
      c.translate(b.x,b.y)
      c.rotate(clamp(b.vx*.003,-.27,.27))
      c.imageSmoothingEnabled=true
      const lift=sin(t*5)*1.8
      beam(c,col,0,-1,b.listen>0?34:26)
      c.drawImage(cap,-25,-17+lift,50,27)
      if(b.listen>0)beam(c,col,0,-3,14+3*sin(t*7))
      c.restore()
    }else{
      oval(c,ink,b.x,b.y,20,18+sin(t*5)*1.8)
      for(let j=-2;j<=2;j++){
        const h=sin(t*4+j)*5
        line(c,col,2,b.x+j*6,b.y-7,b.x+j*5,b.y+3+h)
      }
    }
    if(b.listen>0){
      c.beginPath();c.arc(b.last.x,b.last.y,40*((t*1.7)%1)+5,0,PI*2)
      c.strokeStyle='#ffc37362';c.lineWidth=1;c.stroke()
    }
  }
  if(s.reed)filament(c,s.reed,t,s.reed.awake?red:'#e6ce75','reed')
  if(s.skip)animal(c,s.skip,t,false)
  if(s.fin)animal(c,s.fin,t,true)
  for(const m of s.mites){
    const a=m.grip?m.angle+t*.3:Math.atan2(m.vy,m.vx)+PI
    const x=m.x+cos(a)*6,y=m.y+sin(a)*6
    line(c,ink,4,m.x,m.y,x,y,x+cos(a+sin(t*13)*.7)*5,y+sin(a+sin(t*13)*.7)*5)
    line(c,m.grip?'#ffba79':red,2,m.x,m.y,x,y)
  }
  c.restore()
}
