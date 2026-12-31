import assert from 'node:assert/strict'
import test from 'node:test'
import {translate} from '../dist/locale.js'
import {makeRoom,roomCount,roomId,denIndices,regions} from '../dist/world.js'

const districts=Array.from({length:8},(_,n)=>n+12)
const rooms=districts.flatMap(r=>Array.from({length:roomCount(r)},(_,i)=>makeRoom(r,i)))

test('Frontier districts contain distinct ground plans, refuges and recoverable vaults',()=>{
 assert.equal(rooms.length,128)
 assert.equal(new Set(rooms.map(r=>JSON.stringify(r.platforms))).size,rooms.length)
 assert(new Set(rooms.map(r=>[r.width,r.height].join('x'))).size>48)
 assert(rooms.some(r=>r.width>=1400&&r.height>540))
 for(const region of districts){
  const local=rooms.filter(r=>r.region===region)
  assert.deepEqual(local.filter(r=>r.shelter).map(r=>r.index),denIndices(region))
  assert.equal(local.filter(r=>r.hidden).length,2)
  assert.equal(local.filter(r=>r.pearl).length,3)
  assert(local.some(r=>r.pipes.length))
  assert(local.some(r=>r.exits.some(e=>e.edge&&e.pole)))
  assert(local.some(r=>r.exits.some(e=>e.edge&&!e.pole)))
  for(const room of local.filter(r=>r.hidden)){
   assert(room.pearl)
   assert(room.exits.every(e=>!e.edge))
  }
 }
})

test('Frontier passages match their return slots and have independent standing and interaction space',()=>{
 for(const r of rooms){
  assert.equal(r.id,roomId(r.region,r.index))
  const points=[r.pearl,r.shelter,...r.exits,...r.berries,...r.pipes.flatMap(p=>[p.path[0],p.path.at(-1)])].filter(Boolean)
  for(const [j,p] of points.entries()){
   assert(!r.platforms.some(q=>q.solid&&q.x<p.x+7&&q.x+q.w>p.x-7&&q.y<p.y&&q.y+q.h>p.y-32),r.name)
   assert(!points.slice(0,j).some(q=>Math.hypot(p.x-q.x,p.y-q.y)<70),r.name)
  }
  for(const e of r.exits){
   const reverse=makeRoom(e.to,e.room).exits[e.returnSlot]
   assert.equal(reverse.dest,r.id,r.name)
   assert.equal(reverse.returnSlot,e.slot,r.name)
   assert.equal(Boolean(reverse.edge),e.edge,r.name)
  }
  for(const p of r.poles){
   assert(p.bottom>p.top&&p.bottom<=540&&p.top>=r.top,r.name)
   assert(!r.platforms.some(q=>q.solid&&q.x<p.x+7&&q.x+q.w>p.x-7&&q.y<p.bottom&&q.y+q.h>p.top-32),r.name)
  }
 }
})

test('Room labels stay distinct across the whole atlas in English and French',()=>{
 const names=regions.flatMap((_,r)=>Array.from({length:roomCount(r)},(_,i)=>makeRoom(r,i).name))
 assert.equal(new Set(names).size,names.length)
 assert.equal(new Set(names.map(n=>translate(n))).size,names.length)
})
