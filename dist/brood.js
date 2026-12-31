import {createPlayer,drawPlayer} from './player.js'
// The young skates glide through the player's recent path, including low tunnels.
// Their bond and hunger belong to the save. Trails and injuries last one day.
const {abs,min,max,sin,cos,hypot}=Math
const colors=['#ffc886','#80f4e1','#e2baff']
export const names=['Pip','Mica','Lume']
export function init(g){
 g.state.family??=[]
 g.trail=[];g.young=[]
}
export function enter(g){
 const r=g.current
 g.trail=[]
 g.young=g.state.family.map(a=>({id:a.id,x:g.p.x,y:g.p.y-12,fear:0,dir:1,guard:0}))
 g.nestling=null
 if(g.den)return
 const id=r.id===1?0:r.index===14&&[1,4,6].includes(g.region)?1:r.index===15&&[2,7,10].includes(g.region)?2:-1
 if(id<0||g.state.family.some(m=>m.id===id))return
 const place=r.fauna.roosts.find(a=>a.w>100&&a.y>40)
 if(id===0)g.nestling={x:181,y:448,id}
 else if(place)g.nestling={x:(place.x+place.w)/2,y:place.y,id}
}
export function feed(g,id){
 const a=g.state.family.find(m=>m.id===id)
 if(!a||!g.state.pack.fibre||a.full>=3)return false
 g.state.pack.fibre--;a.full++;a.bond=min(5,a.bond+1);g.young.find(m=>m.id===id).fear=0
 g.emit('sound','eat');return true
}
export function carry(g,id){
 const a=g.state.family.find(m=>m.id===id)
 if(!a)return
 a.carried=!a.carried
 if(a.carried)for(const m of g.state.family)if(m!==a)m.carried=false
 g.emit('sound','gate')
}
export function rest(g){
 for(const a of g.state.family){
  a.bond=max(0,min(5,a.bond+(a.full>0?1:-1)))
  a.full=max(0,a.full-1)
 }
}
export function step(g,k,dt){
 const p=g.p,r=g.current,b=g.nestling
 if(b&&hypot(p.x-b.x,p.y-b.y)<46&&!g.near()){
  g.prompt('Adopt '+names[b.id])
  if(k.usePressed){
   k.usePressed=false
   g.state.family.push({id:b.id,full:1,bond:1,carried:false})
   g.young.push({id:b.id,x:b.x,y:b.y-8,fear:0,dir:1,guard:0});g.nestling=null
   g.emit('sound','shelter');g.say(names[b.id]+' will follow you. Open your pack to feed or carry them.',4.8)
  }
 }
 if(!g.young.length)return
 const last=g.trail.at(-1)
 if(!last||hypot(last.x-p.x,last.y-p.y)>2.5){
  g.trail.push({x:p.x,y:p.y})
  if(g.trail.length>46)g.trail.shift()
 }
 for(const [i,m] of g.young.entries()){
  const a=g.state.family[i],old=m.x
  m.guard=max(0,m.guard-dt);m.fear=max(0,m.fear-dt)
  if(a.carried){
   m.x=p.x-8*p.facing;m.y=p.y-(p.tunnel||p.crouching?12:22);m.dir=p.facing
   continue
  }
  const v=g.trail[max(0,g.trail.length-11-i*8)]
  const resting=g.den&&g.inNest(),hiding=g.p.concealed||m.fear>0
  let tx=resting?p.x-(i+1)*22:g.trail.length<3?p.x-18-i*12:v.x
  let ty=(resting?p.y:v.y)-(hiding||resting?6:11+3*sin(g.t*4+i))
  const b=1-Math.exp(-dt*(a.full>0?15:6))
  m.x+=(tx-m.x)*b;m.y+=(ty-m.y)*b
  if(abs(old-m.x)>.03)m.dir=m.x>old?1:-1
  if(!g.den&&!g.opts.peaceful&&!hiding&&!m.guard){
   const hunter=r.fauna.hunters.find(h=>!h.dead&&!h.befriended&&!h.stunned&&hypot(h.x-m.x,h.y-9-m.y)<32)
   if(hunter){
    m.fear=3;m.guard=8
    if(a.full)a.full--
    else a.bond=max(0,a.bond-1)
    // A startled youngster folds its wings and flees to the player.
    m.x=p.x;m.y=p.y-4
    g.say(names[a.id]+' is frightened. Carry them to safety.',3.2)
   }
  }
  if(a.bond>=3&&a.full>0&&!g.den&&!g.opts.peaceful){
   const close=r.fauna.hunters.find(h=>!h.dead&&!h.befriended&&!h.stunned&&hypot(h.x-p.x,h.y-p.y)<185)
   if(close){g.threat=max(g.threat,.32);m.dir=close.x>m.x?1:-1}
  }
 }
}
const wings=[]
const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
function pup(c,id,x,y,d,t,quiet=false){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(d,1)
 if(typeof Image!=='undefined'){
  // Mirror the GIF delays on an RGBA strip for transparent Safari canvas playback.
  if(!wings[id]){
   const image=wings[id]=new Image()
   image.src='assets/'+names[id]+'.png'
  }
  const image=wings[id]
  if(image.complete&&image.naturalWidth){
   let tick=(t*(quiet?48:100)+17*id)%(45+2*id)
   let frame=0
   for(const delay of [10+id,6,6,11+id,6]){
    if(tick<delay)break
    tick-=delay;frame++
   }
   const pose=still?.matches?1:[0,1,2,3,2,1][frame]
   const size=quiet?26:32
   c.imageSmoothingEnabled=true
   c.imageSmoothingQuality='high'
   c.drawImage(image,150*pose,0,150,150,-size*.53,-size*.56,size,size)
   c.restore()
   return
  }
 }
 const ink=colors[id],leg=(t*6+id)
 for(let i=0;i<3;i++){
  c.fillStyle='#172833';c.fillRect(-5+i*4,1,2,5+Math.round(1.3*cos(leg+i)))
  c.fillStyle=ink;c.fillRect(-5+i*4,2,1,3)
 }
 c.fillStyle='#162032';c.fillRect(-8,-4,15,8);c.fillRect(1,-8,8,10)
 c.fillStyle=ink;c.fillRect(-7,-3,13,6);c.fillRect(2,-7,6,8)
 c.fillStyle='#191f30';c.fillRect(6,-5,2,quiet?1:3)
 c.fillStyle='#fafae5';c.fillRect(5,-7,2,1)
 for(let n=1;n<4;n++){
  const lift=quiet?0:Math.round((2+2*sin(leg*3))*n/3)
  c.fillStyle=ink;c.fillRect(-n*3,-2-n-lift,4,4)
  c.fillStyle='#ffffffaf';c.fillRect(-n*3,-2-n-lift,3,1)
 }
 c.fillStyle=ink;c.fillRect(2,-10,1,4);c.fillRect(0,-11,3,2)
 c.restore()
}
export function draw(c,g){
 const b=g.nestling
 if(b){
  for(let i=0;i<9;i++){
   c.fillStyle=i%2?'#584339':'#bb996f';c.fillRect(b.x-13+3*i,b.y-3-Math.round(2*cos(i*.79)),5,3)
  }
  pup(c,b.id,b.x,b.y-6+sin(g.t*3),b.x>g.p.x?-1:1,g.t,true)
  c.fillStyle=colors[b.id];c.fillRect(b.x-1,b.y-26+Math.round(2*sin(g.t*4)),3,3)
 }
 for(const [i,m] of g.young.entries()){
  const a=g.state.family[i]
  pup(c,m.id,m.x,m.y,m.dir,g.t,g.den||m.fear||a.carried||g.p.concealed)
  if(!a.full||m.fear){
   c.strokeStyle=m.fear?'#ff7e5f':'#ffdf8f';c.beginPath();c.arc(m.x,m.y-17,2.6,0,Math.PI*2);c.stroke()
  }
 }
}

