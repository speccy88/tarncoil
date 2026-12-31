import {cabin as shelter} from './cabin.js'
import {terrain,landmarks,regionDiagram,sky,landmark} from './map-art.js'
import {t} from './locale.js'
import {enter as setClimate} from './climate.js'
import { regions, roomCount, roomCoord, roomId, makeRoom } from './world.js'
import { subregion } from './subregions.js'
import { statue, locked } from './abilities.js'
import { zone } from './zones.js'
import {shopAt} from './shop.js'

export const atlasTotal=regions.reduce((n,_,i)=>n+roomCount(i),0)

// Pack full extents, including rooms extending left and above their parent.
// The same integer cells are used by the route grid and by both room maps.
// Positions stay fixed as rooms are discovered, even across a new gate.
function placeRegions(){
  const boxes=regions.map((_,region)=>{
    const cells=Array.from({length:roomCount(region)},(_,index)=>roomCoord(region,index))
    const xs=cells.map(p=>p[0]),ys=cells.map(p=>p[1])
    const l=Math.min(...xs),t=Math.min(...ys)
    return {l,t,w:Math.max(...xs)-l+1,h:Math.max(...ys)-t+1}
  })
  const origins=[]
  let left=0
  function stack(top,column,gap=2){
    const width=Math.max(...column.map(i=>boxes[i].w))
    for(const i of column){
      const {l,t,w,h}=boxes[i]
      origins[i]=[left+Math.floor((width-w)/2)-l,top-t]
      top+=h+gap
    }
    left+=width+2
  }
  // From the sea in the west to the grain elevators in the east.
  // Keep room-level navigation in the same orientation as the chart.
  stack(1,[9,18,17,6])
  stack(0,[8,7,5])
  stack(1,[15,2,1,4,11])
  stack(0,[16,3,0,12,13,19])
  stack(7,[10,14])
  return origins
}
const origins=placeRegions()
const steps = [[1,0],[0,1],[-1,0],[0,-1]]
const pair = (a,b) => a<b?a+':'+b:b+':'+a
const clamp = (v,min,max)=>Math.max(min,Math.min(max,v))

// A half-cell routing grid keeps a clear channel between adjacent rooms.
// Prefer short paths with few bends. Occupied tracks are costlier than
// free ones so independent loops stay legible on the fully explored map.
function tracks(nodes, edges) {
  const stride = 2*Math.max(...nodes.map(n=>n.col))+5
  const height = 2*Math.max(...nodes.map(n=>n.row))+5
  const cells = new Int16Array(stride*height)
  const cell = n => (n.row*2+2)*stride+n.col*2+2
  for(const n of nodes) cells[cell(n)] = -1
  // A long regional transfer should skirt an unrelated region instead
  // of running through its local routes. Reserve only discovered bounds.
  const zones=new Uint8Array(cells.length)
  const spans=new Map()
  for(const n of nodes){
    const i=n.r.region+1
    if(!spans.has(i))spans.set(i,{left:n.col,right:n.col,top:n.row,bottom:n.row})
    const s=spans.get(i)
    s.left=Math.min(s.left,n.col);s.right=Math.max(s.right,n.col)
    s.top=Math.min(s.top,n.row);s.bottom=Math.max(s.bottom,n.row)
  }
  if(spans.size>1)for(const [i,s] of spans){
    for(let row=s.top;row<=s.bottom;row+=.5){
      zones.fill(i,cell({col:s.left,row})-1,cell({col:s.right,row})+2)
    }
  }
  const cost = new Int32Array(cells.length)
  const prev = new Int32Array(cells.length)
  const distance = ({a,b})=>Math.abs(a.col-b.col)+Math.abs(a.row-b.row)
  return edges.sort((a,b)=>distance(a)-distance(b)).map(edge=>{
    const start = cell(edge.a), end = cell(edge.b)
    const origin=edge.a.r.region+1,target=edge.b.r.region+1
    cost.fill(1e9);cost[start]=0
    const dx = end%stride, dy = Math.floor(end/stride)
    const open = [{at:start, score:0}]
    while(open.length){
      const {at}=open.pop()
      if(at===end)break
      for(const [sx,sy] of steps){
        const to=at+sx+sy*stride
        if(to<0||to>=cells.length||Math.abs(to%stride-at%stride)>1||(cells[to]<0&&to!==end))continue
        const detour=zones[to]&&zones[to]!==origin&&zones[to]!==target?24:0
        const c=cost[at]+10+detour+Math.max(0,cells[to])*5+(at===start||at-prev[at]===to-at?0:5)
        if(c>=cost[to])continue
        prev[to]=at;cost[to]=c
        const score=c+10*(Math.abs(to%stride-dx)+Math.abs(Math.floor(to/stride)-dy))
        let k=open.length
        while(k>0&&open[k-1].score<score)k--
        open.splice(k,0,{at:to,score})
      }
    }
    const path=[]
    for(let k=end;;k=prev[k]){
      path.push([(k%stride-2)/2,(Math.floor(k/stride)-2)/2])
      if(k===start)break
      if(k!==end)cells[k]++
    }
    return {...edge,path:path.reverse()}
  })
}

