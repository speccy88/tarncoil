import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign,fresh,mapView} from '../dist/campaign.js'
import {regions,denIndices,roomCount,roomId} from '../dist/world.js'

const run=(g,frames)=>{while(frames--)g.advance(1/120,{})}
function preview(saved=fresh()){
 const events=[]
 const g=new Campaign({god:true,peaceful:false,cycleSeconds:120},saved,k=>events.push(k))
 return {g,events}
}

test('A title preview reveals the complete atlas without claiming shelters or altering discovery',()=>{
 const s=fresh()
 const normal=mapView(s,false),all=mapView(s,true)
 assert(all.god&&all.started&&!normal.started&&!normal.god)
 assert.equal(all.visited.length,416)
 assert.equal(new Set(all.visited).size,416)
 assert.equal(all.seen.length,20)
 assert.deepEqual(all.camps,[])
 assert.deepEqual(normal.visited,[0])
 assert.deepEqual(s,fresh())
})

test('God mode lands safely in every room and shelter, including direct teleports before begin',()=>{
 const saved={...fresh(),food:4,cycle:7,seen:[0,2],visited:[0,2,8],hero:'wanderer'}
 const original=structuredClone(saved)
 const {g,events}=preview(saved)
 let jumps=0
 for(let r=0;r<regions.length;r++)for(let n=0;n<roomCount(r);n++){
  assert(g.travel(r,n))
  jumps++
  assert(!g.den&&g.current.id===roomId(r,n))
  assert(g.current.exits.every(e=>!e.secret))
  run(g,60)
  assert(g.p.x>0&&g.p.x<g.current.width&&g.p.y>g.current.top&&g.p.y<=540)
  assert(!g.done&&!g.transit&&!g.capture&&!g.p.hidden)
  if(denIndices(r).includes(n)){
   assert(g.travel(r,n,true))
   jumps++
   run(g,10)
   assert(g.den&&g.room===n&&g.region===r&&!g.closing)
  }
 }
 assert.equal(jumps,488)
 assert.equal(events.filter(k=>k==='room').length,jumps)
 assert(!events.includes('discover'))
 assert.deepEqual(saved,original)
 const resume=new Campaign({god:false},saved,()=>{})
 resume.begin()
 assert.deepEqual(resume.mapState().visited,original.visited)
 assert(!resume.travel(2,9))
})

test('Preview events, a sleep and an explicit save stay isolated from the regular campaign',()=>{
 const base=new Campaign({},fresh(),()=>{})
 base.begin()
 const prior=structuredClone(base.state)
 const {g,events}=preview(base.state)
 g.begin();g.travel(6,1,true)
 g.p.food=g.maxLife
 g.place(g.current.nest)
 run(g,340)
 assert.equal(g.state.cycle,prior.cycle+1)
 assert(events.includes('rest'))
 g.save()
 for(const name of ['hero','climate','journal'])g.emit(name,g.state)
 assert(!events.some(k=>['discover','save','hero','climate','journal'].includes(k)))
 assert.deepEqual(base.state,prior)
 assert.equal(base.mapState().visited.length,1)
 assert.equal(g.mapState().visited.length,416)
})

test('No bite, fall or storm costs a life, and map travel can interrupt a pipe or scene',()=>{
 const {g,events}=preview()
 g.travel(0,2)
 g.p.invuln=0
 g.fx('bite',g.p.x,g.p.y,'Shellback',g.current.fauna.hunters[0])
 assert(!g.capture)
 g.lose('fall')
 assert(!g.done&&!g.state.deaths)
 assert.equal(g.room,2)
 const left=g.left
 run(g,120)
 assert.equal(g.left,left)
 assert(g.unlimited)
 g.pass(g.current.exits[0]);assert(g.transit)
 g.travel(6,3);assert(!g.transit&&!g.p.hidden)
 g.scene={kind:'note'}
 g.travel(9,4)
 assert(!g.scene&&g.region===9&&g.room===4)
 for(const args of [[-1,0],[1,roomCount(1)],[9,roomCount(9)],[2,0,true],[1.2,4]]){
  assert(!g.travel(...args))
  assert.equal(g.room,4)
 }
 assert(!events.includes('lost'))
})
