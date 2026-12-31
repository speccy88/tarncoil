import {statue} from './abilities.js'
import {cells} from './biome-cells.js'
import {regions} from './world.js'

const {min,max,abs,sin,cos,round,floor,PI}=Math
const clamp=(x,l=0,h=1)=>min(h,max(l,x))
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const phase=t=>reduced?.matches?0:t

// A landmark is chosen from the actual room's function. It stays in place
// on a revisit, independently of random creatures, cycle number and save data.
const firstTower=[
 [0,3,4,7,9,10,13,15], [0,5,8,9,12,13,14], [0,2,3,5,7,8,10,13,15],
 [0,2,5,8,11,12,14], [0,1,3,5,7,9,12,13,14], [1,2,4,5,8,9,10,13,15],
 [0,2,4,6,8,13,15], [0,2,4,7,8,10,14], [0,1,2,4,7,8,11,13,15],
 [1,3,4,6,8,11,13,15], [0,3,5,7,8,10,12,14], [0,1,3,4,5,7,11,13]
]
const wet=new Set([4,6,11,13,18])
// 2x2 prop atlas with a four-pixel gutter.
const frontierClips=[[4,4,376,376],[388,4,376,376],[4,388,376,376],[388,388,376,376]]
const color=['#b5e181','#cb8856','#f88456','#d1b3fd','#67c5fc','#d3ea65',
 '#92e4c9','#ba9cfc','#ffb4ce','#ff7758','#ec9053','#ffbf5e',
 '#aff68c','#8df4ff','#ffb973','#ff664b','#a4ebff','#eeb6ff','#96f8f3','#f2c891']