function diagram(nodes,edges,overview=false) {
  const dx=overview?230:176,dy=overview?167:128
  const w=overview?178:124,h=overview?124:70
  const lines=tracks(nodes,edges)
  for(const n of nodes){n.x=n.col*dx;n.y=n.row*dy}
  for(const e of lines)e.path=e.path.map(([x,y])=>[x*dx,y*dy])
  const xs=nodes.map(n=>n.x), ys=nodes.map(n=>n.y)
  const left=Math.min(...xs)-w/2, right=Math.max(...xs)+w/2
  const top=Math.min(...ys)-h/2, bottom=Math.max(...ys)+h/2
  return {nodes,lines,w,h,left,right,top,bottom,overview}
}

// Only entered rooms are instantiated. The prism reveals hidden entrances
// on a floor plan without uncovering the rooms at the other end.
export function buildAtlas(state) {
  const here=roomId(state.region,state.room)
  const known=new Set([...state.visited,here])
  const saved=new Set(state.camps)
  const prism=state.abilities?.includes('light')
  const rooms=new Map(),places=new Map(),areas=new Map(),zones=new Map()
  for(const [i,region] of regions.entries()){
    for(let j=0;j<roomCount(i);j++){
      const id=roomId(i,j)
      if(!known.has(id))continue
      const r=makeRoom(i,j)
      if(state.climate?.age>=3)setClimate({current:r,state})
      const [u,v]=roomCoord(i,j)
      if(!places.has(i))places.set(i,{id:i,code:region.code,name:region.name,
        color:region.color,rooms:[],statues:[],shop:false,here:i===state.region,saved:0})
      const area=subregion(i,j),site=statue(r),habitat=zone(r)
      // Only a copied rubbing can reveal this one seam. The unexplored
      // room beyond it remains absent from the map until entered.
      const gates=r.exits.filter(e=>prism||!(r.hidden||e.hidden)||known.has(e.dest)||
        state.guide&&id===here&&!state.den&&e.slot===state.gold).map(e=>{
        const lock=state.god?null:locked(state,r,e)
        const gold=!lock&&id===here&&!state.den&&state.gold!==undefined&&e.slot===state.gold
        return {...e,lock,gold}
      })
      const point={r,id,area,zone:habitat,name:r.name,color:habitat?.color||area?.color||region.color,here:id===here,saved:saved.has(id),
        col:origins[i][0]+u,row:origins[i][1]+v,u,v,gates,shop:shopAt(r),
        statue:site&&!state.abilities?.includes(site.id)?site:null}
      rooms.set(id,point)
      const hub=places.get(i)
      hub.rooms.push(point)
      if(point.statue)hub.statues.push(point.statue)
      if(habitat){
        if(!zones.has(habitat.id))zones.set(habitat.id,{...habitat,region:i,rooms:[]})
        zones.get(habitat.id).rooms.push(point)
      }
      if(area){
        if(!areas.has(area.id))areas.set(area.id,{...area,rooms:[]})
        areas.get(area.id).rooms.push(point)
      }
      if(point.saved)hub.saved++
      if(point.shop)hub.shop=true
    }
  }
  const links=new Map(), roads=new Map()
  for(const a of rooms.values()){
    for(const gate of a.gates){
      const b=rooms.get(roomId(gate.to,gate.room))
      if(!b)continue
      const id=pair(a.id,b.id)
      const prior=links.get(id)
      const lock=gate.lock||prior?.lock
      links.set(id,{id,a,b,edge:!!gate.edge,lock,gold:!lock&&(gate.gold||prior?.gold)})
    }
  }
  // A region pair may have several connections. A single usable route
  // keeps the regional connection open. A hint cannot reveal its far end.
  for(const link of links.values()){
    const {a,b,lock,gold}=link
    if(gold)(a.here?b:a).next=true
    if(a.r.region===b.r.region)continue
    const key=pair(a.r.region,b.r.region),prior=roads.get(key)
    roads.set(key,{id:key,a:places.get(a.r.region),b:places.get(b.r.region),
      lock:prior&&!prior.lock?null:lock,gold:gold||prior?.gold})
  }
  const world=diagram([...rooms.values()],[...links.values()])
  for(const p of places.values())p.model=diagram(p.rooms,world.lines.filter(e=>e.a.r.region===p.id&&e.b.r.region===p.id))
  // Keep undiscovered coordinates for the fog renderer only. They have
  // neither a visible label nor an input target.
  const sites=regions.map(({code},id)=>places.get(id)??{id,code,unknown:true,rooms:[]})
  const overview=regionDiagram(sites,[...roads.values()])
  const local=i=>places.get(i).model
  return {here,rooms,places,areas,zones,world,overview,local}
}

