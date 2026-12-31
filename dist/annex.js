// Room coordinates stay anchored to the original floor. The additional spans
// and shafts use the same collision geometry and the same exit slots as the
// rest of a room. Their dimensions are authored in world pixels.
const wings=[
 // The order of entries is local room number, span, floor plan.
 // Willow Basin: exposed relay walks, an old aqueduct and a service passage.
 [[4,352,'relay'],[5,480,'truss'],[6,304,'duct'],[8,416,'dock'],[10,352,'lift'],[12,272,'duct'],[13,528,'relay']],
 // Flywheel Mills
 [[0,336,'lift'],[2,368,'duct'],[4,576,'lift'],[5,464,'truss'],[7,288,'duct'],[8,384,'truss'],[9,512,'duct'],[13,368,'relay']],
 // Cinder Viaduct
 [[3,320,'lift'],[4,432,'relay'],[6,336,'truss'],[7,400,'lift'],[8,592,'truss'],[11,288,'duct']],
 // Kite Moorings and the Radio Crown
 [[1,432,'relay'],[3,560,'truss'],[4,368,'relay'],[7,624,'relay'],[9,304,'truss'],[10,352,'lift'],[11,288,'relay'],[17,400,'lift'],[19,464,'relay'],[20,336,'truss']],
 // Sluiceworks
 [[0,480,'dock'],[4,304,'dock'],[6,448,'duct'],[7,368,'dock'],[8,416,'dock'],[9,320,'duct'],[11,544,'dock'],[13,288,'truss']],
 // Tin Bogs
 [[1,304,'duct'],[2,512,'dock'],[4,400,'lift'],[5,384,'duct'],[6,320,'truss'],[7,416,'dock'],[8,528,'lift'],[11,304,'dock'],[13,480,'truss']],
 // Saltwind Bay and Tidal Laboratory
 [[0,560,'dock'],[1,384,'dock'],[4,512,'dock'],[5,352,'dock'],[6,464,'dock'],[9,400,'dock'],[10,624,'dock'],[13,368,'dock'],[16,448,'dock'],[17,288,'duct'],[18,336,'dock'],[19,480,'dock'],[20,352,'dock'],[21,320,'lift']],
 // Bell Abbey and Sunken Cloister
 [[2,304,'lift'],[4,432,'truss'],[5,384,'duct'],[7,368,'dock'],[9,416,'duct'],[10,528,'truss'],[12,272,'duct'],[15,336,'lift'],[17,320,'duct'],[18,592,'truss'],[19,448,'duct'],[20,384,'lift'],[22,480,'duct']],
 // Cloud Scaffold and its service galleries
 [[0,320,'lift'],[2,528,'truss'],[9,432,'truss'],[10,368,'lift'],[12,320,'lift'],[17,288,'duct'],[25,368,'lift'],[26,432,'truss'],[28,480,'relay'],[29,608,'truss'],[30,352,'relay'],[32,384,'lift'],[36,320,'duct'],[37,464,'relay']],
 // Helix Engine and its interior chambers
 [[2,432,'lift'],[4,368,'truss'],[5,352,'relay'],[16,480,'lift'],[18,320,'duct'],[22,400,'relay'],[24,320,'truss'],[25,352,'lift'],[26,384,'relay'],[29,528,'truss'],[31,288,'relay'],[32,368,'lift'],[36,416,'truss'],[37,304,'lift'],[38,368,'relay'],[41,432,'lift'],[42,336,'duct'],[43,512,'relay'],[46,576,'truss']],
 // Saffron Flats
 [[1,352,'lift'],[3,624,'relay'],[4,400,'lift'],[5,480,'truss'],[7,352,'dock'],[8,320,'duct'],[10,512,'dock'],[12,464,'relay'],[13,592,'truss']],
 // Basalt Galleries, Charcoal Beds and Amber Wells
 [[0,592,'truss'],[1,432,'duct'],[2,368,'dock'],[4,352,'lift'],[5,448,'truss'],[6,304,'duct'],[7,416,'dock'],[8,384,'lift'],[9,448,'dock'],[12,352,'duct'],[13,624,'truss'],[17,288,'duct'],[18,432,'dock'],[19,400,'lift'],[20,336,'duct'],[21,384,'dock'],[22,512,'duct'],[25,352,'relay'],[28,432,'dock']]
].map(list=>new Map(list.map(([i,w,k])=>[i,{w,k}])))

