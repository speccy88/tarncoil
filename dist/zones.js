import {french} from './locale.js'
import {zoneNames} from './zone-names.js'

// Connected groups of local rooms. A blank entry keeps the region's main
// landscape. Shelters and the named subregions have their own art direction.
const groups=[
 [[2,9,11,10,15],[3,4,5,13,14]],         // Willow Basin
 [[2,7,9,10,11,14],[6,8,12,15]],          // Flywheel Mills
 [[7,10,11,14],[1,4,5,6,8,12]],           // Cinder Viaduct
 [[4,6,10,11,15],[3,5,9,12,13]],          // Kite Moorings
 [[2,4,5,12,14],[3,8,10,11,15]],          // Sluiceworks
 [[7,12,13],[1,2,4,8,14]],                // Tin Bogs
 [[6,9,10,11,12],[3,7,13,14]],            // Saltwind Bay
 [[3,6,9,12,13],[5,7,10,11,14]],          // Bell Abbey
 [[4,6,7,10,14],[2,3,8,9,13,15]],         // Cloud Scaffold
 [[2,5,6,8,10],[9,11,12,15]],             // Helix Engine
 [[3,4,7,10,14],[6,8,11,12,13]],          // Saffron Flats
 [[4,5,6,7,9],[2,12,13,14,15]],           // Basalt Galleries
 ...Array.from({length:8},()=>[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15]])
]

// Colour, population per screen, horizontal and vertical drift (px/s).
const weather=[
 ['#b6f5b8',22,10,17],['#a4cfff',25,82,11],
 ['#ffa15e',24,12,-51],['#f3ca85',15,0,38],
 ['#daa9ff',18,0,0],['#bfb5af',40,35,19],
 ['#ffb4da',18,16,18],['#d5f6ff',42,-38,27],
 ['#99f8e3',22,4,-26],['#c9f28a',25,7,-10],
 ['#dbfa77',18,1,-38],['#ffc070',14,3,0],
 ['#ff927c',17,11,-3],['#9af6ff',13,-5,-14],
 ['#dccbee',13,5,8],['#ffd78f',12,2,-7],
 ['#ffd0b9',34,-84,6],['#c9bbff',24,-22,-6],
 ['#ff8daa',16,0,0],['#c3faff',18,0,-19],
 ['#ff947d',19,59,10],['#d5eb81',25,12,-7],
 ['#ffedcb',22,-4,13],['#ff9250',27,4,-30],
 ['#ffcae6',18,11,13],['#e5ffc7',24,-12,8],['#bdffdf',16,1,53],['#bffa85',18,-2,-9],
 ['#adfff8',17,16,4],['#fff4e4',26,47,10],['#91fbff',25,8,-19],['#fffac5',18,-7,5],
 ['#ffeda1',19,31,5],['#ffc684',34,92,8],['#9adaff',13,0,-2],['#fe9fc6',12,-7,-3],
 ['#ff8e4e',21,15,-42],['#fff0c2',24,13,-33],['#e6ada4',34,9,21],['#ffc06c',16,-23,-47],
 ['#ddf2ff',48,-71,28],['#a8fff0',17,-6,-2],['#e6d6ff',32,21,24],['#acdbff',18,-18,1],
 ['#bacedf',15,7,2],['#ffb6dc',24,1,-13],['#ecd8ff',11,4,9],['#d4adff',18,1,-7],
 ['#93eeff',24,1,-27],['#b5ffca',12,-5,-3],['#a590ff',13,-6,6],['#67efee',21,-21,2],
 ['#e9d1ba',20,2,7],['#ffefd6',29,-3,13],['#ffa871',17,-18,-7],['#fff3bd',15,0,-7]
]
const scenes=groups.map((pairs,region)=>{
 const slots=Array(16).fill(null)
 for(const [i,indices] of pairs.entries()){
  const id=(region<12?region*2:24+(region-12)*4)+i, name=zoneNames[id][french?0:1]
  const descriptor={id,name,color:weather[id][0]}
  for(const n of indices)slots[n]=descriptor
 }
 return slots
})

export function zone(r){
 if(!r||r.den||r.subregion||r.index>=16)return null
 return scenes[r.region]?.[r.index]??null
}

const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const {sin,cos,PI,round}=Math,tau=2*PI
const wrap=(x,m)=>x-Math.floor(x/m)*m
const plans=new WeakMap()

function plan(r,kind){
 const w=r.width||960,h=r.height||540
 let seed=0x3c6ef372^Math.imul(r.id+23,0x9e3779b9)
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const [,count,vx,vy]=weather[kind]
 const points=Array.from({length:round(count*w*h/(960*540))},()=>{
  const z=.55+.78*rand()
  return {x:rand()*w,y:rand()*h,vx:vx*z,vy:vy*z,size:z,phase:rand()*tau,rate:.63+.85*rand()}
 })
 plans.set(r,points)
 return points
}