// Highlight the shortest known route. The map never assumes a passage
// through an undiscovered location even when that would be a shorter trip.
export function route(diagram,pick) {
  const start=diagram.nodes.find(n=>n.here)
  const result=new Set()
  if(!start||pick===start)return result
  const prev=new Map([[start,null]])
  const queue=[start]
  for(const at of queue){
    for(const e of diagram.lines){
      if(e.lock)continue
      const to=e.a===at?e.b:e.b===at?e.a:null
      if(!to||prev.has(to))continue
      prev.set(to,{prev:at,id:e.id})
      if(to===pick){
        for(let p=to;p!==start;p=prev.get(p).prev)result.add(prev.get(p).id)
        return result
      }
      queue.push(to)
    }
  }
  return result
}

const pandaHead='M-10 -2 Q-12 -5 -11 -9 Q-10 -12 -4 -7 Q0 -8.4 4 -7 Q10 -12 11 -9 Q12 -5 10 -2 L11.5 3 Q10.6 9 0 10 Q-10.6 9 -11.5 3Z'
const pandaFur=[
  ['#fff0ca',pandaHead],
  ['#4c2422','M-9 -2 Q-11 -11 -5 -5Z M9 -2 Q11 -11 5 -5Z'],
  ['#c8481f','M-10 1 Q-8 -7 0 -7 Q8 -7 10 1 L8 5 L5 8 Q0 11 -5 8 L-8 5Z'],
  ['#fa7937','M-8 -1 Q-4 -9 3 -6 Q7 -5 8 -1 Q3 -3 0 4 Q-3 -3 -8 -1Z'],
  ['#fff4d6','M-6 -2 Q-5 -5 -2.6 -3.6 Q-1 -2 -3 -1.6 Q-5 -1 -6 -2Z M6 -2 Q5 -5 2.6 -3.6 Q1 -2 3 -1.6 Q5 -1 6 -2Z M-10 0 Q-6 0 -4 7 Q-11 6 -10 0Z M10 0 Q6 0 4 7 Q11 6 10 0Z'],
  ['#512421','M-6 1 L-2 4 Q0 3 2 4 L6 1 L4 8 Q0 11 -4 8Z'],
  ['#ffebc6','M-4 6 Q-3 3 0 3 Q3 3 4 6 Q3 9 0 8.6 Q-3 9 -4 6Z'],
  ['#1c1418','M-6 1 Q-6 -1 -4.2 -1 Q-2.5 -1 -2.5 1 Q-2.5 3 -4.2 3 Q-6 3 -6 1Z M6 1 Q6 -1 4.2 -1 Q2.5 -1 2.5 1 Q2.5 3 4.2 3 Q6 3 6 1Z M-2 4 Q0 3.2 2 4 Q2 6 0 6.2 Q-2 6 -2 4Z M-.4 6 H.4 L1.8 7 L0 6.8 L-1.8 7Z'],
  ['#fff','M-5 0 h1 v1 h-1Z M3.5 0 h1 v1 h-1Z']
]
// Reuse each face on the room inspector, locator and canvas atlas.
// Unknown or retired hero IDs use Embertail.
const eyes='#211624',cream='#ffeacf'
const glint=['#fff','M-5.8 0h1.5v1.5h-1.5Z M3.2 0h1.5v1.5H3.2Z']
const nose=[eyes,'M-2 4Q0 3 2 4Q2 6 0 6.5Q-2 6-2 4Z']
const mask=[eyes,'M-7 1a2.5 3 0 1 0 5 0a2.5 3 0 1 0-5 0 M2 1a2.5 3 0 1 0 5 0a2.5 3 0 1 0-5 0']
const faces=new Map([
 ['glider',[
  ['#dae0ee','M-10-2Q-15-13-8-10L-4-7Q0-9 4-7L8-10Q15-13 10-2Q13 4 4 8Q0 13-4 8Q-13 4-10-2Z'],
  ['#b87b82','M-9-3Q-13-12-5-6Z M9-3Q13-12 5-6Z'],
  ['#38415b','M-3-7Q0-8 3-7L0 4Z M-9-4Q-2-4-2 3Q-9 7-9-4 M9-4Q2-4 2 3Q9 7 9-4'],
  ['#fff7e2','M-7 5Q0 0 7 5Q0 15-7 5'],mask,glint,
  ['#ed837c','M-3 4Q0 3 3 4Q3 6 0 7Q-3 6-3 4Z']
 ]],
 ['galago',[
  [cream,'M-8 0Q-16-11-9-11Q-5-11-4-6Q0-7 4-6Q5-11 9-11Q16-11 8 0Q11 8 0 10Q-11 8-8 0Z'],
  ['#b87867','M-8-2Q-13-13-5-6Z M8-2Q13-13 5-6Z'],
  ['#825948','M-10 0Q-9-7 0-5Q9-7 10 0Q10 8 0 9Q-10 8-10 0Z'],
  ['#ffbc5a','M-9 1a4.3 4.6 0 1 0 8.6 0a4.3 4.6 0 1 0-8.6 0 M.4 1a4.3 4.6 0 1 0 8.6 0a4.3 4.6 0 1 0-8.6 0'],
  [eyes,'M-8 1a3.3 3.6 0 1 0 6.6 0a3.3 3.6 0 1 0-6.6 0 M1.4 1a3.3 3.6 0 1 0 6.6 0a3.3 3.6 0 1 0-6.6 0'],
  ['#fff','M-7-1h2v2h-2Z M2-1h2v2H2Z'],
  [cream,'M-4 6Q0 1 4 6Q0 12-4 6'],nose
 ]],
 ['stoat',[
  [cream,'M-9-2Q-15-11-9-11Q-5-12-4-7Q0-8 4-7Q5-12 9-11Q15-11 9-2Q11 6 0 10Q-11 6-9-2Z'],
  ['#6d4231','M-8-3Q-13-12-5-6Z M8-3Q13-12 5-6Z'],
  ['#cb8752','M-9-2Q0-13 9-2L9 3Q5 0 0 4Q-5 0-9 3Z'],
  mask,glint,nose
 ]],
 ['otter',[
  ['#f7cea2','M-10-1Q-15-9-7-6Q0-10 7-6Q15-9 10-1Q14 8 0 10Q-14 8-10-1Z'],
  ['#87462f','M-10-3Q0-11 10-3L11 4Q4 8 0 7Q-4 8-11 4Z'],
  [cream,'M-10 5Q-4 0 0 3Q4 0 10 5Q0 14-10 5Z'],
  [eyes,'M-7 0a1.8 2 0 1 0 3.6 0a1.8 2 0 1 0-3.6 0 M3.4 0a1.8 2 0 1 0 3.6 0a1.8 2 0 1 0-3.6 0 M-3 3Q0 1 3 3Q3 6 0 6Q-3 6-3 3'],
  ['#fff6dc','M-5 5L-12 3V2Z M-5 6L-12 7V8Z M5 5L12 3V2Z M5 6L12 7V8Z']
 ]]
])
const fur=hero=>faces.get(hero)||pandaFur
export function playerMarker(hero){
 const layers=fur(hero)
 return `<path stroke="#161721" stroke-linejoin="round" stroke-width="2.4" d="${layers[0][1]}"/>`+
  layers.map(([fill,d])=>`<path fill="${fill}" d="${d}"/>`).join('')
}
// The same striped awning appears on the regional painting, floor
// plan, and room inspector. The ochre counter stays visible at low zoom.
const awning=[
  ['#17121c','M-12 -2L-9 -11H9L12 -2V2L10 3V11H-10V3L-12 2Z'],
  ['#ffcf4d','M-8 -9H8L10 -2Q10 3 6 0Q4 3 2 0Q0 3 -2 0Q-4 3 -6 0Q-10 3 -10 -2Z M-8 2H-6V6H6V2H8V9H-8Z'],
  ['#ae531b','M-5 -9H-2V0Q-4 3 -6 0V-2Z M5 -9H2V0Q4 3 6 0V-2Z'],
  ['#ffef9b','M-8 -9H8V-7H-8Z M-8 6H8V8H-8Z'],
  ['#ffb827','M0 2L2 4L0 6L-2 4Z']
]
export const shopIcon=awning.map(([fill,d])=>`<path fill="${fill}" d="${d}"/>`).join('')
let shopPaths
function shopMarker(c,x,y,size){
  shopPaths??=awning.map(([fill,d])=>[fill,new Path2D(d)])
  c.save()
  c.translate(x,y);c.scale(size/22,size/22)
  for(const [color,shape] of shopPaths){c.fillStyle=color;c.fill(shape)}
  c.restore()
}
export const goalIcon='<path fill="#081619" stroke="#ffd69b" stroke-width="1.8" d="M0-10L8 0 0 10-8 0Z"/><circle fill="#ffd69b" r="2.5"/>'
const base='#06141c',white='#f5fbf4',mint='#a3ffe4',amber='#ffc881'
// Same twin chevrons on the atlas, cutaway and legend. Keep the normal
// three bars reserved for tunnel exits, even on a highlighted route.
export const edgeColor='#a0f6e3',edgePath='M-8-7L-2 0-8 7M1-7L7 0 1 7'
export const edgeAngle={left:180,right:0,up:-90,down:90}
let arrow
function directExit(c,x,y,size,g,lit){
  arrow??=new Path2D(edgePath)
  c.save()
  c.translate(x,y);c.rotate(edgeAngle[g.dir]*Math.PI/180)
  c.scale(size/16,size/16)
  c.lineCap='round'
  c.strokeStyle=base;c.lineWidth=6;c.stroke(arrow)
  c.strokeStyle=lit?'#ffcf69':edgeColor;c.lineWidth=3;c.stroke(arrow)
  c.restore()
}
// Use the same outlines in Canvas and SVG so phone fonts cannot swap a
// directional symbol for a colourful emoji or a missing character.
export {sealPath} from './abilities.js'
import {sealPath} from './abilities.js'
const seals=new Map()
function seal(c,x,y,size,ability){
  const glyph=ability.icon
  if(!seals.has(glyph))seals.set(glyph,new Path2D(sealPath[glyph]))
  c.save();c.translate(x,y);c.scale(size/22,size/22)
  c.beginPath();c.arc(0,0,11,0,2*Math.PI)
  c.fillStyle=base;c.fill()
  c.strokeStyle=ability.color;c.lineWidth=1.7;c.stroke()
  c.lineWidth=2;c.lineCap='round';c.stroke(seals.get(glyph))
  c.restore()
}
export const lockPath='M-5-1V-5a5 5 0 0 1 10 0V-1M-8-1H8V9H-8ZM0 3V5'
let lockShape
function padlock(c,x,y,size,ability){
  lockShape??=new Path2D(lockPath)
  c.save();c.translate(x,y);c.scale(size/20,size/20)
  c.fillStyle=base;c.fill(lockShape)
  c.strokeStyle=base;c.lineWidth=6;c.stroke(lockShape)
  c.strokeStyle=ability.color;c.lineWidth=2.65;c.stroke(lockShape)
  c.restore()
}
const facePaths=new Map()
function player(c,x,y,size,hero) {
  const layers=fur(hero)
  if(!facePaths.has(layers))facePaths.set(layers,layers.map(([fill,d])=>[fill,new Path2D(d)]))
  const shapes=facePaths.get(layers)
  c.save()
  c.translate(x,y);c.scale(size/23,size/23)
  c.lineWidth=3;c.lineJoin='round';c.strokeStyle='#161721';c.stroke(shapes[0][1])
  for(const [color,shape] of shapes){c.fillStyle=color;c.fill(shape)}
  c.restore()
}
function label(c,text,x,y,size,color,width=1000,weight=400){
  text=t(text)
  c.font=weight+' '+size+'px DMSans, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.strokeStyle=base;c.lineWidth=4;c.strokeText(text,x,y,width)
  c.fillStyle=color;c.fillText(text,x,y,width)
}
function line(c,path,x,y,z,color,width,zy=z){
  c.beginPath()
  for(const [u,v] of path)c.lineTo(x+u*z,y+v*zy)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function target(c,x,y,w,h,col){
  c.save();c.translate(x,y);c.strokeStyle=col;c.lineWidth=1.8
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=a*(w/2+4),v=b*(h/2+4),d=Math.min(12,w*.25)
    c.beginPath();c.moveTo(u-a*d,v);c.lineTo(u,v);c.lineTo(u,v-b*d);c.stroke()
  }
  c.restore()
}

