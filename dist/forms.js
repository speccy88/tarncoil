import * as hands from './hands.js'
import {resetAnimalMotion} from './player.js'
const {min,max,hypot,abs,sin,cos}=Math
export const forms={
 wanderer:{name:'Embertail',color:'#ffb579',role:'Balanced',skill:'Climb steadily and leap from a crouch. Gather fruit to restore life.'},
 glider:{name:'Sail',color:'#c2def9',role:'Sugar glider',skill:'Hold Jump while falling to glide. Steer left or right and release to land.'},
 galago:{name:'Kito',color:'#ffd284',role:'Galago',skill:'Hold Jump for a high spring jump from the ground or a pole. Tap for a shorter hop.'},
 stoat:{name:'Thimble',color:'#fff2d1',role:'Stoat',skill:'Sprint from a standstill and crawl quickly through low passages.'},
 otter:{name:'Lutra',color:'#7cf1db',role:'River otter',skill:'Dive for 12 seconds. Press Jump underwater to surge in the direction you steer.'}
}
export function equip(g,id){
 g.hero=g.state.hero=Object.hasOwn(forms,id)?id:'wanderer'
 g.p.hero=g.hero
 g.air=g.maxAir=g.hero==='otter'?12:6
 resetAnimalMotion(g.p)
}
export function init(g){
 equip(g,g.state.hero)
 g.state.pack={fibre:1,resin:1,ore:0,...g.state.pack}
 g.state.collected??=[]
 // Convert a legacy oil lamp into a fresh charge. Lamp time is saved
 // separately from the permanent lantern sold at the shop.
 const pack=g.state.pack
 if(pack.lamp){pack.lampTime=120;delete pack.lamp}
 g.lantern=pack.lampTime>0;g.warmth=0;g.flashPulse=0;g.disarmed=0;g.shock=0
}
export const resources={fibre:'Fibre',resin:'Resin',ore:'Ore'}
export const recipes=[
 ['lamp','Oil lamp',{fibre:1,resin:1}],
 ['salve','Salve',{fibre:1,resin:1}],
 ['filter','Thermal wrap',{fibre:2,ore:1}],
 ['flare','Flash powder',{resin:1,ore:1}],
 ['cake','Seed cake',{fibre:2,resin:1}]
]
export function canMake(g,[id,,cost]){
 return !(id==='lamp'&&g.lantern)&&Object.entries(cost).every(([k,n])=>g.state.pack[k]>=n)
}
export function craft(g,id){
 const pack=g.state.pack,recipe=recipes.find(a=>a[0]===id)
 if(!recipe||!canMake(g,recipe))return false
 for(const [k,n] of Object.entries(recipe[2]))pack[k]-=n
 if(id==='lamp'){pack.lampTime=120;g.lantern=true}
 else pack[id]=(pack[id]||0)+1
 g.emit('sound','shelter')
 return true
}
export function makeBait(g){
 const pack=g.state.pack
 if(pack.fibre<1||!hands.take(g,'bait'))return false
 pack.fibre--
 g.emit('sound','confirm')
 return true
}
export function useItem(g,id){
 const pack=g.state.pack
 if(!pack[id])return false
 if((id==='salve'||id==='cake')&&g.p.food<g.maxLife)g.p.food=min(g.maxLife,g.p.food+(id==='salve'?1:2))
 else if(id==='filter')g.warmth+=90
 else if(id==='flare'&&!g.den&&!g.transit){g.flashPulse=1.1;burst(g,g.p.x,g.p.y,220);g.emit('sound','hit')}
 else return false
 pack[id]--;g.emit('sound','confirm');return true
}
export function supplies(g){
 const r=g.current
 if(r.den)return
 if(!r.supplies){
  const spans=r.fauna.roosts.filter(a=>a.w>=45&&a.y>(r.top||0)+65&&a.y<514)
  const spots=[]
  // Two harvest sites on open floor, never on a passage marking.
  for(const a of spans){
   for(let x=a.x+25;x<a.x+a.w-16;x+=51){
    if([...r.exits,r.shelter,r.relic,...r.berries,...r.pipes.flatMap(p=>[p.path[0],p.path.at(-1)])].some(e=>e&&abs(x-e.x)<35&&abs(a.y-e.y)<32))continue
    spots.push({x,y:a.y})
   }
  }
  r.supplies=[]
  for(let i=0;i<min(3,spots.length);i++){
   const tile=spots[(r.id*17+7+i*Math.ceil(spots.length/3))%spots.length]
   if(r.supplies.some(a=>hypot(a.x-tile.x,a.y-tile.y)<46))continue
   const kind=['fibre','ore','resin'][(r.id+i)%3]
   r.supplies.push({...tile,kind,id:r.id*4+i})
  }
  if(r.id===0)r.supplies=[{x:219,y:441,kind:'fibre',id:0},{x:297,y:471,kind:'ore',id:1},{x:697,y:441,kind:'resin',id:2}]
 }
}
function harvest(g){
 for(const a of g.current.supplies||[]){
  if(hypot(a.x-g.p.x,a.y-g.p.y)>20||g.state.collected.includes(a.id))continue
  g.state.collected.push(a.id)
  g.state.pack[a.kind]++
  g.spray(a.x,a.y-10,inks[a.kind],5);g.emit('sound','select')
  g.pickup=resources[a.kind]+' +1';g.pickupTime=1.6
 }
}
function burst(g,x,y,radius){
 if(g.den)return
 hands.shock(g,x,y,radius)
 g.spray(x,y,'#ffdc87',18)
 g.shock=.32;g.wave={x,y,radius}
}
export function step(g,k,dt,controlled){
 const p=g.p
 if(controlled||g.zeroG||g.grappling){
  p.hook=null;p.leapFlash=p.rushTime=0
  resetAnimalMotion(p)
 }
 for(const key of ['disarmed','warmth','flashPulse','shock','pickupTime'])if(g[key]>0)g[key]=max(0,g[key]-dt)
 if(g.den)return
 if(g.lantern){
  const pack=g.state.pack
  pack.lampTime=max(0,pack.lampTime-dt)
  g.lantern=pack.lampTime>0
 }
 harvest(g)
 if(g.hero==='otter'&&p.swimming&&p.food<g.maxLife){
  for(const fish of g.current.fauna.fish)if(!fish.spent&&hypot(p.x-fish.x,p.y-12-fish.y)<17){
   fish.spent=true;g.fx('eat',fish.x,fish.y,'Fish');break
  }
 }
}
const inks={fibre:'#b2ee8b',resin:'#ffae76',ore:'#95c4ff'}
function drawMovement(c,p){
 if(!p.hook&&!p.leapFlash&&!(p.rushTime>.55))return
 c.save()
 if(p.rushTime>.55&&abs(p.vx)>260){
  // Wisps follow the direction of motion and fade towards the tail.
  const d=Math.sign(p.vx),strength=min(1,(p.rushTime-.55)*5)
  for(let i=0;i<4;i++){
   const t=(p.clock*3+i*.31)%1
   const x=p.x-d*(8+t*24),y=p.y-5-i*5+sin(p.stride*.27+i)*2
   const len=(9+i*5)*strength
   c.globalAlpha=(1-t)*.76*strength
   c.strokeStyle=i%2?'#b6f2e0':'#eeffdb';c.lineWidth=1.6
   c.beginPath();c.moveTo(x,y);c.lineTo(x-d*len,y+2*t);c.stroke()
  }
 }
 if(p.leapFlash>0){
  const t=1-p.leapFlash/.24
  c.globalAlpha=1-t;c.strokeStyle='#d2f4fd';c.lineWidth=1.9-t
  c.beginPath();c.ellipse(p.leapX,p.leapY+8*t,5+t*19,2+t*4,0,0,Math.PI*2);c.stroke()
 }
 if(p.hook){
  const x=p.hook.x,y=max(p.hook.top,min(p.hook.bottom,p.y-21))
  const mid=(x+p.x)*.5,bend=(p.y+y-17)*.5+sin(p.clock*36)*3
  c.globalAlpha=1;c.lineWidth=1.6;c.strokeStyle='#8bebff'
  c.beginPath();c.moveTo(p.x,p.y-17);c.quadraticCurveTo(mid,bend,x,y);c.stroke()
  c.fillStyle='#effffc';c.fillRect(x-2,y-2,4,4)
 }
 c.restore()
}
export function draw(c,g){
 const p=g.p
 if(!g.den&&!p.hidden&&!p.captured)drawMovement(c,p)
 if(!g.den)for(const a of g.current.supplies||[]){
  if(g.state.collected.includes(a.id))continue
  c.save();c.translate(a.x,a.y)
  c.fillStyle='#15222d';c.fillRect(-6,-3,13,3)
  for(let i=-1;i<=1;i++){
   const h=9-abs(i)*3
   c.fillStyle='#1a2530';c.fillRect(i*4-2,-h-2,5,h)
   c.fillStyle=inks[a.kind];c.fillRect(i*4-1,-h-1,3,a.kind==='fibre'?h:4)
   c.fillStyle='#fffbd9';c.fillRect(i*4-1,-h-1,1,2)
  }
  c.fillStyle=inks[a.kind];c.fillRect(-1,-15+Math.round(1.6*sin(g.t*3+a.id)),2,2);c.restore()
 }
 if(g.shock>0&&g.wave){
  const k=g.shock/.32
  c.strokeStyle='rgba(255,220,164,'+k*.85+')';c.lineWidth=k*4
  c.beginPath();c.arc(g.wave.x,g.wave.y,g.wave.radius*(1-k),0,6.284);c.stroke()
 }
 if(g.disarmed>0){
  c.fillStyle='#192129';c.fillRect(p.x-13,p.y-48,26,4);c.fillStyle='#a1bacd'
  c.fillRect(p.x-12,p.y-47,24*min(1,g.disarmed/4),2)
 }
 if(g.lantern&&!g.den&&!p.hidden){
  const x=p.x-p.facing*8,y=p.y-11
  const grad=c.createRadialGradient(x,y,0,x,y,58)
  grad.addColorStop(0,'#ffcf7c97');grad.addColorStop(1,'#ffb86000');c.fillStyle=grad;c.fillRect(x-58,y-58,116,116)
  c.fillStyle='#ffca72';c.fillRect(x-2,y-2,4,5)
 }
}
