// The save carries only ecology and era. Room weather belongs to the active
// cycle, so revisiting a room keeps its snowpack and its vent timing.
import { roads, regions } from './world.js'

const {sin,cos,abs,min,max,round,floor,hypot,PI} = Math
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const mod=(n,d)=>(n%d+d)%d
const eras=['Dry season','Ice age','Thaw']
const climates={calm:'Still air',dust:'Sand squalls',frost:'Snowfall',wind:'Crosswinds',ash:'Hot vents',spores:'Toxic spores',flow:'Tidal current'}
const phases=['No blight','Early blight','Wildlife infected','Heavy blight']
function state(g){
  if (!g.state.climate) {
    const levels=regions.map((_,i)=>i===5 ? 2 : 0)
    g.state.climate={age:0,levels}
  }
  // Migrate the original twelve-entry weather array without changing the era.
  const levels=g.state.climate.levels
  while(levels.length<regions.length)levels.push(0)
  return g.state.climate
}
const era=s=>floor(s.age/3)%3
export function describe(g){
  const s=state(g), f=g.den?null:g.current?.climateField
  const level=s.levels[g.region], total=s.levels.filter(n=>n>0).length
  return [eras[era(s)],f?climates[f.kind]:'Sheltered',
    level<0?'Filtered':phases[level],total?total+' of '+regions.length+' regions affected':'Blight cleared'].join(' · ')
}