// Floor plans are drawn from the collision geometry at every zoom. Omit
// fine detail below the pixel size at which the shortcuts stay readable.
function floor(c,r,x,y,s,w,h,cellW){
  c.save()
  c.beginPath();c.rect(x,y+(r.top??0)*s,w,h);c.clip()
  c.save();c.translate(x,y);c.scale(s,s)
  terrain(c,r,landmarks[regions[r.region].code][0],cellW,s*960)
  c.restore()
  if(cellW>=165)for(const pipe of r.pipes){
    const path=pipe.path.map(q=>[q.x,q.y-14])
    line(c,path,x,y,s,base,Math.max(3,7*s))
    c.setLineDash([Math.max(2,s*7),Math.max(2,s*6)])
    line(c,path,x,y,s,'#9af7fb',Math.max(1.2,s*4))
    c.setLineDash([])
    for(const q of [pipe.path[0],pipe.path.at(-1)]){
      c.save();c.translate(x+q.x*s,y+(q.y-14)*s)
      c.rotate(({left:90,right:-90,up:180,down:0})[q.dir]*Math.PI/180)
      const d=clamp(s*16,4,13)
      c.beginPath();c.moveTo(-d,-.7*d);c.lineTo(d,-.7*d);c.lineTo(0,d);c.closePath()
      c.strokeStyle=base;c.lineWidth=3;c.stroke();c.fillStyle='#8efaff';c.fill();c.restore()
    }
  }
  c.restore()
}

