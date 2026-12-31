// Keep each animal in the indexed renderer used by the red pandas. The
// common slots are ears and paws (3–7), eye (8), coat (9–15), belly (16–19),
// dark markings (20–22), nose, eye reflections and iris (23–27).
function coat(fur,belly,mark,iris){
 return [
   '#452b36','#774151','#b66167','#f99796','#ffd5bb','#0c101e',
   ...fur,...belly,...mark,'#ff9294','#829abb','#ffffff',iris,'#161523'
 ]
}
export const coats={
 glider:coat(
   ['#273244','#414d61','#5c6b84','#8695b1','#a9bcd2','#d5e5f1','#edf8fd'],
   ['#b7b3bb','#e0ddd5','#fff6de','#fffff8'],['#171a2b','#293145','#485471'],'#76bed3'),
 galago:coat(
   ['#472c35','#6d4540','#8c5950','#b27958','#ce9867','#f3be80','#fddca2'],
   ['#b88067','#f5c696','#ffe5b3','#fff9db'],['#351f2c','#593332','#865144'],'#ffb025'),
 stoat:coat(
   ['#552835','#813a2b','#af5230','#da7334','#f59640','#ffc16b','#ffda90'],
   ['#c7987b','#f9dcad','#fff3d2','#fffef2'],['#171627','#302131','#473443'],'#b76d43'),
 otter:coat(
   ['#34202a','#502a30','#743d30','#925035','#b66c43','#dd9356','#fac78c'],
   ['#ad7357','#e8b787','#ffdcab','#fff0ce'],['#1e1724','#3c2330','#603740'],'#6fc6be')
}

const {sin,cos,max,min}=Math

