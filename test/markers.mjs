import {test} from 'node:test'
import assert from 'node:assert/strict'
import {playerMarker} from '../dist/atlas.js'
import {cabinIcon} from '../dist/cabin.js'
import {lamps} from '../dist/passage-art.js'
import {makeDen,roomId} from '../dist/world.js'

test('The locator has five animal portraits and old save files use the panda',()=>{
 const markers=['wanderer','glider','galago','stoat','otter'].map(playerMarker)
 assert.equal(new Set(markers).size,5)
 for(const id of [undefined,'forge','spark','tide','quill','vine'])assert.equal(playerMarker(id),markers[0])
})

// Compare the actual hatch/entrance polygons with the map legend.
function sign(r,saved,closing=0){
 const paths=[]
 let path=null
 const ctx=new Proxy({
  beginPath(){path=[]},
  moveTo(x,y){path.push(x,y)},
  lineTo(x,y){path.push(x,y)},
  fill(){paths.push([this.fillStyle,path.join(' ')])},
  createRadialGradient(){return {addColorStop(){}}}
 },{get:(obj,key)=>key in obj?obj[key]:()=>{}})
 lamps(ctx,{current:r,state:{camps:saved?[roomId(r.region,r.index)]:[]},p:{food:2},closing,left:42,darkness:.5},0)
 return paths
}
test('The amber cabin, saved check and sealed hatch remain distinct in both airlock orientations',()=>{
 const variants=[false,true].map(saved=>Array.from(cabinIcon(saved).matchAll(/fill="([^"]+)" points="([^"]+)"/g),m=>m.slice(1)))
 assert.notDeepEqual(...variants)
 for(const region of [0,1]){
  const r=makeDen(region,1)
  for(const saved of [false,true]){
   const mark=variants[Number(saved)]
   const exterior={region,index:1,id:roomId(region,1),shelter:{x:60,y:80},exits:[],pipes:[]}
   assert.deepEqual(sign(exterior,saved),mark)
   assert.deepEqual(sign(r,saved),mark)
   assert.notDeepEqual(sign(r,saved,.9),mark)
  }
 }
})