// Extra height belongs to a continuous shaft, never an automatic elevator.
// Its exit is still on the same pole as the one in the next room.
const towers=[
 {7:208,9:160},{1:240,2:176},{1:336,2:256,5:400,12:192},
 {0:288,6:224,9:176,12:304,16:240,18:368,19:208,21:320},
 {1:176,12:256},{9:176,10:288},{6:192,18:240},{0:224,17:176},
 {3:416,7:368,16:272,18:304,19:224,21:416,22:208,32:240,33:320,34:352,35:400},
 {1:160,7:192,10:240,11:256,17:224,19:320,20:272,26:240,27:304,28:384,33:256,34:320,37:192,40:288,43:208,44:400},
 {2:176,9:240,11:304},{6:160,7:208,20:176,25:208,27:336,28:192,30:416}
]
const plate=(r,x,y,w,h=9,solid=false)=>r.platforms.push({x,y,w,h,solid})
const pole=(r,x,top,bottom)=>r.poles.push({x,top,bottom})

// Redistribute existing food. Preserve its index for saved pickups and never
// add food to an empty room.
function cache(r,x,y){
 const b=r.berries.at(-1)
 if(!b)return
 delete b.stem
 b.x=x;b.y=y
}

function shaft(r,e,rise){
 r.top=-rise
 r.height=540+rise
 const x=e.x,d=x<480?1:-1
 e.y=r.top+46
 e.pole.top=r.top
 plate(r,x-21,e.y,42,6)
 // A cantilever opposite the main mast catches a missed leap. Tall towers
 // continue up a second, shorter mast to an offset maintenance bay.
 const side=(u,y,w,h,solid)=>plate(r,d>0?x+u:x-u-w,y,w,h,solid)
 const first=-68-(r.id%4)*8
 // In an enclosed shaft the upper vault narrows to a service well.
 // Other masts rise in open air, with offset braces on the lee side.
 const interior=[1,4,7,9,11].includes(r.region)
 const back=Math.min(d>0?x:960-x,390)
 if(interior){
  const lip=92+r.index%4*14
  side(326,r.top,Math.max(38,(d>0?960-x:x)-326),rise-52,true)
  if(back>lip+24)side(-back,r.top,back-lip,Math.floor(rise*.57),true)
  if(back>138)side(-Math.min(back-4,194),first+22,91,12)
 }else if(back>135){
  const shelf=r.top+86+(r.index%3)*12
  side(-132,shelf,84,15)
  if(back>246&&rise>236){
   side(-239,first-12,77,24,true)
   pole(r,x-d*193,shelf-26,first-12)
  }
 }
 side(34,first,138+12*(r.index%4),24,true)
 if(rise>=240){
  const perch=r.top+81,offset=116+(r.id%3)*20
  pole(r,x+d*offset,perch,first)
  side(offset-33,perch,134,9)
  side(offset+128,first-40,interior?184-offset:98,16,true)
  if(rise>=320){
   side(38,r.top+142,52,8)
   side(offset+74,perch-42,76,16,true)
  }
  if(r.berries.length>1||r.index%3===0)cache(r,x+d*(offset+51),perch)
 }else if(r.berries.length>1)cache(r,x+d*118,first)
}

