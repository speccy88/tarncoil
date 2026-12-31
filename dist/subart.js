import {giantPart} from './giants.js'
// The landscape changes only on room entry. Keep a two-picture working set
// when crossing a border repeatedly, with no animated image decoding.
const pictures=new Map()
const {sin,cos,max,min,round,PI}=Math, tau=PI*2
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
function landscape(id){
 let asset=pictures.get(id)
 if(!asset){
  const pic=new Image()
  asset={}
  asset.ready=new Promise(resolve=>{
   pic.onload=()=>resolve(asset.image=pic)
   pic.onerror=()=>{pictures.delete(id);resolve(null)}
   pic.decoding='async'
   pic.src='assets/lands/'+id+'.webp'
  })
 }
 pictures.delete(id)
 pictures.set(id,asset)
 if(pictures.size>2)pictures.delete(pictures.keys().next().value)
 return asset
}
const dark='#121321'
function path(c,col,w,x,y,...coords){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y)
 for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
 c.stroke()
}
function disc(c,col,x,y,w,h=w,angle=0){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
}
function ring(c,col,w,x,y,r,start=0,end=tau){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,start,end);c.stroke()
}
function glow(c,col,x,y,r){
 const gradient=c.createRadialGradient(x,y,0,x,y,r)
 gradient.addColorStop(0,col+'93');gradient.addColorStop(1,col+'00')
 c.fillStyle=gradient;c.fillRect(x-r,y-r,2*r,2*r)
}
function wire(c,col,w,x,y,a,b,u,v){
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v)
 c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