// Head coordinates point forward. The fold lowers the ears and compresses
// the profile in tight passages, keeping the cheeks visible below the roof.
function portrait(p,t,x,y,lean,fold,ellipse,stroke){
 const squeeze=1-fold*.18
 const o=(u,v,w,h,c)=>ellipse(x+u,y+v*squeeze,w,h*squeeze,c)
 const l=(u,v,r,a,b,q,c)=>stroke(x+u,y+v*squeeze,r*squeeze,x+a,y+b*squeeze,q*squeeze,c)
 const closed=p.sleeping||(t+.44)%4.25<.1||(t+1.7)%10.1<.072
 const look=lean*.59+.16*sin(t*1.6)
 function eye(u,v,r,amber=false){
   const h=r*1.1
   if(closed){
     l(u-r*.88,v-.2,.26,u,v+.52,.56,8)
     l(u,v+.52,.56,u+r*.86,v-.25,.23,8)
     return
   }
   o(u,v,r+.34,h+.39,27)
   o(u,v+.13,r-.14,h-.15,26)
   o(u+.12,v-.24,r*(amber?.74:.88),h*(amber?.78:.91),8)
   o(u-.35*r,v-h*.43,max(.72,r*.32),max(.72,r*.34),25)
   o(u+r*.44,v+h*.24,r*.15,r*.13,24)
 }
 function nose(u,v,w,pink){
   l(u,v+.52,.23,u,v+1.56,.24,10)
   l(u,v+1.56,.24,u-.59,v+1.92,.17,10)
   l(u,v+1.56,.24,u+.56,v+1.8,.16,10)
   o(u,v,w,1.01,pink?5:20)
   l(u,v,.84,u,v+.71,.4,pink?5:20)
   o(u,v-.27,w*.9,.62,pink?23:21)
   o(u-.48,v-.51,.58,.24,pink?7:24)
 }
 const twitch=d=>max(0,sin(2.4*t+d*.2)-.92)*20+sin(3*t)*.22*d
 if(p.hero==='glider'){
   // Shell ears above a broad pale mask. The black dorsal stripe curves
   // over the crown and tapers between the eyes.
   for(const d of [-1,1]){
     const a=d*(6.75+fold)-1.1-lean,v=-7.7+fold*3.8+twitch(d)
     l(a,v,3.67,a-d*1.8,v+4.2,2.8,20)
     o(a,v-.24,3.65,4.35,21)
     o(a+.37,v+.28,2.99,3.51,4)
     o(a+.38,v+.74,2.34,2.97,6)
     l(a+d*1.71,v-.87,.41,a+d*1.12,v-1.77,.21,7)
   }
   o(.2,.08,9.53,7.35,10)
   o(-.02,-.68,9.26,7.42,12)
   o(.14,-1.04,8.59,6.8,14)
   o(.87,1.17,8.65,5.92,17)
   for(const d of [-1,1]){
     const u=d<0?-3.2:5.53
     l(u,.03,3.37,d*9.97,2.24,.31,13)
     l(u,2.36,2.98,d*9.53,3.76,.25,18)
     l(u,-.27,3.4,d*7.66,-5.5,.7,21)
     l(u-.26*d,-.25,2.81,d*7.11,-4.97,.41,20)
     l(u-.16*d,.68,2.33,d*7.75,3.25,.31,21)
     l(u-.62*d,-3.43,.91,u+1.84*d,-4.72,.24,19)
   }
   l(-2.48,-6.66,1.33,1.19+look,-4.55,1.53,21)
   l(1.19+look,-4.55,1.53,1.95+look,.3,.31,20)
   l(-2.42,-7.23,.43,.41,-6.28,.32,22)
   o(2+look,3.06,4.2,3.99,18)
   o(2.15+look,2.65,3.4,2.97,19)
   eye(-3.25+look,-.04,2.7)
   eye(5.33+look,-.11,2.46)
   nose(2.36+look,2.65,1.47,true)
 }else if(p.hero==='galago'){
   // Tall mobile pinnae, pale inner ridges and amber orbital disks.
   for(const d of [-1,1]){
     const a=d*(8.3+fold)-.76-lean,v=-7.9+fold*4.68+twitch(d)
     l(a,v,4.07,d*6,-1.01,2.84,9)
     o(a,v,3.97,5.03,14)
     o(a,v+.07,3.34,4.54,4)
     o(a+d*.37,v-.16,2.93,3.98,5)
     l(a+d*1.61,v-2.38,.57,a+d*1.74,v+.56,.89,6)
     l(a+d*1.58,v+.59,.88,a-d*.69,v+2.2,.56,7)
     l(a-d*1.14,v+1.02,.38,a+d*.45,v-.73,.69,3)
   }
   o(.16,.18,9.95,7.51,9)
   o(.05,-.54,9.52,7.53,12)
   o(.29,-1.72,8.68,6.49,13)
   for(let j=0;j<3;j++)l(-3+j*2,-6.54,1.35,-5.23+j*2,-8.44-j*.26,.21,j===1?14:12)
   o(.72,3.52,7.98,4.14,17)
   for(const d of [-1,1]){
     const u=(d<0?-3.59:5.24)+look
     const w=d<0?4.41:3.96
     l(d*6.3,1.4,2.87,d*10.71,2.83,.37,14)
     l(d*5.8,2.91,2.38,d*9.41,4.63,.29,18)
     o(u,-.54,w+.59,5.38,15)
     o(u,-.27,w+.27,5.18,10)
     o(u,-.23,w-.06,4.94,20)
     l(u-1.9,-4.82,.43,u+.77,-5.53,.52,18)
     if(closed)o(u,-.22,w-.16,4.37,12)
     eye(u,-.25,w-.83,true)
   }
   l(.72+look,-5.1,.51,1.21+look,3.6,1.32,18)
   o(1.45+look,4.12,3.69,2.96,18)
   o(1.65+look,3.81,2.81,2.27,19)
   nose(1.86+look,3.14,1.4,false)
 }else if(p.hero==='stoat'){
   for(const d of [-1,1]){
     const a=d*5.6-1.28-lean,v=-4.82+fold*1.51+twitch(d)*.52
     o(a,v,2.79,3.12,10)
     o(a,v-.26,2.57,2.68,14)
     o(a+.33,v+.16,2.17,2.28,18)
     o(a+.38,v+.19,1.58,1.71,4)
     o(a+.35,v+.49,1.21,1.32,6)
   }
   o(0,.28,8.26,6.44,10)
   o(.02,-.62,8.06,6.22,12)
   o(.16,-1.36,7.48,5.36,13)
   o(.52,-.58,7.4,5.48,12)
   l(-4.4,-4.88,.62,-1.25,-6.24,.16,15)
   o(2.54,2.66,7.23,4.16,17)
   o(3.42,2.31,6.5,3.97,18)
   l(-2.14,3.43,2.23,-7.19,1.12,.18,18)
   o(5.47+look,1.86,4.26,2.93,19)
   for(const d of [-1,1]){
     const u=(d<0?-.86:6.09)+look
     l(u,-2.88,.49,u+1.29*d,-2.33,.24,14)
     eye(u,-.39,d<0?1.91:1.49)
   }
   nose(6.81+look,1.71,1.52,true)
   for(let j=0;j<2;j++)l(2.46,2.67+j*.76,.26,-4.92,2.46+j*2,.12,16)
 }else{
   // Rounded ears sit low behind the eyes. The whisker pads project
   // beyond the short muzzle, even in a fully extended swim.
   for(const d of [-1,1]){
     const a=d*7.36-1.06-lean,v=-2.78+twitch(d)*.42
     o(a,v,2.67,2.57,10)
     o(a,v-.4,2.35,2.3,13)
     o(a+.06,v,1.82,1.62,20)
   }
   o(.14,.14,9.71,7.27,9)
   o(.34,-.63,9.32,6.94,11)
   o(.4,-1.31,8.62,6.03,12)
   o(.98,-.42,8.2,6.11,11)
   l(-4.69,-5.82,.44,-1.09,-6.74,.41,13)
   o(1.38,3.88,7.03,3.39,16)
   o(2.14,4.46,5.97,2.81,17)
   o(2.6,4.69,4.84,2.36,18)
   for(const d of [-1,1]){
     const u=(d<0?-2.83:6.07)+look
     l(u,-3.57,.66,u+1.36*d,-3.06,.32,14)
     eye(u,-1.07,d<0?2.03:1.79)
   }
   const mid=2.83+look
   for(const d of [-1,1]){
     const u=mid+d*2.18
     o(u,2.79,3.81,2.65,17)
     o(u,2.51,3.54,2.29,18)
     for(let j=0;j<3;j++){
       const v=2.05+j*.89
       l(u+d*2.04,v,.26,u+d*(7.96-j*.7),v-1.53+j*1.41,.13,19)
       o(u+d*(1.62-j*.39),v,.33,.37,11)
     }
   }
   nose(mid,1.91,2.26,false)
 }
}

