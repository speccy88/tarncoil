import {shopAt,coinSites} from '../dist/shop.js'
// Directed reachability of each room's important points. Group uninterrupted
// footholds and poles, then sample movement between them with the game physics.
// This test isolates geometry, so it ignores predators and the rain deadline.
import {statue} from '../dist/abilities.js'
import {makeRoom,makeDen,regions,roomCount,denIndices} from '../dist/world.js'
import {stepPlayer,createPlayer} from '../dist/player.js'
import assert from 'node:assert/strict'

const pace=Number(process.env.MOVEMENT_PERCENT||80)/100
const frame=pace/120/Math.ceil(pace)
const frames=n=>Math.round(n/(frame*120))
const limit=(v,a,b)=>Math.min(b,Math.max(v,a))
function intervals(a,b,valid,visit){
  let start=null
  for(let i=a;i<=b+1;i++){
    if(i<=b && valid(i)){start??=i}
    else if(start!==null){visit(start,i-1);start=null}
  }
}
function build(room){
  const {platforms,poles,water}=room
  const right=(room.width??960)-7, top=room.top??0
  const nodes=[],floors=[],ladders=[],points=[]
  const surface=water+14
  const hits=(p,x)=>p.x-7<x&&x<p.x+p.w+7
  const fits=(x,y,h)=>!platforms.some(p=>p.solid&&hits(p,x)&&p.y<y&&p.y+p.h>y-h)
  const node=parts=>{const a={...parts,id:nodes.length,to:new Set()};nodes.push(a);return a}
  // A 24-pixel crawlspace need only fit the prone 18-pixel collision box.
  const heights=new Set(platforms.map(p=>p.y))
  if(water<520)heights.add(surface)
  for(const y of heights){
    if(y<top+18||y>532)continue
    const bases=platforms.filter(p=>p.y===y)
    const valid=x=>fits(x,y,18)&&(y===surface||bases.some(q=>q.solid?hits(q,x):q.x-5<=x&&x<=q.x+q.w+5))
    intervals(7,right,valid,(l,r)=>floors.push(node({l,r,y,surface:y===surface})))
  }
  for(const pole of poles){
    const x=pole.x
    intervals(pole.top,pole.bottom-1,y=>fits(x,y,32),
      (l,r)=>ladders.push(node({l,r,x,pole})))
  }
  const floorAt=(x,y)=>floors.find(f=>f.y===y&&x>=f.l-.99&&x<=f.r+.99)
  function mark(label,point){
    if(!point)return
    // The player crosses vertical edges while gripping a continuous pole.
    // Require a single unobstructed climb past the trigger in both directions.
    const f=point.edge&&point.pole
      ?ladders.find(q=>q.pole===point.pole&&q.x===point.x&&q.l<=point.y&&q.r>=point.y&&
        q.l===point.pole.top&&q.r===point.pole.bottom-1)
      :floorAt(point.x,point.y)
    assert(f, label+' at '+point.x+','+point.y+' has no clear foothold or pole')
    points.push({label,f,...point})
    return f
  }
  mark("shrine",statue(room))
  mark("store",shopAt(room));coinSites(room).forEach((c,i)=>mark("coin"+i,c))
  room.exits.forEach((p,i)=>mark('exit'+i,p))
  for(const name of ['shelter','pearl','relic','airlock','nest'])mark(name,room[name])
  room.berries.forEach((p,i)=>mark('fruit'+i,p))
  for(const [i,{path}] of room.pipes.entries()){
    const a=mark('pipe'+i+'a',path[0]),b=mark('pipe'+i+'b',path.at(-1))
    a.to.add(b);b.to.add(a)
  }
  // Swimming down passes through a submerged one-way platform. The actual
  // interaction then happens in the water above it, without touching ground.
  const submerged=points.filter(q=>q.y>water+8)
  function reachable(f){
    const seen=new Set([f])
    for(const a of seen)for(const b of a.to)seen.add(b)
    return seen
  }
  // Include secondary platforms where someone could fall and become trapped.
  function failures(){
    const start=points[0].f,seen=reachable(start)
    const errors=points.filter(q=>!seen.has(q.f)).map(q=>q.label+' inaccessible from '+points[0].label)
    for(const a of seen)if(!reachable(a).has(start))errors.push('No way back from span '+a.id)
    return errors
  }
  function connect(a,p){
    if(p.swimming)for(const q of submerged){
      if(Math.abs(q.x-p.x)<10&&Math.abs(q.y-p.y)<10&&q.f!==a)a.to.add(q.f)
    }
    let dest
    if(p.onPole){
      dest=ladders.find(q=>q.pole===p.onPole && p.y>=q.l-2&&p.y<=q.r+1)
    }else if(p.grounded)dest=floorAt(p.x,p.y)
    else if(p.swimming&&Math.abs(p.y-surface)<3)dest=floorAt(p.x,surface)
    if(dest&&dest!==a)a.to.add(dest)
    return dest
  }
  function grab(a,p){
    if(p.onPole||p.grabDelay||p.tunnel||p.drop||p.jumpBuffer)return
    for(const q of ladders){
      if(q===a||a.to.has(q)||Math.abs(q.x-p.x)>15||p.y<q.l-2||p.y>q.r+1)continue
      const test={...p,tail:[]}
      stepPlayer(test,room,{up:true},frame)
      if(test.onPole||test.grounded)connect(a,test)
    }
  }
  // No imposed launch velocities. A trial starts at rest on a floor, a pole
  // or the water surface. Use held movement, jump, climb and dive inputs.
  function trial(a,at,dx,dy,jump=false,stop=Infinity,wall=false){
    const p=createPlayer(a.pole?a.x:at,a.pole?at:a.y)
    if(a.pole)p.onPole=a.pole
    const keys={left:dx<0,right:dx>0,down:dy>0,up:dy<0,jump,jumpPressed:jump}
    let left=false
    for(let i=0;i<frames(400);i++){
      if(i===frames(stop))keys.left=keys.right=false
      stepPlayer(p,room,keys,frame)
      if(p.x<7||p.x>right){p.x=limit(p.x,7,right);p.vx=0}
      if(p.y<top+14||p.y>539)return
      keys.jumpPressed=false
      if(wall&&p.sliding)keys.jumpPressed=true
      if(!(i%4))grab(a,p)
      const dest=connect(a,p)
      if(!dest)left=true
      if(dest&&dest!==a)return
      if(dest===a&&(left||jump))return
      if(dest===a&&!dx&&!dy)return
      if(i>20&&dest===a&&Math.abs(p.vx)+Math.abs(p.vy)<1)return
    }
  }
  function sample(fine){
    for(const a of ladders){
      const mid=(a.l+a.r)>>1
      trial(a,mid,0,-1);trial(a,mid,0,1)
      for(const dx of [-1,1]){
        trial(a,a.l,dx,0,true)
        trial(a,a.l,dx,0,true,10)
        trial(a,a.l,dx,1,true)
        trial(a,a.r,dx,1,true)
        if(fine)for(let y=a.l+32;y<a.r;y+=44){
          trial(a,y,dx,0,true);trial(a,y,dx,0,true,10);trial(a,y,dx,1,true)
        }
      }
    }
    for(const a of floors){
      const {l,r,y}=a,mid=(l+r)>>1, wet=y>water+8
      const samples=new Set([l,mid,r])
      if(wet)for(const q of submerged)if(l<=q.x&&q.x<=r)samples.add(q.x)
      for(const q of poles)if(q.x>=l-12&&q.x<=r+12&&y>=q.top&&y<=q.bottom+20){
        const x=limit(q.x,l,r)
        trial(a,x,0,-1);trial(a,x,0,1)
        samples.add(x)
      }
      if(fine)for(let x=l+12;x<r;x+=24)samples.add(x)
      for(const dx of [-1,1])trial(a,dx>0?r:l,dx,0)
      for(const x of samples){
        if(wet){
          for(const dx of [-1,0,1])trial(a,x,dx,a.surface?1:-1)
          if(!a.surface)continue
        }
        if(fits(x,y,32))for(const dx of [-1,0,1]){
          trial(a,x,dx,0,true)
          if(fine&&dx){
            trial(a,x,dx,0,true,31)
            trial(a,x,dx,0,true,Infinity,true)
          }
        }
        if(platforms.some(q=>!q.solid&&q.y===y&&q.x-5<=x&&x<=q.x+q.w+5)){
          trial(a,x,0,1,true)
          if(fine){trial(a,x,1,1,true);trial(a,x,-1,1,true)}
        }
      }
    }
    return failures().length===0
  }
  if(room.den){
    for(const [a,b] of [points,points.slice().reverse()]){
      const p=createPlayer(a.x,a.y)
      let crawl=false
      for(let i=0;i<frames(500)&&Math.abs(p.x-b.x)>2;i++){
        stepPlayer(p,room,{down:true,right:p.x<b.x,left:p.x>b.x},frame)
        crawl ||= p.tunnel
      }
      assert(crawl&&Math.abs(p.x-b.x)<=2,'Cannot crawl between airlock and nest')
    }
  }else{
    // Verify the horizontal compression in both directions. Down with a
    // sideways input traverses even the lowest portions of a longer floor.
    for(const f of floors)for(const dx of [-1,1]){
      const p=createPlayer(dx===1?f.l:f.r,f.y)
      const end=dx===1?f.r:f.l
      const keys={left:dx<0,right:dx>0,down:!f.surface}
      // Long spans may exceed the old 12.5 second cap at crawl speed (102 px/s).
      const timeLimit=frames(120*Math.ceil(1+(f.r-f.l)/100))
      for(let i=0;i<timeLimit&&(end-p.x)*dx>1.5;i++){
        stepPlayer(p,room,keys,frame)
        assert(Math.abs(p.y-f.y)<1.3,'Lost support on span '+f.id+' at '+p.x+','+f.y)
      }
      assert((end-p.x)*dx<=1.5,'Blocked at '+p.x+','+f.y)
    }
    if(sample(false)||sample(true))return points.length
    for(const a of nodes)console.log(a.id,(a.pole?'pole x='+a.x:'floor y='+a.y)+' ['+a.l+'..'+a.r+']',
      points.filter(p=>p.f===a).map(p=>p.label).join(','),'to',Array.from(a.to,b=>b.id).join(','))
    throw new Error(failures().join('\n'))
  }
  return points.length
}
const ids=process.argv.slice(2).map(Number)
let count=0,checked=0
for(const region of regions.keys())for(const room of [
 ...Array.from({length:roomCount(region)},(_,i)=>makeRoom(region,i)),
 ...denIndices(region).map(i=>makeDen(region,i))
]){
  const {id}=room
  if(ids.length&&!ids.includes(id))continue
  const title=id+' '+regions[room.region].code+' '+room.name
  try{
    count+=build(room);checked++
    if(ids.length)console.log('PASS', title)
  }catch(e){process.exitCode=1;console.log('FAIL',title,e.message)}
}
console.log(checked+' rooms connected, '+count+' points checked')
