import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeRoom,makeDen,regions,roomCount,denIndices} from '../dist/world.js'
import {zone,drawZone} from '../dist/zones.js'
import {zoneNames} from '../dist/zone-names.js'

const rooms=regions.flatMap((_,i)=>Array.from({length:roomCount(i)},(_,j)=>makeRoom(i,j)))

test('Each new landscape is a connected, localized group within one region',()=>{
 assert.equal(zoneNames.length,56)
 const groups=zoneNames.map(()=>[])
 for(const r of rooms){
  const z=zone(r)
  if(r.index>=16)assert.equal(z,null)
  if(!z)continue
  if(r.region<12)assert.equal(Math.floor(z.id/2),r.region)
  else assert.equal(z.id,24+4*(r.region-12)+(r.index>>2))
  assert(zoneNames[z.id].includes(z.name))
  assert.match(z.color,/^#[0-9a-f]{6}$/)
  groups[z.id].push(r)
 }
 for(const group of groups){
  assert(group.length>=3&&group.length<=6)
  // The second secret chamber is entered from the preceding district.
  if(group[0].region>=12&&group[0].index===12){
   assert.equal(group.length,4)
   const spur=group.pop()
   assert.equal(spur.index,15)
   assert(spur.exits.some(e=>e.to===spur.region&&e.room===10))
  }
  const reached=new Set([group[0]])
  for(const r of reached)for(const e of r.exits){
   const dest=group.find(d=>e.to===d.region&&e.room===d.index)
   if(dest)reached.add(dest)
  }
  assert.equal(reached.size,group.length,zone(group[0]).name)
 }
 for(const region of regions.keys()){
  const unnamed=rooms.filter(r=>r.region===region&&r.index<16&&!zone(r))
  if(region<12)assert(unnamed.length>=4)
  else assert.equal(unnamed.length,0)
  for(const j of denIndices(region))assert.equal(zone(makeDen(region,j)),null)
 }
 for(const [i,j] of [[0,0],[0,1],[3,7]])assert.equal(zone(makeRoom(i,j)),null)
})

test('The 56 ambient effects cover large rooms and leave the camera and physics intact',()=>{
 function frame(r,t){
  const ops=[]
  let depth=0
  const c=new Proxy({save(){depth++},restore(){depth--}},{
   get(obj,key){
    if(key in obj)return obj[key]
    return (...args)=>{
     assert(args.every(Number.isFinite),key)
     ops.push([key,...args])
    }
   },
   set(obj,key,value){
    if(key==='globalAlpha')assert(value>=0&&value<=1)
    obj[key]=value
    return true
   }
  })
  drawZone(c,r,t)
  assert.equal(depth,0)
  return ops
 }
 let high=false,wide=false
 const moving=new Set()
 for(const r of rooms){
  if(!zone(r)){
   assert.equal(frame(r,0).length,0)
   continue
  }
  const before=structuredClone(r),a=frame(r,0),b=frame(r,15)
  assert.deepEqual(before,r)
  if(JSON.stringify(a)!==JSON.stringify(b))moving.add(zone(r).id)
  if(r.top<0&&a.some(op=>op[2]<0))high=true
  if(r.width>960&&a.some(op=>op[1]>960))wide=true
 }
 assert.equal(moving.size,56)
 assert(high&&wide)
})
