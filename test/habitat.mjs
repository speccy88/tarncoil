import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeRoom,makeDen,regions} from '../dist/world.js'
import {Campaign,fresh} from '../dist/campaign.js'
import {planScenery,wingFrame,fruitSlot} from '../dist/habitat.js'
import {cells} from '../dist/biome-cells.js'
test('Original regional illustrations and both six-frame animation formats are present',()=>{
 const read=name=>readFileSync(new URL('../dist/assets/biomes/'+name,import.meta.url))
 for(const [i,r] of regions.slice(0,12).entries()){
  const m=read(r.code+'.webp'),strip=read(r.code+'-fly.png'),gif=read(r.code+'-fly.gif')
  assert.equal(gif.toString('ascii',0,6),'GIF89a')
  assert.equal(gif.readUInt16LE(6),128)
  assert.equal(gif.readUInt16LE(8),128)
  assert.equal(m.toString('ascii',8,12),'WEBP')
  assert.equal(strip.toString('ascii',1,4),'PNG')
  assert.equal(strip.readUInt32BE(16),768)
  assert.equal(strip.readUInt32BE(20),128)
  assert.equal(strip[25],6,'RGBA transparency for '+r.code)
  assert.equal(cells[i].length,11)
  for(const [x,y,w,h] of cells[i])assert(w>24&&h>24&&x+w<=880&&y+h<=506)
  assert.equal(new Set(Array.from({length:400},(_,j)=>wingFrame(i,j/100))).size,6)
 }
})
test('Frontier fruit and fauna atlases cover every sprite cell and preserve alpha',()=>{
 for(const [name,width,height] of [['flynorth',384,384],['flysouth',384,384],['berries',288,96]]){
  const buf=readFileSync(new URL('../dist/assets/frontier/'+name+'.webp',import.meta.url))
  assert.equal(buf.toString('ascii',8,16),'WEBPVP8X')
  assert(buf[20]&16)
  assert.equal(buf.readUIntLE(24,3)+1,width)
  assert.equal(buf.readUIntLE(27,3)+1,height)
 }
})
const hits=(a,b)=>a.x+a.w>b.x&&a.x<b.x+b.w&&a.y+a.h>b.y&&a.y<b.y+b.h
test('All rooms have clear passages, distinct fruit variants and correctly anchored scenery',()=>{
 const game=new Campaign({god:true,peaceful:false},fresh(),()=>{})
 for(const [i,region] of regions.entries()){
  const types=new Set(),seen=new Set()
  let visitors=0
  for(let j=0;j<16;j++){
   game.travel(i,j)
   const r=game.current
   const sc=planScenery(r,game.beacon)
   assert.deepEqual(planScenery(r,game.beacon),sc)
   assert(sc.parts.length>0,r.name)
   if(sc.visitors){
    visitors++
    if(sc.aquatic)assert(sc.lane>r.water)
   }
   for(const a of [...sc.towers,...sc.parts])seen.add(a.slot)
   for(const a of sc.parts){
    assert(a.x>=0&&a.x+a.w<=r.width&&a.y>=r.top&&a.y+a.h<=540,r.name)
    assert(!sc.protectedAreas.some(q=>hits(a,q)),r.name)
    assert(!r.platforms.some(p=>hits(a,p)),r.name)
    assert(a.hanging&&a.y===r.top||r.platforms.some(p=>p.x<=a.x+a.w*.5&&p.x+p.w>=a.x+a.w*.5&&(a.hanging?p.y+p.h===a.y:p.y===a.y+a.h)),r.name)
   }
   const fruit=r.berries.map((b,k)=>fruitSlot(r,k))
   assert.equal(new Set(fruit).size,fruit.length)
   fruit.forEach(f=>types.add(f))
  }
  assert.equal(seen.size,i<12?8:4,region.name)
  assert.equal(types.size,3,region.name)
  assert(visitors>0&&visitors<16)
  assert.equal(planScenery(makeDen(i)),null)
 }
})
test('A room plan is independent of visits to other rooms and does not change play data',()=>{
 const r=makeRoom(0,0),start=structuredClone(r),a=planScenery(r)
 planScenery(makeRoom(9,14))
 assert.deepEqual(r,start)
 assert.deepEqual(planScenery(r),a)
})