export function nextCycle(g) {
  const s=state(g)
  const before=s.levels
  const levels=before.map(n=>n>0?min(3,n+1):n)
  // Only one front advances each night, and only across a real regional gate.
  // A restored filter is a permanent barrier. A successful early cleanup
  // prevents outbreaks even after an era changes.
  const targets=[]
  for(const [a,b] of roads){
    if(before[a]>=2 && !before[b]) targets.push(b)
    if(before[b]>=2 && !before[a]) targets.push(a)
  }
  if(targets.length) levels[targets[s.age%targets.length]]=1
  g.state.climate={age:s.age+1,levels}
  g.exposure=null
}
function weather(r,e){
  const i=r.index
  switch(r.region){
    case 0: return i>2&&i!==11 ? (e===1?'frost':[4,6,7,8,9,13].includes(i)?'dust':'wind') : 'calm'
    case 1: return [1,6,10,14].includes(i)?'calm':'ash'
    case 2: return [2,5,7,8,10,15].includes(i)?(e===1?'frost':'wind'):'ash'
    case 3: return (e===1||i%3===0||i===14)?'frost':'wind'
    case 4: case 6: return r.water<520?'flow':'calm'
    case 5: return 'spores'
    case 8: return [2,5,9,11].includes(i)?'wind':'frost'
    case 10: return [2,6,11].includes(i)?'calm':e===1?'frost':'dust'
    case 11: return [2,4,7,8,10,12,15].includes(i)?'spores':'calm'
    case 12: return i%4===1?'calm':r.water<520?'flow':i>7?'spores':'wind'
    case 13: return r.water<520?'flow':i>11?'wind':'calm'
    case 14: return i<8?'dust':i>11?'wind':'calm'
    case 15: return i%4===1?'calm':'ash'
    case 16: return i>11?'calm':i%3===1?'wind':'frost'
    case 17: return r.water<520?'flow':i%3===2?'spores':'calm'
    case 18: return r.water<520?'flow':'calm'
    case 19: return i>=8&&i<12?'ash':'calm'
    default:return 'calm'
  }
}
const clear=(r,x,y,w,h)=>!r.platforms.some(q=>q.x<x+w&&q.x+q.w>x-w&&q.y<y&&q.y+q.h>y-h)
function fixtures(r){
  return [...r.exits,r.shelter,r.pearl,r.relic,...r.berries,...r.pipes.flatMap(v=>[v.path[0],v.path.at(-1)])].filter(Boolean)
}
const reserved=(x,y,list,w=62,h=48)=>list.some(a=>abs(a.x-x)<w&&abs(a.y-y)<h)
// Keep changes additive relative to the original plans. Only a temporary
// one-way ledge can disappear. It cannot intersect poles, ducts or masonry.
function phaseDeck(r,e,avoid){
  if(!e||r.id===0||r.region===9)return null
  const options=[]
  for(const a of r.platforms){
    if(a.y<100 || a.y>r.water+80 || a.w<46)continue
    for(const d of [-1,1]){
      const x=round(a.x+(d===1?a.w:0))+d*23,y=a.y-66
      if(x<94||x>866||y>r.water-6||reserved(x,y,avoid,80,68))continue
      if(!clear(r,x,y+23,42,72))continue
      if(r.poles.some(p=>abs(p.x-x)<56&&p.top<y+20&&p.bottom>y-46))continue
      options.push({x:x-38,y,w:76,h:7,solid:false,eraDeck:true})
    }
  }
  if(!options.length)return null
  const q=options[(r.id+e)%options.length]
  if(e===2){q.x+=9;q.w-=18}
  r.platforms.push(q)
  return q
}
function anchors(r,avoid){
  const pts=[]
  for(const a of r.platforms){
    if(a.y>r.water+2||a.y<65||a.eraDeck)continue
    for(let x=a.x+21;x<a.x+a.w-18;x+=23){
      if(x<64||x>896||reserved(x,a.y,avoid,65,52)||!clear(r,x,a.y,18,47))continue
      if(r.poles.some(p=>abs(p.x-x)<26&&p.top<a.y+16&&p.bottom>a.y-60))continue
      pts.push({x,y:a.y,solid:a.solid})
    }
  }
  pts.sort((a,b)=>(+b.solid- +a.solid)*150+(b.y-a.y)*.22+72*(sin(b.x*.019+r.id)-sin(a.x*.019+r.id)))
  const sites=[]
  for(const a of pts)if(!reserved(a.x,a.y,sites,170,104)){
    sites.push(a)
    if(sites.length===6)break
  }
  return sites
}
function piles(r){
  const flakes=[]
  for(const a of r.platforms){
    if(a.y<40||a.y>r.water)continue
    for(let x=a.x+2;x<a.x+a.w-2;x+=7){
      if(!clear(r,x,a.y,3,65))continue
      const drift=4+2*sin(x*.04+a.y*.03)+1.5*sin(x*.12)+1.25*cos(x*2.417)
      flakes.push({x,y:a.y,peak:max(1,drift),depth:.3})
    }
  }
  return flakes
}
function build(r,s){
  const e=era(s),kind=weather(r,e),avoid=fixtures(r)
  const deck=phaseDeck(r,e,avoid),sites=anchors(r,avoid)
  const vents=[],beds=[]
  if(kind==='ash'||kind==='spores'){
    const n=sites.length>=4?2:1
    for(const a of sites.slice(1,n+1)){
      if(kind==='ash'){
        let height=46
        while(height<96&&clear(r,a.x,a.y,14,height+5))height+=5
        vents.push({...a,height,offset:vents.length*2.75,phase:0,power:0})
      }else beds.push({...a,cx:a.x,cy:a.y-23,r:28})
    }
  }
  return {kind,deck,sites,vents,beds,drifts:kind==='frost'?piles(r):[],age:0,era:e,
    gust:0,jet:0,push:0,dir:r.id%2?1:-1,flow:0,travel:0,wind:0,spore:0,seed:r.id*.631}
}

export function enter(g){
  if(g.den)return
  const r=g.current,s=state(g)
  const f=r.climateField??=build(r,s)
  f.push=0
  f.level=s.levels[r.region]
  f.recover=0
}

