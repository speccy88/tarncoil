import {signal} from './dusk-art.js'
import {bearing} from './signal.js'
import {powered,plateHere,pressGate,rubbed,puzzleAt,symbols} from './engravings.js'
import {sealPath,abilities} from './abilities.js'
import {regions,roomId} from './world.js'
import {cabin,hatchSign} from './cabin.js'
import {sealed} from './shrine-art.js'
// Pipework is painted into the static foreground. Lamps, edge markers,
// the travelling marker and shelter seal are drawn on every frame.
const marked=g=>g.opts?.signal===undefined?(g.opts?.hints===false?null:g.marked):bearing(g)?.gate
const black='#070812',iron='#252634',rim='#42404c'
const rgba=(c,x,y,w,h,s)=>{c.fillStyle=s;c.fillRect(Math.round(x),Math.round(y),w,h)}
function light(c,x,y,r,color,a){
 const gr=c.createRadialGradient(x,y,0,x,y,r)
 gr.addColorStop(0,color);gr.addColorStop(1,color+'00')
 c.save();c.fillStyle=gr;c.globalAlpha=a;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function stroke(c,points,col,w=1){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath()
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.stroke()
}
function ring(c,x,y,r,col,w=1){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
}
function gear(c,x,y,r,rot=0){
 c.save();c.translate(x,y);c.rotate(rot)
 for(let a=0;a<18;a++){
  c.rotate(Math.PI/9)
  rgba(c,-r*.095,-r*1.06,Math.ceil(.19*r),Math.ceil(.21*r),iron)
 }
 ring(c,0,0,r*.76,iron,r*.36)
 ring(c,0,0,r*.82,rim);ring(c,0,0,r*.63,black,2)
 for(let a=0;a<6;a++){c.rotate(Math.PI/3);rgba(c,-3,-r*.65,6,r*.57,iron)}
 ring(c,0,0,r*.28,black,r*.19);ring(c,0,0,r*.23,rim,2)
 c.restore()
}
const angles={right:-Math.PI/2,left:Math.PI/2,up:Math.PI,down:0}
// Sink the side openings into nearby masonry instead of leaving an
// unconnected box on the floor. Keep the walkable part of the shaft open.
function socket(c,r,e){
 if(e.dir==='down')return
 const dx=(e.dir==='right')-(e.dir==='left'),dy=e.dir==='up'?-1:0
 let length=14
 for(;length<105;length+=2){
  const x=e.x+dx*length,y=e.y-14+dy*length
  if(r.platforms.some(b=>b.solid&&x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<b.y+b.h))break
 }
 if(length>=105)return
 c.save();c.translate(e.x,e.y-14);c.rotate(angles[e.dir])
 rgba(c,-10,12,20,length-5,black)
 rgba(c,-8,13,16,length-7,iron)
 rgba(c,-7,13,2,length-9,rim)
 rgba(c,3,13,4,length-9,'#131525')
 for(let k=length;k>15;k-=13){
  rgba(c,-12,k,24,5,black);rgba(c,-11,k,22,2,rim)
 }
 c.restore()
}
function casing(c,e){
 c.save();c.translate(e.x,e.y-14);c.rotate(angles[e.dir])
 const box=(...a)=>rgba(c,...a)
 box(-15,-13,30,28,black);box(-13,-12,26,26,iron)
 box(-11,-11,22,25,black);box(-10,-10,20,23,'#05060b')
 for(const d of [-1,1]){
  box(d*15-3,-8,6,25,black)
  box(d*15-2,-5,4,18,rim)
  for(let j=0;j<3;j++)box(d*15-3,-5+j*8,6,4,iron)
 }
 box(-20,12,40,5,black);box(-18,13,36,2,rim)
 box(-15,-13,30,1,'#555058')
 c.restore()
}
function icon(c,e,type,t,accent){
 c.save();c.translate(e.x,e.y-14)
 light(c,0,0,24,accent,.18+.06*Math.cos(t*3))
 c.rotate(angles[e.dir]);const bar=(x,y,w,h)=>rgba(c,x,y,w,h,accent)
 if(type==='short'){
  const d=Math.round(Math.sin(t*4))
  for(let i=0;i<6;i++)bar(-6+i,d-3+i,13-2*i,1)
 }else {
  for(let i=-1;i<=1;i++)bar(i*5-1,-5,3,10)
 }
 c.globalAlpha=.5+.32*Math.cos(t*3)
 bar(-5,13,10,1)
 c.restore()
}
export function fittings(c,r){
 for(const e of r.exits)if(!e.secret&&!e.edge)socket(c,r,e)
 if(r.shelter)socket(c,r,r.shelter)
 for(const {path} of r.pipes){
  const points=path.map(p=>[p.x,p.y-14])
  c.save();c.lineJoin='round'
  stroke(c,points,'#100e2180',5)
  c.setLineDash([3,6]);stroke(c,points,'#d2e6e1ac',2)
  c.restore()
  casing(c,path[0]);casing(c,path.at(-1))
 }
 for(const e of r.exits)if(!e.secret&&!e.edge)casing(c,e)
 if(r.shelter)casing(c,r.shelter)
 if(r.den)casing(c,r.airlock)
}
const etchCache=new Map()
function stamp(c,d,x,y,scale=1){
 if(!etchCache.has(d))etchCache.set(d,new Path2D(d))
 c.save();c.translate(x,y);c.scale(scale,scale);c.lineWidth=2;c.stroke(etchCache.get(d));c.restore()
}
function plate(c,g,t,q){
 const e=pressGate(g.current,q)
 if(!e)return
 const copy=rubbed(g.state,q),active=powered(g,q)
 const color=active?q.tool.color:'#b98f6e'
 c.save();c.translate(e.x,e.y-62);c.lineJoin=c.lineCap='round'
 if(active)light(c,0,0,53,color,.21+.08*Math.sin(t*3))
 rgba(c,-2,14,4,17,'#362626')
 rgba(c,-22,-20,44,40,'#101523')
 c.strokeStyle=color;c.lineWidth=1.4;c.strokeRect(-20,-18,40,36)
 for(const x of [-17,17])for(const y of [-15,15])rgba(c,x,y,1,1,'#ffd7a1')
 if(active){
  for(const i of '0123')stamp(c,symbols[q.corners[i]],i%2?8:-8,i>1?8:-8,.76)
  if(copy)stroke(c,[[13,-19],[17,-15],[24,-23]],'#fcf6d1',2.2)
 }else{
  for(let x=-14;x<=14;x+=7)rgba(c,x,-15,2,30,'#403132')
  c.strokeStyle=q.previous.color;stamp(c,sealPath[q.previous.icon],0,0,1.25)
 }
 c.restore()
}
export function lamps(c,g,t){
 const r=g.current
 const press=plateHere(r),next=marked(g)
 if(press)plate(c,g,t,press)
 if(r.den){
  drawSeal(c,r,g,t)
  icon(c,r.airlock,'gate',t,'#e9f6f2')
 }
 for(const e of r.exits){
  if(e.edge)continue
  if(e.secret){
   // Small fractured seam catches the light, then the bars appear up close.
   const x=e.x,y=e.y
   stroke(c,[[x-13,y-2],[x-4,y-6],[x-1,y-3],[x+8,y-10],[x+13,y-10]],'#191626',3)
   const dial=puzzleAt(g,e)
   const lit=dial&&rubbed(g.state,dial)
   light(c,x+1,y-6,lit?29:11,lit?dial.tool.color:'#ffd290',.24+.16*Math.cos(t*2))
   if(lit)for(let j=-1;j<=1;j++)rgba(c,x+j*6-1,y-11-Math.cos(t*3+j)*2,2,3,dial.tool.color)
   rgba(c,x+1,y-7,2,2,'#f4d8a0')
   if(Math.hypot(g.p.x-x,g.p.y-y)>58)continue
   casing(c,e)
  }
  if(sealed(c,g,e,t))continue
  const border=e.to!==r.region&&!e.secret&&regions[e.to]?.color
  if(border){
   const x=e.x,y=e.y-14
   light(c,x,y,30,border,.28+.08*Math.cos(2*t))
   stroke(c,[[x-11,y-16],[x,y-21],[x+11,y-16]],black,4)
   stroke(c,[[x-11,y-16],[x,y-21],[x+11,y-16]],border,1.7)
  }
  icon(c,e,'gate',t,e===next?'#ffcf69':border||'#f1f2ee')
 }
 for(const {path} of r.pipes){
  const near=g.transit?.n.pipe?.path===path||path.some((p,i)=>(i===0||i===path.length-1)&&Math.hypot(g.p.x-p.x,g.p.y-p.y)<64)
  if(near){
   c.save();c.setLineDash([2,7]);c.lineDashOffset=(g.transit?.n.first===false?1:-1)*Math.round(t*26)
   stroke(c,path.map(p=>[p.x,p.y-14]),'#cdffefa8',2);c.restore()
  }
  for(const e of [path[0],path.at(-1)])icon(c,e,'short',t,'#a3f9fb')
 }
 if(r.shelter){
  const {x,y}=r.shelter
  light(c,x,y-15,35,'#ffad42',.3+.07*Math.cos(t*2))
  cabin(c,x,y-14,23,g.state.camps.includes(r.id))
  const pulse=g.opts?.flashes===false?0:signal(t)
  rgba(c,x-1,y-49,2,10,'#592d1b')
  rgba(c,x-4,y-49,8,9,'#241c23')
  rgba(c,x-2,y-48,4,6,pulse>.3?'#fffecf':'#f9a34f')
  light(c,x,y-45,16+11*pulse,'#ffad42',.37+.46*pulse)
 }
 if(g.transit){
  const {x,y}=g.p
  light(c,x,y-14,23,'#a9fffc',.8)
  rgba(c,x-3,y-17,7,7,'#f6ffed')
  ring(c,x,y-14,6,'#c5fff3',1)
 }
}
// Keep open crossings legible through foliage, even in dark rooms. The
// small reflectors follow the floor or the pole right to the boundary.
const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
export function edgeLights(c,g,t){
 const {exits,width=960}=g.current,next=marked(g)
 const touch=globalThis.document?.body?.classList?.contains('touch')
 const cam=c.getTransform?.()
 const ceiling=-(cam?.f||0),left=-(cam?.e||0)
 const wave=reducedMotion?.matches?0:Math.sin(t*3)
 for(const e of exits){
  if(!e.edge||e.secret||sealed(c,g,e,t))continue
  const vertical=e.dir==='up'||e.dir==='down'
  const sign=e.dir==='left'||e.dir==='up'?-1:1
  const color=e===next?'#ffcf69':'#a0f6e3'
  const x=vertical?e.x:(sign<0?0:width)
  const y=vertical?(sign<0?e.pole.top:e.pole.bottom):e.y
  // Leave space below the cycle meter and menu buttons on narrow screens.
  const belowHUD=e.dir==='up'&&Math.min(x,width-x)<250
  // On a long climb keep a small bearing on the shaft, even with the
  // upper landing above the current view. The actual tip has two arrows.
  if(e.dir==='up'&&y<ceiling-36&&e.pole.bottom>ceiling+110){
   const bx=x+(x-left<480?16:-16),by=ceiling+92+Math.round(2*wave)
   const tip=[[bx-6,by+3],[bx,by-3],[bx+6,by+3]]
   stroke(c,tip,'#0a101c',5);stroke(c,tip,color,2)
   continue
  }
  c.save()
  c.translate(x,y)
  for(let i=0;i<(belowHUD?6:3);i++){
   const d=-sign*(6+12*i)
   const a=vertical?-3:d-3,b=vertical?d:0
   c.globalAlpha=.85-i*(belowHUD ? .07 : .18)
   rgba(c,a-1,b,8,4,black)
   rgba(c,a,b+1,6,2,color)
  }
  // Offset vertical arrows alongside the pole so the climb stays visible.
  const dx=vertical?(x<width/2?18:-18):-sign*19
  const corner=touch&&e.dir==='down'&&Math.min(x-left,left+960-x)<225
  const dy=belowHUD?88:corner?Math.min(-50,Math.max(-206,e.pole.top-y-14)):vertical?-sign*21:-23
  if(corner){
   for(let i=-44;i>dy;i-=14){
    rgba(c,-3,i,6,3,black);rgba(c,-2,i,4,1,color)
   }
  }
  c.translate(dx,dy)
  c.rotate(angles[e.dir])
  light(c,0,0,32,color,.26+.07*wave)
  c.translate(0,Math.round(2*wave))
  c.lineJoin='round'
  const overlap=Math.hypot(g.p.x-x-dx,g.p.y-16-y-dy)<20
  for(const offset of [-4,4]){
   const points=[[-8,offset-3],[0,offset+3],[8,offset-3]]
   c.globalAlpha=(overlap ? .32 : 1)*(offset<0 ? .80-.12*wave : .93+.07*wave)
   stroke(c,points,'#061419e8',6)
   stroke(c,points,color,3)
  }
  c.restore()
 }
}
function oriented(c,r){if(r.flip){c.translate(960,0);c.scale(-1,1)}}
// Brass germination trays live outside the playable corridor. One glass
// bell for each tool. Vines and patina take their colour from the district.
function greenhouse(c,r,mid,y,rnd){
 const paint=(x,v,w,h,col)=>rgba(c,x+mid,y+v,w,h,col)
 const tint=r.tint||r.palette[7]
 light(c,mid,y-14,162,tint,.14)
 paint(-117,-3,234,11,black);paint(-115,-3,230,2,'#b37145')
 paint(-112,1,224,3,'#563432')
 for(const side of [-1,1]){
  paint(side*104-4,-35,8,50,black)
  paint(side*104-2,-30,4,40,'#9a6345')
  paint(side*104-3,-25,1,32,'#f4b963')
  for(let i=0;i<6;i++){
   const x=mid+side*(108+Math.floor(72*rnd())),length=15+Math.floor(50*rnd())
   let u=mid+side*105,v=y-18+Math.floor(rnd()*20)
   for(let h=0;h<length;h+=4){
    const a=x+Math.round(3*Math.sin(h*.19)),b=y-7+h
    stroke(c,[[u,v],[a,b]],'#26463f',2)
    const d=(h%8===0?1:-1)*side
    stroke(c,[[a,b],[a+4*d,b+3],[a+6*d,b+3]],'#416552',3)
    rgba(c,a+4*d,b+2,3,1,tint+'80')
    u=a;v=b
   }
   if(i%2===0){light(c,u,v,15,tint,.36);rgba(c,u-1,v,3,4,tint)}
  }
 }
 for(let i=0;i<6;i++){
  const x=(i-2.5)*33
  // The curved shoulders are stepped to match the sprite grid.
  for(const [w,h,col] of [[14,38,black],[12,36,'#497072'],[11,34,'#172933']]){
   paint(x-w,-h+7,w*2,h-8,col)
   for(let j=0;j<=6;j++)paint(x-w+j,-h+7-j,w*2-2*j,1,col)
  }
  paint(x-8,-27,1,15,'#b5e7e3a8');paint(x-7,-29,2,3,'#e4fff4')
  paint(x+8,-23,1,10,'#91eaee58')
  paint(x-6,-40,12,3,'#583a30');paint(x-5,-40,10,1,'#f6c282')
  paint(x-14,-6,28,5,'#583731');paint(x-13,-6,26,1,'#de955b')
  paint(x-9,-8,18,2,'#322426');paint(x-6,-9,12,2,'#734632')
  paint(x-3,-11,6,3,'#d0a26e');paint(x-2,-11,2,1,'#fae6aa')
 }
}
function seedlings(c,g,mid,y,t){
 const ending=g.state.journal?.ending
 // After the last choice the seed beds either bloom or go cold. Before
 // the choice each recovered tool gives a seed its own colour of light.
 const bloom=ending===1||ending===2
 if(ending===0)return
 for(const [i,a] of abilities.entries()){
  if(!g.state.abilities?.includes(a.id))continue
  const x=mid+(g.current.flip?2.5-i:i-2.5)*33
  const h=14+i%3*2
  const wave=g.opts?.flashes===false?0:Math.cos(t*2+i)
  const v=y-h-8
  stroke(c,[[x,y-9],[x,y-14],[x+2,v+4],[x,v]],'#81bd85',2)
  for(const d of [-1,1]){
   const u=y-13+2*d
   stroke(c,[[x,u],[x+3*d,u-4],[x+6*d,u-5]],'#78b78c',3)
   rgba(c,x+3*d-1,u-5,3,1,'#d0f29a')
  }
  light(c,x,v,22+wave*3,a.color,bloom?.9:.6)
  if(bloom)for(const [dx,dy] of [[-5,0],[5,0],[0,-5],[0,4]])rgba(c,x+dx-2,v+dy-2,5,5,a.color)
  rgba(c,x-3,v-3,7,7,a.color);rgba(c,x-2,v-5,5,3,a.color)
  rgba(c,x-1,v-2,3,5,'#fff9da')
  rgba(c,x-3,y+1,7,2,a.color)
 }
}
export function shelterArt(bg,c,r){
 const floor=342,door=346+r.throat,top=floor-r.h,center=(711+door)>>1
 const color=r.palette[7],edge=r.palette[6]
 bg.fillStyle='#06060d';bg.fillRect(0,0,960,540)
 c.clearRect(0,0,960,540);c.save();oriented(c,r)
 const rect=(...a)=>rgba(c,...a)
 let n=301+r.region*117+r.index*73
 const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 // The buried outer casing, feed pipes and pressure wheels.
 light(c,486,271,443,edge,.35)
 for(const [x,y,w,h] of [[124,178,693,243],[181,139,601,237],[288,104,358,77]]){
  rect(x,y,w,h,black)
  for(let j=0;j<w-37;j+=37)for(let i=0;i<h-25;i+=25){
   rect(x+j,y+i,36,24,rnd()<.6?'#10101a':'#131421')
   rect(x+j+3,y+i+3,2,2,iron)
  }
 }
 for(let j=0;j<11;j++){
  const y=123+j*27
  const x=64+Math.floor(40*rnd())
  rect(x,y,745,17,'#080910');rect(x,y+2,742,3,'#191a24')
  for(let k=0;k<8;k++)rect(108+87*k,y-1,9,18,'#11131f')
 }
 for(const [x,y,d] of [[180,295,66],[737,230,67],[680,365,47],[529,159,70],[288,195,56],[378,370,49]]){
  gear(c,x,y,d,rnd()*3)
 }
 rect(214,267,156,88,iron);rect(223,271,142,79,rim)
 rect(237,273,128,69,'#1a1e29')
 for(let x=240;x<346;x+=8)rect(x,275,2,66,'#323442')
 rect(door-20,top-17,312+r.throat*.07,r.h+35,'#090a12')
 rect(door-8,top-7,727-door,r.h+17,edge)
 rect(door,top,711-door,r.h,'#222432')
 for(let x=door+4;x<695;x+=19){
  rect(x,top+6,17,r.h-14,'#1b1b27')
  rect(x,top+8,2,r.h-24,'#363849')
  rect(x+4,top+10,8,r.h-27,'#242835')
 }
 for(let i=0;i<4;i++){
  const y=top+13+i*31
  rect(door+6,y,698-door,6,'#141622')
  rect(door+6,y,698-door,1,'#44434d')
 }
 const hubY=floor-72
 if(r.index!==1)station(c,r,door,top,center,rnd)
 if(r.index===1){
 for(const [radius,w,col] of [[54,13,black],[47,4,edge],[42,6,iron],[40,2,'#51535d'],[26,14,black],[24,3,rim]])
  ring(c,center,hubY,radius,col,w)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  rect(center+48*Math.cos(a)-2,hubY+48*Math.sin(a)-2,4,4,'#9a9187')
 }
 }
 for(const x of [door+17,686]){
  rect(x-9,top,20,r.h,black);rect(x-6,top+5,13,r.h-7,rim);rect(x,top,5,r.h,'#161621')
  for(let j=0;j<4;j++)rect(x-10,top+13+j*30,21,5,iron)
 }
 for(let j=0;j<(r.index===1?5:2);j++){
  c.beginPath();c.moveTo(door+25,top);c.quadraticCurveTo(door+60+j*26,top+65*rnd(),685-j*16,top)
  c.strokeStyle=black;c.lineWidth=1+Math.floor(rnd()*4);c.stroke()
 }
 rect(345,318,r.throat+2,24,'#343642')
 for(let x=345;x<door;x+=10)rect(x,318,3,24,'#141522')
 for(let x=225;x<710;x+=27){
  rect(x,floor,26,19,'#20202b');rect(x,floor,26,2,edge)
  rect(x+5,floor+4,16,8,'#090915')
  for(let j=0;j<4;j++)rect(x+7+j*4,floor+4,1,8,iron)
 }
 for(let j=0;j<2100;j++){
  const x=160+rnd()*658,y=130+rnd()*275
  rect(x,y,1+Math.floor(rnd()*4),1,rnd()>.5?'#0605084a':'#b6aba118')
 }
 rect(346,273,r.throat,45,'#10111c')
 for(let x=349;x<door-5;x+=9)rect(x,276,5,38,rim)
 light(c,center,hubY,157,color,.21)
 light(c,center+60,floor,130,r.index===6?'#8edcf3':'#f5bd79',.17)
 // Inspection glass looks onto the outer spillway.
 rect(235,215,110,52,black);rect(238,218,104,45,rim);rect(240,220,100,41,iron)
 greenhouse(c,r,center,top-16,rnd)
 c.restore()
}
// Both stations reuse the airlock's collision footprint. The pump seals
// from below. The freight bay uses a pair of counterbalanced shutters.
function station(c,r,door,top,mid,rnd){
 const rect=(...a)=>rgba(c,...a)
 const tube=(x,y,w,h,shade,hi)=>{
  rect(x-5,y,w+10,h,black)
  rect(x,y,w,h,shade)
  rect(x+3,y,3,h,hi)
  rect(x+w-6,y,5,h,'#0a0b16aa')
  for(let k=y;k<=y+h-9;k+=47){
   rect(x-3,k,w+6,9,black)
   rect(x-3,k+1,w+6,2,hi)
   rect(x-2,k+3,w+4,3,shade)
  }
 }
 if(r.index===6){
  const blue='#234959',cyan='#478a92'
  for(const [x,y,h,w]of [[130,86,336,30],[175,127,305,20],[292,97,86,20],[735,72,370,31],[788,110,283,21]])
   tube(x,y,w,h,'#142730','#315263')
  for(let i=0;i<9;i++){
   const x=door+13+i*29
   tube(x,130+rnd()*21,22,268,'#132931','#294356')
  }
  // Domed pump housing on the far wall, with twin vertical sight glasses.
  for(const [d,w,k] of [[109,18,black],[101,5,blue],[96,6,'#182333'],[89,12,black],[85,4,'#324459'],[77,2,'#4b606b']])
   ring(c,mid,235,d,k,w)
  rect(door,top,711-door,342-top,'#101f28')
  rect(door+13,top+9,685-door,333-top,'#16323d')
  for(const side of [-1,1]){
   const x=mid+side*76
   rect(x-18,top+16,36,314-top,black)
   rect(x-13,top+19,26,308-top,blue)
   rect(x-8,top+23,16,300-top,'#102436')
   rect(x-6,top+26,2,294-top,cyan)
   for(let y=top+32;y<312;y+=9)rect(x+2,y,6,1,cyan)
  }
  for(const [d,w,k]of [[55,15,black],[50,5,cyan],[44,5,blue],[39,8,black],[36,2,cyan],[28,14,'#0d1825'],[22,4,blue]])ring(c,mid,270,d,k,w)
  for(let j=0;j<24;j++){
   c.save();c.translate(mid,270);c.rotate(j*Math.PI/12)
   rect(-1,-48,2,9,j%3?'#9bcfce':'#082d34')
   c.restore()
  }
  for(let i=0;i<4;i++){
   rect(door+36,top+8+i*5,639-door,3,black)
   rect(door+36,top+8+i*5,638-door,1,cyan)
  }
  light(c,mid,284,131,'#0fa0c7',.27)
 }else{
  // Heavy rail cage. The steel tracks continue well past the playable bay.
  const brass='#775641',rose='#996b53'
  for(const x of [153,359,418,696,786]){
   tube(x,67+rnd()*34,24,345,'#302220','#574037')
   for(let y=110;y<415;y+=16)rect(x+9,y,6,9,black)
  }
  rect(door,top,711-door,342-top,'#261f24')
  for(let y=top;y<334;y+=15){
   rect(door,y,711-door,12,'#392a2c')
   rect(door,y,711-door,2,'#4d3738')
   for(let j=door+12;j<696;j+=18)rect(j,y+5,5,4,black)
  }
  for(const s of [-1,1]){
   const x=mid+s*87
   stroke(c,[[mid-s*40,top],[x,329]],black,20)
   stroke(c,[[mid-s*40,top],[x,329]],brass,9)
   stroke(c,[[mid-s*40,top],[x,329]],iron,4)
   for(let j=0;j<3;j++)rect(x-6+j*5,top,3,329-top,'#100d14')
  }
  rect(mid-47,top+7,94,321-top,black);rect(mid-43,top+9,86,317-top,'#302220')
  rect(mid-38,top+12,76,312-top,'#130f18')
  for(let j=0;j<4;j++){
   const y=top+18+j*8
   rect(mid-32,y,64,4,brass);rect(mid-32,y,64,1,rose)
  }
  for(let j=-1;j<=1;j++){
   const x=mid+j*31
   rect(x-3,236,6,73,'#4d3830')
   rect(x-1,240,2,66,rose)
  }
  for(let j=0;j<10;j++){
   const x=door+32+j*18
   stroke(c,[[x,top+6],[x+10,top+16]],brass,6)
  }
  light(c,mid,267,159,'#eb7f5d',.2)
 }
}
const sat=k=>Math.min(1,Math.max(0,k))
function drawSeal(c,r,g,t){
 c.save();oriented(c,r)
 const door=346+r.throat,mid=(711+door)>>1,h=270
 const strokeAge=sat(g.closing/.64)
 const seal=strokeAge*strokeAge*(3-2*strokeAge)
 const lock=sat((g.closing-.64)/.23)
 const a=seal>=1?'#ffad54':'#ffedaa'
 const rect=(...q)=>rgba(c,...q)
 // Through the narrow inspection pane the same night creeps over
 // the roofs. The light inside stays warm as the shutter closes.
 const dark=g.unlimited||g.god?0:sat(g.darkness||0)
 const load=Math.max(.08,dark,seal*.95)
 const pulse=g.opts?.flashes===false?0:signal(t)
 seedlings(c,g,mid,326-r.h,t)
 c.save();c.beginPath();c.rect(244,224,92,34);c.clip()
 rect(244,224,92,34,'#6c768c')
 rect(244,245,92,13,'#f0aa71')
 c.globalAlpha=dark
 rect(244,224,92,34,'#190f2b')
 c.globalAlpha=1
 for(let i=0;i<10;i++){
  const x=244+i*10,y=232+(7*i)%19
  rect(x,y,10,28,'#191927')
  rect(x+2,y-3,2,5,'#191927')
  rect(x+4,y+3,2,3,i%3?'#74585c':'#cf874c')
 }
 for(let x=244;x<336;x+=3){
  const y=261-34*dark+dark*(3*Math.sin(x*.13+t)+2*Math.sin(x*.37-t*.67))
  rect(x,y,3,36,'#0a0918')
 }
 light(c,296,230,12+8*pulse,'#ffad42',.25+.5*pulse)
 rect(295,229,2,3,pulse>.3?'#fffde0':'#ffae54')
 for(let x=257;x<336;x+=23){rect(x,224,5,34,black);rect(x+1,224,1,34,rim)}
 c.restore()
 rect(door-30,232,30,84,black)
 const split=r.index===11, pump=r.index===6
 const end=318+Math.round((pump?0:split?12:24)*seal)
 rect(door-27,242,24,end-242,iron)
 rect(door-23,242,5,end-243,rim)
 for(let i=0;i<6;i++)rect(door-30,end-63+i*11,30,4,'#131623')
 rect(door-32,end-6,34,6,'#5c5759');rect(door-32,end-3,34,2,a)
 if(split||pump){
  const start=342-Math.round((split?12:24)*seal)
  rect(door-29,start,28,381-start,'#262330')
  rect(door-25,start,4,379-start,rim)
  rect(door-11,start,4,379-start,rim)
  rect(door-32,start,34,6,'#5c5759');rect(door-32,start+1,34,2,a)
 }
 // The sign sits on the hatch, above the moving doors. Keep it
 // upright even when the airlock itself has been mirrored.
 const sign=hatchSign(r)
 c.save();c.translate(sign.x,sign.y)
 if(r.flip)c.scale(-1,1)
 light(c,0,0,25,'#ffb857',.3)
 cabin(c,0,0,22,g.state.camps.includes(roomId(r.region,r.index)),seal>=1)
 c.restore()
 gear(c,door-52,253,22,seal*1.5)
 // The brass crescent is a rest indicator, not a food requirement.
 ring(c,mid,h,22,a,1.5)
 c.beginPath();c.arc(mid,h,12,Math.PI*.04,Math.PI*1.46)
 c.strokeStyle=a;c.lineWidth=4;c.stroke()
 rect(mid+6,h-12,2,8,a);rect(mid+3,h-9,8,2,a)
 const close=g.closing?1:sat((g.still||0)/.75)
 if(close>0){
  c.beginPath();c.arc(mid,h,26,-Math.PI/2,Math.PI*(2*close-.5))
  c.lineWidth=3;c.strokeStyle=a;c.stroke()
 }
 light(c,mid,h,72,a,.2+.04*Math.cos(t*2))
 if(pump){
  for(const d of [-1,1]){
   const x=mid+d*76,top=342-r.h
   const y=317-(287-top)*load
   rect(x-4,y,9,318-y,'#138ca6')
   rect(x-4,y,9,2,'#9bebf3')
   for(let j=0;j<5;j++)rect(x-3+(j*11)%7,316-(j/5+t*.6)%1*(316-y),1,2,'#dbfeff')
  }
  for(let j=0;j<8;j++){
   const angle=t*.2+seal*2.2+j*Math.PI/4
   rect(mid+31*Math.cos(angle)-2,h+31*Math.sin(angle)-2,4,4,'#8ce4ef')
  }
 }
 if(split)for(const d of [-1,1]){
  const x=mid+d*87,y=222+(d>0?1-seal:seal)*55
  rect(x-11,y,22,42,black);rect(x-9,y+2,18,38,'#694738')
  for(let i=0;i<5;i++)rect(x-8,y+5+i*7,16,3,'#332423')
  rect(x-3,y+3,6,37,'#cc98755c')
 }
 for(const [x,dir] of [[door+18,1],[686,-1]]){
  rect(x-2,220,4,16,a);light(c,x,228,34,a,.32)
  if(lock>0){
   const w=Math.floor(11*lock)
   const left=dir>0?x+3:x-3-w
   for(let y=260;y<=302;y+=21){
    rect(left,y,w,10,'#90877d');rect(left,y,w,2,a)
   }
  }
 }
 if(seal>0){
  rect(door-29,318,28,24,'#28455438')
  if(seal>=1){
   light(c,door-16,325,34,'#ff993e',.6)
   rect(door-23,328,14,3,'#fff1b2')
  }
 }
 light(c,mid+8,327,87,pump?'#97f6ef':'#ffc37d',.25+.035*Math.sin(t*2))
 c.restore()
}
