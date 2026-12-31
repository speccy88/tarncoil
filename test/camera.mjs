import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeRoom,roomCount,regions} from '../dist/world.js'
import {abilities} from '../dist/abilities.js'
import {RoomCamera} from '../dist/camera.js'
import {drawTerrain} from '../dist/terrain.js'

test('Camera resets at every gate, stays inside the backing store, and shows each arrival',()=>{
 const c=new RoomCamera()
 for(let i=0;i<regions.length;i++)for(let j=0;j<roomCount(i);j++){
  const r=makeRoom(i,j)
  for(const e of r.exits){
   c.reset(r);c.follow(e,0)
   const x=e.x-c.x,y=e.y-c.y
   assert(x>=0&&x<=960&&y>=0&&y<=540,[r.name,x,y].join('/'))
   assert(c.x>=0&&c.y>=r.top&&c.x+960<=r.width&&c.y+540<=540)
   if(e.edge){
    if(e.dir==='up')assert.equal(c.y,r.top)
    if(e.dir==='right')assert.equal(c.x,r.width-960)
    if(e.dir==='down')assert.equal(c.y,0)
    if(e.dir==='left')assert.equal(c.x,0)
   }
  }
 }
})
test('Camera eases during normal movement without jitter from short hops',()=>{
 const c=new RoomCamera()
 c.reset({width:1500,top:-400})
 c.follow({x:600,y:100},0)
 assert.equal(c.x,120);assert.equal(c.y,-188)
 c.follow({x:640,y:60},1/60)
 assert(c.x>120&&c.x<160);assert.equal(c.y,-188)
 c.reset({});c.follow({x:600,y:80},0);assert.equal(c.y,0);assert.equal(c.x,0)
})
test('Raised shafts and wide walkways render to the same coordinates as collision geometry',()=>{
 for(const [i,j] of [[1,2],[0,7],[0,5],[3,7],[9,37]]){
  const room=makeRoom(i,j)
  let pixels
  drawTerrain({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:data=>pixels=data.data},room)
  assert.equal(pixels.length,room.width*room.height*4)
  for(const pole of room.poles){
   const y=Math.round((pole.top+pole.bottom)/2)-room.top
   const k=4*(Math.round(pole.x)+room.width*y)+3
   assert(pixels[k]>0)
  }
 }
})
test('All illustrated giants and shrines ship with RGBA and each new zone has its own WebP',()=>{
 const assets=file=>readFileSync(new URL('../dist/assets/'+file,import.meta.url))
 const png=['spire','meadow','coast','glider','pinion','delta','limb','rot','jaw','scale','bell','raptor'].map(id=>'giants/'+id)
 png.push(...abilities.map(a=>'shrines/'+a.id))
 for(const part of png){
  const data=assets(part+'.png')
  assert.equal(data.toString('ascii',1,4),'PNG')
  assert.equal(data[25],6)
 }
 const sizes=new Set()
 for(let i=0;i<24;i++){
  const data=assets('zones/'+i+'.webp')
  assert.equal(data.toString('ascii',8,12),'WEBP');sizes.add(data.length)
 }
 assert.equal(sizes.size,24)
})