const wildness=[6,3,4,4,4,5,6,4,3,4,7,3,7,5,3,3,4,7,4,4]
const traversal={2:72,3:53,4:56,6:43,8:38,13:58,16:94,18:42,19:69}
const driftRate=[.49,.31,.25,.18,.36,.48,.23,.37,.21,.34,.47,.19,.48,.35,.49,.52,.32,.25,.21,.45]
const speciesSize=[39,44,61,68,77,36,94,51,81,41,43,61,56,78,41,53,78,59,108,70]
// Centiseconds, identical to the GIF delays. The animation clock selects
// a transparent RGBA frame from the same strip on every browser.
const clocks=[4,10,13,15,[18,11,11,19,11,10],7,[24,15,12,19,14,16],9,18,12,5,[40,20,18,32,22,28]]
export function wingFrame(region,t){
 const dt=clocks[region]
 if(!dt)return 0
 if(typeof dt==='number')return floor(t*100/dt)%6
 let n=t*100%dt.reduce((a,b)=>a+b,0)
 for(let i=0;i<6;i++){n-=dt[i];if(n<0)return i}
 return 0
}
const cache=new Map()
function texture(url){
 return new Promise(resolve=>{
  const i=new Image()
  i.onload=()=>resolve(i);i.onerror=()=>resolve(null)
  i.src=url
 })
}
const frontierURL='assets/frontier/'
function art(region,visitors){
 const code=regions[region].code
 const remote=region>=12,path=remote?frontierURL+'prop'+(region-12):'assets/biomes/'+code
 let asset=cache.get(code)
 if(!asset){
  asset={}
  asset.ready=texture(path+'.webp').then(image=>asset.image=image)
 }
 cache.delete(code);cache.set(code,asset)
 // Avoid the animated GIF → VideoFrame → ImageBitmap path. Some mobile
 // decoders output opaque black instead of the transparent disposal area.
 if(visitors)asset.load??=texture(remote?frontierURL+(region<16?'flynorth':'flysouth')+'.webp':path+'-fly.png').then(strip=>asset.strip=strip)
 if(cache.size>3){
  cache.delete(cache.keys().next().value)
 }
 return asset
}
function seedFor(id){
 let n=Math.imul(0x9e3779b1,id+11)
 return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296}
}
const intersects=(a,b,p=0)=>a.x+a.w+p>b.x&&a.x<b.x+b.w+p&&a.y+a.h+p>b.y&&a.y<b.y+b.h+p
const overlap=(a,b)=>max(0,min(a.x+a.w,b.x+b.w)-max(a.x,b.x))*max(0,min(a.y+a.h,b.y+b.h)-max(a.y,b.y))
function keepClear(r,beacon){
 const points=[statue(r),...r.exits,r.shelter,r.pearl,r.relic,beacon,...r.berries,...r.beds||[],
  ...r.pipes.flatMap(p=>[p.path[0],p.path.at(-1)]),...r.climateField?.vents||[]]
 if(r.id===0)points.push({x:133,y:441})
 return points.filter(Boolean).map(p=>({x:p.x-24,y:p.y-47,w:48,h:56})).concat(
  r.poles.map(p=>({x:p.x-9,y:p.top-15,w:18,h:p.bottom-p.top+21})),
  r.berries.filter(p=>p.stem).map(p=>({x:p.x-7,y:p.stem,w:14,h:p.y-p.stem})))
}
// Test each attachment against actual solids, poles, pipe mouths, food and
// existing cover. This is a rendering plan, never an extra collision layer.
export function planScenery(r,beacon){
 if(r.den)return null
 const region=r.region,idx=r.index,R=seedFor(r.id),clips=region>=12?frontierClips:cells[region]
 const W=r.width||960,T=r.top||0
 const protectedAreas=keepClear(r,beacon),parts=[],towers=[]
 const above=[...r.platforms,{x:0,y:T-15,w:W,h:15,solid:true}]
 function attach(slot,requested,hanging=false,front=false){
  const [, ,sw,sh]=clips[slot],plant=slot===3||slot===4||region>=12&&slot===0
  let winner=null,high=-Infinity
  for(const p of hanging?above:r.platforms){
   const base=hanging?p.y+p.h:p.y
   if(base<T+(hanging?0:52)||base>(hanging?347:516)||p.w<34||(!p.solid&&hanging&&p.h<15))continue
   const size=min(requested,p.w*(plant?1.17:1.03))
   const h=round(size*sh/max(sw,sh)),w=round(size*sw/max(sw,sh))
   const y=hanging?base:base-h
   if(y<T+9&&!hanging||size<requested*.47||y+h>526)continue
   const l=max(6,p.x+2),end=min(W-6,p.x+p.w-2)
   if(end-l<w*.74)continue
   const spots=max(1,floor((end-l-w)/27)+2),start=(l+end-w)*.5
   for(let j=0;j<spots;j++){
    const x=round(spots===1?start:l+(end-l-w)*j/(spots-1))
    const a={x,y,w,h}
    if(x<0||x+w>W||r.platforms.some(q=>intersects(a,q))||protectedAreas.some(q=>intersects(a,q,2))||
       parts.some(q=>intersects(a,q,10)))continue
    const cx=x+w*.5
    let score=R()*1.35+size/requested*.6+(p.solid?.34:0)
    if(hanging)score+=(1-(base-T)/(350-T))*.65
    else if(front)score+=abs(cx-W/2)/410+(base-220)*.003
    else if(!plant)score+=abs(cx-W/2)/690
    else score+=base/940
    if(region===6&&slot===4)score+=base>r.water?1.8:-.5
    if(parts.some(q=>q.slot===slot&&abs(q.x-x)<176))score-=1.1
    if(score>high){high=score;winner={...a,slot,hanging,plant,front}}
   }
  }
  if(winner){
   const a=winner
   a.flip=R()<.5;a.phase=R()*PI*2;a.seed=R()
   a.root=slot===4&&region===0?.23:slot===4&&region===8?.19:slot===3&&region===9?.38:.5
   parts.push(a)
  }
 }
 if(region>=12){
  attach(2,round(87+R()*58),true)
  attach(1,round(79+R()*43))
  if(W>1120||T<0||idx%3===2)attach(2,round(56+R()*39),true)
  if(W>1300||T<-220)attach(1,round(55+R()*24))
  const n=wildness[region]+round((W-960-T)/190)+idx%2
  for(let i=0;i<n;i++){
   const slot=(i+idx)%3===0?3:0
   attach(slot,round((i<2?46:23)+R()*31),false,i===0||i===5)
  }
 }else{
  const ceiling=idx%3===0?2:idx%3===1?7:(region%2===0?2:7)
  attach(ceiling,round(82+R()*53),true)
  if((idx+region)%3!==1)attach(9-ceiling,round(48+R()*44),true)
  const mainProp=(idx+floor(idx/3)+region)%2?6:5
  attach(mainProp,round(47+R()*35))
  if((idx+region)%4===1)attach(11-mainProp,round(35+R()*23))
  const n=wildness[region]+(idx%3)-1
  for(let i=0;i<n;i++){
   const size=i===0?54+R()*23:i===1?43+R()*16:23+R()*28
   attach(3+(i+idx+region)%2,round(size),false,i===0||i===4)
  }
  // Favor silhouettes visible through gaps. Fade their lower parts into the
  // atmosphere, so the distant skyline never reads as another walkable ledge.
  function skyline(slot,secondary){
   const [, ,sw,sh]=clips[slot]
   const h=round(secondary?146+R()*118:291+R()*110)
   const w=round(h*sw/sh)
   let best=-Infinity,chosen
   for(let i=0;i<26;i++){
    const cx=117+R()*726
    const y=round((secondary?138:26)+R()*(secondary?190:138))
    const a={x:round(cx-w/2),y,w,h}
    const window={x:a.x+w*.12,y,w:w*.76,h:h*.67}
    let score=R()*.57+abs(480-cx)*.00052
    for(const p of r.platforms)score-=overlap(window,p)/(window.w*window.h)*2.6
    if(towers.length)score-=overlap(a,towers[0])/(w*h)*3
    if(score>best){chosen=a;best=score}
   }
   towers.push({...chosen,slot,flip:R()<.5,secondary})
  }
  const main=firstTower[region].includes(idx)?0:1
  skyline(main,false)
  if((idx+region)%4===0&&!r.hidden)skyline(1-main,true)
 }
 const aquatic=wet.has(region)
 const visitors=aquatic?r.water<444:(idx!==15&&(idx+region*3)%5!==4)
 let best=-Infinity,lane=142
 for(let y=aquatic?r.water+36:T+58;y<(aquatic?505:min(r.water-30,380));y+=24){
  const strip={x:120,y:y-17,w:W-240,h:34}
  const score=R()*.22-r.platforms.reduce((s,p)=>s+overlap(p,strip),0)/((W-240)*34)-(aquatic?0:(y-T)/1200)
  if(score>best){lane=y;best=score}
 }
 return {r,region,idx,clips,towers,parts,visitors,aquatic,lane,protectedAreas,
   sign:R()<.5?1:-1,phase:R()*PI*2,size:speciesSize[region]*(.85+R()*.34)}
}
export function prepareScenery(r,beacon){
 const a=planScenery(r,beacon)
 if(a)a.art=art(a.region,a.visitors)
 return a
}