function span(r,e,{w,k}){
 const y=e.y,W=r.width=960+w,m=960+w/2
 const floor=y>398?y:474,west=1004,east=W-56
 // Optional new stretches leading to a tunnel start precisely on its old
 // doorstep. Some drawings stop their approach a few pixels from the rim.
 if(!e.edge){
  const lip=Math.max(...r.platforms.filter(p=>p.y===y).map(p=>p.x+p.w))
  if(lip<960)plate(r,lip,y,960-lip)
 }
 e.x=e.edge?W-14:W-44
 if(k==='dock'){
  // The water remains continuous between the piers. Their ladders extend
  // below the waterline, so either bank can be regained after a dive.
  const end=Math.min(510,r.water+72)
  const deck=80+(r.id%3)*12
  plate(r,960,y,deck);plate(r,W-deck,y,deck)
  pole(r,west,Math.max(48,y-42),end)
  pole(r,east,Math.max(48,y-68),end)
  const count=Math.ceil((w-deck*2)/140)
  for(let n=0;n<count;n++){
   const x=Math.round(960+deck+(w-deck*2)*(n+.5)/count)
   const lip=Math.min(r.water-12,y+((n+r.index)%2?44:-24))
   plate(r,x-32,lip,64,18,true)
   if(lip>90)plate(r,x-11,lip+18,22,Math.max(30,Math.min(105,r.water-lip+45)),true)
  }
  if(r.berries.length>1)cache(r,W-deck+12,y)
  return
 }
 // A crawl under counterweights, or climb up and run across their roofs.
 if(k==='duct'){
  plate(r,960,y,w,540-y,true)
  const n=w>=400?2:1
  for(let i=0;i<n;i++){
   const x=960+Math.round((w-176)*i/n)+88
   const h=44+(r.id+i)%3*10
   plate(r,x,y-24-h,Math.round((w-176)/n)-(i<n-1?50:0),h,true)
   if(!i&&y>=190&&r.berries.length>1)cache(r,x+33,y-24-h)
  }
  return
 }
 // Side ladders give a return path from the lower gallery even after a miss.
 plate(r,960,floor,w,540-floor,true)
 const roof=Math.max(62,y-96)
 pole(r,west,roof,floor);pole(r,east,Math.max(60,y-46),floor)
 if(y!==floor){plate(r,960,y,92);plate(r,W-96,y,96)}
 if(k==='relay'){
  const count=Math.ceil((w-172)/116)
  for(let i=0;i<count;i++){
   const x=Math.round(1046+(w-172)*(i+.5)/count)
   const top=Math.max(65,y-32-((i+r.id)%3)*40)
   pole(r,x,top,floor)
   plate(r,x-24,top,48)
   if(i===0&&top>=145&&r.berries.length)cache(r,x,top)
  }
 }else if(k==='lift'){
  const step=Math.max(68,y-72),upper=Math.max(56,step-86)
  plate(r,m-54,step,108,32,true)
  pole(r,m,upper,step)
  if(upper<step-32)plate(r,m-48,upper,96)
  if(floor-step>162)plate(r,m-74,step+98,148,10)
  if(step>=138&&r.berries.length)cache(r,m+35,step)
 }else{
  // Broken trusses leave a walkable gallery below the exposed crossing.
  const gap=w>400?78:46,dy=Math.min(floor-64,y+((r.id%2)*2-1)*44)
  plate(r,1052+gap,dy,w-188-gap*2,24,true)
  if(floor-dy>180)plate(r,m-72,dy+115,144)
  if(dy>=136&&r.berries.length>1)cache(r,m,dy)
 }
}

export function expandRoom(r){
 r.width=960;r.height=540;r.top=0
 const wing=wings[r.region].get(r.index),rise=towers[r.region][r.index]
 const right=r.exits.find(e=>e.edge&&e.dir==='right')??r.exits.find(e=>e.dir==='right'&&e.x>=790)
 const up=r.exits.find(e=>e.edge&&e.dir==='up')
 if(wing&&right)span(r,right,wing)
 if(rise&&up)shaft(r,up,rise)
 return r
}