// The young red pandas on the dry gantries are scenery. They never enter
// the party's list of adopted gliders or affect a checkpoint.
export function drawCubs(c,x,y,side,t){
 const time=still?.matches?3:t
 for(let i=0;i<3;i++){
  const size=.59+.072*i,phase=time+.41*side+1.35*i
  const progress=(time-.16*i-(side>0?.17:0))/(.79+.13*i)
  const u=min(1,max(0,progress))
  const distance=36*(1-u)*(1-u)
  const p=createPlayer(0,0)
  p.cub=true;p.grounded=true;p.facing=-side;p.hero='wanderer'
  p.clock=phase
  // The stride follows the ground distance, so the feet slow as each cub stops.
  p.run=progress<0?0:min(1,(1-u)*2.7)
  p.stride=phase*.2-distance/(size*4.2)
  p.lean=.17+.12*sin(phase*2)
  p.tuck=(1-p.run)*(.08+.4*max(0,sin(phase*2.4))**3)
  for(let j=0;j<=14;j++){
   const q=j/14,lift=(9+sin(phase*3-j*.15)*4+p.run*4)*q*q
   p.tail.push({x:side*(2+33*q),y:-7+3*sin(q*3.1)-lift})
  }
  c.save()
  c.translate(x+side*(i*40+6+distance),y)
  c.scale(size,size)
  drawPlayer(c,p,phase)
  c.restore()
 }
}