// Project the rig into facing-relative coordinates. Paws keep their contact
// points on terrain and poles. Only free limbs extend for flight and diving.
export function drawAnimal(p,b,t,oval,bone){
 const glider=p.hero==='glider',galago=p.hero==='galago',stoat=p.hero==='stoat'
 const otter=p.hero==='otter',s=p.facing
 const o=(x,y,w,h,c)=>oval(x*s,y,w,h,c)
 const l=(x,y,r,u,v,q,c)=>bone(x*s,y,r,u*s,v,q,c)
 const X=j=>(j.x-p.x)*s,Y=j=>j.y-p.y
 const climbing=p.onPole&&!p.perched&&!p.captured&&!p.sleeping
 const glide=glider&&p.gliding&&!p.sleeping&&!p.captured
 const swim=otter?p.swimPose:0
 const dash=stoat&&p.dashing&&!p.sleeping&&!p.captured
 const fold=max(p.tuck,p.swimPose)
 const curl=p.curl??(p.sleeping?1:0)
 const hipX=X(b.pelvis),hipY=Y(b.pelvis)
 let chestX=X(b.chest),chestY=Y(b.chest),headX=X(b.head),headY=Y(b.head)
 if(glide){
   chestX=2;chestY=-15+sin(5*t)*.4;headX=8;headY=chestY-3.62
 }else if(dash){
   chestX=4;chestY=-8.24+sin(2*p.stride)*.68;headX=10;headY=chestY-1.1
 }else if(swim){
   chestX+=swim*1.97;chestY+=swim*1.84;headX+=swim*3.02;headY+=swim*3.57
 }else if(p.sleeping){
   headX=6.15;headY=-12.2+sin(t*2)*.32
 }else if(climbing){
   headX-=2;headY-=1.47
 }

 function tail(front){
   // Keep the stoat's black brush short and the otter's rudder tapered.
   const count=stoat?9:otter?11:glider?12:14
   // Paint continuous layers along the whole chain so a bright highlight
   // follows each bend without creating dark rings at the joints.
   for(let layer=0;layer<3;layer++){
    let x=hipX,y=hipY,r=otter?4.85:2.48
    for(let i=1;i<=count;i++){
     const pt=p.tail[i],f=i/count
     let u=pt?X(pt):hipX-i*2.79,v=pt?Y(pt):hipY-10*f*f+sin(t*3-i*.39)
     if(curl){
       const a=-2.28-f*3.82
       u+=(12*cos(a)+2-u)*curl
       v+=(-6.23+2.89*sin(a)-v)*curl
     }
     let w=otter?4.93-4.3*f:stoat?1.86+.38*sin(f*6.2):
       glider?2.21+sin(f*2.62)*1.16:1.84+sin(f*2.21)*2
     if(p.tunnel)w=min(w,3.24)
     const dark=(glider&&f>.62)||(stoat&&f>.66)
     if(dark)w+=stoat?.69:.24
     if(!front||f>.37){
       if(layer===0){
         l(x,y,r,u,v,w,dark?20:9)
       }else if(layer===1){
         l(x,y-r*.14,r*.81,u,v-w*.14,w*.81,dark?21:11)
         if(!otter&&i%2&&f>.23)l(u,v+w*.47,.69,u+2.46,v+w+.43,.13,dark?21:11)
       }else{
         l(x,y-r*.42,r*.45,u,v-w*.42,w*.45,dark?22:12)
         if(!otter&&i%2&&f>.19)l(u,v-w*.52,.81,u+2.74,v-w-.37,.19,dark?22:13)
         if(!dark)l(x,y-r*.68,.43,u,v-w*.66,.19,13)
       }
     }
     x=u;y=v;r=w
    }
   }
 }

 function paw(u,v,foot,near){
   const r=foot?(galago?3.57:2.86):2.09
   const c=glider||galago?5:stoat?17:10
   o(u,v,r,1.78,near?9:20)
   o(u+.24,v-.26,r-.32,1.39,near?c:10)
   for(let i=0;i<3;i++)o(u+r*.7-i*.87,v+.17+i*.23,.43,.58,near?(otter?13:stoat?19:7):11)
 }
 function limb(foot,near){
   const joint=(foot?b.feet:b.paws)[near?0:1]
   let u=X(joint),v=Y(joint)
   const startX=(foot?hipX:chestX)+(near?-1.89:2.54)
   const startY=foot?hipY:chestY
   const d=near?-1:1
   if(dash){
     u+=foot?-3:3+sin(p.stride)*d*4
     if(!foot)v=-2.62+1.14*sin(p.stride)*d
   }else if(swim){
     const stroke=sin(min(1,(p.paddle||0)/.32)*Math.PI)
     u+=swim*(foot?-2.64:2.88+stroke*6)
     v-=swim*(foot?1.67:stroke*2.52)
   }
   const reach=galago&&foot?(p.grounded?8.39:9.67):foot?6.94:6.35
   const dx=u-startX,dy=v-startY,sq=dx*dx+dy*dy
   const bend=(foot?.79:-.72)*Math.sqrt(max(0,reach*reach-sq*.25)/max(1,sq))
   let a=(startX+u)*.5+dy*bend,h=(startY+v)*.5-dx*bend
   if(climbing){a=startX+d*(foot?4.51:3.82);h=(startY+v)*.5+1.1}
   if(dash||swim){a=(startX+u)*.5+(foot?2:-2);h=(startY+v)*.5+(foot?-1:1)}
   const w=(foot?2.96:2.16)*(stoat?.82:otter?1.08:1)
   l(startX,startY,w,a,h,w*.77,9)
   l(a,h,w*.78,u,v,1.45,9)
   l(startX,startY-.42,w*.82,a,h-.44,w*.6,near?12:11)
   l(a,h-.52,w*.53,u,v-.43,1.04,near?(stoat?18:11):10)
   if(near)l(startX-1,startY-.87,w*.36,a-.67,h-.82,.38,13)
   paw(u,v,foot,near)
 }

 function membrane(){
   // Two shallow, billowing arcs pulled taut between wrist and ankle.
   const dip=sin(5*t)*1.38
   for(const d of [-1,1]){
     const x=-19,y=-11.5+d*(13.29-dip),u=12,v=-16+d*(18.65+dip)
     for(let i=0;i<=34;i++){
       const f=i/34
       const a=x+(u-x)*f,h=y+(v-y)*f-d*(2.97*sin(Math.PI*f)+.42*sin(f*11))
       l(a,h,.8,hipX+(chestX-hipX)*f,hipY+(chestY-hipY)*f,1.02,d<0?12:17)
       o(a,h,.96,.79,21)
       o(a,h-d*1.47,.84,.79,d<0?14:16)
     }
     l(chestX,chestY,1,x+6.8,y-1.1*d,.19,d<0?13:16)
     l(hipX,hipY,.88,u-6.1,v-3.34*d,.19,d<0?13:16)
     l(hipX,hipY,2.38,x,y,1.45,10)
     l(chestX,chestY,2.28,u,v,1.56,10)
     l(hipX,hipY-.65,1.72,x,y-.53,.71,14)
     l(chestX,chestY-.65,1.52,u,v-.53,.81,14)
     paw(x,y,true,true);paw(u,v,false,true)
   }
 }

 tail(false)
 if(glide)membrane()
 else{limb(true,false);limb(false,false)}
 const size=stoat?4.42:otter?6.28:glider?5.32:5.59
 const chest=stoat?3.96:otter?5.77:4.95
 l(hipX,hipY,size+.47,chestX,chestY,chest+.52,9)
 l(hipX-.47,hipY-.54,size,chestX-.4,chestY-.39,chest,11)
 l(hipX-1.09,hipY-1.42,size*.81,chestX-1.43,chestY-.92,chest*.84,12)
 l(hipX-2.07,hipY-2.43,size*.56,chestX-2.26,chestY-1.79,chest*.53,13)
 l(hipX-2.65,hipY-3.6,.72,chestX-3.77,chestY-1.84,.22,14)
 if(glider)l(hipX-2.27,hipY-2.39,.86,chestX-2.69,chestY-2.06,1.16,21)
 l(chestX,chestY,chest-.4,headX,headY+1.27,chest-.62,11)
 const low=max(fold,dash||glide?1:0)
 const bx=hipX+size*.41*(1-low),by=hipY+.51+low*1.02
 const tx=chestX+chest*.41*(1-low),ty=chestY+.4+low*1.31
 l(bx,by,size*.66,tx,ty,chest*.78,16)
 l(bx+.23,by-.33,size*.56,tx+.14,ty-.11,chest*.71,17)
 l(tx,ty,chest*.66,headX+.48,headY+1.53,chest*.65,18)
 if(!glide){limb(true,true);limb(false,true)}
 portrait(p,t,headX,headY,b.lean,fold,o,l)
 if(p.sleeping)tail(true)
}