function line(c,x,y,u,v){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function oval(c,x,y,w,h,a=0,open=false){
 c.beginPath();c.ellipse(x,y,w,h,a,0,tau)
 if(open)c.stroke();else c.fill()
}
function halo(c,x,y,n){
 const a=c.globalAlpha
 c.globalAlpha=a*.17;oval(c,x,y,n,n)
 c.globalAlpha=a*.26;oval(c,x,y,n*.55,n*.55)
 c.globalAlpha=a
}

// Draw in room coordinates after the camera translation. The normal distant
// layer masks the scenery with the terrain before the player is composited.
export function drawZone(c,r,time){
 const scene=zone(r)
 if(!scene)return
 const id=scene.id,points=plans.get(r)||plan(r,id)
 const w=r.width||960,h=r.height||540,top=r.top||0
 const t=reduced?.matches?0:time
 c.save()
 c.fillStyle=c.strokeStyle=scene.color
 c.lineWidth=1
 for(const p of points){
  const z=p.size,a=t*p.rate+p.phase
  const x=wrap(p.x+t*p.vx+sin(a)*7,w),dy=wrap(p.y+t*p.vy,h),y=top+dy
  const fade=Math.min(1,x/19,(w-x)/19,dy/31,(h-dy)/31)
  c.globalAlpha=fade*(.32+.13*sin(.92*a))*z
  switch(id){
   case 24: case 29: case 38: case 52: { // Petals, sea salt, basalt flakes and bone dust
    const size=id===24?3.6:id===38?2.6:1.9
    oval(c,x+sin(a)*size*2,y,z*size,.35+z*Math.abs(cos(a)),a)
    if(id===24)oval(c,x+sin(a)*size*2+2,y-2,z*2,z,-a)
    break
   }
   case 26:case 3: // Drips from sluice roots and valves
    c.fillRect(round(x),round(y),1,4*z)
    c.fillRect(round(x)-.5,round(y+4*z),2,2);break
   case 28: case 41: case 43: { // Glints on glass or ice
    const n=(id===41?7:4)*z*(.5+.5*cos(1.35*a))**6
    if(n>.2){
     halo(c,x,y,n*2)
     line(c,x-n,y,x+n,y);line(c,x,y-1.6*n,x,y+1.6*n)
     if(id===43)line(c,x,y,x+3*n,y)
    }
    break
   }
   case 31: case 44: case 54: { // Thin reflected light on water or resin
    const length=z*(7+6*sin(a))
    line(c,x-length,y,x+length,y)
    line(c,x-length*.75,y+3,x+length*.25,y+3)
    if(id===31)halo(c,x,y,length)
    break
   }
   case 32:case 36:case 37:case 39: { // Spatter from rails or molten metal
    c.globalAlpha*=.62+.37*sin(a*3)
    halo(c,x,y,z*(id===39?11:6))
    line(c,x,y,x-p.vx*.11,y-p.vy*.11)
    oval(c,x,y,1.6*z,z,a)
    break
   }
   case 34:case 49:case 50:case 51: { // A signal jumps between relay contacts
    const u=x+17*z,v=y+9*cos(p.phase),f=wrap(a*.39,1)
    c.globalAlpha*=sin(f*PI)
    if(id===50){oval(c,x,y,18*f,12*f,0,true);oval(c,x,y,9*f,6*f,0,true)}
    else{
     c.globalAlpha*=.46;line(c,x,y,u,y);line(c,u,y,u+8,v);c.globalAlpha/=.46
     halo(c,x+17*z*f,y,5*z)
     c.fillRect(round(x+17*z*f),round(y)-1,id===51?6:2,2)
    }
    break
   }
   case 40:case 42:
    oval(c,x+sin(a*.78)*13,y,z*1.7,z,cos(a));break
   case 55:case 47:case 45:case 35:case 27:{
    const u=x+cos(a*.8)*13,v=y+sin(a*2)*4
    c.globalAlpha*=.73+.27*sin(2*a)
    halo(c,u,v,(id===47?12:8)*z)
    oval(c,u,v,1.55*z,(id===55?3.2:1.6)*z)
    if(id===45)line(c,u,v,u+sin(a)*2,v+6*z)
    break
   }
   case 0: // Leaves turning in humid air
    oval(c,x,y,3*z,Math.max(.28,Math.abs(cos(a))*1.5),sin(a)*1.3);break
   case 1: // Wind-blown grit in the crater
    line(c,x-9*z,y-1,x,y)
    c.fillRect(x,y,1.8,1);break
   case 2: // Fading sparks
    c.globalAlpha*=.42+.58*Math.abs(sin(a*2.2))
    halo(c,x,y,z*5);line(c,x,y,x-z,y+z*4);break
   case 4: { // Quartz reflections
    const n=4*z*(.5+.5*sin(1.1*a))**5
    if(n>.4){line(c,x-n,y,x+n,y);line(c,x,y-1.55*n,x,y+1.55*n)}
    break
   }
   case 5: // Suspended ash
    c.fillStyle=p.phase<2?'#514349':scene.color
    oval(c,x,y,2*z,.9*z,a);break
   case 6: // Paired petals
    oval(c,x,y,3.6*z,1.4*z,sin(a)*2)
    oval(c,x+1.5,y-1.5,2.3*z,z,cos(a)*2);break
   case 7: // Veils of snow
    oval(c,x+sin(a*.6)*14,y,z*1.38,z*.94);break
   case 48: case 30: case 8: // Chains of fine air bubbles
    oval(c,x,y,z*2,z*2,0,true)
    if(z>1)oval(c,x+3,y+6,z,z,0,true)
    break
   case 9: // Luminous spores
    halo(c,x,y,z*7)
    oval(c,x,y,1.5*z,1.5*z);break
   case 10: { // Gas rising from the lower pools
    const f=dy/h
    c.globalAlpha*=f*f
    oval(c,x,top+h*.48+dy*.52,z*(6-3*f),z*3,0,true);break
   }
   case 11: { // A cloud of small worker insects
    const u=x+cos(a*2)*17,v=y+sin(a*3)*8
    oval(c,u,v,2.6*z,z,.4*sin(a))
    line(c,u,v,u+2*z,v-2.4*z*Math.abs(cos(a*10)))
    break
   }
   case 12: // Red light reflected in the current
    c.globalAlpha*=.55+.44*sin(a*.6)
    line(c,x,y,x+8*z,y+.6);line(c,x-2,y+2,x+3*z,y+2)
    break
   case 13: { // Small translucent bells trail their filaments in the bay
    const b=z*(3.5+.85*cos(2*a))
    halo(c,x,y,z*8)
    c.beginPath();c.ellipse(x,y,b,z*3,0,PI,tau);c.fill()
    for(const s of [-1,1]){
     c.beginPath();c.moveTo(x+s*z,y)
     c.quadraticCurveTo(x+s*z+sin(a)*3,y+5,x+s*z+sin(a-1.4)*3,y+9*z)
     c.stroke()
    }
    break
   }
   case 46: case 14: // Strands of loose silk
    c.globalAlpha*=.65
    c.beginPath();c.moveTo(x,y)
    c.bezierCurveTo(x+sin(a)*10,y+12,x-9,y+15,x+cos(a)*6,y+27*z)
    c.stroke();break
   case 15: // Ember lights rising between lamps
    halo(c,x,y,z*10);oval(c,x,y,1.4*z,z*2.8,sin(a)*.28);break
   case 33: case 16: // Low streaks of blown sand
    c.globalAlpha*=.5
    line(c,x,y,x+z*16,y-1.3*z);break
   case 17: { // Phosphorescent motes drifting between the beams
    const v=y+11*sin(a*.66)
    halo(c,x,v,7*z);oval(c,x,v,z,z)
    break
   }
   case 18: { // A pulse travelling down a branching filament
    const f=wrap(a*.24,1),u=x+26*z,v=y+18*sin(p.phase)
    c.globalAlpha*=.5;line(c,x,y,u,v);line(c,u,v,u+7,v-5)
    c.globalAlpha*=2*sin(PI*f)
    halo(c,x+(u-x)*f,y+(v-y)*f,6*z)
    oval(c,x+(u-x)*f,y+(v-y)*f,z*2,z*2);break
   }
   case 19: // Optical read heads
    line(c,x,y-7*z,x,y+9*z)
    c.fillRect(round(x)-2,round(y+6*sin(a)),5,1);break
   case 20: // Fine curved reed blades
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(x+6,y-4*sin(a),x+11*z,y+cos(a)*2)
    c.stroke();break
   case 25: case 21: // Seeds beneath a floating tuft
    line(c,x,y,x+2,y+4*z)
    oval(c,x,y,2.5*z,z,.4*sin(a));break
   case 53: case 22: // Flat salt flakes
    c.fillRect(round(x),round(y),2*z,1.1+cos(a));break
   case 23: // Heat currents carrying incandescent fragments
    halo(c,x,y,6*z)
    oval(c,x,y,z,2.5*z,sin(a)*.45);break
  }
 }
 c.restore()
}
