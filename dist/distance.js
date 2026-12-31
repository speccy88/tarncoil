import {giantPart,carapace} from './giants.js'
// Middle-distance silhouettes. Only three raster caches are kept alive.
// A room's original foreground supplies the occluder for both rendering backends.
const {sin,cos,PI,round,abs,min,max,exp}=Math
const tau=2*PI, dark='#141729',shade='#282338',cool='#e2fbf5',amber='#ffda91'
let current, stone, ornament, mover
const suit=[
 'stride lift sluice kite stride mill lift sluice mist flue kite lift rotor stride kite stride',
 'mill lift sluice flue rotor lift mill flue lift rail flue rotor lift winch lift rotor',
 'flue mill winch flue kite flue lift kite winch rotor lift sluice flue lift mill kite',
 'kite kite dish lift kite dish kite stride dish kite lift winch dish lift kite dish',
 'sluice rotor lift sluice lift rotor lift sluice mill rotor sluice mill sluice lift rotor sluice',
 'winch lift kite sluice winch mill lift sluice winch rotor lift winch sluice rail winch lift',
 'stride kite dish kite stride sluice lift sluice stride mist winch lift kite stride sluice dish',
 'bell bell lift rail orb bell bell sluice bell bell mist bell lift mist orb bell',
 'lift lift mill winch lift rail lift rotor mill kite rail lift lift kite rotor kite',
 'orb mill rotor orb lift orb sluice orb orb rail rotor orb lift mill orb orb',
 'stride mill lift stride stride mill rotor dish stride stride mist rail stride kite mill stride',
 'rail rail mill mist rail lift rail sluice lift sluice lift rail rotor rail rail mist',
 'sluice kite mill lift stride mist kite stride sluice winch rotor lift stride sluice mist mill',
 'kite stride sluice mist mill sluice stride kite winch mist rotor lift stride winch sluice dish',
 'rail rotor winch lift rail rail kite winch rail lift mill rotor rail winch lift rail',
 'flue lift mill rotor flue flue rotor winch lift rail mill flue winch lift flue rotor',
 'kite stride dish lift mist kite lift dish bell winch bell kite dish kite mist dish',
 'mist kite bell sluice stride mist mill stride mist bell sluice mist stride mist bell orb',
 'sluice orb lift mist rotor orb mist dish dish lift sluice orb orb sluice rotor dish',
 'bell rail mist orb lift bell winch mist mist orb bell lift bell mist orb bell'
].map(s=>s.split(' '))