function covered(r,p){
  return p.tunnel||r.platforms.some(a=>a.solid&&a.x-2<p.x&&p.x<a.x+a.w+2&&a.y+a.h<p.y&&a.y+a.h>p.y-135)
}
// Integrate an external drift separately from the character's voluntary
// acceleration. Clip every step against terrain. No force detaches a grip,
// pushes through a wall or walks a resting player off a ledge.
function drift(r,f,p,speed,dt){
  f.push+=(speed-f.push)*(1-Math.exp(-6*dt))
  if(p.grounded&&!p.swimming||p.onPole||p.tunnel||p.hidden||p.concealed||p.sliding||p.kick ||!speed){
    f.push=0;return
  }
  let x=p.x+f.push*dt
  const h=p.swimming?18:32
  for(const a of r.platforms){
    if(!a.solid||p.y<=a.y||p.y-h>=a.y+a.h)continue
    if(p.x<=a.x-7&&x>a.x-7)x=a.x-7
    if(p.x>=a.x+a.w+7&&x<a.x+a.w+7)x=a.x+a.w+7
  }
  p.x=clamp(x,7,(r.width??960)-7)
}
function movement(g,f,dt){
  const r=g.current,p=g.p,t=f.age
  f.gust=.13+.87*(.5+.5*sin(t*.79+f.seed))**2
  f.wind=f.dir*(.34+f.gust*.66)
  f.flow=sin(t*.53+f.seed)
  f.travel+=dt*(f.kind==='flow'?f.flow*91:f.wind*(f.kind==='dust'?350:f.kind==='frost'?103:236))
  let v=0
  if(!g.opts.peaceful&&g.grace<=0){
    if(f.kind==='flow'&&p.swimming&&p.y>r.water+13)
      v=f.flow*62*clamp((p.y-r.water-13)/37)*(g.hero==='otter' ? .38 : 1)
    else if(!p.swimming && (f.kind==='wind'||f.kind==='dust'||f.kind==='frost')&&!covered(r,p))
      v=f.wind*(f.kind==='frost'?27:40)
  }
  drift(r,f,p,v*(g.opts.gentle ? .42 : 1)*(g.pace||1),dt)
  for(const a of f.drifts){
    if(p.grounded&&abs(p.x-a.x)<10&&abs(p.y-a.y)<3)a.depth=max(.25,a.depth-70*dt)
    else a.depth=min(a.peak,a.depth+dt*(.1+.26*f.gust))
  }
}
function blight(g,f,keys,dt){
  const r=g.current,p=g.p,s=g.state.climate
  if(!f.nodeSelected){
    // Story and adoption anchors are created by other room entry handlers.
    // Resolve once on the first frame so interaction hot spots stay separate.
    const other=[g.beacon,g.nestling].filter(Boolean)
    const slot=f.sites.findIndex(a=>!reserved(a.x,a.y,other,95,78)&&![...f.beds,...f.vents].some(b=>b.x===a.x&&b.y===a.y))
    if(slot<0)f.sites=[]
    if(slot>0)[f.sites[0],f.sites[slot]]=[f.sites[slot],f.sites[0]]
    f.nodeSelected=true
  }
  const pod=f.sites[0]
  if(f.level>0&&pod&&hypot(p.x-pod.x,p.y-pod.y)<36&&!g.near()&&!g.grappling){
    g.prompt('Use to filter the blight')
    if(keys.usePressed){
      keys.usePressed=false
      const levels=s.levels.slice()
      levels[r.region]=f.level=-1
      g.state.climate={...s,levels}
      f.recover=2
      g.say('Filter restored. Blight can no longer spread through this region.',4)
      g.emit('sound','confirm')
      g.emit('climate',g.state)
    }
  }
  f.recover=max(0,f.recover-dt)
  // At maturity the luminous growth periodically disables hunters. It also
  // repels nearby flying insects, interrupting their normal feeding paths.
  if(f.level>0&&pod){
    for(const b of r.fauna.bats){
      if(b.hide||b.flee>0||hypot(b.x-pod.x,b.y-pod.y)>60+f.level*10)continue
      b.vx=86*(b.x<pod.x?-1:1)
      b.vy=-60;b.flee=.6
    }
  }
  if(f.level>=2){
    for(const h of r.fauna.hunters){
      if(h.leap||h.stunned||h.chew>0||h.nap>0)continue
      const sick=mod(f.age+h.phase*.02,9)
      if(sick<(f.level===3?2:1)){
        h.nap=.45;h.alert=h.pounce=h.windup=0
      }
    }
  }
}
const warnings={
  frost:'Freezing. Warm up under a roof or use a thermal wrap.',
  dust:'Sand exposure. Crouch or take cover.',
  ash:'Overheating. Move out of the steam and cool under cover.',
  spores:'Toxic spores. Leave the cloud or use a thermal wrap.'
}
const causes={frost:'You froze in the wind.',dust:'You were overwhelmed by the sandstorm.',ash:'You overheated near the vents.',spores:'You breathed too many spores.'}
function exposure(g,f,dt){
  const p=g.p,r=g.current,k=f.kind
  let amount=0
  f.jet=0
  for(const a of f.vents){
    a.phase=mod(f.age+a.offset,5.5)
    a.power=clamp((a.phase-3.6)*5)*clamp((5.1-a.phase)*5)
    f.jet=max(f.jet,a.power)
    if(abs(a.x-p.x)<18&&p.y<=a.y+8&&p.y>a.y-a.height*a.power)amount+=a.power*.89
  }
  for(const a of f.beds){
    a.cx=a.x+25*sin(f.age*.72+a.x)
    a.cy=a.y-23-7*cos(f.age+a.y)
    a.r=33+6*sin(f.age*1.39+a.x)+max(0,f.level)*2
    if(p.y<r.water+6 && hypot(p.x-a.cx,p.y-17-a.cy)<a.r)amount+=.185
  }
  if(!covered(r,p)&&!p.swimming){
    if(k==='ash'&&r.region===2)amount+=.035
    if(k==='frost')amount+=.035+.044*f.gust
    if(k==='dust'&&!p.crouching)amount+=max(0,f.gust-.4)*.19
  }
  if(g.opts.peaceful||g.warmth>0||p.concealed||g.grace>0||g.near())amount=0
  if(!g.exposure||amount>0&&g.exposure.kind!==k)g.exposure={kind:k,value:0,warned:false}
  const health=g.exposure
  if(amount){
    health.value=clamp(health.value+dt*amount*(g.opts.gentle ? .52 : 1))
    if(!health.warned&&health.value>.46){
      health.warned=true
      if(g.opts.hints!==false)g.say(warnings[k],3.2)
    }
    if(health.value>=1&&!p.invuln){
      g.fx('bite',p.x-p.facing*3,p.y,'Exposure',null,causes[k])
      if(!g.done)g.say(warnings[k],3.2)
      health.value=.14;health.warned=false
    }
  }else{
    const decay=g.warmth>0||g.opts.peaceful?1.5:k==='dust'&&!p.crouching&&!covered(r,p) ? .008:.13
    health.value=max(0,health.value-dt*decay)
    if(health.value<.15)health.warned=false
  }
}
export function update(g,keys,dt){
  if(g.den||g.transit||g.p.hidden||g.done)return
  const f=g.current.climateField
  if(!f)return
  f.age+=dt
  movement(g,f,dt)
  blight(g,f,keys,dt)
  exposure(g,f,dt)
}

