import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign,fresh} from '../dist/campaign.js'
import {init,enter,step,buy,shopAt,coinSites,upgrades} from '../dist/shop.js'
import {makeRoom,makeDen,roomCount,regions} from '../dist/world.js'

const rooms=regions.flatMap((_,region)=>Array.from({length:roomCount(region)},(_,index)=>makeRoom(region,index)))
const shops=rooms.filter(shopAt)
const tick=(g,keys={},count=1)=>{while(count--)g.advance(1/120,keys)}
function game(state=fresh(),god=false){
 const events=[]
 const g=new Campaign({god,peaceful:true,cycleSeconds:-1},state,(k,v)=>{
  events.push(k)
  if(k==='purse')g.checkpoint=structuredClone(v.purse)
 })
 g.events=events
 g.begin()
 return g
}
function visit(g,r=shops[0]){
 g.enter(r.region,r.index,0)
 g.place(shopAt(r))
}

test('Each region has an outdoor store in a shelter room and Use reaches Nib',()=>{
 assert.equal(shops.length,regions.length)
 assert.equal(new Set(shops.map(r=>r.region)).size,regions.length)
 assert.equal(shops[0].name,'Broken Viaduct')
 const g=game()
 for(const r of shops){
  assert(r.shelter)
  assert.equal(shopAt(makeDen(r.region,r.index)),null)
  const a=shopAt(r)
  assert(a.y<r.water)
  assert(r.platforms.some(q=>q.y===a.y&&a.x>=q.x&&a.x<=q.x+q.w))
  visit(g,r)
  tick(g)
  assert.equal(g.actionHint,'Visit shop',r.name)
  g.events.length=0
  tick(g,{usePressed:true,touch:true})
  assert(g.events.includes('shop'),r.name)
 }
})

test('Coin locations have stable unique IDs, clear footing and enough value to buy every upgrade',()=>{
 const ids=new Set()
 let total=0
 for(const r of rooms){
  const spots=coinSites(r)
  assert(spots.length>0,r.name)
  assert.deepEqual(spots,coinSites(makeRoom(r.region,r.index)))
  for(const {x,y,id,value} of spots){
   assert(!ids.has(id))
   ids.add(id);total+=value
   assert(r.platforms.some(q=>q.y===y&&q.x<=x&&q.x+q.w>=x),r.name)
   assert(!r.platforms.some(q=>q.solid&&q.y<y&&q.y+q.h>y-32&&x>q.x-7&&x<q.x+q.w+7))
   assert(r.exits.every(e=>Math.hypot(e.x-x,e.y-y)>40))
  }
 }
 const g=game()
 visit(g)
 g.state.purse.coins=total
 for(const a of upgrades(g))for(let i=0;i<a.max;i++)assert(buy(g,a.id))
 assert(g.state.purse.coins>0&&g.state.purse.coins<total/2)
 assert.equal(g.maxLife,10)
 assert.equal(g.p.maxLife,10)
 assert.equal(g.p.food,10)
 assert.deepEqual(g.state.abilities,[])
})

test('Collected coins survive returning, restarting, and changing characters',()=>{
 const g=game()
 const a=coinSites(g.current)[0]
 g.place(a)
 tick(g)
 assert.equal(g.checkpoint.coins,a.value)
 assert.deepEqual(g.checkpoint.found,[a.id])
 g.enter(0,1,0)
 g.enter(0,0,'wake')
 g.place(a);tick(g)
 assert.equal(g.state.purse.coins,a.value)
 const h=game({...fresh(),hero:'stoat',purse:g.checkpoint})
 assert(!h.shop.coins.some(c=>c.id===a.id))
 assert.equal(h.state.purse.coins,a.value)
 const preview=game(fresh(),true)
 preview.place(a);tick(preview)
 assert(!preview.events.includes('purse'))
})

test('The store rejects insufficient funds, remote purchases and extra levels, with permanent life gains',()=>{
 const g=game()
 assert.equal(g.maxLife,5)
 const a=upgrades(g).find(i=>i.id==='life')
 g.state.purse.coins=a.price+7
 assert.equal(buy(g,a.id),false)
 visit(g)
 assert.equal(buy(g,'leap'),false)
 assert(buy(g,a.id))
 assert.equal(g.state.purse.coins,7)
 assert.equal(g.maxLife,6)
 const before=structuredClone(g.state.purse)
 assert.equal(buy(g,a.id),false)
 assert.deepEqual(g.state.purse,before)
 const h=game({...fresh(),purse:g.checkpoint})
 assert.equal(h.maxLife,6)
 assert.equal(h.state.purse.coins,7)
 h.state.purse.coins=1000
 visit(h)
 for(let i=1;i<a.max;i++)assert(buy(h,a.id))
 const remaining=h.state.purse.coins
 assert.equal(buy(h,a.id),false)
 assert.equal(h.state.purse.coins,remaining)
 assert.equal(upgrades(h).find(i=>i.id==='life').price,null)
})

test('A magnet draws reachable coins and cannot collect through solid walls',()=>{
 const room=makeRoom(0,0)
 const g={current:room,state:{purse:{magnet:1}},p:{x:230,y:441},emit(){},spray(){},near(){}}
 init(g);enter(g)
 g.shop.coins=[{x:170,y:426,value:1,id:14}]
 room.platforms.push({solid:true,x:198,y:393,w:5,h:47})
 for(let i=0;i<120;i++)step(g,{},1/120)
 assert.equal(g.state.purse.coins,0)
 room.platforms.pop()
 for(let i=0;i<120;i++)step(g,{},1/120)
 assert.equal(g.state.purse.coins,1)
 assert.equal(g.shop.coins.length,0)
})
