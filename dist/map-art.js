import {subregion} from './subregions.js'
import {zone} from './zones.js'
// Artwork order in the two 3 x 2 sheets and the 3 x 4 background sheet.
// Never index by the order of discovery or the map's current sorting.
// Coordinates in the chart space shared by transfer lines and discovery fog.
// Mills surround the western channel. Ferries follow the eastern shelf.
export const landmarks={
 WB:[0,835,348],FM:[1,588,404],CV:[8,542,224],KM:[9,1054,228],
 SW:[4,782,592],TB:[5,545,609],SY:[6,319,731],BA:[2,328,477],
 CS:[10,295,251],HE:[11,94,137],SF:[7,1318,272],BG:[3,793,850],
 OS:[12,1022,483],GC:[13,1133,631],MR:[14,1301,468],HF:[15,677,76],
 AS:[16,917,84],MM:[17,97,607],SA:[18,121,388],IC:[19,1152,828]
}
const bounds={left:-6,right:1548,top:-12,bottom:969,w:174,h:142}
const material=[0,1,2,2,3,4,3,4,4,1,5,5,0,3,5,1,2,4,1,5]
const images={}
const {max,min,round,sin,cos,PI}=Math
const pending=new Map()
export const preview=id=>'assets/lands/previews/'+id+'.webp'
export const zonePreview=id=>'assets/zones/'+id+'.webp'
function asset(key){
 if(key.startsWith('land:'))return preview(key.slice(5))
 if(key.startsWith('zone:'))return zonePreview(key.slice(5))
 return 'assets/'+key+'.webp'
}
// Downsample district panoramas once. The complete map can include 56
// distinct backdrops. Retaining each at play resolution wastes phone memory.
function compact(img){
 if(!globalThis.document||img.naturalWidth<352)return img
 const tile=document.createElement('canvas')
 tile.width=336;tile.height=189
 const c=tile.getContext('2d')
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='high'
 c.drawImage(img,0,0,tile.width,tile.height)
 return tile
}
function load(key){
 if(!pending.has(key)){
  const promise=new Promise(resolve=>{
   const img=new Image()
   img.onload=()=>{images[key]=key.startsWith('zone:')||key==='fern-canal'?compact(img):img;resolve()}
   img.onerror=resolve
   img.src=asset(key)
  })
  pending.set(key,promise)
  promise.then(()=>{if(!images[key])pending.delete(key)})
 }
 return pending.get(key)
}
export async function loadMapArt(areas=[],places=[],districts=[],repaint){
 const keys=['artlow','arthigh','fog','roompanels','ledge','fern-canal',...areas.map(a=>'land:'+a.id)]
 for(const place of places)if(place.id>=12)keys.push('frontier/mark'+(place.id-12))
 if(keys.some(key=>!images[key])){
  await Promise.all(keys.map(load))
  repaint?.()
 }
 const tiles=districts.filter(z=>!images['zone:'+z.id])
 // Limit simultaneous decodes. The loader is shared across map levels.
 for(let k=0;k<tiles.length;k+=4){
  await Promise.all(tiles.slice(k,k+4).map(z=>load('zone:'+z.id)))
  repaint?.()
 }
}
export function regionDiagram(nodes,lines){
 for(const n of nodes){
   const [tile,x,y]=landmarks[n.code]
   Object.assign(n,{tile,x,y})
 }
 return {nodes,lines,overview:true,...bounds}
}
function lamp(c,x,y,size,col){
 const g=c.createRadialGradient(x,y,0,x,y,size)
 g.addColorStop(0,col+'73');g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(x-size,y-size,2*size,2*size)
}
function cloudField(d){
 // A shared mask gives discovered regions a soft, irregular common boundary.
 // Cache in world coordinates so touch panning and pinching only blit one layer.
 const sky=document.createElement('canvas')
 const right=d.right+200,bottom=d.bottom+150
 sky.width=right+200;sky.height=bottom+150
 const g=sky.getContext('2d')
 g.translate(200,150)
 g.fillStyle='#0c1b24';g.fillRect(-200,-150,sky.width,sky.height)
 const mist=images.fog
 if(mist){
  for(let i=0;i<Math.ceil(sky.height/125)+2;i++){
   g.save()
   if(i%2){g.translate(d.right,0);g.scale(-1,1)}
   g.globalAlpha=.72
   const y=i*125-338
   g.drawImage(mist,0,0,1774,431,-260-120*sin(i*7.4),y,sky.width+200,350)
   g.globalAlpha=.54
   g.drawImage(mist,0,437,1774,204,100+320*cos(i*1.2),y+178,d.right,160)
   g.restore()
  }
 }
 g.globalCompositeOperation='destination-out'
 for(const n of d.nodes){
  if(n.unknown)continue
  for(let i=-1;i<15;i++){
    const a=i*PI*2/15,r=i<0?184:62+22*sin(i*7.13+n.id)
    const u=n.x+(i<0?0:111*cos(a)),v=n.y+(i<0?0:89*sin(a))
    const fill=g.createRadialGradient(u,v,0,u,v,r)
    fill.addColorStop(0,'#000');fill.addColorStop(.55,i<0?'#000':'#0007');fill.addColorStop(1,'#0000')
    g.fillStyle=fill;g.fillRect(u-r,v-r,2*r,2*r)
  }
 }
 // Feather the outer edge too, so zooming out never reveals a rectangle.
 for(const [x,y,u,v] of [[-200,0,92,0],[right,0,d.right-66,0],[0,-150,0,21],[0,bottom,0,d.bottom-26]]){
  const fade=g.createLinearGradient(x,y,u,v)
  fade.addColorStop(0,'#000');fade.addColorStop(.45,'#000d');fade.addColorStop(1,'#0000')
  g.fillStyle=fade;g.fillRect(-200,-150,sky.width,sky.height)
 }
 return sky
}
// The long coastal transfer bends past the other terminals. Explicit
// control points let either end trace the same route under discovery fog.
const detours={
 'BG-SF':[1558,1119,1578,584],
 'FM-WB':[668,362,745,353],
 'SW-WB':[743,518,753,400],
 'BG-SY':[655,906,433,879],
 'KM-SF':[1188,158,1260,178],
 'AS-HF':[840,40,762,46],
 'FM-TB':[622,457,628,518],
 'BG-SW':[740,764,737,691],
 'CS-HE':[201,239,167,233]
}
function cord(c,a,b,col,strong,stub){
 const [l,h]=a.code<b.code?[a,b]:[b,a]
 const mx=(l.x+h.x)*.5
 const [u,v,w,z]=detours[l.code+'-'+h.code]??[mx,l.y+18,mx,h.y-18]
 const [x0,y0,x1,y1]=a===l?[u,v,w,z]:[w,z,u,v]
 c.beginPath();c.moveTo(a.x,a.y)
 c.bezierCurveTo(x0,y0,x1,y1,b.x,b.y)
 c.strokeStyle='#06141c';c.lineWidth=strong?6:4;c.stroke()
 c.strokeStyle=col;c.lineWidth=strong?2.7:1.7;c.stroke()
 if(!stub){
  const x=(a.x+3*x0+3*x1+b.x)/8,y=(a.y+3*y0+3*y1+b.y)/8
  c.fillStyle='#07171d';c.strokeStyle=strong?'#fff6cf':'#c7b699';c.lineWidth=1.5
  c.save();c.translate(x,y);c.rotate(PI/4);c.fillRect(-3,-3,6,6);c.strokeRect(-3,-3,6,6);c.restore()
 }
}
export function sky(c,d,x,y,zx,zy,pick,highlighted){
 c.save();c.translate(x,y);c.scale(zx,zy)
 for(const n of d.nodes){
  if(n.unknown)continue
  // Keep the halo round even on widely separated portrait rows.
  const unit=min(zx,zy)
  c.save();c.translate(n.x,n.y);c.scale(unit/zx,unit/zy)
  lamp(c,0,0,143,n.color)
  c.restore()
  const exits=new Set(n.rooms.flatMap(p=>p.gates.filter(g=>!g.lock).map(g=>g.to)))
  for(const id of exits){
   const other=d.nodes[id]
   if(other?.unknown)cord(c,n,other,'#779ca6',false,true)
  }
 }
 for(const e of d.lines){
  const on=!e.lock&&highlighted.has(e.id)
  if(e.lock)c.setLineDash([4,6])
  cord(c,e.a,e.b,e.lock?.color||(on?'#ffe6ac':e.gold?'#ffcf69':e.a===pick||e.b===pick?'#afd8d9':'#92a7a4'),on,false)
  if(e.lock)c.setLineDash([])
 }
 if(d.nodes.some(n=>n.unknown)){
  if(!d.clouds||(!d.ready&&images.fog)){d.clouds=cloudField(d);d.ready=!!images.fog}
  c.drawImage(d.clouds,-200,-150)
 }
 c.restore()
}
export function landmark(c,n,x,y,size,selected){
 const single=n.tile>=12
 const tex=images[single?'frontier/mark'+(n.tile-12):n.tile<6?'artlow':'arthigh']
 if(selected)lamp(c,x,y,size*.7,n.color)
 if(tex){
  const t=n.tile%6
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  if(single){
   const scale=size/max(tex.naturalWidth,tex.naturalHeight)
   const w=tex.naturalWidth*scale,h=tex.naturalHeight*scale
   c.drawImage(tex,x-w/2,y-h/2,w,h)
  }else c.drawImage(tex,t%3*512,Math.floor(t/3)*512,512,512,x-size/2,y-size/2,size,size)
  c.restore()
 }
}
// Draw the same physical solids in the room inspector and miniature maps.
// Only the surface is decorative. The underlying collision extents and
// every passage and pole remain in world coordinates, including negative Y.
export function terrain(c,r,tile,cellW,pixels=cellW,detail=null){
 const bg=images.roompanels,parts=images.ledge,idx=material[tile]
 const large=cellW>=124,medium=cellW>=36
 const {width=960,height=540,top=0}=r
 c.fillStyle=r.palette?.[3]||'#213745';c.fillRect(0,top,width,height)
 // Keep artwork proportions even for panoramic galleries and tall shafts.
 // The vignette stays in panel space, the water and solids in world space.
 c.save()
 c.transform?.(width/960,0,0,height/540,0,top)
 function backdrop(img,x,y,w,h){
  const srcW=min(w,h*width/height),srcH=min(h,w*height/width)
  c.drawImage(img,x+(w-srcW)/2,y+(h-srcH)/2,srcW,srcH,0,0,960,540)
 }
 const area=medium&&subregion(r.region,r.index)
 const panel=area&&images['land:'+area.id]
 const district=medium&&zone(r)
 const scene=r.id===0&&medium?images['fern-canal']:district&&(detail||images['zone:'+district.id])
 if(scene){
  const w=scene.naturalWidth||scene.width,h=scene.naturalHeight||scene.height
  const margin=w*.065
  backdrop(scene,margin*(r.index%5)/4,0,w-margin,h)
 }else if(panel){
  // Keep the same landmark visible in all room previews within a subregion.
  const margin=panel.naturalWidth*.085
  backdrop(panel,margin*(r.index%5)/4,0,panel.naturalWidth-margin,panel.naturalHeight)
 }else if(bg&&medium&&tile<12){
  const w=bg.naturalWidth/3,h=bg.naturalHeight/4
  const crop=(r.index%4)*8
  backdrop(bg,w*(tile%3)+3+crop,h*Math.floor(tile/3)+3,w-30,h-6)
 }
 const vignette=c.createRadialGradient(480,237,85,480,237,545)
 vignette.addColorStop(0,r.den?'#0f1b2790':large?'#0c172444':'#0c17242e')
 vignette.addColorStop(1,'#041223bb')
 c.fillStyle=vignette;c.fillRect(0,0,960,540)
 c.restore()
 if(r.water<540){
  const sea=c.createLinearGradient(0,r.water,0,540)
  sea.addColorStop(0,'#26678297');sea.addColorStop(1,'#0a344bea')
  c.fillStyle=sea;c.fillRect(0,r.water,width,540-r.water)
  c.fillStyle='#a6eaff';c.fillRect(0,r.water,width,Math.max(2,840/pixels))
  if(large)for(let i=0;i<width/37;i++){
   c.fillStyle='#ccf3ff76';c.fillRect((i*157+29)%width,r.water+3+(i*97%41),6+i%15,1.6)
  }
 }
 if(medium)for(const p of r.poles){
  const w=max(8,1220/pixels),h=p.bottom-p.top
  c.fillStyle='#071019e8';c.fillRect(p.x-w/2,p.top,w,h)
  c.fillStyle='#c7dede';c.fillRect(p.x-w*.28,p.top,max(1,350/pixels),h)
  if(parts&&large)c.drawImage(parts,1044+idx*81,70,73,903,p.x-7,p.top,14,h)
 }
 const sy=[120,266,417,568,708,870][idx],sh=[128,120,139,116,138,108][idx],lip=[8,10,7,9,30,11][idx]
 for(const p of r.platforms){
  const {x,y,w,h}=p
  c.fillStyle=p.solid?'#0c1523':'#12202b'
  c.fillRect(x,y,w,max(h,1160/pixels))
  if(p.solid&&large&&h>22){
   c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
   c.fillStyle=r.tint+'16'
   for(let a=0;a<h;a+=20)for(let b=-(a%40?17:0);b<w;b+=39)c.fillRect(x+b,y+a,37,18)
   c.fillStyle='#03071188';c.fillRect(x+3,y+4,w-6,min(22,h-3))
   c.restore()
  }
  if(y<=top+1)continue
  if(parts&&large){
   const high=min(max(17,w*.114),p.solid?min(44,h+6):min(23,h+6))
   const chunks=Math.max(1,Math.ceil(w/322))
   for(let i=0;i<chunks;i++){
    const width=w/chunks
    c.drawImage(parts,22,sy,994,sh,x+i*width,y-lip*high/sh,width,high)
   }
  }
  c.fillStyle=large?'#eefdf280':r.tint
  c.fillRect(x,y,w,max(1.6,(large?540:1090)/pixels))
 }
}
