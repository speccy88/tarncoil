import {statue} from './abilities.js'
// Signals from the lantern district. Only the journal goes into the save.
import {drawOperator} from './operators.js'
import {t as localText} from './locale.js'
import {createPlayer,drawPlayer} from './player.js'

const {sin,cos,PI,abs,min,max,round,floor,hypot}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const loop=(x,n)=>((x%n)+n)%n
const tau=2*PI
const ivory='#fff6d9',sea='#95f3df',gold='#ffca82',night='#0a1421'
const opening=[
 'Your little sister Fern blinks her lantern twice. It means “I’m here.”',
 'The beacon fails. Your lift stalls across the canal from her tower.',
 'You hear Fern calling below. Then her lantern blinks twice, high above you.',
 'The dark has learned her voice. Find the six tools and relight the crossing.'
]
const beat=4.5
const records=[
 ['Relay Station', 'Fern’s signal', 'Fern taught us to blink twice before opening a hatch. The dark can copy a voice. It can’t make light.'],
 ['Turbine Hall', 'A burnt fuse', 'I tried lighting the bridge and the seed beds together. Every lamp blew. Someone must take turns at the switch.'],
 ['Exhaust Bridge', 'Chalk on the rail', 'Fern drew a sun here. Below it she wrote, “You promised to walk me home.”'],
 ['Receiver Dish', 'Beacon instructions', 'The Helix Engine holds a spare timing beacon. Swim through all three rings at Amber Wells to wake it.'],
 ['Twin Siphons', 'The last shift', 'We heard the night crew singing in the east pipe. All five were asleep beside me in the cabin.'],
 ['Salvage Depot', 'Found in a coat', 'Two mittens and a key. The brass was warm, but the wool broke like glass. Seal the door before nightfall.'],
 ['Sea Arch', 'Brine’s log', 'A voice under my boat begged for a rope. I lowered a lamp instead. The water went quiet.'],
 ['Bell Tower', 'A note from Latch', 'I wired every cabin to answer Fern’s lamp. If you see two flashes through the trees, head for them.'],
 ['Cloud Line', 'The cold front', 'The dark comes up through the shafts first. By the time the sky goes black, only sealed cabins still hold heat.'],
 ['Processor Core', 'Sedge’s calculations', 'Two linked keepers can share the beacon between circuits. Any three station records give me the same timing.'],
 ['Harvest Fields', 'Lantern seeds', 'Our shelter lamps grow from these seeds. Without a night under warm light, the last tray won’t sprout.'],
 ['Carbon Sluice', 'A message from the tower', '“If you only have one light, give it to the seeds. I still have oil.” Fern drew two little stars beside her name.']
]
const keepers=[
 {room:'Reed Nursery',name:'Latch',role:'Lift attendant',color:gold,
  ask:'Fern is safe in the tower. At night the dark steals your warmth. Seal a cabin before the last light fades.',
  dusk:'Hear Fern calling from the reeds? That’s the dark. Follow the twin flashes to a cabin. Seal it now!',
  linked:'My cable is live. The timing beacon from the Helix Engine can light her way home.',
  solo:'I saved the cable for your dive at Amber Wells. Push off it to swim farther with each burst.',
  labels:['Link the lift cable', 'Save it for the dive'],
  perk:'Longer bursts'},
 {room:'Offshore Beacon',name:'Brine',role:'Tide surveyor',color:sea,
  ask:'The dark called in my mother’s voice last night. She’s been gone ten years. Trust the lamps out here.',
  dusk:'Don’t answer the voices on the water. No boat will reach you before dark. Seal the nearest cabin.',
  linked:'My tide clock is linked. Two keepers can light both the crossing and the seed beds.',
  solo:'I’ve closed the intake halfway. The current in Amber Wells is weaker now.',
  labels:['Link the tide clock', 'Slow the current'],
  perk:'Weaker current'},
 {room:'Calibration Hall',name:'Sedge',role:'Signal operator',color:'#f3b6db',
  ask:'Only one circuit can run at a time. Link two of us or read three records to alternate both before dawn.',
  dusk:'The voices are in my receiver already. Even the beacon won’t keep you warm all night. Get inside.',
  linked:'I’m on the line. Take the beacon through all three rings at Amber Wells. Fern is still signalling.',
  solo:'I widened the rings at Amber Wells. Swim through each one with the beacon to bring back the light.',
  labels:['Link the receiver', 'Widen the rings'],
  perk:'Wider rings'}
]
const outcomes=[
 ['Light the crossing', 'Fern runs into your arms. Across the canal, the last lantern seeds go cold. You count the lamps you have left.'],
 ['Warm the seeds', 'The seeds sprout. Fern must stay in the tower. When her lantern blinks twice, you answer.'],
 ['Alternate both circuits', 'The bridge and the seed beds take turns glowing. Fern crosses with the first new lantern. This time you walk her home.']
]
function journal(g){
 const j=g.state.journal??={notes:[],links:{}}
 j.notes??=[];j.links??={}
 return j
}
const linked=j=>Object.values(j.links).filter(v=>v===1).length
const both=j=>linked(j)>=2||j.notes.length>=3
export function journalEntries(g){
 const j=journal(g)
 const list=j.notes.filter(i=>records[i]).map(i=>records[i][0]+' · '+records[i][2])
 for(const [i,n] of keepers.entries()){
  const v=j.links[i]
  if(v)list.push(n.name+' · '+(v===1?n.linked:n.solo))
 }
 if(j.ending!=null&&outcomes[j.ending]) list.push('Amber Wells · '+outcomes[j.ending][1])
 if(list.length)list.unshift(j.notes.length+' of 12 district records  ·  '+linked(j)+' of 3 keepers linked. '+
    (both(j)?'Both circuits are ready.':'Link two keepers or read three records to light both circuits.'))
 return list
}