function light(c,x,y,r,color,a){
  const glow=c.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,color);glow.addColorStop(1,color+'00')
  c.save();c.globalAlpha*=a;c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function line(c,color,width,...points){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.stroke()
}
function weatherDraw(c,r,f){
  const t=f.age,k=f.kind,a=f.gust
  if(k==='flow'){
    const depth=535-r.water
    if(depth<12)return
    c.save();c.globalAlpha=.3+.36*abs(f.flow);c.fillStyle='#b6f0e5'
    for(let i=0;i<42;i++){
      const u=(i*957%41)/41
      const x=mod(i*233.1+f.travel*(.8+u*.3),991)-15
      const y=r.water+10+u*(depth-13)+2*sin(t*1.7+.03*x)
      c.fillRect(round(x),round(y),1+round(abs(f.flow)*(3+i%12)),1)
    }
    c.restore()
    return
  }
  if(k==='ash'){
    for(const v of f.vents){
      const {x,y,phase,power,height}=v,warning=phase>2.34&&phase<3.66
      c.fillStyle='#100f1f';c.fillRect(x-14,y-4,28,8)
      c.fillStyle='#736065';c.fillRect(x-13,y-4,26,1);c.fillRect(x-13,y+3,26,1)
      const hot=warning?(.4+.6*sin(phase*6)**2):power
      c.fillStyle=hot>.6?'#ffdfa1':hot>.1?'#ed7934':'#8b4233'
      for(let i=-2;i<=2;i++)c.fillRect(x-1+i*5,y-2,3,4)
      if(hot>0)light(c,x,y-4,34,'#fa652a',.55*hot)
      const h=power*height+(warning?14:6)
      c.save()
      for(let i=0;i<32;i++){
        const u=mod(t*(1.5+power*1.6)+i*.0763,1)
        const dx=sin(i*34.71+t*.58)*(8+8*u)
        const radius=1.4+u*3.4+power*2.8
        c.globalAlpha=(1-u)*(.18+.37*hot)
        c.fillStyle=i%4===0?'#ffbe80':'#fff2dc'
        c.beginPath();c.arc(x+dx,y-3-u*h,radius,0,2*PI);c.fill()
      }
      c.restore()
    }
    return
  }
  if(k==='spores'){
    for(const b of f.beds){
      const {x,y,cx,cy,r:radius}=b
      light(c,cx,cy,radius*1.3,'#bbd642',.4)
      light(c,x,y-5,23,'#a6cc50',.42)
      for(let i=0;i<46;i++){
        const u=mod(t*.11+i*.2135,1),theta=i*3.883+t*.26
        const x1=round(cx+radius*u**.63*sin(theta)),y1=round(cy+radius*u**.63*cos(theta))
        c.fillStyle=i%3?'#eef58499':'#b8ee3e'
        c.fillRect(x1,y1,i%2+1,i%2+1)
      }
      for(let i=-2;i<=2;i++){
        const tx=x+i*7+sin(t*1.6+i*2)*2,ty=y-13-6*cos(i*.9)+i*2
        line(c,'#161726',2,x+i*3,y,tx-3,ty+6,tx,ty)
        c.fillStyle='#354520';c.fillRect(tx-3,ty-3,6,6)
        c.fillStyle='#c8d657';c.fillRect(tx-2,ty-3,4,4)
        c.fillStyle='#ebffb1';c.fillRect(tx-1,ty-3,2,1)
      }
    }
    return
  }
  if(k!=='wind'&&k!=='dust'&&k!=='frost')return
  const frost=k==='frost',dust=k==='dust'
  const view=c.getTransform?.(),dx=view?.e??0,dy=view?.f??0
  if(frost||dust){
    c.save();c.globalAlpha=(.025+a*(dust ? .16 : .085))
    c.fillStyle=frost?'#b9dfff':'#fcb55d';c.fillRect(-dx,-dy,960,540)
    c.restore()
  }
  if(frost)for(const m of f.drifts){
    const d=round(m.depth)
    if(d<=0)continue
    c.fillStyle='#b3d1ea';c.fillRect(m.x-3,m.y-d,7,d+1)
    c.fillStyle='#f3f9ff';c.fillRect(m.x-3,m.y-d,7,1)
    if(d>4){c.fillStyle='#799dbb';c.fillRect(m.x-1,m.y+1,1,2+floor(d/2))}
  }
  c.save()
  c.translate(-dx,-dy)
  const count=frost?123:dust?95:22
  for(let i=0;i<count;i++){
    const scale=.53+(i*29%39)*.018
    const x=mod(i*547.17+f.travel*scale+sin(i*51+t)*6,1017)-36
    const y=mod(i*103.51+t*scale*(frost?58:dust?8.6:0)+sin(t*.76+i*1.39)*7,566)-12
    c.globalAlpha=(.24+a*.53)*scale
    c.fillStyle=frost?'#faffff':dust?'#ffd69b':'#f7f4ea'
    const w=frost?2:dust?1+round((i%9)*a):8+round(22*a)
    c.fillRect(round(x),round(y),w,frost&&i%3?2:1)
    if(i%15===2&&!frost)c.fillRect(round(x)-1,round(y)+1,3,1)
  }
  c.restore()
}
function braces(c,f){
  if(!f.deck)return
  const {x,y,w}=f.deck
  if(f.era===1){
    c.fillStyle='#daeffd';c.fillRect(x,y-1,w,2)
    for(let i=3;i<w;i+=7){
      const n=(i*13)%21+3
      line(c,'#9fc1e3cc',2,x+i,y+3,x+i-1,y+3+n)
      line(c,'#e8fdff',1,x+i-1,y+5,x+i-1,y+3+n)
    }
  }else{
    c.fillStyle='#c48354';c.fillRect(x,y,w,1)
    for(let i=4;i<w;i+=9){
      const n=i%14+8
      line(c,'#131620',2,x+i,y+2,x+i+4,y+8,x+i+3,y+n,x+i+2*sin(f.age+i),y+n+3)
    }
  }
}
function colony(c,r,f){
  const pod=f.sites[0]
  if(!pod||!f.level)return
  const t=f.age,{x,y}=pod,healthy=f.level<0
  const color=healthy?'#75e6c9':'#f75c9b'
  if(!healthy){
    for(let j=0;j<f.level;j++){
      const root=f.sites[j]
      if(!root)continue
      for(let i=-3;i<=3;i++){
        const u=root.x+i*7, v=root.y+4, tick=sin(i+t*1.8),h=i===0?14:2+abs(i)*4+tick*3
        line(c,'#301e32',3,root.x,root.y,u,v,u+tick*3,v+h*.7,u-3+tick*4,v+h)
        c.fillStyle='#a73462';c.fillRect(round(u+tick*3)-1,round(v+h*.7),2,3)
        c.fillStyle='#f08996';c.fillRect(round(u+tick*4)-4,round(v+h),2,2)
      }
    }
    if(f.level>=2)for(const h of r.fauna.hunters){
      const pulse=.44+.25*sin(t*4)
      for(let j=0;j<f.level+1;j++){
        const a=h.spine[2+j*3]
        if(!a)continue
        const u=round(a.x),v=round(a.y-5)
        c.fillStyle='#571847';c.fillRect(u-3,v-3,6,5)
        c.fillStyle=color;c.fillRect(u-2,v-4,4,4)
        c.fillStyle='#ffebc9';c.fillRect(u-1,v-3,2,2)
        if(!j)light(c,u,v,20,color,pulse)
      }
    }
  }
  c.fillStyle='#131625';c.fillRect(x-10,y-4,20,5);c.fillRect(x-6,y-20,12,18)
  c.fillStyle='#4a5661';c.fillRect(x-8,y-18,16,10)
  for(let i=-1;i<=1;i++)line(c,'#141927',2,x+i*4,y-17,x+i*4,y-8)
  light(c,x,y-22,39,color,.52+.15*sin(t*3))
  line(c,'#141927',6,x-9,y-23,x-5,y-28,x+5,y-28,x+9,y-23,x+5,y-18,x-5,y-18,x-9,y-23)
  line(c,color,2,x-9,y-23,x-5,y-28,x+5,y-28,x+9,y-23,x+5,y-18,x-5,y-18,x-9,y-23)
  c.fillStyle=healthy?'#c2fff2':'#ffd3da';c.fillRect(x-2,y-25,4,4)
  if(f.recover>0){
    c.save();c.globalAlpha=f.recover*.45;c.strokeStyle=color;c.lineWidth=1.5
    c.beginPath();c.arc(x,y-22,10+(2-f.recover)*83,0,2*PI);c.stroke()
    c.restore()
  }
}
const tint={ash:'#ff9a53',frost:'#a6eeff',dust:'#f5cd85',spores:'#cae563'}
export function draw(c,g){
  const r=g.current,f=r?.climateField
  if(g.den||!f)return
  c.save()
  braces(c,f)
  weatherDraw(c,r,f)
  colony(c,r,f)
  const h=g.exposure
  if(h?.value>.09&&!g.p.hidden&&!g.opts.peaceful){
    const view=c.getTransform?.(),dx=view?.e??0,dy=view?.f??0
    const color=tint[h.kind]||'#c9e6ed',x=round(g.p.x),y=round(max(9-dy,g.p.y-46))
    light(c,x,g.p.y-10,42,color,h.value*.39)
    c.fillStyle='#101725d8';c.fillRect(x-16,y-1,32,5)
    c.fillStyle=color;c.fillRect(x-15,y,round(30*h.value),3)
    if(h.value>.48){
      const v=clamp((h.value-.48)/.52)
      c.globalAlpha=v*.33
      c.translate(-dx,-dy)
      const rim=c.createRadialGradient(480,270,220,480,270,540)
      rim.addColorStop(0,color+'00');rim.addColorStop(1,color)
      c.fillStyle=rim;c.fillRect(0,0,960,540)
    }
  }
  c.restore()
}
