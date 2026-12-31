import test from 'node:test'
import assert from 'node:assert/strict'
import {translate} from '../dist/locale.js'
import {regions,roomCount} from '../dist/world.js'
import {Campaign} from '../dist/campaign.js'
import {craft,forms,makeBait,step as stepForm,useItem} from '../dist/forms.js'
import {feed,carry} from '../dist/brood.js'
import {startIntro,journalEntries} from '../dist/journey.js'
import * as tides from '../dist/tides.js'
const create=(hero='wanderer',saved={})=>{
 const g=new Campaign({cycleSeconds:480},{hero,...saved},(ev,d)=>{
  if(ev==='save')g.lastSave=structuredClone(d)
  if(ev==='won')g.finished=true
 })
 g.begin()
 return g
}
function tick(g,k={},count=1){
 while(count--)g.advance(1/120,k)
}
test('Every playable character crosses a portal and keeps its movement traits and life',()=>{
 for(const id of Object.keys(forms)){
  const g=create(id,{abilities:['leap']})
  const p=g.current.exits[0]
  g.place(p,1);tick(g,{usePressed:true});tick(g,{},75)
  assert.equal(g.current.region,p.to);assert.equal(g.current.index,p.room)
  assert.equal(g.p.hero,id);assert.equal(g.air,id==='otter'?12:6);assert.equal(g.p.food,g.maxLife)
 }
})
test('Embertail and four other species remain playable. Retired variants resume as Embertail.',()=>{
 assert.deepEqual(Object.keys(forms),['wanderer','glider','galago','stoat','otter'])
 for(const id of ['forge','vine','spark','tide','quill']){
  const g=create(id)
  assert.equal(g.p.hero,'wanderer')
  assert.equal(g.state.hero,'wanderer')
  assert.equal(forms[g.hero].name,'Embertail')
 }
})
test('Healing and crafting respect the fruit bar and leave it untouched when preparing bait',()=>{
 const g=create(),pack=g.state.pack
 pack.fibre=5;pack.resin=2
 assert(craft(g,'salve'));assert(craft(g,'cake'))
 assert.equal(g.p.food,g.maxLife)
 assert(!useItem(g,'salve'));assert(!useItem(g,'cake'))
 g.p.food=g.maxLife-2
 assert(useItem(g,'salve'));assert.equal(g.p.food,g.maxLife-1)
 assert(useItem(g,'cake'));assert.equal(g.p.food,g.maxLife)
 g.p.food=2
 assert(makeBait(g));assert.equal(pack.fibre,1)
 assert(!makeBait(g));assert.equal(pack.fibre,1)
 assert.deepEqual(g.state.hands,['bait','stone'])
 pack.fibre=0;pack.resin=3;g.state.hands[1]=null
 assert(!makeBait(g));assert(!craft(g,'cake'))
 assert.equal(g.p.food,2)
})
test('An oil lamp supplies two minutes of light and preserves its remaining charge',()=>{
 const g=create()
 assert(craft(g,'lamp'));assert(!craft(g,'lamp'));assert(g.lantern)
 stepForm(g,{},65)
 const resumed=create('wanderer',{pack:g.state.pack})
 assert(resumed.lantern);assert.equal(resumed.state.pack.lampTime,55)
 stepForm(resumed,{},55)
 assert(!resumed.lantern);assert.equal(resumed.state.pack.lampTime,0)
 const legacy=create('wanderer',{pack:{lamp:true}})
 assert(legacy.lantern);assert.equal(legacy.state.pack.lampTime,120)
})
test('A companion follows through passages, can be carried and fed, and persists across sleep',()=>{
 const g=create()
 g.enter(0,1,0)
 assert(g.nestling);g.place(g.nestling,1);tick(g,{usePressed:true})
 assert.equal(g.state.family.length,1)
 g.p.food=2
 const fibre=g.state.pack.fibre
 assert(feed(g,0));carry(g,0)
 assert.equal(g.p.food,2);assert.equal(g.state.pack.fibre,fibre-1)
 assert(g.state.family[0].carried);g.openDen(0,false,1);g.place(g.current.nest)
 tick(g,{},290);assert(g.lastSave)
 const next=create('wanderer',g.lastSave)
 const a=next.state.family[0]
 assert(next.den&&a.carried&&a.bond===3&&a.full===1)
 next.enter(0,1,0);assert(!next.nestling&&next.young.length===1)
 carry(next,0);assert.equal(g.lastSave.family[0].carried,true)
})
test('Shelter checkpoints reset harvest sites and advance the blight only on sleep',()=>{
 const g=create();g.place(g.current.supplies[0],1);tick(g);const n=g.state.pack.fibre
 assert(n===2)
 g.enter(0,0,0);g.place(g.current.supplies[0],1);tick(g);assert.equal(g.state.pack.fibre,n)
 g.openDen(0,false,1);g.place(g.current.nest);g.p.food=4;tick(g,{},300)
 assert.equal(g.lastSave.climate.age,1);assert.equal(g.lastSave.collected.length,0)
 assert.equal(g.lastSave.climate.levels.filter(n=>n>0).length,2)
 g.enter(0,0,0);g.place(g.current.supplies[0],1);tick(g);assert.equal(g.state.pack.fibre,n+1)
})
test('The opening freezes the day timer. Choices and 12 records can all be reached via Interact',()=>{
 const g=create();startIntro(g);tick(g,{},420);assert.equal(g.left,480)
 tick(g,{jumpPressed:true});assert(!g.scene)
 for(let r=0;r<12;r++)for(let j=0;j<roomCount(r);j++){
   g.enter(r,j,0)
   if(!g.beacon)continue
   g.place(g.beacon,1);tick(g,{usePressed:true})
   assert(g.scene,g.current.name)
   if(g.scene.kind==='talk')tick(g,{jumpPressed:true})
   tick(g,{usePressed:true});assert(!g.scene)
 }
 assert.equal(g.state.journal.notes.length,12);assert.equal(Object.keys(g.state.journal.links).length,3)
})
test('Amber Wells start an interactive dive and only save victory after the selected ending',()=>{
 for(let route=0;route<3;route++){
  const g=create('otter',{timingBeacon:true,journal:{notes:route===2?[0,1,2]:[],links:{}}})
  g.enter(11,30,0);assert.equal(g.current.subregion.id,'wells');g.place(g.current.relic,1)
  tick(g,{usePressed:true});assert.equal(g.scene.kind,'dive');assert(!g.state.won)
  for(let i=0;i<3600&&g.scene.kind==='dive';i++){
   const s=g.scene,x=s.tracks[s.gate].x
   tick(g,{down:true,left:s.x>x+12,right:s.x<x-12})
  }
  assert.equal(g.scene.kind,'route');assert.equal(g.scene.count,route===2?3:2)
  tick(g,{},60)
  for(let j=0;j<route;j++){tick(g,{down:true});tick(g)}
  tick(g,{usePressed:true});assert.equal(g.scene.kind,'arrival')
  tick(g,{},62);tick(g,{jumpPressed:true})
  assert(g.finished&&g.state.won);assert.equal(g.lastSave.journal.ending,route)
 }
})
test('Sound can draw a bell anemone through a local duct',()=>{
 const g=create()
 g.enter(5,1,0)
 const b=g.current.tides.bell,end=g.current.pipes[0].path.at(-1)
 g.p.x=end.x;g.p.y=end.y;g.p.vx=110;g.p.invuln=0;g.current.tides.safe=0
 let crossed=false
 for(let i=0;i<700;i++){
  tides.update(g,{},1/120)
  if(b.tube)crossed=true
  if(crossed&&!b.tube)break
 }
 assert(crossed&&!b.tube);assert(Math.abs(b.y-end.y)<24)
})
test('All rooms and five characters run physics with finite state',()=>{
 for(const hero of Object.keys(forms)){
  const g=create(hero)
  for(let r=0;r<regions.length;r++)for(let i=0;i<roomCount(r);i++){
   g.enter(r,i,0)
   tick(g,{right:true},8);tick(g,{jumpPressed:true,jump:true,right:true})
   tick(g,{jump:true,right:true},29);tick(g,{throwPressed:true,jumpPressed:true,jump:true,right:true})
   tick(g,{left:true,jump:true},32)
   assert(!g.done&&[g.p.x,g.p.y,g.p.vx,g.p.vy,g.air,g.left].every(Number.isFinite),hero+' '+g.current.name)
  }
 }
})

test('All five characters, twelve lantern records, keeper decisions and all endings have French labels',()=>{
 assert.equal(translate('Choose a character'),'Choisir un personnage')
 assert.equal(new Set(Object.values(forms).map(f=>f.name)).size,5)
 for(const f of Object.values(forms)){
  if(f.role!=='Galago')assert.notEqual(translate(f.role),f.role)
  assert.notEqual(translate(f.skill),f.skill)
 }
 for(const ending of [0,1,2]){
  const journal={notes:Array.from({length:12},(_,i)=>i),links:{0:1,1:2,2:ending%2+1},ending}
  const logs=journalEntries({state:{journal}})
  assert.equal(logs.length,17)
  for(const message of logs.slice(1)){
   const body=message.slice(message.indexOf(' · ')+3)
   assert.notEqual(translate(body),body)
  }
 }
 assert.equal(translate('Pick up spear'),'Ramasser la lance')
 assert.equal(translate('Active hand spear. Other hand repeller. Tap to swap. Hold to drop.'),
  'Main active, lance. Autre main, répulsif. Touche pour changer de main. Maintiens pour déposer.')
})