// Pick a dry, unobstructed footing on an existing platform. Keep the hotspot
// away from pipe mouths, poles and the relic even in mirrored rooms.
function anchor(r){
 if(r.name==='Reed Nursery')return {x:186,y:441}
 const avoid=[statue(r),...r.exits,...r.pipes.flatMap(p=>[p.path[0],p.path.at(-1)]),r.relic,r.shelter,r.pearl,...r.berries].filter(Boolean)
 let best=null,score=-Infinity
 for(const q of r.platforms){
  const y=q.y
  if(y<70||y>512)continue
  for(let x=round(q.x+22);x<=q.x+q.w-22;x+=8){
   if(x<69||x>891||r.platforms.some(p=>p!==q&&p.solid&&x+20>p.x&&x-20<p.x+p.w&&y>p.y&&y-58<p.y+p.h))continue
   const clearance=min(150,...avoid.map(p=>hypot(x-p.x,y-p.y)))
   if(clearance<53)continue
   const pole=r.poles.some(p=>x>p.x-23&&x<p.x+23&&p.top<y&&p.bottom>y-54)
   const v=clearance-.13*abs(x-480)-.13*abs(y-310)+(q.solid?15:0)-(y>r.water?200:0)-(pole?65:0)
   if(v>score){score=v;best={x,y}}
  }
 }
 return best
}
function station(r){
 return {who:keepers.findIndex(n=>n.room===r.name),note:records.findIndex(n=>n[0]===r.name)}
}
// Only call this for a room already on the chart. The preview and
// the simulation use the same anchor, including in mirrored rooms.
export function stationInfo(r,j,preview=false){
 if(!r||r.den)return null
 const {who,note}=station(r)
 if(who<0&&note<0)return null
 const keeper=keepers[who]?.name
 const read=keeper?!!j?.links?.[who]:!!j?.notes?.includes(note)
 return {keeper,read,position:preview?anchor(r):null}
}
export function enter(g){
 journal(g)
 const r=g.current,{who,note}=station(r)
 const a=who>=0||note>=0?anchor(r):null
 g.beacon=a&&{...a,who,note}
}
// Latch is beside the starting point. A player who stops to listen can
// speak immediately, without edging into the first resource pickup.
const near=(g,b)=>abs(g.p.x-b.x)<(b.who===0?58:45)&&abs(g.p.y-b.y)<39
export function update(g,k,dt){
 const b=g.beacon
 if(!b||g.scene||g.den||g.transit||!near(g,b)||g.near())return false
 const j=journal(g),n=keepers[b.who]
 g.prompt(n?'Talk to '+n.name:j.notes.includes(b.note)?'Read again':'Read record')
 if(!k.usePressed)return false
 k.usePressed=false
 if(n){
  const old=j.links[b.who]
  g.scene={kind:'talk',b,age:0,index:old===2?1:0,done:false,previous:old,blocked:!!(k.left||k.right||k.up||k.down)}
 }else{
  if(!j.notes.includes(b.note)){
   j.notes.push(b.note)
   g.emit('journal',g.state)
  }
  g.scene={kind:'note',b,age:0}
 }
 g.emit('sound','confirm')
 return true
}