function blit(c,scene,slot,x,y,w,h,flip){
 if(flip){c.translate(2*x+w,0);c.scale(-1,1)}
 c.drawImage(scene.art.image,...scene.clips[slot],x,y,w,h)
}
let hazeLayer
export function skyline(c,scene){
 if(!scene?.art.image||!scene.towers.length)return
 if(!hazeLayer){
  const el=document.createElement('canvas');el.width=540;el.height=430
  hazeLayer=el.getContext('2d')
 }
 const b=hazeLayer
 for(let i=scene.towers.length-1;i>=0;i--){
  const q=scene.towers[i],{x,y,w,h,slot,flip,secondary}=q
  b.clearRect(0,0,540,430)
  b.save()
  b.imageSmoothingEnabled=true
  blit(b,scene,slot,0,0,w,h,flip)
  b.restore()
  b.save()
  b.globalCompositeOperation='source-atop'
  b.fillStyle=scene.r.palette[3];b.globalAlpha=secondary?.5:.22
  b.fillRect(0,0,w,h)
  b.globalCompositeOperation='destination-in'
  const fog=b.createLinearGradient(0,0,0,h)
  fog.addColorStop(0,'#fff');fog.addColorStop(.42,'#fffffff5')
  fog.addColorStop(.74,'#ffffff8c');fog.addColorStop(1,'#fff0')
  b.fillStyle=fog;b.globalAlpha=1;b.fillRect(0,0,w,h);b.restore()
  c.save()
  c.globalAlpha=secondary?.38:scene.r.hidden?.47:.68
  c.drawImage(b.canvas,0,0,w,h,x,y,w,h)
  c.restore()
 }
}
function aura(c,x,y,s,ink,alpha){
 const fill=c.createRadialGradient(x,y,0,x,y,s)
 fill.addColorStop(0,ink);fill.addColorStop(1,ink+'00')
 c.save();c.fillStyle=fill;c.globalAlpha*=alpha
 c.fillRect(x-s,y-s,s*2,s*2);c.restore()
}
// The existing foreground mask in drawDistance occludes the visitors behind
// wall segments and poles. Their movements are scenery and have no hitboxes.
export function visitor(c,s,g,time){
 if(s?.moth)s.moth=null
 if(!s?.visitors||!s.art.strip)return
 const {region:r,sign,phase:seed,size,aquatic}=s,t=phase(time)
 const level=s.r.water,W=s.r.width||960
 if(aquatic&&level>450)return
 const height=aquatic?max(level+size*.28,s.lane):s.lane
 const drift=seed+t*driftRate[r],speed=traversal[r]
 let x,y,dir
 if(speed){
  const path=(s.idx*239+r*37+time*speed+seed*53)%(W+480)-240
  x=reduced?.matches?W*.35+sin(seed)*203:sign>0?path:W-path
  if(x<-size||x>W+size)return
  dir=sign
  y=height+sin(drift*1.61)*(aquatic?13:31)+sin(drift*4.23)*(aquatic?5:7)
 }else{
  const anchor=W*.5+sign*162+55*sin(seed)
  x=anchor+(r===11?46:r===1?118:160)*sin(drift)+27*sin(drift*2.2)
  dir=cos(drift)>0?1:-1
  y=height+(aquatic?13:32)*cos(drift*1.71)+sin(t*2.8+seed)*5
 }
 if(aquatic)y=clamp(y,level+size*.31,510)
 else if(y>level-12)return
 if(r===7&&!s.r.platforms.some(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h))s.moth={x,y}
 const gliding=(r===3||r===8||r===2)&&cos(drift*1.45)>.2
 const f=gliding?2:wingFrame(r,t+seed)
 const img=s.art.strip
 c.save()
 c.imageSmoothingEnabled=true
 c.globalAlpha=(r===7||r===9||r===11?.84:.67)*(.48+.52*clamp((Math.hypot(g.p.x-x,g.p.y-16-y)-24)/78))
 c.translate(round(x),round(y))
 if(aquatic){c.beginPath();c.rect(-size,level-y,size*2,540-level);c.clip()}
 c.scale(dir,1)
 if(r===7||r===9||r===11||r===1)aura(c,0,0,size*.72,color[r],.32+.06*sin(2*t))
 if(r>=12){
  // Follow the tangent of the swimming or flying path. A small afterglow
  // tracks the beetles and eels while the rest keep clean silhouettes.
  const tile=r-12
  c.rotate(reduced?.matches?0:(aquatic?.14:.21)*cos(drift*1.61))
  if(r===15||r===17||r===18){
   aura(c,-size*.24,0,size*.64,color[r],.27+.08*sin(t*3+seed))
   c.fillStyle=color[r]
   for(let i=0;i<3;i++){
    const trail=(seed+i/3+t*.59)%1
    c.fillRect(-size*(.46+trail*.37),sin(9*trail+seed)*size*.05,1.5*(1-trail),1.5*(1-trail))
   }
  }
  c.drawImage(img,192*(tile%2),192*((tile>>1)%2),192,192,-size*.5,-size*.5,size,size)
 }else c.drawImage(img,128*f,0,128,128,-size*.5,-size*.5,size,size)
 c.restore()
}
// Individual blades and stalks are curved about stationary roots. Wind, fluid
// currents and the player's movement affect their tips, never their footing.
function fronds(c,s,a,g,t){
 const r=s.region,water=a.y+a.h>g.current.water,ink=color[r]
 const field=s.r.climateField
 const u=a.x+a.w*(a.flip?1-a.root:a.root),v=a.y+a.h
 const wind=water?(field?.flow||0)*.42+sin(t*1.9+u*.012)*.55:
   (field?.wind||0)*.47+(.31+(g.darkness||0)*.43)*sin(t*1.68+u*.011)+.16*sin(t*2.8+u*.025)
 const d=g.p.x-u,reach=clamp(1-abs(d)/(a.w*.75))*clamp(1-abs(g.p.y-v)/40)
 const bend=reduced?.matches?0:wind+.82*reach*clamp(-d/7,-1,1)
 const n=r===9?5:8
 c.save()
 c.lineCap='round'
 for(let i=0;i<n;i++){
  const q=i/(n-1)-.5
  const h=a.h*(.5+.62*(.5+.5*sin(a.phase*65+i*17.22)))
  const x=u+q*a.w*.26
  const flex=clamp(h*.34,2,16)*(bend+(reduced?.matches?0:.18*sin(t*2.34+a.phase+i*.47)))
  const tx=x+q*a.w*.66+flex,ty=v-h+abs(flex)*.19
  c.beginPath()
  c.moveTo(x,v)
  c.quadraticCurveTo(x+q*a.w*.18+flex*.16,v-h*.64,tx,ty)
  c.lineWidth=i%2?1:.8
  c.strokeStyle=i%2?ink+'a2':'#101724cf';c.stroke()
  if(i%3===0){
   c.fillStyle=ink
   if([4,7,9,11].includes(r)){
    c.fillRect(round(tx),round(ty),1.45,1.45)
   }else{
    c.beginPath();c.ellipse(tx,ty,.96,h*.055,clamp(q*.73+flex*.06,-1.2,1.2),0,PI*2);c.fill()
   }
  }
 }
 c.restore()
}
export function details(c,s,g,time,front){
 if(!s?.art.image)return
 const t=phase(time)
 c.save()
 c.imageSmoothingEnabled=true
 for(const a of s.parts){
  if(a.front!==front)continue
  c.save()
  const {x,y,w,h,slot,flip}=a
  const d=Math.hypot(g.p.x-(x+w*.5),g.p.y-16-(y+h*.5))
  c.globalAlpha=front?.92*clamp((d-w*.23)/35,.16):a.plant?.92:a.hanging?.79:.78
  c.save()
  // Metalwork remains rigid. Only loose chains have a small pendulum motion.
  if(a.hanging&&(s.region===1||s.region===7||s.region===11||s.region>=12)&&!reduced?.matches){
   const m=x+w/2
   c.translate(m,y);c.rotate(.022*sin(t*1.32+a.phase));c.translate(-m,-y)
  }
  blit(c,s,slot,x,a.hanging?y-3:y+2,w,h,flip)
  c.restore()
  if(a.plant){
   if(s.region<12||slot===0&&[12,13,17].includes(s.region))fronds(c,s,a,g,t)
   // Tiny moving particles originate at the plants themselves. Keep them
   // below the surface in water, and out of the reeds used as hiding places.
   const aquatic=y+h>s.r.water
   if(s.region===7||s.region===9||s.region===11||s.region>=12&&slot===3){
    aura(c,x+w*.5,y+h*.48,h*.78,color[s.region],.21+.07*cos(t*2.1+a.phase))
   }
   if(!reduced?.matches&&w>=30&&(aquatic||s.region>=12&&slot===3||[0,2,5,7,9,10,11].includes(s.region))){
    const k=(t*(aquatic?.36:.20)+a.seed*18)%1
    const v=y+h*.47-(aquatic?68:38)*k
    const u=x+w*.48+sin(k*6+a.phase)*7+(!aquatic?k*s.sign*9:0)
    c.globalAlpha*=.71*sin(PI*k)
    if(aquatic&&v>s.r.water+1){
     c.strokeStyle='#b7edfa';c.lineWidth=.64;c.beginPath();c.arc(u,v,1.25+.6*k,0,PI*2);c.stroke()
    }else if(!aquatic){
     c.fillStyle=color[s.region];c.fillRect(round(u),round(v),1.5,1.5)
    }
   }
  }
  else if(a.hanging){
   const glow=slot===7?({1:[.50,.78],2:[.49,.62],7:[.41,.36]})[s.region]:null
   if(glow)aura(c,x+w*(flip?1-glow[0]:glow[0]),y+h*glow[1],w*.54,color[s.region],.32+.05*sin(t*2.7+a.phase))
   if(!reduced?.matches&&[0,4,5,6,7,12,13,17,18].includes(s.region)){
    const u=(t*(.28+a.seed*.15)+a.phase)%1
    const off=x+w*.46+sin(a.phase)*w*.17
    const pos=y+h*.93+45*u*u
    if(pos<s.r.water&&!s.r.platforms.some(p=>off>p.x&&off<p.x+p.w&&pos>p.y&&pos<p.y+p.h)){
     c.globalAlpha*=sin(u*PI)*.84;c.fillStyle=s.region===5?'#caee85':'#c7faff';c.fillRect(off,pos,1,1+3*u)
    }
   }
  }
  c.restore()
 }
 c.restore()
}
// Each region grows a different trio. Room and planting order are stable
// across visits, seasons and saves, even after a neighbouring fruit is eaten.
const orchards=[
 [0,1,2],[0,1,3],[0,1,5],[0,3,4],[1,2,3],
 [2,4,5],[1,3,5],[1,3,4],[1,2,4],[0,3,5],
 [1,2,5],[0,1,4],[0,2,5],[2,3,5],[0,2,3],
 [0,4,5],[3,4,5],[0,2,4],[2,3,4],[1,4,5]
]
export function fruitSlot(room,index){
 const offset=room.index*2+room.region+(room.region>=12?floor(room.index/3):0)
 return orchards[room.region][(offset+index)%3]
}

