// Floor plans for the outer districts. The matrix follows the room order
// on the atlas. Each district has a different distribution of structures.
// Orchard, coast, railway, smelter, glacier, marsh, archive and bone vaults.
const plans=[
 ['bough','arches','sluice','hive','lock','orchard','canopy','bough','tower','canopy','hive','arches','orchard','sluice','bough','silo'],
 ['dock','lock','levy','shoal','gantry','sluice','dock','arches','lock','shoal','levy','silo','dock','lock','sluice','tower'],
 ['rail','silo','gantry','lift','trench','rail','arches','silo','rail','shaft','lift','hive','gantry','trench','canopy','rail'],
 ['silo','lift','rail','press','trench','tower','hive','press','lift','gantry','shaft','press','silo','tower','trench','arches'],
 ['tower','canopy','spires','shaft','bough','tower','lift','spires','orchard','gantry','tower','spires','shaft','canopy','arches','bough'],
 ['shoal','canopy','hive','dock','bough','lock','sluice','orchard','shoal','canopy','dock','hive','bough','levy','orchard','shoal'],
 ['sluice','hive','lift','shaft','lock','silo','hive','gantry','levy','shaft','dock','tower','lock','sluice','press','levy'],
 ['arches','trench','spires','hive','tower','arches','press','trench','canopy','bough','hive','shaft','arches','rail','spires','silo']
]
const wet=new Set(['lock','dock','shoal','levy','sluice'])
const high=new Set(['tower','shaft','spires','lift'])
const long=new Set(['rail','gantry','dock','levy','canopy','trench'])
const {min,max,round,ceil}=Math
export function frontierRoom(region,index,neighbors,def){
 const id=336+(region-12)*16+index,plan=plans[region-12][index]
 const hidden=index>=14,exits=neighbors.map(e=>({...e,edge:!hidden&&!e.hidden&&e.side!=='pipe'}))
 const edge=side=>exits.find(e=>e.edge&&e.side===side)
 const up=edge('up'),down=edge('down'),west=edge('left'),east=edge('right')
 const variable=(n,a,b)=>a+((id*47+n*23+index*13+region*9+n*index*7+n*region*17)%(b-a+1))
 const width=east&&index!==1 ? 960+16*variable(3,long.has(plan)?24:10,long.has(plan)?39:24) : 960
 const top=up&&index!==1 ? -16*variable(2,high.has(plan)?16:8,high.has(plan)?26:17) : 0
 const floor=4*variable(7,112,119),height=540-top
 const water=wet.has(plan)&&!down ? floor-4*variable(6,18,31) : 600
 const platforms=[],poles=[],pipes=[],berries=[],pads=[]
 const platform=(x,y,w,h=9,solid=false)=>{
  const p={x:round(x),y:round(y),w:round(w),h:round(h),solid}
  platforms.push(p)
  return p
 }
 const block=(x,y,w,h)=>platform(x,y,w,h,true)
 const pole=(x,top,bottom=floor)=>{
  const p={x:round(x),top:round(top),bottom:round(bottom)}
  poles.push(p);return p
 }
 const pad=(x,y)=>pads.push({x:round(x),y:round(y),dir:'down'})
 const span=(x,y,w,h=0)=>{
  pad(x,y)
  return h?block(x-w/2,y,w,h):platform(x-w/2,y,w)
 }
 const mid=width/2,mirror=(region+index)%2===0
 // The sill of a through-shaft is passable from either side. Only the
 // marked pole passes through the floor grate and into the room below.
 const sx=variable(8,0,1)?148:width-148
 if(down){
  block(0,floor,sx-22,540-floor)
  platform(sx-22,floor,44,6)
  block(sx+22,floor,width-sx-22,540-floor)
  const p=pole(sx,floor-42,540)
  platform(sx-22,512,44,6)
  Object.assign(down,{x:sx,y:512,dir:'down',pole:p})
 }else if(['spires','gantry','shaft'].includes(plan)&&index%3===0){
  const gap=variable(8,80,138)
  block(0,floor,mid-gap/2,540-floor)
  block(width-round(mid-gap/2),floor,round(mid-gap/2),540-floor)
 }else block(0,floor,width,540-floor)
 // End galleries. The end of a climb has maintenance landings on the
 // exposed side. A side passage behind a shutter is never marked as open.
 const risingLeft=!!variable(1,0,1)
 const shelves=[]
 for(const left of [true,false]){
  const side=left?'left':'right',gate=left?west:east,shaft=left===risingLeft&&up
  const toX=(offset,w=0)=>left?offset:width-offset-w
  const shelfY=floor-4*variable(left?11:16,wet.has(plan)?44:27,88)
  const length=variable(left?13:15,157,195),px=toX(92)
  const ledge=(offset,y,w,h=0)=>h?block(toX(offset,w),y,w,h):platform(toX(offset,w),y,w)
  if(gate){
   Object.assign(gate,{x:toX(14),y:shelfY,dir:side})
   if((index+region+Number(left))%3===0)ledge(0,top,42,shelfY-top-88)
  }else{
   const trim=variable(left?18:19,18,31)
   ledge(0,top,trim,floor-top)
  }
  const start=gate?0:32
  const pit=down&&Math.abs(sx-px)<100
  if(!pit&&variable(left?15:18,0,2)===1){
   ledge(start,shelfY,68-start,42)
   ledge(68,shelfY,48)
   ledge(116,shelfY,length-116,42)
  }else ledge(start,shelfY,length-start)
  const p=pole(px,shaft?top:max(54,shelfY-variable(left?23:24,12,65)))
  if(shaft){
   Object.assign(up,{x:px,y:top+46,dir:'up',pole:p})
   ledge(62,top+46,60)
   if(top<0){
    const cap=top+99
    const arm=variable(24,132,208)
    ledge(124,cap,arm,24)
    pad(toX(160),cap)
    if(top<=-208){
     ledge(64,-42,172)
     const far=124+arm+53
     pole(toX(far),cap-24,-42)
     ledge(far-43,-42,167,17)
     ledge(far+34,cap+42,122)
     pad(toX(far+86),cap+42)
    }
   }
  }
  if(!gate)shelves.push({x:toX(146),y:shelfY,dir:side})
  // A footing at the side of a shaft also gives the player a way off
  // the lower floor when the water is below the gallery.
  if(shelfY<floor-230)ledge(48,shelfY+113,112)
 }
 const bay=width-460,start=230,end=width-230
 const xAt=f=>round(start+(mirror?1-f:f)*bay)
 const shift=4*variable(6,-4,4)
 // Components in this space stay clear of the two end galleries.
 switch(plan){
 case 'orchard':{
  // Mature trunks have thick crowns, with a single short climbing root.
  const n=ceil(bay/146)
  for(let i=0;i<n;i++){
   const x=xAt((i+.5)/n),h=132+62*((i+index)%4)
   pole(x-24,floor-h-23)
   span(x+24,floor-h,68,44)
   if(i%2===0)platform(x-60,floor-h+76,94)
  }
  break
 }
 case 'bough':{
  const y=floor-190+shift
  block(mid-35,y,70,166-shift)
  span(mid,y-94,224,34)
  for(const d of [-1,1]){
   const x=mid+d*129
   pole(x,y-124)
   platform(x-58,y+d*48,116)
   span(x+d*57,y+100,94,21)
  }
  break
 }
 case 'arches':{
  const n=ceil(bay/300),step=bay/n
  for(let i=0;i<n;i++){
   const x=xAt((i+.5)/n),y=floor-186-50*(i%2)+shift
   const w=2*round(step*.35)
   span(x,y,w,28)
   for(const d of [-1,1])block(x+(d<0?-w/2:w/2-32),y+28,32,floor-y-52)
   pole(x,y+68)
   platform(x-46,y+99,92)
   pole(x-w/2-26,y-48)
  }
  break
 }
 case 'rail':{
  // Express rail bed and lower maintenance crawl, broken by expansion joints.
  const h=floor-179+shift
  const w=round((bay-84)/3)
  for(let i=0;i<3;i++){
   const x=start+(w+42)*i
   block(x,h,w,28)
   block(x,h+80,w,floor-h-104)
   pad(x+w/2,h)
   if(i<2)pole(x+w+21,h-37)
  }
  break
 }
 case 'lift':{
  // The counterweights can be crossed either along the top or by ducking.
  const hx=mid-176,hy=mid+176
  for(const x of [hx,hy])pole(x,80)
  for(const d of [-1,1]){
   const y=(d<0?204:321)+shift,x=mid+d*101
   span(x,y,114,78)
   platform(x-64,y-101,128)
  }
  platform(mid-162,400,324)
  pole(mid,161)
  span(mid,140,64)
  break
 }
 case 'canopy':{
  const n=ceil(bay/176)
  for(let i=0;i<n;i++){
   const x=xAt((i+.5)/n),y=106+64*(i%3)+shift
   span(x,y,112,26)
   if(i%2===0)pole(x,y+63)
   else pole(x-72,y-36)
   platform(x-53,y+137,106)
  }
  break
 }
 case 'tower':{
  const h=92+shift
  // A masonry chimney with two staggered external ladders and an open core.
  for(const d of [-1,1]){
   const x=mid+d*105
   for(let i=0;i<3;i++){
    if((d<0&&i===1)||(d>0&&i===2))continue
    block(x-26,h+110*i,52,70)
   }
   platform(x-54,h+110,108)
   pole(mid+d*161,h+14)
  }
  pole(mid,h-16)
  span(mid,h,142)
  span(mid,h+206,106)
  break
 }
 case 'trench':{
  const n=ceil(bay/195)
  for(let j=0;j<n;j++){
   const x=xAt((j+.5)/n),y=floor-84-(j%3)*69+shift
   span(x,y,110,floor-y-24)
   if(j%2===0)platform(x-43,y-86,86)
   pole(x+70,y-32)
  }
  break
 }
 case 'hive':{
  // Staggered open-sided chambers. A drop through the upper grating
  // leads back toward the main shaft from either branch.
  for(const d of [-1,1]){
   const x=mid+d*140,base=(d<0?158:218)+shift
   span(x,base,170,23)
   span(x,base+110,170,23)
   block(x+(d<0?-85:59),base+23,26,87)
  }
  pole(mid,61)
  platform(mid-70,78,140)
  platform(mid-103,372,206)
  break
 }
 case 'silo':{
  const y=140+shift
  span(mid,y,270,38)
  for(const d of [-1,1]){
   const x=mid+d*97
   block(x-22,y+38,44,137)
   pole(mid+d*172,y-64)
  }
  span(mid,y+89,94)
  span(mid,y+182,128)
  pole(mid+38,y+90)
  break
 }
 case 'shaft':{
  const deep=top<-140
  const lip=deep?top+77:86
  pole(mid,lip)
  for(let j=0;j<(deep?6:4);j++){
   const d=j%2===0?1:-1
   const y=lip+32+j*95
   const x=mid+d*140
   // Offset the upper alcoves from the exit side of the shaft.
   if(y<38&&d===(risingLeft?-1:1))continue
   span(x,y,192,30)
   platform(mid-30,y,60)
  }
  break
 }
 case 'gantry':{
  const w=2*round((bay-126)/4),y=166+shift
  for(const d of [-1,1]){
   const x=mid+d*(w/2+63)
   span(x,y,w,34)
   pole(x,y+76)
   span(x,y+151,min(w,170))
  }
  pole(mid,76)
  span(mid,y-62,122)
  break
 }
 case 'spires':{
  // Needle-like stone columns reach into a second layer of ice.
  for(let j=0;j<3;j++){
   const x=xAt((j+.5)/3),h=j===1?284:115+((j+index)%3)*63
   const y=floor-h+shift
   span(x,y,70,floor-y-24)
   pole(x-59,y-86)
   platform(x-67,y-63,78)
  }
  break
 }
 case 'press':{
  // Low route through the press, elevated route along the jaws.
  const h=floor-113+shift
  for(const d of [-1,1]){
   const x=mid+d*98
   span(x,h,134,floor-h-24)
   span(x,h-160,134,112)
   pole(mid+d*196,h-177)
  }
  pole(mid,84)
  span(mid,92,156)
  break
 }
 case 'dock':{
  // Jetties allow a return to dry ground along their vertical struts.
  const y=min(floor-143,water-36)
  const count=ceil(bay/190)
  for(let j=0;j<count;j++){
   const x=xAt((j+.5)/count)
   const lip=y-(j%3)*37
   span(x,lip,105,25)
   block(x-14,lip+25,28,floor-lip-65)
   pole(x+66,lip-33)
  }
  break
 }
 case 'sluice':{
  const y=floor-214+shift
  for(const d of [-1,1]){
   span(mid+d*123,y,158,52)
   block(mid+d*72-23,y+52,46,79)
   pole(mid+d*228,y-31)
  }
  pole(mid,y-73)
  span(mid,y-40,87)
  platform(mid-122,y+156,244)
  break
 }
 case 'levy':{
  const y=floor-216+shift
  const w=round((bay-108)/2)
  for(const d of [-1,1]){
   span(mid+d*(w/2+54),y,w,30)
   block(mid+d*97-38,y+30,76,68)
   pole(mid+d*(w+76),y-42)
  }
  pole(mid,y-149)
  span(mid,y-113,186)
  break
 }
 case 'lock':{
  const y=floor-167+shift
  span(mid,y,176,25)
  block(mid-40,y+25,80,floor-y-69)
  for(const d of [-1,1]){
   const x=mid+d*152
   pole(x,99)
   span(x,y-92,116)
   span(x,100,98)
  }
  break
 }
 case 'shoal':{
  const count=ceil(bay/138)
  for(let j=0;j<count;j++){
   const x=xAt((j+.5)/count),y=floor-160-54*((j+index)%3)
   span(x,y,84,35)
   if(j%2===0)pole(x-57,y-23)
   else pole(x,y+75)
  }
  break
 }
 }
 // Place terminals at usable stops rather than arbitrary coordinates.
 // Secret rooms reserve the deep shelf for a pearl. Side pipes never
 // share a landing with a den or an open passage.
 const taken=exits.filter(e=>e.edge)
 const candidates=[...shelves,...pads,{x:54,y:floor,dir:'down'},{x:width-54,y:floor,dir:'down'}]
 const clear=p=>p.y+2<water&&
  !platforms.some(q=>q.solid&&q.x<p.x+13&&q.x+q.w>p.x-13&&q.y<p.y&&q.y+q.h>p.y-44)&&
  !taken.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<78)
 const choose=(score)=>{
  let best=-Infinity,which
  for(const p of candidates)if(clear(p)){
   const v=score(p)-(poles.some(q=>Math.abs(q.x-p.x)<17&&q.top<=p.y&&q.bottom>=p.y)?80:0)
   if(v>best){best=v;which=p}
  }
  if(!which)return null
  taken.push(which)
  return {...which}
 }
 for(const e of exits.filter(e=>!e.edge)){
  const h=choose(p=>e.side==='left'?-p.x:e.side==='right'?p.x:e.side==='up'?-p.y:e.side==='down'?p.y:-Math.abs(p.x-mid))
  if(!h)throw Error('Missing passage in '+id)
  Object.assign(e,h)
 }
 const shelter=[1,6,11].includes(index)?choose(p=>p.y+(p.x<mid?50:0)):null
 const pearl=hidden||index===9?choose(p=>-p.y+(hidden&&p.x>mid?94:0)):null
 if((index+region)%3===1||high.has(plan)){
  const a=choose(p=>p.y-.17*p.x),b=choose(p=>.17*p.x-p.y)
  if(a&&b){
   // An inset pipe traces its route under the catwalk, with a bend
   // before rising to a wall opening or a distant upper deck.
   const ay=a.y+30,by=b.y+30,m=round((a.x+b.x)/2)
   pipes.push({path:[a,{x:a.x,y:ay},{x:m,y:ay},{x:m,y:by},{x:b.x,y:by},b]})
  }
 }
 if(!hidden&&index%3!==2){
  const b=choose(p=>-Math.abs(p.x-mid)+.23*p.y)
  if(b){
   delete b.dir
   const y=max(top,...platforms.filter(q=>q.x<=b.x&&q.x+q.w>b.x&&q.y+q.h<=b.y-46).map(q=>q.y+q.h))
   if(b.y-y<172)b.stem=y
   berries.push(b)
  }
 }
 const risk=hidden?0:shelter?1:2+Number(index%5===2)
 return {region,index,id,name:def.names[index],subregion:null,palette:def.palette,tint:def.color,
  platforms,poles,exits,pipes,shelter,relic:null,pearl,pearlId:hidden?id:region,hidden,berries,water,
  risk,danger:risk,width,height,top}
}