export function startIntro(g){
 g.scene={kind:'intro',age:0}
}
export function startEnding(g){
 const j=journal(g)
 g.scene={kind:'dive',age:0,x:480,y:10,vx:0,vy:0,dir:1,burst:0,hit:0,gate:0,
    tracks:[{x:366,y:177},{x:600,y:566},{x:392,y:882}],
    radius:j.links[2]===2?62:40,tow:j.links[0]===2,current:j.links[1]===2?.22:1,
    index:0,count:both(j)?3:2}
 g.emit('sound','gate')
}
function release(g){
 g.scene=null;g.p.invuln=max(g.p.invuln,.75)
}
function dive(g,s,k,dt){
 const dx=Number(!!k.right)-Number(!!k.left),dy=Number(!!k.down)-Number(!!k.up)
 if(dx)s.dir=dx
 s.burst=max(0,s.burst-dt);s.hit=max(0,s.hit-dt)
 if(k.jumpPressed&&s.burst<=0){
  const speed=s.tow?570:385,mag=hypot(dx,dy)||1
  s.vx+=speed*dx/mag;s.vy+=speed*(dx||dy?dy:1)/mag
  s.burst=.72;g.emit('sound','splash')
 }
 const tug=sin(s.y*.008+s.age*1.4)*53*s.current
 s.vx+=(dx*192+tug-s.vx)*(1-Math.exp(-dt*4.7))
 s.vy+=(dy*178+18-s.vy)*(1-Math.exp(-dt*4.7))
 const goal=s.tracks[s.gate]
 s.x=clamp(s.x+dt*s.vx,287,673)
 s.y=clamp(s.y+dt*s.vy,s.gate?s.tracks[s.gate-1].y+3:0,goal.y)
 if(hypot(s.x-goal.x,s.y-goal.y)<=s.radius){
  s.hit=.72
  s.gate++
  g.emit('sound',s.gate===3?'shelter':'confirm')
  if(s.gate===3){s.kind='route';s.age=0;s.blocked=true}
 }
}
function select(g,s,k,count){
 const direction=k.right||k.down?1:k.left||k.up?-1:0
 if(direction&&!s.blocked&&s.age>.16){
  s.index=loop(s.index+direction,count)
  g.emit('sound','select')
 }
 s.blocked=!!direction
}
export function scene(g,k,dt){
 const s=g.scene
 if(!s)return
 s.age+=dt
 const ok=k.usePressed||k.jumpPressed
 if(s.kind==='intro'){
  if(s.age>=beat*opening.length||ok)release(g)
  else if(s.age>=beat&&s.age-dt<beat)g.emit('sound','gate')
  else if([.18,.9,10.98,11.7].some(v=>s.age>=v&&s.age-dt<v))g.emit('sound','confirm')
 }else if(s.kind==='dive')dive(g,s,k,dt)
 else if(s.kind==='note'){
  if(ok)release(g)
 }else if(s.kind==='talk'){
  if(!s.done)select(g,s,k,2)
  if(ok&&s.done)release(g)
  else if(ok){
   journal(g).links[s.b.who]=s.index+1
   s.done=true;s.age=0
   g.emit('sound','confirm');g.emit('journal',g.state)
  }
 }else if(s.kind==='route'){
  select(g,s,k,s.count)
  if(ok&&s.age>.32){
   s.kind='arrival';s.age=0
   g.emit('sound','gate')
  }
 }else if(s.kind==='arrival'&&s.age>.45&&ok){
  journal(g).ending=s.index
  release(g)
  g.state.won=true;g.markRoute();g.emit('sound','win')
  g.save()
  g.emit('won')
 }
}

