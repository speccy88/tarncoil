import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeRoom,regions,roomCount} from '../dist/world.js'
import {fruit,fruitSlot} from '../dist/habitat.js'

test('Each region has its own trio of fruit, including its outlying rooms',()=>{
 const trios=new Set()
 let count=0
 for(const [i,region] of regions.entries()){
  const types=new Set()
  for(let j=0;j<roomCount(i);j++){
   const room=makeRoom(i,j),slots=room.berries.map((b,k)=>fruitSlot(room,k))
   assert.equal(new Set(slots).size,slots.length,room.name)
   slots.forEach(slot=>types.add(slot))
   count+=slots.length
   if(room.berries[0])room.berries[0].gone=true
   assert.deepEqual(room.berries.map((b,k)=>fruitSlot(room,k)),slots)
  }
  assert.equal(types.size,3,region.name)
  trios.add([...types].sort().join(','))
 }
 assert.equal(trios.size,regions.length)
 assert.equal(count,329)
})

test('Fruit draws six different shapes and glows without a bitmap or a solid backdrop',()=>{
 const shapes=new Set(),glows=new Set()
 const c={
  save(){},restore(){},beginPath(){},stroke(){},moveTo(){},lineTo(){},quadraticCurveTo(){},bezierCurveTo(){},
  createRadialGradient(){return {addColorStop(stop,ink){if(!stop)glows.add(ink);else assert(ink.endsWith('00'))}}},
  fillRect(x,y,w,h){
   if(typeof this.fillStyle!=='string')return
   assert.equal(h,1)
   for(let i=0;i<w;i++)this.pixels.push(y*32+x+i)
  }
 }
 for(const [i] of regions.entries()){
  const room=makeRoom(i,0)
  for(let j=0;j<3;j++){
   c.pixels=[]
   fruit(c,room,{x:0,y:100,stem:j===1?50:undefined},j,0)
   assert(c.pixels.length>80)
   shapes.add(c.pixels.sort((a,b)=>a-b).join(','))
  }
 }
 assert.equal(shapes.size,6)
 assert.equal(glows.size,6)
})