function plate(w,h){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 const c=el.getContext('2d')
 c.imageSmoothingEnabled=false
 return c
}
function rect(c,x,y,w,h,col=dark){
 c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))
}
function line(c,col,w,...a){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a[0],a[1])
 for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
 c.stroke()
}
function disk(c,x,y,r,h=r,ink=dark){
 c.fillStyle=ink;c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fill()
}
function rim(c,x,y,r,w,col=dark){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
}
function shape(c,col,...a){
 c.fillStyle=col;c.beginPath();c.moveTo(a[0],a[1])
 for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
 c.closePath();c.fill()
}
function beam(c,x,y,w,h,ink=dark){
 rect(c,x,y,w,2,ink);rect(c,x,y+h,w,3,ink)
 const steps=Math.max(1,round(w/h))
 for(let i=0;i<steps;i++)line(c,ink,1,x+i*w/steps,y+h,x+(i+.5)*w/steps,y,x+(i+1)*w/steps,y+h)
}
function arc(c,x,y,dx,dy,slack,width=1,col=dark){
 c.beginPath();c.strokeStyle=col;c.lineWidth=width
 c.moveTo(x,y);c.quadraticCurveTo(x+dx/2,y+dy/2+slack,x+dx,y+dy);c.stroke()
}
function light(c,x,y,r,ink=amber){
 const halo=c.createRadialGradient(x,y,0,x,y,r)
 halo.addColorStop(0,ink+'f0');halo.addColorStop(.25,ink+'68');halo.addColorStop(1,ink+'00')
 rect(c,x-r,y-r,2*r,2*r,halo)
 rect(c,x-2,y-1,4,2,'#fff6d7')
}
// Select a window through real wall openings. A wheel, animal or lift should
// read in the negative space even in chambers with a deep ceiling.
function windowIn(r,rand,high){
 let best=-Infinity,X=480,Y=192
 for(let x=166;x<810;x+=76)for(let y=high?84:122;y<(high?302:357);y+=56){
  let score=rand()*.37
  for(const a of r.platforms){
   const dx=max(0,min(a.x+a.w,x+125)-max(a.x,x-125))
   const dy=max(0,min(a.y+a.h,y+90)-max(a.y,y-90))
   score-=dx*dy/12500
   if(x>a.x-10&&x<a.x+a.w+10&&y>a.y-14&&y<a.y+a.h+14)score-=2
  }
  if(y>r.water-32)score-=1
  if(score>best){X=x;Y=y;best=score}
 }
 return [X,Y]
}
// Large concrete piers appear in front of the distant moving elements.
// Ribbing, inspection cages and tiny lit windows supply a scale reference.
function pier(c,x,y,w,R,inside,green){
 c.save();c.translate(x,y)
 if(!inside){
  rect(c,-w/2,0,w,670)
  for(let i=0;i<24;i++){
   const dx=(R()-.5)*w*.92,h=R()*22
   rect(c,dx,-h,1+R()*4,h+1)
  }
  rect(c,-4,-44,8,44);rect(c,-1,-108,2,108)
  for(let i=0;i<6;i++)rect(c,-6,-82+i*8,14,1)
  light(c,0,-109,9)
 }else rect(c,-w/2,-220,w,900)
 rect(c,-w*.42,-1,w*.17,660,shade)
 rect(c,w*.42,-1,w*.03,660,'#778496')
 for(let v=0;v<640;v+=42){
  rect(c,-w*.52,v,w*1.04,3,shade);rect(c,-w/2,v+4,w,1,'#59616e')
  if(R()<.45){
   const u=-w*.57
   rect(c,u,v,w*1.14,3);rect(c,u,v-7,w*1.14,1)
   for(let dx=u;dx<w*.57;dx+=7)rect(c,dx,v-7,1,8)
  }
  if(w>48)for(let dx=-w*.23;dx<w*.3;dx+=7){
   rect(c,dx,v+15,4,5,R()<.13?amber:'#414959')
   if(R()<.35)rect(c,dx,v+21,1,18*R(),'#515464')
  }
  if(green)for(let k=0;k<5;k++)rect(c,-w*.59+w*1.18*R(),v+1,2,R()*23)
 }
 for(let j=0;j<3;j++){
  const side=j===1?-1:1
  const end=side*(w/2+8+j*4)
  rect(c,end,0,2+j,700)
  for(let v=9;v<600;v+=55)rect(c,end-2,v,6+j,4)
  if(inside)arc(c,end,42*R(),side*(40+R()*130),-88,130+R()*210,1+j)
 }
 c.restore()
}
function wheelArt(c,r,fan){
 const teeth=42
 rim(c,0,0,r-1,5);rim(c,0,0,r-10,2);rim(c,0,0,r*.65,3)
 for(let j=0;j<teeth;j++){
  c.rotate(tau/teeth)
  rect(c,-6,-r-5,12,8)
  if(j%3===0)rect(c,-3,-r*.68,6,10)
  if(j%7===0){
   if(fan){
    c.fillStyle=dark;c.beginPath();c.moveTo(4,0)
    c.quadraticCurveTo(-r*.1,-r*.35,-r*.65,-r*.62)
    c.lineTo(-r*.18,-r*.88)
    c.quadraticCurveTo(r*.12,-r*.54,13,0);c.fill()
   }else{
    rect(c,-4,-r,8,r);line(c,dark,3,-22,-r*.63,0,-40,22,-r*.63)
    line(c,dark,3,-4,-r*.65,-31,-r*.89);line(c,dark,3,4,-r*.65,31,-r*.89)
   }
   rect(c,-2,-r*.85,2,18,'#798590')
  }
 }
 disk(c,0,0,22);rim(c,0,0,28,4);disk(c,0,0,16,16,'#4c5868')
 for(let j=0;j<8;j++){c.rotate(tau/8);disk(c,0,18,1.5,1.5,'#747e91')}
}
function chapel(c,R){
 shape(c,dark,-66,-6,-55,-21,-34,-95,-17,-112,17,-112,34,-95,55,-21,66,-6)
 for(let x=-48;x<=48;x+=8){
  const start=-12-79*(1-abs(x)/54)
  line(c,'#444558',2,x*.64,start,x,-13)
 }
 for(const v of [-20,-14,-11,-4]){
  const w=v+72
  rect(c,-w,v,2*w,2,'#916e73')
 }
 rect(c,-68,-7,136,7);rect(c,-9,0,18,30);disk(c,0,28,11)
 for(let x=-56;x<56;x+=3)if(R()<.58)rect(c,x,-3,2,8+R()*25)
 for(let j=0;j<6;j++)arc(c,(j-3)*9,-102,(j-4)*22,200*R(),153*R(),1)
}
function railcar(c,R){
 for(let i=0;i<6;i++){
  const x=152*i-458
  rect(c,x,-21,142,32);rect(c,x+18,-26,78,8)
  rect(c,x+5,-24,124,6);rect(c,x+135,6,23,4)
  for(let j=10;j<134;j+=9){
   rect(c,x+j,-13,6,8,R()>.5?amber:'#495369')
   rect(c,x+j,-13,6,2,'#644454')
   if(R()<.2)rect(c,x+j,6,6,1,'#ffb489')
  }
  for(let j of [17,29,111,123])disk(c,x+j,11,6)
 }
 light(c,451,-9,35)
}
function setup(r,t){
 let seed=Math.imul(6817,1+r.id)
 const R=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const scene=suit[r.region]?.[r.index]||'mist'
 const [x,center]=windowIn(r,R,['kite','stride','flue','winch'].includes(scene))
 const y=scene==='stride'?max(174,center):center
 const side=x<480?1:-1, radius=round(111+R()*54)
 const indoors=[4,7,9,11,15,18,19].includes(r.region)||r.hidden
 const iron=[1,2,5,8,9,11,14,15,18].includes(r.region)
 if(!stone){stone=plate(1056,572);ornament=plate(416,416);mover=plate(960,190)}
 const c=stone,d=scene==='rail'?mover:ornament
 if(scene==='rail'&&mover.canvas.width!==960){mover.canvas.width=960;mover.canvas.height=190}
 c.setTransform(1,0,0,1,48,16);c.clearRect(-48,-16,1056,572)
 d.setTransform(1,0,0,1,d.canvas.width/2,d.canvas.height/2)
 d.clearRect(-d.canvas.width/2,-d.canvas.height/2,d.canvas.width,d.canvas.height)
 const dir=side,pillar=dir===1?830-R()*94:130+R()*90
 if(!['orb','mist'].includes(scene)&&!(scene==='kite'&&r.region===3)){
  const near=indoors||iron||scene==='lift'
  pier(c,pillar,near?-34:50+R()*224,54+R()*84,R,near,[0,5,10,12,17].includes(r.region))
  if(near&&R()<.62){
   for(let j=0;j<3;j++)arc(c,pillar,12+12*j,dir*284,28*j-74,155+192*R(),j===1?4:1)
  }
 }
 const pivot=scene==='rail'?y+16:y
 switch(scene){
  case 'rotor':case 'mill':case 'sluice':{
   wheelArt(d,radius,scene!=='mill')
   c.save();c.translate(x,y)
   rim(c,0,0,radius+13,6);rim(c,0,0,radius+24,2)
   for(let j=-1;j<=1;j+=2){
    line(c,dark,15,j*134,580,j*35,20,0,0)
    line(c,dark,3,j*104,501,j*21,18,0,0)
    line(c,dark,4,j*19,0,j*210,-380)
    line(c,dark,4,j*32,0,j*180,-380)
   }
   beam(c,-127,63,254,10)
   disk(c,0,0,14);light(c,0,0,15,r.tint)
   c.restore()
   break
  }
  case 'rail':
   beam(c,-50,pivot,1060,17)
   rect(c,-52,y-41,1064,1)
   for(let u=x-4*163;u<1010;u+=163){
    rect(c,u,pivot+13,8,550)
    line(c,dark,3,u-27,pivot+17,u+4,pivot+58,u+32,pivot+17)
    rect(c,u,y-60,2,78);arc(c,u,y-47,163,0,13)
    if(R()<.4)light(c,u,y-59,9)
   }
   railcar(d,R);break
  case 'bell':
   chapel(d,R)
   c.save();c.translate(x,y);rect(c,-5,-540,10,448)
   line(c,dark,5,-189,-541,0,-99,181,-541)
   for(let dy=124;dy<540;dy+=28)rect(c,-13,-dy,26,6)
   for(let j=0;j<8;j++){
    const u=(R()-.5)*478
    arc(c,0,-132-j*8,u,-325,135+225*R(),1+R()*2)
   }
   light(c,0,-128,23,r.tint);c.restore();break
  case 'lift':
   for(let u of [-50,-44,44,50]){
    rect(c,x+u,-25,2,604)
    for(let v=12;v<590;v+=72)rect(c,x+u-3,v,8,3)
   }
   rect(d,-46,-49,92,13);rect(d,-47,35,94,11)
   for(let u=-39;u<=39;u+=13)rect(d,u,-41,4,81)
   for(let u of [-33,-18,3,17,29])rect(d,u,-26,9,23,R()<.7?amber:shade)
   for(let j=0;j<3;j++)line(d,dark,2,-38+j*26,-34,-12+j*26,36)
   rect(d,-44,9,88,29);light(d,29,16,19);light(d,-32,-45,11,r.tint)
   break
  case 'winch':
   beam(c,-74,y-76,1140,19)
   for(let j=0;j<3;j++)arc(c,pillar,y-84,x-pillar,-220,112+47*j,2)
   rect(d,-42,-15,84,25);rect(d,-33,-26,66,18)
   for(let j=-36;j<=36;j+=6)rect(d,j,-12,3,12,'#465365')
   for(let j=0;j<25;j++){
    const v=R()*42,u=(R()-.5)*(66-v*.5)
    d.save();d.translate(u,v+12);d.rotate(R()*PI)
    rect(d,-9,-7,12+R()*22,4+R()*8);d.restore()
   }
   light(d,28,-15,21)
   break
  case 'dish':
   c.save();c.translate(x,y)
   line(c,dark,10,-57,560,0,18,56,560)
   line(c,dark,3,-37,550,0,18,36,550)
   for(let j=0;j<24;j++)rect(c,-j*2,20+j*20,j*4,2)
   c.restore()
   for(let j=-110;j<=110;j+=10)
    line(d,dark,2,0,4,j,-14-j*j*.004)
   arc(d,-110,-62,220,0,96,6)
   line(d,dark,2,-55,-28,0,-93,55,-28);rect(d,-2,-92,4,100)
   light(d,0,-93,16);break
  case 'flue':
   for(let j=0;j<3;j++){
    const u=x+(j-1)*67,v=y+61+(j===1?0:36)
    pier(c,u,v,37,R,false,false)
    rect(c,u-24,v-2,48,8);rect(c,u-21,v-4,42,3,'#feb782')
   }
   break
  case 'orb':
   c.save();c.translate(x,y)
   for(let j=0;j<12;j++){
    c.rotate(tau/12)
    if(j%3===0)rect(c,-9,-680,18,540)
    rect(c,-11,-158,22,7)
    rect(c,-1,-415,2,252);rect(c,4,-231,1,83)
   }
   rim(c,0,0,138,8);rim(c,0,0,146,1)
   c.restore()
   for(let j=0;j<40;j++){
    d.rotate(tau/40)
    if(j%5===0)rect(d,-9,-127,18,25)
    else rect(d,-3,-123,6,8)
    if(j%7===0)rect(d,-2,-121,4,6,cool)
   }
   rim(d,0,0,100,2);rim(d,0,0,111,4);break
  default:break
 }
 // One or two torn signal leads in the near plane establish lateral movement.
 if(!indoors&&r.index%4!==0&&iron){
  const bx=R()<.5?50:912
  arc(c,bx,-15,bx<480?-134:134,-36,147+R()*265,2)
  rect(c,bx,-15,2,80+R()*63)
 }
 const fog=c.createLinearGradient(0,270,0,570)
 fog.addColorStop(0,'#a2b7c500');fog.addColorStop(1,r.palette[2]+'bf')
 c.save();c.globalCompositeOperation='source-atop';rect(c,-48,260,1056,312,fog);c.restore()
 return {r,x,y,scene,side,indoors,iron,phase:R()*tau,start:t,last:t,dx:0,dy:0}
}
// The giant's feet plant for 62% of each gait, then advance while lifted.
// The moving knee is the intersection of two rigid leg segments.
let mantle
function walker(c,t,k){
 if(k.r.region===0&&!mantle&&typeof Image!=='undefined'){
  mantle=new Image()
  mantle.src='assets/strider.webp'
 }
 const home=k.r.region===0,coast=[6,13].includes(k.r.region),moor=[10,12,17].includes(k.r.region)
 const body=home?mantle:giantPart(coast?'coast':moor?'meadow':'spire')
 const leg=giantPart('limb')
 if(!body?.complete||!body.naturalWidth||!leg)return
 const hipSpacing=home?37:moor?39:coast?34:41
 const speed=13, stride=148, phase=t*speed/stride
 c.save()
 c.translate(0,5*sin(phase*tau*2))
 for(let i=0;i<6;i++){
  const front=i%2===0,hx=(i-2.5)*hipSpacing
  const a=(phase+i*.39)%1, lift=max(0,(a-.62)/.38)
  const fx=(i-2.5)*66+(lift*lift*(3-2*lift)-a+.3)*stride
  const fy=425-73*sin(PI*lift)-5*sin(phase*tau*2)
  const dx=fx-hx,D=Math.hypot(dx,fy),side=i<3?-1:1
  const m=(D*D+202*202-309*309)/(2*D), h=Math.sqrt(max(0,202*202-m*m))*side
  const kx=hx+(m*dx+h*fy)/D,ky=(m*fy-h*dx)/D
  c.globalAlpha=front?1:.78
  arc(c,hx,0,kx-hx,ky,40+6*sin(i+t),1.6,shade)
  carapace(c,leg,kx,ky,fx,fy,front?21:16)
  carapace(c,leg,hx,0,kx,ky,front?31:25)
  // Short hanging filaments move independently from the weight-bearing leg.
  const drift=11*sin(t*.63+i)
  arc(c,hx,1,drift,27+7*i,22,1.5,shade)
 }
 c.globalAlpha=1
 const [x,y,w,h,eyeX,eyeY]=home?[-137,-165,368,184,173,-139]:
   coast?[-142,-155,355,179,132,-136]:moor?[-137,-135,355,160,191,-58]:
   [-152,-157,366,183,168,-130]
 c.drawImage(body,x,y,w,h)
 light(c,eyeX,eyeY,5+2*sin(t*1.9),home?cool:amber)
 c.restore()
}
function kite(c,t,k){
 const warm=[2,3,10,12,14].includes(k.r.region)
 const body=giantPart(warm?'delta':'glider'),wing=giantPart('pinion')
 if(!body||!wing)return
 for(let i=0;i<5;i++)
  arc(c,-46+i*11,i*3-8,-203-i*13,32*sin(t*.51+i*.9),43*sin(t*.94+i),i%3===0?2:1)
 for(const s of [-1,1]){
  const beat=sin(.95*t+.32*s)
  c.save()
  c.translate(5*s,3*s)
  c.rotate(s*.39+.23*beat)
  c.scale(-1,s*(.85+.22*beat))
  c.globalAlpha=s<0?.75:1
  c.drawImage(wing,0,-20,217,82)
  c.restore()
  if(s===-1)c.drawImage(body,-109,warm?-34:-24,243,warm?71:50)
 }
 light(c,74,-5,6,k.r.tint)
}
function moving(c,k,t){
 const scene=k.scene
 c.save();c.translate(k.x,k.y)
 c.globalAlpha=k.indoors?.34:.245
 switch(scene){
  case 'orb':
   for(let i=0;i<3;i++){
    c.save();c.rotate(t*.17+i*PI/3)
    c.scale(.25+.69*abs(cos(t*.61+i)),1)
    rim(c,0,0,95,3);c.restore()
   }
   light(c,0,0,65,k.r.tint);c.rotate(t*.13);break
  case 'lift':
   c.translate(0,213*sin(.16*t+k.phase)-46)
   for(let j=-2;j<=2;j++)rect(c,j*9,-970,2,932)
   break
  case 'winch':{
   const u=76*sin(.26*t+k.phase),v=120+84*sin(.48*t)
   for(let j of [-19,17])line(c,dark,3,j+u,-63,j+u,v-21)
   rect(c,u-31,-72,62,17);c.translate(u,v);break
  }
  case 'dish':c.rotate(k.side*.59+sin(t*.26)*.41);break
  case 'bell':c.translate(0,-110);c.rotate(.12*sin(t*.76+k.phase));c.translate(0,110);break
  case 'mill':case 'rotor':case 'sluice':
   c.rotate(t*(scene==='rotor'?.53:.125)*k.side);break
  case 'rail':{
   const place=((t*77+k.x+493)%2470)-493
   c.drawImage(mover.canvas,round(place-k.x)-480,-95);c.restore();return
  }
  case 'mist':
   for(let j=0;j<6;j++){
    const u=165*sin(t*.137+j*3.87),v=46*cos(t*.32+j)+j*18
    c.globalAlpha=.39
    light(c,u,v,j%2?31:54,k.r.tint)
    for(let i=0;i<4;i++)arc(c,u,v,sin(.6*t+j+i)*29,29+i*26,18,1,k.r.tint)
   }
   c.restore();return
  case 'flue':
   for(let i=0;i<3;i++)for(let j=0;j<18;j++){
    const f=((j/18+t*.097+i*.21)%1)
    c.globalAlpha=.095*(1-f)
    disk(c,(i-1)*67+f*74+sin(10*f+i+t*.45)*24*f,55+(i===1?0:34)-f*227,18+38*f,16+15*f,'#634e53')
   }
   c.restore();return
  case 'kite':case 'stride':{
   const sky=scene==='kite',pos=(t*(sky?28:13)+(k.side>0?k.x:960-k.x)+344)%1660-344
   c.translate(k.side>0?pos-k.x:960-pos-k.x,sky?11*sin(t*.73):0)
   c.scale(k.side,1)
   // Flatten the body before adding the haze so legs don't show through it.
   const b=mover
   if(b.canvas.width!==620){b.canvas.width=620;b.canvas.height=650}
   b.setTransform(1,0,0,1,310,182)
   b.clearRect(-310,-182,620,650)
   b.imageSmoothingEnabled=true
   if(sky)kite(b,t,k)
   else walker(b,t,k)
   c.globalAlpha=sky?.52:.64
   c.drawImage(b.canvas,-310,-182)
   c.restore();return
  }
  default:c.restore();return
 }
 c.drawImage(ornament.canvas,-208,-208)
 c.restore()
}
function flock(c,k,t){
 const x=(38*t+127*k.phase)%1330-179,y=k.y-54+14*sin(t*.82+k.phase)
 c.strokeStyle=dark;c.lineWidth=1.6;c.globalAlpha=.47;c.beginPath()
 for(let i=0;i<15;i++){
  const u=x-i*11+15*sin(.43*t+i*2.52),v=y+(17+i)*sin(t*.32+i*5.03)
  const b=3*sin(t*7+i*4)
  c.moveTo(u-5,v-b);c.lineTo(u,v);c.lineTo(u+4,v-b)
 }
 c.stroke()
}
export function drawDistance(c,g,t,foreground){
 const r=g.current
 if(!r||r.den||!foreground||typeof document==='undefined')return
 if(current?.r!==r||t<current.last)current=setup(r,t)
 const k=current,dt=min(.12,t-k.last),a=1-exp(-4*dt)
 k.last=t
 k.dx+=((480-g.p.x)*.079-k.dx)*a;k.dy+=((270-g.p.y)*.042-k.dy)*a
 const age=t-k.start
 // Mid-distance art uses a screen-sized buffer. Compensate camera movement
 // to keep it visible throughout the large rooms, then mask in world space.
 c.save()
 if(r.width>960||r.top<0){
  const view=c.getTransform?.()
  if(view)c.translate(round(-view.e*.85),round(-view.f*.85))
 }
 c.save()
 c.translate(round(k.dx*.43),round(k.dy*.45))
 moving(c,k,age)
 if(!k.indoors&&!k.iron)flock(c,k,age)
 c.restore()
 c.save();c.globalAlpha=k.indoors?.385:.29
 c.drawImage(stone.canvas,round(k.dx)-48,round(k.dy)-16)
 c.restore()
 c.restore()
 c.save()
 c.globalCompositeOperation='destination-out'
 c.drawImage(foreground,0,r.top||0)
 c.restore()
}