// The roots attach to the same collision surfaces as the main region's plants.
// Avoid pots, poles, crawls, any illustrated props and all passage indicators.
function planted(r,plan,random){
 const occupied=[...r.platforms,...plan.protectedAreas,...plan.parts]
 const anchors=[]
 for(const surface of r.platforms){
  const {x,y,w}=surface
  if(w<50||y<52||y>518||anchors.length>=6)continue
  const h=15+random()*22
  const u=x+19+random()*(w-38)
  if(occupied.some(p=>u+18>p.x&&u-18<p.x+p.w&&y>p.y&&y-h-2<p.y+p.h))continue
  anchors.push({x:round(u),y,h,phase:random()*tau})
 }
 return anchors
}
export function prepareLand(r,plan){
 if(!r.subregion||r.den)return null
 let seed=Math.imul(r.id+37,2654435761)
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {id,start}=r.subregion,local=r.index-start
 // Choose a point of interest visible through a gap in the platforms.
 let x=480,y=160,best=-Infinity
 for(let i=0;i<35;i++){
  const u=127+random()*706,v=98+random()*318
  let score=random()*.2
  for(const p of r.platforms){
   const w=max(0,min(u+89,p.x+p.w)-max(u-89,p.x))
   const h=max(0,min(v+86,p.y+p.h)-max(v-86,p.y))
   score-=w*h/10200
  }
  if(score>best){best=score;x=round(u);y=round(v)}
 }
 return {id,local,r,x,y,asset:landscape(id),phase:random()*tau,
  plants:planted(r,plan,random),scale:.68+.45*random()}
}
// Each room looks through a different section of the landscape. Subtle broken
// highlights on the walkable edges separate them from the deeper shadows.
export function markEdges(fg,{r}){
 fg.save()
 for(const {x,y,w,solid} of r.platforms){
  if(y<=(r.top||0)||y>528)continue
  fg.fillStyle=r.palette[0]+(solid?'83':'5e')
  for(let i=4;i<w-4;i+=13)fg.fillRect(x+i,y,min(w-i,4+(i+r.id)%9),1)
 }
 fg.restore()
}
export function paintLand(c,{r,id,local,asset,x,y}){
 const pic=asset.image
 const zoom=[1,1.18,1.36,1.22,1.08,1.31,1.13,1.42][local]||1
 const scale=max(960/pic.naturalWidth,540/pic.naturalHeight)*zoom
 const w=pic.naturalWidth*scale,h=pic.naturalHeight*scale
 c.save()
 c.imageSmoothingEnabled=true
 if(local%3===2){c.translate(960,0);c.scale(-1,1)}
 c.drawImage(pic,(960-w)*((local*5%8)/7),(540-h)*((local*3%8)/7),w,h)
 c.restore()
 c.save()
 // Haze in the middle distance lightens dark silhouettes. Keep the room edges muted.
 const mist=c.createLinearGradient(0,0,0,540)
 mist.addColorStop(0,r.palette[5]+'3f')
 mist.addColorStop(.32,r.palette[1]+'19')
 mist.addColorStop(.72,r.palette[2]+'3c')
 mist.addColorStop(1,r.palette[4]+'66')
 c.fillStyle=mist;c.fillRect(0,0,960,540)
 c.globalAlpha=.25
 const n=local%3
 if(id==='aerial'||id==='rigging'){
  for(let j=0;j<4;j++){
   const y0=22+j*18-12*n
   wire(c,dark,j===2?5:2,-3,y0,300+n*140,260+47*j,965,y0-50)
  }
 }else if(id==='hoist'||id==='ridge'||id==='charcoal'){
  const u=local%2?790-n*34:105+n*34
  for(let j=0;j<4;j++){
   const dx=u+j*(j+10)
   path(c,dark,3+j,dx,0,dx,540)
   for(let v=32;v<540;v+=86)path(c,dark,4,dx-5,v,dx+5,v)
  }
 }else if(id==='cloister'||id==='wells'||id==='lagoon'){
  const width=96+12*n
  ring(c,dark,13,x,y,width)
  ring(c,r.palette[0],1,x,y,width-8)
  for(let j=0;j<16;j++){
   const a=j*tau/16
   disc(c,dark,x+cos(a)*width,y+sin(a)*width,10,7,a)
  }
 }else{
  for(let j=0;j<11;j++){
   const u=33+local*65+j*8
   path(c,dark,3,u,0,u,100+j*12,u+153,253+j*12,u+153,540)
   disc(c,r.tint,u,100+j*12,3)
  }
 }
 c.restore()
}
// Kinetic landmarks move on the same intermediate plane as the original
// background visitors. They are erased behind opaque foreground platforms.
function machinery(c,land,t){
 const {id,r,phase,local}=land,a=t*.32+phase,L=r.tint,B=r.palette[0]
 c.globalAlpha=.45
 switch(id){
  case 'hoist':{
   // Counterweights moving in opposing directions inside the lift tower.
   for(let j=-1;j<=1;j+=2){
    const x=j*31,y=j*128*sin(a)
    for(const s of [-1,1])path(c,dark,2,x+s*10,-880,x+s*10,880)
    c.fillStyle=dark;c.fillRect(x-19,y-36,38,72)
    for(let i=-30;i<34;i+=7)path(c,r.palette[3],3,x-15,y+i,x+15,y+i)
    disc(c,L,x,y-33,2)
   }
   break
  }
  case 'rigging':
   for(let j=-2;j<=2;j++){
    const u=j*25,v=sin(a*3+j)*9+u,h=59*cos(j+phase)
    wire(c,dark,2,u,-810,u-22,-139,v,h)
    disc(c,dark,v,h,4,8)
    path(c,L,1,v,h-3,v,h+5)
    if(j%2)glow(c,L,v,h,17)
   }
   break
  case 'ridge':
   // Slow extractor turning inside a fixed grille.
   ring(c,dark,9,0,0,84)
   for(let j=0;j<7;j++){
    const k=tau*j/7+a
    disc(c,dark,cos(k)*44,sin(k)*44,34,11,k+.31)
   }
   disc(c,dark,0,0,15)
   for(let j=-68;j<=68;j+=17){
    const l=Math.sqrt(84*84-j*j)
    path(c,dark,2,-l,j,l,j)
   }
   break
  case 'cloister':
   for(let j=-2;j<=2;j++){
    const x=j*49+5*sin(a+j),h=35*cos(j*6.97+phase)
    path(c,dark,2,x,-750,x,h)
    disc(c,dark,x,h,18,27)
    for(let k=-2;k<=2;k++)path(c,r.palette[3],2,x+k*5,h-16,x+k*5,h+16)
    if(j%2===0){glow(c,L,x,h,47);disc(c,B,x,h,2,6+2*sin(2*a+j))}
   }
   break
  case 'charcoal':
   for(let j=0;j<3;j++){
    const u=(j-1)*48,y=40*(j-1)
    path(c,dark,28,u,-780,u,y)
    path(c,r.palette[3],4,u-6,-780,u-6,y)
    path(c,dark,11,u-20,y,u+20,y)
    for(let k=0;k<5;k++){
     const v=(t*(112+k*3)+k*67+j*40)%164
     path(c,B+'86',1,u-6+k*3,v+y+6,u-6+k*3,v+y+31)
    }
   }
   break
  case 'wells':
   for(let j=1;j<=4;j++){
    const y=sin(a+j*.4)*18-j*21
    ring(c,L+'79',1,0,y,20+j*12)
    disc(c,B,0,y,2,7)
   }
   glow(c,L,0,-43,79)
   break
  case 'aerial':
   for(const s of [-1,1])path(c,dark,4,0,0,s*59,810)
   for(let j=0;j<18;j++){
    const y=j*30
    path(c,dark,2,-y*.073,y,(y+30)*.073,y+30)
   }
   c.rotate(-.77+.3*sin(a));ring(c,dark,7,0,-74,74,.5,PI-.5)
   path(c,dark,2,-56,-25,0,-76,55,-25)
   disc(c,B,0,-76,4);glow(c,L,0,-76,19+12*cos(5*a))
   break
  case 'lagoon':
   for(let j=0;j<4;j++){
    const px=(j-1.5)*37+9*sin(a+j),py=42*sin(j+2*a)
    wire(c,r.palette[4],3,px,py,px+73,200,86,810)
    ring(c,L,2,px,py,11);glow(c,L,px,py,25)
    disc(c,B,px,py,3,6)
   }
   break
  case 'corrosion':
   for(let j=0;j<8;j++){
    const b=j*tau/8,x=754*cos(b),y=754*sin(b)
    wire(c,dark,5+j%4,0,0,110*cos(b+a),150*sin(b),x,y)
   }
   {
    const heart=giantPart('rot'),pulse=sin(a*5)
    if(heart){
     c.globalAlpha=.72
     c.imageSmoothingEnabled=true
     c.rotate(.05*sin(a*1.8))
     const size=144+pulse*4
     c.drawImage(heart,-size/2,-size/2,size,size)
    }
   }
   break
  case 'prisms':
   for(let j=0;j<5;j++){
    const w=87-j*15
    c.rotate(.23*sin(a+.51*j))
    c.strokeStyle=j%2?L:dark;c.lineWidth=3;c.strokeRect(-w,-w,w*2,w*2)
    disc(c,B,w,-w,2.5)
   }
   break
  case 'ferrite':
   for(let j=0;j<9;j++){
    const x=(j%3-1)*44,y=(Math.floor(j/3)-1)*52+8*sin(a*3+j*.75)
    ring(c,dark,4,x,y,19)
    ring(c,L,2,x,y,15,a+j,a+j+4)
    disc(c,B,x,y,3,6,a+j)
   }
   break
  case 'switchboard':
   for(let j=-4;j<=4;j++){
    const v=18*j,x=(t*(65+j*3)+j*161+local*51+1800)%880-440
    path(c,dark,5,-1120,v,1120,v)
    path(c,L,1,x-87,v,x,v)
    path(c,B,3,x-14,v,x,v)
   }
 }
}
export function landMotion(c,land,g,time,foreground){
 const {r,x,y,phase,scale,id}=land,t=reduced?.matches?0:time
 const dx=reduced?.matches?0:round((480-g.p.x)*.045)
 c.save()
 c.translate(x+dx,y);c.scale(scale,scale)
 machinery(c,land,t)
 c.restore()
 c.save()
 const shore=id==='lagoon',up=shore||id==='wells',wind=id==='ridge'||id==='aerial'
 for(let j=0;j<32;j++){
  const u=(j*151+phase*95+dx+(wind?41:4)*t+11*sin(j+phase+t*.72)+960)%960
  const v=(j*93+(t*(7+j%11))+(phase*63))%540
  const py=up?540-v:v
  c.globalAlpha=.29+.21*sin(phase+t*1.62+j*3.1)
  if(shore)ring(c,r.palette[0],1,u,py,1+j%3)
  else if(wind)path(c,r.palette[0],1,u,py,u+3+j%5,py+1)
  else disc(c,r.palette[0],u,py,1+j%3*.48)
 }
 c.globalAlpha=1
 c.globalCompositeOperation='destination-out'
 c.drawImage(foreground,0,r.top||0)
 c.restore()
}
export function landPlants(c,land,time){
 const {r,plants,id}=land,t=reduced?.matches?0:time
 c.save()
 for(const {x,y,h,phase} of plants){
  const flex=sin(t*1.2+phase)*h*.14
  for(let i=-2;i<=2;i++){
   const u=x+i*6+flex,v=y-h*(1-.17*Math.abs(i))
   if(['prisms','switchboard','ferrite'].includes(id)){
    path(c,dark,2,x+i*2,y,x+i*2,v+7,u,v)
    disc(c,r.tint,u,v,1,1.7)
   }else{
    wire(c,r.palette[4],1.8,x+i,y,x+i*3,v+5,u,v)
    const size=id==='corrosion'?3.5:id==='cloister'?2.8:1.35
    disc(c,r.tint+'a9',u,v+2,size,3,Math.atan2(u-x,h))
   }
  }
 }
 c.restore()
}