function rect(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))
}
function wire(c,x,y,X,Y,ink,w=1){
 c.lineWidth=w;c.strokeStyle=ink;c.beginPath();c.moveTo(round(x),round(y));c.lineTo(round(X),round(Y));c.stroke()
}
function ring(c,x,y,r,col,w=1){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
}
function dot(c,x,y,r,col){
 c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function glow(c,x,y,r,col){
 const light=c.createRadialGradient(x,y,0,x,y,r)
 light.addColorStop(0,col);light.addColorStop(1,col.slice(0,7)+'00')
 rect(c,x-r,y-r,r*2,r*2,light)
}
function wash(c,y,h,...colors){
 const mist=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((s,i)=>mist.addColorStop(i/(colors.length-1),s))
 rect(c,0,y,960,h,mist)
}
function print(c,words,y,size=22,col=ivory,x=480,w=406,bold=false){
 words=localText(words)
 c.textAlign='center';c.textBaseline='middle'
 c.font=(bold?'600 ':'400 ')+size+'px DMSans, system-ui, sans-serif'
 c.fillStyle='#040e1a';c.fillText(words,x,y+2,w)
 c.fillStyle=col;c.fillText(words,x,y,w)
}
function paragraph(c,words,y,width=398,size=22){
 words=localText(words)
 let lines
 do{
  c.font='400 '+size+'px DMSans, system-ui, sans-serif'
  let row=''
  lines=[]
  for(const w of words.split(' ')){
   if(c.measureText(row+' '+w).width>width&&row){lines.push(row);row=''}
   row+=(row?' ':'')+w
  }
  lines.push(row)
  if(lines.length<=4||size<=16)break
  size--
 }while(true)
 lines.forEach((row,i)=>print(c,row,y+i*(size+6),size,ivory,480,width))
}
function operator(c,i,x,y,t,alive=true,face=1){
 if(alive&&drawOperator(c,i,x,y,t,face))return
 const ink='#0e1b26',edge='#56676c',shade='#283640',lamp=keepers[i].color
 c.save();c.translate(round(x),round(y));c.scale(face,1)
 const a=round(2*sin(t*1.8+i)),d=i===1?7:0
 if(!d){
  for(let n of [-1,1]){
   wire(c,5*n,-14+a,9*n,-6,ink,3);wire(c,9*n,-6,7*n,0,edge,2)
   rect(c,7*n-2,-2,8,2,ink)
  }
 }
 c.translate(0,a-d)
 if(i===0){
  // Twin brass shutter blades fold inwards as the attendant listens.
  for(let q of [-1,1]){
   const p=q*(10+sin(t*2)*3)
   wire(c,2,-17,p,-37,ink,3);wire(c,2,-17,p,-37,edge)
   rect(c,p-1,-39,3,3,lamp)
  }
  rect(c,-13,-23,21,12,ink);rect(c,-9,-26,13,19,ink)
  rect(c,-10,-24,13,7,'#ae784c');rect(c,-9,-24,11,3,'#dfae72')
  for(let q=0;q<3;q++)rect(c,-11+q*4,-13,2,2,shade)
  rect(c,7,-19,13,3,edge);rect(c,9,-18,9,1,lamp)
 }else if(i===1){
  for(let q of [-1,1]){
   let h=-23+5*sin(t*3+q*.35)
   wire(c,0,-17,q*18,h,edge,4);wire(c,q*16,h,q*19,h+8,ink,3)
   wire(c,q*19,h+8,q*22,h+11,lamp)
   for(let u=0;u<4;u++)wire(c,q*(5+3*u),-19,q*(7+4*u),h+2,sea)
  }
  for(let q=0;q<3;q++){
   let u=(q-1)*4
   wire(c,u,-13,u+4*sin(t*2+q),-4,edge)
  }
  rect(c,-9,-24,18,13,ink);rect(c,-7,-27,14,17,ink)
  rect(c,-5,-26,10,2,lamp)
 }else{
  wire(c,0,-29,0,-11,ink,7);rect(c,-6,-16,13,5,shade)
  for(let q of [-1,1]){
   wire(c,q*9,-22,q*14,-34,edge,2)
   rect(c,q*14-1,-40,3,9,lamp);rect(c,q*14-2,-39,5,3,ink)
   wire(c,q*10,-13,q*14,-22,shade,3)
  }
  rect(c,-11,-29,21,11,ink);rect(c,-9,-29,17,3,edge)
  rect(c,-4,-35,8,5,shade);rect(c,-2,-38,4,4,lamp)
 }
 const eyeY=i===2?-23:-19
 dot(c,4,eyeY,7,ink);ring(c,4,eyeY,6,edge,1.5)
 if(alive){
  glow(c,4,eyeY,26,lamp+'84')
  rect(c,1,eyeY-2,7,4,lamp);rect(c,3,eyeY-1,3,2,ivory)
 }else rect(c,0,eyeY,8,1,lamp)
 c.restore()
}
function gauge(c,x,y,t,on){
 const col=on?gold:'#70918f'
 rect(c,x-11,y-3,22,4,night)
 rect(c,x-7,y-23,14,21,night)
 rect(c,x-5,y-19,2,16,'#765040')
 rect(c,x-2,y-19,3,10,'#413d45')
 rect(c,x-14,y-36,28,20,night);rect(c,x-11,y-33,22,14,'#795844')
 rect(c,x-10,y-32,20,12,'#182933')
 for(let i=0;i<5;i++)rect(c,x-8+i*4,y-30,2,4+i%2,col)
 rect(c,x-8,y-23,16,1,col)
 wire(c,x,y-20,x+sin(t*1.7)*6,y-29,ivory,1)
 for(let s of [-1,1])wire(c,x+4*s,y-12,x+12*s,y-2,night,2)
 glow(c,x,y-30,30,col+'54')
}
export function draw(c,g){
 if(!g.beacon||g.den)return
 const b=g.beacon,{x,y}=b,t=g.t,j=journal(g)
 const live=b.who>=0?!j.links[b.who]:!j.notes.includes(b.note)
 c.save()
 if(b.who>=0)operator(c,b.who,x,y,t,true,g.p.x<x?-1:1)
 else gauge(c,x,y,t,live)
 if(live||near(g,b)){
  const h=y-55+round(2*sin(3*t)),col=b.who>=0?keepers[b.who].color:gold
  glow(c,x,h,19,col+'66')
  rect(c,x-8,h-6,17,13,'#0a1723ed')
  rect(c,x-3,h+6,5,2,night);rect(c,x-1,h+8,2,2,night)
  for(let i=0;i<3;i++)rect(c,x-5+4*i,h-1,2,2,col)
 }
 c.restore()
}

function protagonist(c,g,x,y,t,swim=false,dir=1,run=false){
 const p=createPlayer(0,0)
 p.hero=g.hero;p.facing=dir;p.grounded=!swim;p.swimming=swim
 p.swimPose=swim?1:0;p.run=swim?.8:run?1:0;p.stride=t*(run?13:8)
 for(let i=0;i<=14;i++)p.tail.push({x:-dir*(3+2.45*i),y:(swim?-7:-3)+i*.28*sin(t*(swim?5:1.7)-i*.26)})
 c.save()
 c.translate(round(x),round(y))
 if(swim)c.rotate(.22*dir)
 drawPlayer(c,p,t)
 c.restore()
}

// A narrow low-res skyline repeats at three spatial frequencies. The lift
// stays in the middle third of the picture for portrait phones.
function stack(c,x,y,w,col,glint,i,t){
 rect(c,x,y,w,520-y,col);rect(c,x+5,y-6,w-9,7,col)
 rect(c,x+7,y-16,4,16,col);rect(c,x+w-10,y-25,2,24,col)
 for(let a=0;a<8;a++){
  const v=y+10+40*a
  rect(c,x-4,v,w+8,4,col);rect(c,x,v,w,1,glint)
  for(let j=0;j<4;j++)rect(c,x+3+(j*11+i)%max(1,w-6),v+2,2,4+(j*17+i)%25,glint)
 }
 for(let j=0;j<6;j++){
  rect(c,x+4+j*round((w-9)/6),y+2,2,3,j%3===0?'#ffcb8e85':glint)
 }
 if(sin(i+t*1.7)>.45)rect(c,x+w-11,y-27,3,2,gold)
}
function wheel(c,x,y,r,t,ink,edge){
 dot(c,x,y,r*.38,ink);ring(c,x,y,r,ink,r*.15)
 ring(c,x,y,r*.88,edge,2);ring(c,x,y,r*.45,ink,4)
 for(let i=0;i<12;i++){
  const a=i*tau/12+t
  wire(c,x+cos(a)*r*.36,y+sin(a)*r*.36,x+cos(a+.17)*r,y+sin(a+.17)*r,ink,r*.094)
  dot(c,x+cos(a)*r*.32,y+sin(a)*r*.32,1.6,edge)
 }
 ring(c,x,y,r*.2,edge,2)
}
function fascia(c,t){
 for(let dir of [-1,1]){
  c.save();if(dir>0){c.translate(960,0);c.scale(-1,1)}
  const off=dir>0?43:0
  c.translate(-off,0)
  rect(c,0,0,125,540,'#0c1824');rect(c,124,0,31,540,'#23333c')
  rect(c,130,0,7,540,'#10202b');rect(c,155,0,11,540,'#0a151f')
  for(let j=0;j<8;j++){
   const y=loop(j*85-t*9,680)-70
   rect(c,105,y,68,10,'#111d29');rect(c,105,y,63,2,'#45515a')
   wire(c,0,y+121,103,y,'#24303b',6)
   wire(c,84,y+64,134,y,'#22333e',3)
   for(let k=0;k<6;k++)rect(c,121+k*8,y+4,2,2,'#697071')
  }
  const sy=dir>0?190:312
  wheel(c,118,sy,98,t*.1*dir,'#0e1520','#34444f')
  wheel(c,68,sy,52,-t*.2,'#090f18','#273340')
  for(let n=0;n<4;n++){
   c.strokeStyle=n===3?'#344a52':'#0f1f2a';c.lineWidth=n===3?1:4-n;c.beginPath()
   c.moveTo(132,14+n*22);c.quadraticCurveTo(265+n*47,170+n*38,395+n*51,-20);c.stroke()
  }
  c.restore()
 }
}
// Fern uses the same two short pulses as the amber cabin lamps.
function pulse(t){
 const phase=loop(t,3.6)
 return max(0,1-abs(phase-.18)/.18,1-abs(phase-.9)/.18)
}
function lantern(c,x,y,t,steady=false){
 const power=steady?1:.15+.85*pulse(t)
 glow(c,x,y,19+power*49,'#ff9928a0')
 glow(c,x,y,8+power*14,'#ffe68cc7')
 rect(c,x-5,y-8,11,15,night)
 rect(c,x-3,y-6,7,11,power>.44?'#ffdf93':'#ba7958')
 rect(c,x-2,y-3,4,6,ivory)
 rect(c,x-5,y-9,11,2,gold)
 if(power>.25){
  c.save();c.globalAlpha=power
  ring(c,x,y,14+9*(1-power),gold)
  wire(c,x-34,y,x+34,y,'#ffde938c',1.5)
  c.restore()
 }
}
function watchtower(c,g,t,crossing){
 const x=614
 // Place the window on top of a rusted truss in the portrait crop.
 for(let dir of [-1,1]){
  wire(c,x+dir*24,162,x+dir*49,390,'#0d1827',7)
  for(let y=166;y<380;y+=40)wire(c,x+dir*30,y,x-dir*33,y+40,'#192230',4)
 }
 rect(c,x-40,124,80,51,night)
 rect(c,x-32,130,61,36,'#ae6041')
 rect(c,x-30,132,56,34,'#371d29')
 for(let i=-1;i<=1;i++)rect(c,x+i*18-7,133,15,33,'#915042')
 for(let i=0;i<6;i++)rect(c,x-47+5*i,124-i*4,94-10*i,5,night)
 rect(c,x-44,167,86,5,'#864d31')
 rect(c,x-42,166,86,2,gold)
 if(!crossing){
  glow(c,x,146,52,'#ffb14183')
  c.save();c.translate(x+8,166);c.scale(.7,.7)
  protagonist(c,g,0,0,t,false,-1)
  c.restore()
  lantern(c,x-13,152,t)
 }
}
function dusk(c,t,drop){
 if(!drop)return
 // Cold rolls in from both banks. The only warm window still answers.
 c.save();c.globalAlpha=drop*.87
 const veil=c.createRadialGradient(487,258,25,487,258,343)
 veil.addColorStop(0,'#19234449')
 veil.addColorStop(.57,'#171831cb')
 veil.addColorStop(1,'#06091b')
 rect(c,0,0,960,540,veil)
 for(const dir of [-1,1])for(let j=0;j<6;j++){
  const x=480+dir*(452-226*drop+24*sin(t*.68+j))
  c.strokeStyle='#0b112258';c.lineWidth=7+j*5;c.beginPath()
  c.moveTo(x+dir*190,436)
  c.quadraticCurveTo(x-dir*170,310+j*23,x+dir*23*cos(t+j),80+j*41)
  c.stroke()
 }
 c.restore()
}
function reunion(c,g,t,index){
 const cross=index!==1,plant=index!==0
 const light=index===2?.5+.5*cos(t*3):cross?1:0
 // The left seed bed and right cable bridge have independent circuits.
 rect(c,158,304,228,14,night)
 rect(c,158,304,228,2,'#bd8158')
 for(let i=0;i<23;i++){
  const x=372-i*9,y=304-(8+(plant?51:11)*(.7+.3*sin(i*9.3)))
  const dx=sin(t*1.7+i)*4
  wire(c,x,304,x+dx,y,night,2)
  wire(c,x,y+9,x+dx-6,y+4,'#25443c',3)
  wire(c,x,y+13,x+dx+7,y+7,'#25443c',3)
  if(plant){
   dot(c,x+dx,y,2.5,ivory)
   glow(c,x+dx,y,10+13*(1-light),'#ffb433b4')
  }
 }
 rect(c,539,311,268,10,night)
 for(let i=0;i<10;i++){
  const x=551+20*i
  rect(c,x-2,297,4,16,night)
  if(cross){
   glow(c,x,298,12+light*18,'#ffb147a0')
   rect(c,x-1,295,3,5,ivory)
  }
 }
 if(cross){
  const u=ease(t/2),x=round(640-139*u)
  c.save();c.translate(x,311);c.scale(.82,.82)
  protagonist(c,g,0,0,t,false,-1,u<1)
  c.restore()
  lantern(c,x+15,294,t,true)
 }else lantern(c,496,297,t-1.7)
}
function vista(c,s,g,arrival=false){
 const t=s.age,calm=arrival
 const horizon=calm?['#ffd288','#ffc394','#ffe5a2'][s.index]:'#ade4d1'
 wash(c,0,540,calm?['#665274','#3b4166','#215050'][s.index]:'#173644',calm?['#e98b71','#b75660','#71b29d'][s.index]:'#50888b',horizon,calm?'#945367':'#2b585e','#0e1a28')
 glow(c,481,191,304,calm?'#ffd49896':'#c0ffefbb')
 dot(c,480,190,66,calm?'#ffeeae':'#ceffe6a8')
 for(let j=0;j<3;j++){
  const col=(calm?['#99627a66','#724961aa','#342a46cc']:['#42767970','#30566999','#1a3543cf'])[j]
  for(let i=0;i<10;i++){
   const x=round(loop(i*113-j*55-t*(1+j*2),1130))-80
   const y=round(86+j*48+sin(i*47+j*21)*75+190*max(0,1-abs(480-x)/191))
   const w=25+((i*19+j*25)%55)
   stack(c,x,y,w,col,'#76aaab29',i,t)
   rect(c,x,y+52,115,10,col)
   if(j===2){
    rect(c,x,y+42,115,1,col)
    for(let l=0;l<115;l+=12)rect(c,x+l,y+41,1,12,col)
    for(let l=0;l<6;l++){
     const offset=loop(i*23+l*19,104)
     wire(c,x+offset,y+62,x+offset+3*sin(t+l*.6),y+65+loop(i*13+l*17,23),col,2)
    }
   }
   wire(c,x+w,y+63,x+113,y+142,col,5)
  }
 }
 for(let i=0;i<7;i++){
  const x=loop(215+47*i+28*t,1000)-24,y=79+12*sin(t*.9+i)+i*9
  const h=5*sin(t*7+i*.77)
  wire(c,x-6,y-h,x,y,'#132535',2);wire(c,x+6,y-h,x,y,'#132535',2)
 }
 // Suspended pipe, a corroded signal mast and a cage in free fall.
 const drop=ease((t-beat)/3.3)
 const railY=calm?246:round(176+87*drop+sin(t*2))
 const railX=calm?480:round(479+sin(t*1.32)*12)
 const lamp=!calm&&t>beat||calm&&s.index===1?'#f48668':'#98ffe3'
 wire(c,0,118,960,118,'#162933',12)
 wire(c,0,113,960,113,'#448181',1)
 for(let i=0;i<32;i++)rect(c,31*i,110,3,18,'#142433')
 for(let d of [-1,1]){
  wire(c,480+d*44,110,railX+d*46,railY,'#0d2331',4)
  wire(c,480+d*49,110,railX+d*51,railY,'#446c75',1)
  wire(c,railX+d*45,railY,railX+d*45,railY+70,night,6)
  wire(c,railX+d*40,railY+12,railX+d*40,railY+69,'#374151',2)
 }
 rect(c,railX-54,railY,108,7,night)
 rect(c,railX-48,railY-6,95,6,'#294148')
 for(let x=-3;x<=3;x++)rect(c,railX+x*11,railY-4,5,2,lamp)
 if(!calm&&t>beat&&t<beat+1.7)for(let i=0;i<24;i++){
  const age=loop(t-beat+i*.4,1)
  rect(c,475+sin(i*5)*age*83,115+176*age*age,2,3+4*age,gold)
 }
 protagonist(c,g,railX+3,railY+65,t)
 rect(c,railX-61,railY+65,123,11,night);rect(c,railX-61,railY+65,123,2,'#b97755')
 for(let u=-4;u<=4;u++)rect(c,railX+u*12,railY+69,4,3,'#425064')
 glow(c,railX+36,railY+7,23,lamp+'b7')
 rect(c,railX+35,railY+5,3,5,ivory)
 {
  const h=calm?374:415-58*drop
  wash(c,h,540-h,'#0b4351','#0c1623')
  for(let i=0;i<160;i++)rect(c,loop(i*43+t*12*cos(i),960),h+loop(i*61+sin(t+i)*3,138),8+(i%6)*4,2,'#7abfb553')
  for(let i=0;i<27;i++)rect(c,442+18*sin(i*39+t),h+4*i,72-i*2,2,'#ffcf857d')
 }
 if(!calm)dusk(c,t,drop)
 watchtower(c,g,t,calm&&s.index!==1)
 if(calm)reunion(c,g,t,s.index)
 else{
  for(let i=0;i<42;i++){
   const x=loop(i*97+sin(i+t*.82)*11,960),y=loop(i*183-t*(i%11+7),372)
   rect(c,x,y,1+i%2,2,i%5?'#ffbf7482':'#fffadcbd')
  }
 }
 fascia(c,t)
}

function shaft(c,s,g){
 const t=s.age,z=s.y,sky=s.kind==='dive'
 wash(c,0,540,'#23525d','#102838','#060e1a')
 glow(c,468,80,448,'#46d6c342')
 for(let i=0;i<8;i++){
  let x=i*133+sin(t*.6+i)*16
  wire(c,x,0,x-248,540,'#75eded08',55+35*sin(i))
 }
 for(let j of [-1,1]){
  const cx=480+j*292
  rect(c,cx-52,0,104,540,'#081723')
  for(let i=0;i<15;i++){
   const y=loop(i*65-z*.68,975)-90
   wire(c,cx-48,y,cx+48,y+64,'#13303a',6);rect(c,cx-58,y,116,5,'#1d3a42')
  }
  for(let i=0;i<3;i++)wheel(c,cx+47*j,loop(312*i-z*.91,936)-140,116,t*.18*j,'#071320','#12313c')
  for(let i=0;i<5;i++){
   let x=cx+j*(83+i*21)
   rect(c,x,0,16,540,'#070f1b');rect(c,x,0,3,540,'#24505b')
   for(let k=0;k<4;k++)rect(c,x-2,loop(188*k-z+i*32,752)-90,20,7,'#112839')
  }
 }
 // Submerged cables and alternating receivers travel with the diver.
 for(const [i,b] of s.tracks.entries()){
  const x=b.x,y=b.y-z+203
  if(y< -90||y>610)continue
  const lit=i===s.gate?gold:i<s.gate?sea:'#5c8181'
  const r=s.radius
  wire(c,0,y,960,y,'#061521',13)
  wire(c,0,y-8,960,y-8,'#336371',2)
  for(let l=0;l<960;l+=32)rect(c,l,y-4,6,6,lit+'94')
  dot(c,x,y,r+7,'#092031')
  ring(c,x,y,r+6,'#182830',8)
  ring(c,x,y,r,lit,3)
  glow(c,x,y,r*2,lit+'76')
  for(let n=0;n<14;n++){
   const a=n*tau/14+t*.47
   rect(c,x+(r+9)*cos(a)-2,y+(r+9)*sin(a)-2,4,4,lit)
  }
  if(i<s.gate&&s.hit>0)ring(c,x,y,r+90*(.72-s.hit),sea,1.6)
 }
 for(let i=0;i<106;i++){
  const x=loop(127*i+24*sin(i+t*.8),960),y=loop(i*101-t*(9+i%34)-z*.9,560)
  rect(c,x,y,i%2+1,2,'#99eee6b0')
 }
 if(!sky)return
 const b=s.tracks[s.gate],y=b.y-z+203
 glow(c,s.x,203,93,'#abfec36a')
 for(let i=0;i<14;i++){
  const f=loop(t*1.14+i/14,1)
  const x=s.x+(b.x-s.x)*f,h=203+(y-203)*f
  if(h<420)rect(c,x,h,3,3,gold)
 }
 protagonist(c,g,s.x,213,t,true,s.dir)
 for(let i=0;i<9;i++){
  const u=loop(t+i*.31,.8)
  ring(c,s.x-s.dir*(6+42*u)+4*sin(i),205-77*u,i%3+1,'#a8ffe18f')
 }
}
function choice(c,s,labels,y){
 const count=labels.length
 for(let i=0;i<count;i++){
  const selected=s.index===i
  if(selected)rect(c,315,y+35*i-15,330,31,'#2b5557')
  print(c,labels[i],y+35*i,21,selected?ivory:'#9caeb5',480,301,selected)
  if(selected)rect(c,315,y+35*i-15,4,31,sea)
 }
 print(c,'Tap a choice or steer and press Jump',y+35*count+17,18,sea)
}
function display(c,s,g){
 const b=s.b,n=keepers[b.who],r=records[b.note],t=s.age
 rect(c,0,0,960,540,'#030d19c9')
 glow(c,480,107,210,(n?.color??gold)+'42')
 wash(c,190,350,'#07101b00','#07101bea','#06111a')
 c.save();c.translate(480,159);c.scale(2.65,2.65)
 if(n)operator(c,b.who,0,0,t)
 else gauge(c,0,0,t,true)
 c.restore()
 if(n){
  print(c,n.name+'  ·  '+n.role,190,23,n.color,480,392,true)
  if(!s.done){
   const after=['Fern made it home.','The nursery has light.','Fern planted a lantern by every door.'][journal(g).ending]
   paragraph(c,g.darkness>0?n.dusk:after||n.ask,228)
   choice(c,s,n.labels,379)
   if(s.previous)print(c,'Previous   ·   '+n.labels[s.previous-1],346,16,sea)
   else print(c,s.index?n.perk:'Share the beacon',346,16,sea)
  }else{
   paragraph(c,s.index?n.solo:n.linked,238)
   print(c,s.index?n.perk:linked(journal(g))+' of 3 keepers linked',366,21,n.color)
   print(c,'Tap or jump to continue',421,19,sea)
  }
 }else{
  print(c,r[1],190,24,gold,480,386,true)
  paragraph(c,r[2],235)
  print(c,r[0]+'   ·   '+journal(g).notes.length+' / 12',400,21,gold)
  print(c,'Tap or jump to continue',450,19,sea)
 }
}
export function renderScene(c,g){
 const s=g.scene
 if(!s)return
 c.save()
 if(s.kind==='intro'){
  const t=s.age
  vista(c,s,g)
  wash(c,310,230,'#06101a00','#06101aeb','#06101a')
  const line=opening[min(opening.length-1,floor(t/beat))]
  const alpha=min(1,(t%beat)*4,(beat-t%beat)*4)
  c.globalAlpha=max(0,alpha)
  paragraph(c,line,381,388,23)
  c.globalAlpha=1
  print(c,'Tap or jump to skip',495,18,sea)
 }else if(s.kind==='note'||s.kind==='talk')display(c,s,g)
 else if(s.kind==='dive'){
  shaft(c,s,g)
  wash(c,0,126,'#04131bef','#02132b00')
  wash(c,411,129,'#04131b00','#04131bef')
  print(c,'Amber Wells   ·   '+s.gate+' / 3',57,24,ivory,480,380,true)
  print(c,'Swim through the lit rings',463,22)
  print(c,'Steer to swim    ·    Jump to dash',498,18,sea)
 }else if(s.kind==='route'){
  shaft(c,s,g)
  rect(c,0,0,960,540,'#07101be5')
  glow(c,480,150,170,'#2e788451')
  wheel(c,480,98,49,s.age*.3,'#457579',sea)
  print(c,'Beacon circuits',186,27,gold,480,394,true)
  paragraph(c,s.count===3?'You can light the way home for Fern and keep the lantern seeds alive.':'Guide Fern home or save the seeds. Two linked keepers or three records would let you do both.',231)
  choice(c,s,outcomes.slice(0,s.count).map(a=>a[0]),353)
 }else if(s.kind==='arrival'){
  vista(c,s,g,true)
  wash(c,313,227,'#050b1a00','#050b1af1','#050b1a')
  paragraph(c,outcomes[s.index][1],366,400,22)
  if(s.age>.45)print(c,'Tap or jump to finish',498,19,sea)
 }
 c.restore()
}