function hub(c,n,x,y,w,h,selected,hero) {
  if(n.unknown)return
  const font=clamp(Math.min(w*.094,h*.114),11,24)
  const title=w<70||h<48?n.code:t(n.name)
  const words=title.split(' ')
  c.font='500 '+font+'px DMSans, sans-serif'
  const multi=c.measureText(title).width>w&&words.length>1
  const mid=words.length>2?2:1
  const lines=multi?[words.slice(0,mid).join(' '),words.slice(mid).join(' ')]:[title]
  const size=Math.min(w*.94,Math.max(h*.54,h-lines.length*font*.9))
  const cy=y-lines.length*font*.47
  landmark(c,n,x,cy,size,selected)
  const s=clamp(size*.18,16,33)
  const baseline=cy+size*.46+font*.51
  if(n.here)player(c,x-size*.35,cy-size*.34,s,hero)
  if(n.saved)shelter(c,x+size*.37,cy-size*.3,s*.9,true)
  if(n.shop)shopMarker(c,x-size*.36,cy+size*.22,s)
  n.statues.forEach((a,i)=>seal(c,x+size*.37-i*s,cy+size*.24,s*.94,a))
  lines.forEach((part,i)=>label(c,part,x,baseline+i*font*1.04,font,selected||n.here?mint:white,w*1.05,selected?600:500))
}
function room(c,n,x,y,cellW,cellH,state,selected,slot){
  // Scale uniformly within the touch target. The world origin lies below
  // the top edge of a tall room, including on the shortcut overlay.
  const {r,color}=n
  const {width=960,height=540,top=0}=r
  const s=Math.min(cellW/width,cellH/height),w=width*s,h=height*s
  const left=x-w/2,origin=y-h/2-top*s
  floor(c,r,left,origin,s,w,h,cellW)
  c.lineWidth=n.next?1.7:1;c.strokeStyle=n.next?'#ffcf69':color+(n.here?'ac':'4c')
  c.strokeRect(x-w/2,y-h/2,w,h)
  if(selected)target(c,x,y,w,h,n.here?white:color)
  if(cellW>=49)for(const g of n.gates){
    const a=left+g.x*s,b=origin+(g.y-14)*s
    if(g.lock){
      padlock(c,a,b,clamp(cellW*.09,11,24),g.lock)
      continue
    }
    if(g.edge){
      directExit(c,a,b,clamp(cellW*.063,8,24),g,g.gold)
      continue
    }
    if(cellW<72)continue
    const d=clamp(s*6,1,5)
    c.fillStyle=base;c.fillRect(a-d*4,b-d*3.5,d*8,d*7)
    c.fillStyle=g.gold?amber:white
    for(let i=-1;i<=1;i++)c.fillRect(a+(i*2.1-.59)*d,b-2.5*d,1.18*d,d*5)
  }
  let cabin,stall
  if(r.shelter){
    const a=cellW>86?left+r.shelter.x*s:x+w*.38
    const b=cellW>86?origin+(r.shelter.y-14)*s:y-h*.32
    cabin={x:a,y:b,size:clamp(w*.14,w<30?9:13,31)}
    shelter(c,a,b,cabin.size,n.saved)
  }
  if(n.shop){
    const size=clamp(w*.14,w<30?9:13,31)
    // One shop shares each of these rooms with a cabin. At low zoom use
    // opposite corners and reserve the center for the player.
    const small=cellW<=86
    let a=small?x-w*.38:left+n.shop.x*s
    let b=small?y-h*.32:origin+(n.shop.y-35)*s
    if(cabin&&Math.hypot(a-cabin.x,b-cabin.y)<size){
      b=cabin.y-size>=y-h/2?cabin.y-size:cabin.y+size
    }
    stall={x:a,y:b,size}
    shopMarker(c,a,b,size)
  }
  if(r.relic&&!(r.region===9?state.timingBeacon:state.won)){
    const a=cellW>86?left+r.relic.x*s:x,b=cellW>86?origin+(r.relic.y-14)*s:y
    c.save();c.translate(a,b);c.rotate(Math.PI/4)
    const d=clamp(w*.07,5,14)
    c.fillStyle=amber;c.fillRect(-d/2,-d/2,d,d);c.restore()
  }
  if(n.statue){
    const a=cellW>110?left+n.statue.x*s:x-w*.38
    const b=cellW>110?origin+(n.statue.y-25)*s:y-h*.32
    seal(c,a,b,clamp(cellW*.13,11,32),n.statue)
  }
  if(n.here){
    const p=state.den?r.shelter:state.position
    const here=p&&cellW>88?left+p.x*s:x
    const foot=p&&cellW>88?origin+(p.y-31)*s:y
    const d=clamp(w*.16,16,33)
    let faceY=Math.max(y-h/2,foot-(cellW>88?d*.52:0))
    if(cabin||stall){
      const signs=[cabin,stall].filter(Boolean)
      const clear=v=>signs.every(a=>Math.hypot(here-a.x,v-a.y)>=(d+a.size)*.5)
      if(!clear(faceY)){
        const slots=signs.flatMap(a=>[a.y-(d+a.size)*.5,a.y+(d+a.size)*.5]).filter(clear)
        faceY=slots.find(v=>v>=y-h/2&&v<=y+h/2)??slots.at(-1)??faceY
      }
    }
    player(c,here,faceY,d,state.hero)
  }
  if(slot>=68||selected&&slot>=32){
    const size=clamp(cellW*.115,cellW<72?10.5:12,22)
    const title=slot>=68?n.name:regions[r.region].code+' '+(r.index+1)
    label(c,title,x,y+h*.5+size*.68+(cellW<55?2:5),size,selected||n.here?white:color,Math.max(slot*1.23,46))
  }else if(slot>=32)label(c,String(r.index+1),x,y+h*.5+9,11,color)
}

