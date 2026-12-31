import test from 'node:test'
import assert from 'node:assert/strict'
import {regions,roomCount,makeRoom} from '../dist/world.js'
import {stepPlayer,createPlayer} from '../dist/player.js'

const rooms=regions.flatMap((_,region)=>Array.from({length:roomCount(region)},(_,i)=>makeRoom(region,i)))

test('Variable footprints add actual floor plans across every region',()=>{
 const sizes=new Set()
 for(const r of rooms){
  assert.equal(r.height,540-r.top,r.name)
  assert(r.top<=0&&r.width>=960,r.name)
  sizes.add(r.width+'x'+r.height)
  if(r.width>960){
   assert(r.platforms.some(p=>p.x>=960&&p.w>=38),r.name)
   assert(r.exits.some(e=>e.x>=r.width-48),r.name)
  }
  for(const q of r.platforms.filter(p=>p.y<0||p.x>=960)){
   assert(q.w>0&&q.h>0&&q.y>=r.top&&q.x>=0&&q.x+q.w<=r.width&&q.y+q.h<=540,r.name)
   if(q.solid)assert(!r.platforms.some(o=>o!==q&&o.solid&&o.x<q.x+q.w&&o.x+o.w>q.x&&o.y<q.y+q.h&&o.y+o.h>q.y),r.name)
  }
 }
 assert(sizes.size>=30)
 for(const i of regions.keys()){
  const area=rooms.filter(r=>r.region===i)
  assert(area.some(r=>r.width>960)&&area.some(r=>r.top<0)&&area.some(r=>r.width===960&&r.top===0))
 }
})

test('A continuous climb takes the player above the old ceiling',()=>{
 for(const r of rooms.filter(r=>r.top<0)){
  const exit=r.exits.find(e=>e.edge&&e.dir==='up')
  assert(exit&&exit.pole.top===r.top&&exit.y===r.top+46,r.name)
  const p=createPlayer(exit.x,42)
  for(let t=0;t<480&&p.y>exit.y;t++)stepPlayer(p,r,{up:true,touch:true,poleIntent:true},1/120)
  assert(p.y<=exit.y&&p.onPole===exit.pole,r.name)
 }
})

test('The service passage extension can be crawled in both directions with a horizontal touch input',()=>{
 const r=makeRoom(1,9),y=r.exits.find(e=>e.dir==='right').y
 for(const d of [-1,1]){
  const p=createPlayer(d===1?970:r.width-14,y)
  let crawled=false
  for(let t=0;t<900&&(d===1?p.x<r.width-18:p.x>974);t++){
   stepPlayer(p,r,{left:d===-1,right:d===1,touch:true},1/120)
   crawled||=p.tunnel
  }
  assert(crawled&&(d===1?p.x>=r.width-18:p.x<=974))
 }
})
