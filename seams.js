// Each pair follows an existing cardinal link in the regional map.
// Keep every exit slot intact for saved games, story routing and discovery.
// Rows are indexed by region. Crossings do not alter tunnels or hidden gates.

// [west room, east room, level of west walk, level of east walk]
const walks = [
 /* WB */ [[0,1,193,214],[6,4,114,142],[5,13,180,168],[13,8,135,110]],
 /* FM */ [[0,13,450,348],[2,10,290,385],[4,3,244,233],[8,12,109,158]],
 /* CV */ [[8,1,172,255],[6,5,155,244]],
 /* KM */ [[1,3,302,244],[9,12,186,116],[17,16,468,492],[19,20,154,238]],
 /* SW */ [[0,4,185,165],[6,2,252,202],[11,3,204,315],[8,11,155,241]],
 /* TB */ [[6,0,306,336],[1,5,288,262],[5,6,489,370],[13,12,132,230]],
 /* SY */ [[0,4,222,262],[1,10,282,159],[4,5,214,158],[9,6,221,252],[10,11,167,166],[16,17,313,371],[17,18,371,272],[18,21,231,309],[19,20,303,223],[21,22,480,467]],
 /* BA */ [[2,1,466,456],[10,5,358,371],[17,18,483,470],[18,19,470,465],[19,20,300,273],[20,21,476,470]],
 /* CS */ [[32,0,487,477],[0,5,477,470],[17,16,468,368],[25,24,246,193],[26,25,245,241],[28,26,470,492],[29,28,489,470],[36,37,471,487],[37,38,119,114]],
 /* HE */ [[2,8,260,285],[4,5,165,128],[5,6,128,208],[16,17,467,480],[18,19,301,304],[22,21,465,471],[25,24,351,303],[26,25,468,351],[29,30,137,135],[32,33,135,107],[37,34,468,466],[36,35,159,135],[38,37,106,114],[41,42,315,300],[42,43,465,492],[43,44,154,119],[46,45,135,137]],
 /* SF */ [[5,0,298,311],[3,1,320,426],[1,5,426,475],[13,11,159,226]],
 /* BG */ [[0,5,457,467],[4,1,390,477],[1,8,365,302],[2,13,322,226],[6,7,149,222],[8,11,460,459],[17,16,470,465],[18,17,214,224],[19,18,300,291],[20,21,309,274],[21,22,265,338],[22,24,470,488],[25,26,107,154],[28,29,287,264]]
]

// [upper room, lower room, common pole x, upper floor, lower pole foot]
const climbs = [
 /* WB */ [[1,7,873,448,286],[12,9,421,472,380]],
 /* FM */ [[4,1,457,472,145],[5,2,480,465,132]],
 /* CV */ [[13,1,692,482,347],[1,5,834,437,244],[5,2,480,411,126],[6,12,110,481,106]],
 /* KM */ [[0,9,456,349,399],[7,0,415,372,222],[4,6,477,434,96],[5,12,585,427,294],[18,16,480,471,113],[19,18,132,476,119],[21,19,832,313,154],[22,21,819,356,127]],
 /* SW */ [[13,1,214,481,228],[6,12,804,470,241]],
 /* TB */ [[1,9,528,457,175],[5,10,180,390,108]],
 /* SY */ [[10,6,402,277,108],[19,18,504,325,144]],
 /* BA */ [[4,0,731,471,282],[16,17,382,470,107]],
 /* CS */ [[9,3,280,428,137],[6,7,283,470,440],[18,16,849,471,154],[19,18,123,342,119],[21,19,120,471,105],[22,21,256,400,253],[24,22,287,400,245],[33,32,150,471,352],[34,33,354,468,234],[35,34,134,476,114],[36,35,363,471,476]],
 /* HE */ [[10,1,519,480,109],[2,10,480,468,128],[4,7,137,395,124],[9,11,150,480,126],[18,17,696,386,135],[20,19,484,476,127],[21,20,336,471,154],[27,26,542,480,242],[28,27,107,330,135],[29,28,480,467,125],[37,33,561,468,107],[35,34,809,480,329],[36,37,125,476,114],[41,40,115,467,135],[46,43,433,480,135],[45,44,561,467,323]],
 /* SF */ [[1,9,428,426,177],[5,2,531,475,179],[8,11,606,478,103]],
 /* BG */ [[0,6,437,457,188],[5,7,763,467,185],[19,20,847,465,135],[24,25,514,377,280],[26,27,832,476,106],[27,28,498,377,166],[29,30,252,483,106]]
]

const grate=(x,y,w)=>({x,y,w,h:6,solid:false})

function openSide(room,e,left,y){
 // Trim just the outside wall where it crosses the path. Use the existing
 // ledge as the landing, bridging its last few pixels out to the screen edge.
 const distance=p=>left?p.x:960-p.x-p.w
 let gap=Infinity
 room.platforms=room.platforms.flatMap(p=>{
  if(p.y===y)gap=Math.min(gap,distance(p))
  if(!p.solid||distance(p)+p.w>86||p.y>=y||p.y+p.h<=y-72)return p
  const pieces=[]
  if(p.y<y-72)pieces.push({...p,h:y-72-p.y})
  if(p.y+p.h>y)pieces.push({...p,y,h:p.y+p.h-y})
  return pieces
 })
 if(gap>0)room.platforms.push(grate(left?0:960-gap,y,gap))
 Object.assign(e,{edge:true,dir:left?'left':'right',x:left?14:946,y})
}

function openShaft(room,e,down,x,level){
 // A one-way grate carries walkers over a narrow cut in the floor. Down
 // catches the pole through the grate, just as on a suspended catwalk.
 const half=21
 let pole
 room.platforms=room.platforms.flatMap(p=>{
  if(!p.solid||p.x>=x+half||p.x+p.w<=x-half||(down?p.y<level:p.y!==0))return p
  const pieces=[]
  if(p.x<x-half)pieces.push({...p,w:x-half-p.x})
  if(down)pieces.push(grate(x-half,p.y,2*half))
  if(p.x+p.w>x+half)pieces.push({...p,x:x+half,w:p.x+p.w-x-half})
  return pieces
 })
 if(down){
  pole={x,top:level-42,bottom:540}
  room.poles.push(pole)
 }else{
  pole=room.poles.find(p=>p.x===x)
  if(pole)pole.top=0
  else {pole={x,top:0,bottom:level};room.poles.push(pole)}
 }
 const y=down?512:46
 if(down)room.platforms.push(grate(x-half,y,2*half))
 Object.assign(e,{edge:true,dir:down?'down':'up',x,y,pole})
}

export function connectEdges(room){
 const {region,index,exits}=room
 const exit=other=>exits.find(e=>e.to===region&&e.room===other)
 for(const [west,east,yWest,yEast] of walks[region]){
  if(index===west)openSide(room,exit(east),false,yWest)
  if(index===east)openSide(room,exit(west),true,yEast)
 }
 for(const [upper,lower,x,floor,foot] of climbs[region]){
  if(index===upper)openShaft(room,exit(lower),true,x,floor)
  if(index===lower)openShaft(room,exit(upper),false,x,foot)
 }
 return room
}