// Compile only painted pixels into horizontal runs, grouped by ink.
// No background fill, texture decoding or bitmap alpha compositing on iOS.
function crop(shade,mid,skin,light,shine,rows){
 const inks={x:'#231831',s:'#245049',g:'#519852',l:'#a4dc63',h:'#e4ff9e',
  1:shade,2:mid,3:skin,4:light,5:shine,6:'#fffef3'}
 const runs=new Map()
 rows.forEach((row,y)=>{
  for(let x=0;x<row.length;){
   const ink=inks[row[x]],start=x++
   while(row[x]===row[start])x++
   if(!ink)continue
   if(!runs.has(ink))runs.set(ink,[])
   runs.get(ink).push([start-8,y-11,x-start])
  }
 })
 return {skin,runs}
}
const crops=[
 // Scarlet strawberry
 crop('#801537','#d32244','#ff4053','#ff8272','#ffe59d',[
  '.......xx........',
  '...xxx.xgx..xxx..',
  '..xhlgxlgxxglhx..',
  '...xglggggglgx...',
  '....xsglglgsx....',
  '..xxlgssgssglxx..',
  '.x45x234s432x42x.',
  '.x5644443343332x.',
  '.x6433543333532x.',
  '.x4333233533221x.',
  '..x35333323332x..',
  '..x32335333521x..',
  '...x333235322x...',
  '...x253332221x...',
  '....x2233521x....',
  '.....x25221x.....',
  '......x221x......',
  '.......x1x.......',
  '........x........'
 ]),
 // Honey pear
 crop('#994226','#ea8521','#ffbf26','#ffdf55','#fff598',[
  '........xx.......',
  '.......xgx.xxxxx.',
  '.......xsxxgllhx.',
  '.......xsxllggx..',
  '.......xsgssxx...',
  '......x5432x.....',
  '......x5432x.....',
  '.....x564432x....',
  '.....x654332x....',
  '....x55443332x...',
  '...x5544433332x..',
  '..x564444333321x.',
  '..x654443333231x.',
  '..x544433333321x.',
  '..x443333332221x.',
  '..x332333322212x.',
  '...x2332222212x..',
  '....x21221112x...',
  '.....xxx1xxx.....'
 ]),
 // Mint grapes
 crop('#136352','#12a663','#48eb80','#98ff95','#e7ffac',[
  '.....xx..........',
  '...xxglx.xx......',
  '..xhllgxxgx......',
  '...xgggsxgxx.....',
  '....xxxsggllhxx..',
  '...xx..xsxgglgx..',
  '..x543xx45xxxx...',
  '.x5643246332145x.',
  '.x4332133321263x.',
  '.x2321122211232x.',
  '..x11x5432x211x..',
  '...x456432153x...',
  '...x632321432x...',
  '...x321112322x...',
  '....x1x54321x....',
  '.....x56321x.....',
  '.....x33221x.....',
  '......x221x......',
  '.......xxx.......'
 ]),
 // Blue plum
 crop('#302372','#3b52cd','#428dff','#4edbff','#99f9ff',[
  '.........xx......',
  '....xxxx.xgx.....',
  '...xhllgxsgx.....',
  '....xgglgssx.....',
  '.....xxxgsxx.....',
  '.....x443213xx...',
  '...xx554432232x..',
  '..x456643322322x.',
  '..x564433322322x.',
  '.x45443333222221x',
  '.x44333332222221x',
  '.x43333332222221x',
  '..x333332222221x.',
  '..x333322222121x.',
  '...x3222221113x..',
  '....x22111113x...',
  '.....xx2332xx....',
  '.......xxxx......'
 ]),
 // Violet fig
 crop('#632475','#a230be','#d95aff','#f99af8','#ffdeee',[
  '.......xx........',
  '...xxxxxlx.......',
  '..xhllgsxgx......',
  '...xggssxgxx.....',
  '....xxxxsllghx...',
  '......x44xgggx...',
  '......x542xxx....',
  '.....x54322x.....',
  '....x5434322x....',
  '...x564343232x...',
  '..x56433423322x..',
  '..x54334332321x..',
  '.x5433343323221x.',
  '.x4332343323221x.',
  '.x3322333222221x.',
  '..x32233222221x..',
  '...x222322211x...',
  '....x2112121x....',
  '.....xxxxxxx.....'
 ]),
 // Tangerine
 crop('#993326','#de5217','#ff8222','#ffb839','#ffe693',[
  '.........xx......',
  '.......xxgx......',
  '..xxxxxlgsxxxx...',
  '.xhllgggggllghx..',
  '..xsgsglgsggsx...',
  '...xxsgsgsxxx....',
  '..x45443342332x..',
  '.x4565443433322x.',
  'x456544334333322x',
  'x454443334333322x',
  'x444333333333222x',
  'x343333333332222x',
  'x332333332322221x',
  '.x3333223322213x.',
  '..x22222221113x..',
  '...xx2111123xx...',
  '.....xxxxxxx.....'
 ])
]
export function fruit(c,room,b,i,time){
 const t=phase(time),{skin,runs}=crops[fruitSlot(room,i)]
 const sway=reduced?.matches?0:sin(t*1.34+b.x)*(b.stem?2:.65)
 const x=round(b.x+3+sway),y=round(b.y-18),top=y-11
 c.save()
 aura(c,x,y,23,skin,.38+.09*sin(t*2.6+b.x))
 c.strokeStyle='#141d2b';c.lineWidth=2.3;c.beginPath()
 if(b.stem){
  c.moveTo(b.x+1,b.stem)
  c.quadraticCurveTo(b.x+sway*.6,(b.stem+top)/2,x,top+3)
 }else{
  c.moveTo(b.x,b.y);c.bezierCurveTo(b.x-6,b.y-7,b.x-14,top-2,x,top+2)
 }
 c.stroke()
 c.strokeStyle='#83bd78';c.lineWidth=1.2;c.beginPath()
 c.moveTo(b.x+(b.stem?1:0),b.stem||b.y-2)
 c.lineTo(b.x+(b.stem?6:-6),b.stem?b.stem+6:b.y-6)
 c.lineTo(b.x+(b.stem?5:-9),b.stem?b.stem+10:b.y-10);c.stroke()
 for(const [ink,spans] of runs){
  c.fillStyle=ink
  for(const [u,v,w] of spans)c.fillRect(x+u,y+v,w,1)
 }
 c.restore()
}