// Region and subregion titles share the vacant strips above and below
// room rows. Never paint over a floor plan or over a nearby caption.
function captions(c,atlas,d,x,y,zx,zy,z,all,pick,width,height){
  const boxes=[]
  const slot=d.w*zx,w=d.w*z,h=d.h*z
  const pad=slot>=68?clamp(w*.115,12,22)*1.2+6:slot>=32?16:0
  for(const n of d.nodes){
    const u=x+n.x*zx,v=y+n.y*zy
    boxes.push([u-Math.max(w,slot)*.56,v-h/2-2,u+Math.max(w,slot)*.56,v+h/2+pad])
  }
  function mark(group,primary){
    const rooms=group.rooms
    const xs=rooms.map(n=>x+n.x*zx),ys=rooms.map(n=>y+n.y*zy)
    const left=Math.min(...xs)-w/2,right=Math.max(...xs)+w/2
    const top=Math.min(...ys)-h/2,bottom=Math.max(...ys)+h/2+pad
    if(right<0||left>width||top>height||bottom<0)return
    const size=primary?clamp(22*z,12,22):clamp(17*z,11,17)
    const name=t(primary&&z<.13&&!group.here?group.code:group.name)
    c.font='600 '+size+'px DMSans, sans-serif'
    const length=Math.min(c.measureText(name).width+6,Math.max(78,right-left+slot*.65),width)
    const u=clamp((left+right)/2,length/2,width-length/2)
    for(const v of [top-size*.72-4,bottom+size*.72+3]){
      if(v<size/2||v+size/2>height)continue
      if(boxes.some(([a,b,m,n])=>u+length/2>a&&u-length/2<m&&v+size*.55>b&&v-size*.55<n))continue
      label(c,name,u,v,size,group.id===pick.area?.id?white:group.color,length,600)
      boxes.push([u-length/2-5,v-size*.6,u+length/2+5,v+size*.6])
      break
    }
  }
  if(all)for(const place of atlas.places.values())mark(place,true)
  if(slot>=21)for(const area of atlas.areas.values())if(all||area.region===pick.r.region)mark(area,false)
  if(w>=100)for(const zone of atlas.zones.values())if(all||zone.region===pick.r.region)mark(zone,false)
}

export function paint(canvas,atlas,state,view){
  const {diagram:d,cx,cy,z,pick,path,hover,all,sx=1,sy=1}=view
  const width=canvas.clientWidth,height=canvas.clientHeight
  const ratio=Math.min(2,devicePixelRatio||1)
  const w=Math.round(width*ratio),h=Math.round(height*ratio)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const c=canvas.getContext('2d')
  c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,width,height)
  const zx=z*sx,zy=z*sy,x=width/2-cx*zx,y=height/2-cy*zy
  c.lineJoin='round'
  const lines=d.lines
  const highlighted=hover?route(d,hover):path
  if(d.overview)sky(c,d,x,y,zx,zy,pick,highlighted)
  else for(const e of lines){
    if(e.a.area&&e.a.area.id===e.b.area?.id){
      line(c,e.path,x,y,zx,e.a.color+'2b',clamp(27*z,4,28),zy)
    }
    if(e.lock)c.setLineDash([3,5])
    line(c,e.path,x,y,zx,e.lock?.color||(e.edge?edgeColor+'bf':e.a.color+'96'),clamp(2*z,1,3),zy)
    if(e.lock)c.setLineDash([])
  }
  if(!d.overview)for(const e of lines)if(!e.lock&&(e.gold||highlighted.has(e.id)||e.a===pick||e.b===pick)){
    line(c,e.path,x,y,zx,highlighted.has(e.id)?white:e.gold?'#ffcf69':e.edge?edgeColor:pick.color,clamp(2.3*z,1.65,3.5),zy)
  }
  for(const n of d.nodes){
    const u=x+n.x*zx,v=y+n.y*zy,nw=d.w*z,nh=d.h*z
    if(u+nw<0||u-nw>width||v+nh<0||v-nh>height)continue
    if(d.overview)hub(c,n,u,v,nw*sx,nh*sy,n===pick||n===hover,state.hero)
    else room(c,n,u,v,nw,nh,state,n===pick||n===hover,nw*sx)
  }
  if(!d.overview)captions(c,atlas,d,x,y,zx,zy,z,all,pick,width,height)
}
