import {copyPlate,inspect,puzzleAt,unlocked} from './engravings.js'
import {bearing,task,mapGuide} from './signal.js'
import {targets} from './combat.js'
import * as monsters from './monsters.js'
import {abilities,chamber,statue,locked,nextAbility} from './abilities.js'
import * as subwild from './subwild.js'
import {subregion} from './subregions.js'
import * as ecology from './ecology.js'
import * as hands from './hands.js'
import * as shop from './shop.js'
import * as grip from './grip.js'
import * as storm from './storm.js'
import * as forms from './forms.js'
import * as brood from './brood.js'
import * as climate from './climate.js'
import * as journey from './journey.js'
import * as tides from './tides.js'
import * as wild from './wild.js'
import * as heights from './heights.js'
import { createPlayer,stepPlayer,articulate } from './player.js'
import { populate,updateFauna } from './fauna.js'
import { regions,makeRoom,makeDen,roomName,routeExit,roomId,roomCount,denIndices,isCell } from './world.js'
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const dist=(p,e)=>Math.hypot(p.x-e.x,p.y-e.y)
// A crossing requires an outward push through the actual opening. Walking
// along a lower floor, falling beside a shaft or leaning on a pole is safe.
function crossing(e,p,k,zeroG){
 if(!e.edge||!k[e.dir])return false
 if(e.pole){
  if(k.up&&k.down||k.touch&&k.poleIntent===false)return false
  if(zeroG?Math.abs(p.x-e.x)>18:p.onPole!==e.pole)return false
  return e.dir==='up'?p.y<=e.y:p.y>=e.y
 }
 if(p.onPole||k.left&&k.right||!(p.grounded||p.swimming||zeroG))return false
 if(Math.abs(p.y-e.y)>(zeroG?32:18))return false
 return e.dir==='left'?p.x<=e.x:p.x>=e.x
}
const unique=(a,v)=>{if(!a.includes(v))a.push(v)}
export const movementDefaults={moveSpeed:80,pipeSpeed:70}
export function tuning(saved={}){
 // Earlier versions stored the default pair along with unrelated preferences.
 // Only migrate the exact old pair, and never migrate a second time.
 const {moveSpeed,pipeSpeed,paceRevision}=saved
 const useNew=!paceRevision&&moveSpeed===90&&pipeSpeed===85
 return {...movementDefaults,...saved,...(useNew?movementDefaults:{}),paceRevision:1}
}
export function fresh() {
 return {abilities:[],etchings:[],locks:[],region:0,room:0,cycle:1,food:5,lifeVersion:1,timingBeacon:false,seen:[0],shelters:[],camps:[],pearls:[],won:false,started:false,visited:[0],deaths:0}
}
const validRooms=new Set(regions.flatMap((_,r)=>Array.from({length:roomCount(r)},(_,i)=>roomId(r,i))))
const cabins=new Map(regions.flatMap((_,r)=>denIndices(r).map(i=>[roomId(r,i),[r,i]])))
const list=value=>Array.isArray(value)?value:[]
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const clean=(values,valid)=>[...new Set(list(values).filter(valid))]
const regionIndex=n=>Number.isInteger(n)&&!!regions[n]
// Version 3 stored the region of each shelter, all of which were in room 2.
// Chart data is durable, while food and position still checkpoint on sleep.
export function restore(saved){
 const s={...fresh(),...(record(saved)?structuredClone(saved):{})}
 // Before dusk, food was a ration count, not the player's health.
 delete s.fasting;delete s.guilds
 if(!['wanderer','glider','galago','stoat','otter'].includes(s.hero))s.hero='wanderer'
 if(!saved?.lifeVersion)s.food=5
 s.lifeVersion=1
 s.abilities=abilities.filter(a=>list(s.abilities).includes(a.id)).map(a=>a.id)
 for(const k of ['etchings','locks'])s[k]=abilities.filter(a=>Array.isArray(s[k])&&s[k].includes(a.id)).map(a=>a.id)
 // v16 lockers used 192..227. Only lockers are keyed by interior ID.
 for(const key of ['lockers','ripens','pack'])if(!record(s[key]))delete s[key]
 if(s.lockers)for(let key=192;key<228;key++){
  if(Object.hasOwn(s.lockers,key)){
   s.lockers[key+96]=s.lockers[key]
   delete s.lockers[key]
  }
 }
 s.shelters=clean(s.shelters,regionIndex)
 s.camps=clean(Array.isArray(saved?.camps)?saved.camps:s.shelters.map(i=>roomId(i,1)),id=>cabins.has(id))
 s.seen=clean(s.seen,regionIndex)
 s.pearls=clean(s.pearls,isCell)
 s.visited=clean(s.visited,id=>validRooms.has(id))
 for(const id of s.camps){
  unique(s.visited,id);unique(s.shelters,cabins.get(id)[0])
 }
 // Keep any valid checkpoint. If an older room no longer exists, use
 // the last actual bed instead of throwing during the title-screen load.
 if(!regionIndex(s.region)||!Number.isInteger(s.room)||s.room<0||s.room>=roomCount(s.region)){
  const [r,i]=cabins.get(s.camps.at(-1))||[0,0]
  s.region=r;s.room=i
 }
 unique(s.visited,roomId(s.region,s.room));unique(s.seen,s.region)
 if(!Number.isSafeInteger(s.cycle)||s.cycle<1)s.cycle=1
 if(!Number.isSafeInteger(s.deaths)||s.deaths<0)s.deaths=0
 if(!record(s.journal))delete s.journal
 if(s.journal){
  const j=s.journal
  s.journal={...j,notes:clean(j.notes,i=>Number.isInteger(i)&&i>=0&&i<12),links:{}}
  for(let n=0;n<3;n++)if([1,2].includes(j.links?.[n]))s.journal.links[n]=j.links[n]
  if(![0,1,2].includes(j.ending))delete s.journal.ending
 }
 const known=new Set()
 s.family=list(s.family).filter(m=>{
  if(!Number.isInteger(m?.id)||!brood.names[m.id]||known.has(m.id))return false
  known.add(m.id)
  m.bond=clamp(Number(m.bond)||0,0,5);m.full=clamp(Number(m.full)||0,0,3)
  return true
 })
 s.collected=list(s.collected)
 if(!Array.isArray(s.climate?.levels))delete s.climate
 else{
  if(!Number.isSafeInteger(s.climate.age)||s.climate.age<0)s.climate.age=0
  s.climate.levels=s.climate.levels.slice(0,regions.length).map(level=>Number.isInteger(level)?clamp(level,-1,3):0)
 }
 if(!Array.isArray(s.ecology?.herd)||!Array.isArray(s.ecology.prey))delete s.ecology
 else{
  s.ecology.herd=s.ecology.herd.filter(record)
  s.ecology.prey=s.ecology.prey.map(v=>record(v)?v:null)
  if(!Number.isSafeInteger(s.ecology.tick)||s.ecology.tick<0)s.ecology.tick=0
 }
 return s
}
// Full visibility is a projection. Revealing the atlas neither claims pickups
// nor turns a discovered shelter into a checkpoint.
export function mapView(state,god){
 if(!god)return {...state,god:false}
 const seen=regions.map((_,r)=>r)
 const visited=seen.flatMap(r=>Array.from({length:roomCount(r)},(_,i)=>roomId(r,i)))
 return {...state,god:true,started:true,seen,visited}
}
const writes=new Set(['purse','abilities','etchings','locks','discover','climate','journal','hero','save'])
export class Campaign {
 constructor(opts,saved,emit){
  this.opts=opts;this.cache=new Map()
  // A preview always owns a cloned state. Its simulation can never persist
  // changes, even if options are adjusted during a room or a sleep cycle.
  this.god=!!opts.god
  this.emit=this.god?(event,data)=>{if(!writes.has(event))emit(event,data)}:emit
  this.state=restore(saved);this.state.started=true
  this.p=createPlayer(0,0);this.p.food=this.state.food
  this.particles=[];this.rocks=[];this.capture=null
  this.t=this.hurt=this.flash=this.grace=this.throwWait=this.threat=this.hintTime=0
  this.den=false;this.transit=null;this.closing=0;this.still=0;this.activeMouth=null
  this.air=6;this.hint='';this.done=false
  this.fx=this.fx.bind(this)
  forms.init(this);brood.init(this);hands.init(this);storm.init(this)
  ecology.init(this);shop.init(this)
  this.p.maxLife=this.maxLife
  this.p.food=clamp(Math.floor(Number(this.state.food))||this.maxLife,1,this.maxLife)
  this.applyOptions(opts)
 }
 applyOptions(opts){
  const fraction=this.maxTime?this.left/this.maxTime:1
  const peaceful=this.opts.peaceful, gentle=this.opts.gentle
  this.opts={...this.opts,...opts}
  if(!this.opts.signal)this.waypoint=null
  this.pace=clamp(this.opts.moveSpeed||movementDefaults.moveSpeed,60,125)/100
  this.pipePace=clamp(this.opts.pipeSpeed||movementDefaults.pipeSpeed,50,150)/100
  this.unlimited=this.god||this.opts.cycleSeconds===-1
  this.maxTime=this.opts.cycleSeconds>0?this.opts.cycleSeconds:600
  this.left=this.maxTime*(this.unlimited?1:fraction)
  if(this.opts.peaceful){this.threat=0;grip.release(this)}
  if(peaceful!==this.opts.peaceful||gentle!==this.opts.gentle){
   grip.release(this)
   ecology.snapshot(this)
   for(const r of this.cache.values())this.spawnFauna(r,true)
   ecology.refresh(this)
   if(this.current)shop.enter(this)
   if(this.current&&!this.den){tides.enter(this);wild.enter(this);heights.enter(this);monsters.enter(this)}
   this.p.invuln=Math.max(1,this.p.invuln)
  }
 }
 spawnFauna(r,refresh=false){
  r.danger=this.opts.peaceful?0:Math.max(0,r.risk-(this.opts.gentle?1:0))
  const previous=r.fauna
  populate(r)
  r.fauna.bats.length=storm.batLimit(r,r.fauna.bats.length)
  if(r.region===7)r.fauna.hunters=[]
  if(refresh&&previous)for(const field of ['bats','midges','fish','age'])r.fauna[field]=previous[field]
 }
 begin(){
  if(this.state.camps.includes(roomId(this.state.region,this.state.room)))this.openDen(this.state.region,true,this.state.room)
  else this.enter(this.state.region,this.state.room,'wake')
  if(!this.god&&!this.den&&!this.state.abilities.length&&!this.opts.signal)this.say('Follow the double chevrons to walk or climb into the next room.',4)
 }
 objective(){
  if(this.god)return 'God mode · progress is not saved.'
  const job=task(this)
  return job.q?job.title+' · '+job.text:job.text
 }
 prompt(message){this.actionHint ||= message}
 say(message,duration=3){this.hint=message;this.hintTime=duration}
 place(pos,face=1){
  const p=createPlayer(pos.x,pos.y)
  p.god=this.god;p.abilities=this.state.abilities
  p.food=this.p.food;p.maxLife=this.maxLife;p.facing=face;p.invuln=Math.max(this.p.invuln||0,1.1)
  p.hero=this.hero;this.rope=null;this.actionHint=null;this.grappling=false
  grip.release(this)
  this.air=this.maxAir
  p.hands=this.state.hands
  this.p=p;this.hideTime=0;this.grace=.38;this.holdTime=0;this.activeMouth=null;this.transit=null
  this.arrival=this.exitLock=pos
  this.rocks.length=this.particles.length=0
 }
 enter(region,index,spawn,previous=null){
  const key=roomId(region,index)
  if(!this.cache.has(key)){
   const r=makeRoom(region,index)
   this.spawnFauna(r);this.cache.set(key,r)
  }
  const r=this.current=this.cache.get(key),s=this.state
  if(!s.visited.includes(key)){
   unique(s.seen,region);s.visited.push(key);this.emit('discover',s)
  }
  // The hidden door is visible on subsequent visits, even after a death.
  for(const e of r.exits)e.secret=e.hidden&&!this.god&&!s.abilities.includes('light')&&!s.visited.includes(e.dest)&&!s.locks.includes(chamber(r,e)?.id)
  this.shrine=statue(r);this.sealTimer=0;this.charge=null;this.lastPlateHint=null
  this.region=region;this.room=index;this.fade=.1;this.den=false;this.still=this.closing=0
  const from=r.exits.find(e=>e.slot===spawn)
  const pos=spawn==='shelter'?r.shelter:spawn==='wake'&&key===0?{x:133,y:441}:from||r.shelter||r.exits[0]
  const air=this.air
  this.place(pos,pos.dir==='right'||(pos.dir!=='left'&&pos.x>(r.width??960)/2)?-1:1)
  // The two halves of a through-pole have different object identities.
  // Latch to the one owned by the destination, even when spawning from the map.
  const p=this.p
  if(pos.pole&&region!==9){p.onPole=pos.pole;p.polePose=1}
  if(previous){
   this.fade=1;this.air=air
   p.invuln=previous.invuln;p.stride=previous.stride;p.clock=previous.clock
   if(pos.pole){
    p.facing=previous.facing;p.vy=previous.vy
   }else{
    p.rushTime=previous.rushTime;p.rushDir=previous.rushDir
    p.vx=previous.vx;p.run=previous.run;p.lean=previous.lean
    p.swimming=p.wet=p.y>r.water+8
    p.floor=r.platforms.find(q=>q.y===p.y&&p.x>=q.x&&p.x<=q.x+q.w)??null
    p.grounded=!!p.floor
   }
  }
  this.hintTime=0
  if(this.waypoint?.id===key){
   this.waypoint=null
   this.say('Destination reached.',2.6)
   this.emit('sound','confirm')
  }
  this.markRoute()
  tides.enter(this);climate.enter(this);wild.enter(this);heights.enter(this)
  journey.enter(this);forms.supplies(this);brood.enter(this)
  hands.enter(this);ecology.enter(this);monsters.enter(this)
  this.emit('room',r)
  copyPlate(this)
  if(r.hidden)this.say('Hidden chamber discovered.',1.6)
  storm.enter(this);shop.enter(this)
 }
 openDen(region,wake=false,index=this.room){
  const r=this.current=makeDen(region,index)
  this.justWoke=this.leavingDen=wake;this.den=true;this.marked=null;this.shrine=null;this.region=region;this.room=index
  this.still=this.closing=this.hintTime=this.threat=0;this.fade=.1;this.flash=0
  this.place(wake?r.nest:r.airlock,(wake?-1:1)*(r.flip?-1:1))
  this.beacon=null;heights.enter(this);brood.enter(this)
  hands.enter(this);ecology.enter(this)
  this.emit('room',r)
  if(!wake&&!this.opts.signal)this.say('Rest inside',2)
  storm.enter(this);shop.enter(this)
 }
 markRoute(){
  const goal=!this.god&&nextAbility(this.state)
  this.marked=this.state.won||goal?null:routeExit(this.current,this.state.timingBeacon)
 }
 collectAbility(){
  const a=this.shrine,s=this.state
  if(!a||s.abilities.includes(a.id)||Math.abs(this.p.x-a.x)>45||Math.abs(this.p.y-a.y)>47)return
  if(!this.god&&(a!==nextAbility(s)||!unlocked(s,a)))return
  s.abilities.push(a.id)
  if(a.id==='light')for(const e of this.current.exits)e.secret=false
  if(a.id==='gill')this.air=this.maxAir
  this.markRoute();this.emit('abilities',s)
  this.spray(a.x,a.y-36,a.color,36,132)
  this.pickup=a.icon+'  '+a.name;this.pickupTime=3.6
  this.abilityUntil=this.t+3.6;this.abilityHint=a.skill
  this.emit('sound','shelter')
 }
 mapState(touch=false){
  const b=bearing(this)
  const classic=this.opts.signal===undefined&&this.opts.hints!==false
  const gold=classic?this.marked?.slot:b?.gate?.slot
  const blockTravel=!!(this.transit||this.closing||this.capture||this.done)
  return mapView({...this.state,region:this.region,room:this.room,den:this.den,gold,blockTravel,
   canGuide:this.opts.signal&&!this.god&&!blockTravel&&(this.unlimited||this.left>90),
   waypoint:this.waypoint?.id,guide:mapGuide(this,b,touch),position:{x:this.p.x,y:this.p.y}},this.god)
 }
 offer(h){return grip.offer(this,h)}
 get maxLife(){return 5+(this.state.purse?.life||0)}
 get darkness(){return this.unlimited?0:clamp(1-this.left/90,0,1)}
 save(){ecology.snapshot(this);this.emit('save',this.state)}
 fx(event,x,y,kind,h,cause){
  if(this.done)return
  const p=this.p
  if(['throw','land','jump','splash','hit'].includes(event))p.noise=event==='throw'||event==='hit'?1:.74
  if(event==='eat'){
   if(p.food>=this.maxLife||p.captured)return
   p.food++;this.spray(x,y,'#ffe8a9',8,80)
  }
  if(event==='warn')this.threat=1
  if(event==='bite'){
   if(this.god||p.invuln>0||p.concealed||this.opts.peaceful||this.den||this.transit||this.capture)return
   if(h&&!grip.seize(this,h))return
   this.hurt=1;this.threat=1
   p.food=Math.max(0,p.food-1)
   p.invuln=3
   this.spray(p.x,p.y-12,'#ffe3d1',13,120)
   this.emit('sound','bite')
   if(!p.food)return this.lose(cause||(/^[aeiou]/i.test(kind)?'An ':'A ')+kind.toLowerCase()+' caught you.')
   if(h)return
   p.vx=p.x<x?-300:300;p.vy=-245;p.onPole=null;p.perched=false
   this.say('Throw to attack.',1.6)
   return
  }
  if(event==='splash')this.spray(x,y,'#a7eeff',14,125)
  if(event==='land'){this.spray(x,y-2,'#c0dfd9',5,50)}
  this.emit('sound',event)
 }
 spray(x,y,color,n,v){
  for(let i=0;i<n;i++)this.particles.push({x,y,vx:(Math.random()-.5)*v*1.8,vy:-v*Math.random(),color,life:.24+Math.random()*.27,size:Math.random()*2+1})
 }
 lose(cause){
  if(this.done)return
  if(this.god)return this.travel(this.region,this.room,this.den)
  this.done=true;this.state.deaths++;this.emit('sound','death');this.emit('lost',cause)
 }
 near(){
  if(this.transit||this.closing||this.capture)return null
  const r=this.current,p=this.p
  if(this.den){
   if(dist(p,r.airlock)<43)return {type:'leave',gate:r.airlock,text:'Leave shelter'}
   if(this.inNest())return {type:'sleep',passive:!this.justWoke,text:this.justWoke?'Sleep until dawn':storm.restPrompt(this)}
   return null
  }
  if(r.shelter&&dist(p,r.shelter)<35)return {type:'den',gate:r.shelter,text:'Enter shelter'}
  if(r.relic&&dist(p,r.relic)<41)return r.region===9?{type:'timingBeacon',text:this.state.timingBeacon?'Beacon recovered':'Recover timing beacon'}:{type:'wells',text:this.state.won?'Dive into Amber Wells again':'Enter Amber Wells'}
  const gate=r.exits.find(e=>dist(p,e)<34)
  if(gate){
   const known=this.god||this.state.visited.includes(gate.dest)
   const text=!known?(gate.secret?'Inspect cracked pipe':gate.to===this.region?'Unexplored passage':'Unexplored region'):
    subregion(gate.to,gate.room)&&subregion(gate.to,gate.room)!==r.subregion?subregion(gate.to,gate.room).name:
    gate.to!==this.region?regions[gate.to].name:roomName(gate.to,gate.room)
   const seal=!this.god&&locked(this.state,r,gate)
   return {type:'gate',gate,text:puzzleAt(this,gate)?inspect:text,seal}
  }
  for(const pipe of r.pipes){
   const a=pipe.path[0],b=pipe.path.at(-1)
   if(dist(p,a)<34||dist(p,b)<34){
    const first=dist(p,a)<dist(p,b)
    return {type:'shortcut',gate:first?a:b,pipe,first,text:'Take shortcut'}
   }
  }
  return null
 }
 pass(e){this.startPipe({type:'gate',gate:e})}
 startPipe(n){
  if(this.transit||this.closing||this.capture)return
  const seal=!this.god&&n.type==='gate'&&locked(this.state,this.current,n.gate)
  if(seal){
   this.exitLock=n.gate;this.holdTime=0;this.activeMouth=null
   if(!(this.sealTimer>this.t)){
    this.sealTimer=this.t+.8
    this.say('Requires · '+seal.name,2)
    this.emit('sound','land')
   }
   return
  }
  if(n.type==='gate'){
   const q=puzzleAt(this,n.gate)
   if(q){
    this.exitLock=n.gate;this.holdTime=0;this.activeMouth=null
    this.emit('dial',n.gate);return
   }
  }
  ecology.depart(this,n)
  const e=n.gate
  if(e.edge)return this.enter(e.to,e.room,e.returnSlot,this.p)
  let path
  if(n.type==='shortcut')path=n.first?n.pipe.path:n.pipe.path.slice().reverse()
  else {
   const vx=(e.dir==='right')-(e.dir==='left'),vy=(e.dir==='down')-(e.dir==='up')
   path=[e,{x:e.x+vx*60,y:e.y+vy*60}]
  }
  const lengths=path.map((q,i)=>i?dist(q,path[i-1]):0),total=lengths.reduce((a,b)=>a+b)
  this.p.hidden=true;this.p.concealed=this.p.perched=false;this.p.onPole=null;this.p.vx=this.p.vy=0;this.p.tail.length=0
  this.transit={n,path,lengths,total,time:0,duration:n.type==='shortcut'?clamp(total/440,.48,1.5):.39}
  this.hintTime=0;this.emit('sound','gate')
 }
 ride(dt){
  const a=this.transit,n=a.n
  const u=clamp((a.time+=dt*this.pipePace)/a.duration,0,1)
  let travel=a.total*u
  for(let i=1;i<a.path.length;i++){
   if(travel>a.lengths[i]&&i<a.path.length-1){travel-=a.lengths[i];continue}
   const q=a.path[i-1],v=a.path[i],k=travel/(a.lengths[i]||1)
   this.p.x=q.x+(v.x-q.x)*k;this.p.y=q.y+(v.y-q.y)*k
   break
  }
  if(n.type!=='shortcut')this.fade=1-u*u
  if(u<1)return
  if(n.type==='den')return this.openDen(this.region)
  if(n.type==='leave')return this.enter(this.region,this.room,'shelter')
  if(n.type==='gate')return this.enter(n.gate.to,n.gate.room,n.gate.returnSlot)
  const exit=a.path.at(-1)
  this.place(exit,exit.dir==='right'||exit.dir!=='left'&&exit.x>480?-1:1)
  brood.enter(this)
  this.emit('sound','land')
 }
 inNest(){
  const x=this.current.flip?960-this.p.x:this.p.x
  return x>Math.max(476,380+this.current.throat)&&this.p.y>338
 }
 rest(dt,keys){
  if(this.justWoke){
   if(!this.inNest())this.justWoke=false
   return
  }
  if(this.inNest())this.leavingDen=false
  if(this.closing){
   this.closing+=dt
   this.fade=1-Math.min(.97,Math.max(0,this.closing-.78)*1.48)
   if(this.closing>=1.48){
    const s=this.state
    storm.sleep(this);ecology.sleep(this)
    this.p.food=this.maxLife;s.food=this.p.food;s.collected=[]
    climate.nextCycle(this);brood.rest(this);this.disarmed=this.warmth=this.heat=this.overheat=0
    unique(s.shelters,this.region);unique(s.camps,roomId(this.region,this.room));s.cycle++;s.region=this.region;s.room=this.room
    this.cache.clear();this.threat=0;this.hurt=0;this.left=this.maxTime
    this.openDen(this.region,true);this.emit('save',s);this.emit('sound','shelter');this.emit('rest')
   }
  } else if(this.inNest()&&this.p.grounded&&Math.abs(this.p.vx)<4&&!keys.jump){
   this.still+=dt
   if(this.still>=.75){this.closing=.001;this.hintTime=0;this.emit('sound','seal')}
  }else this.still=0
 }
 interact(n=this.near()){
  const s=this.state
  if(!n){this.say(this.den?'Crawl through the narrow hatch.':'Stand beside a marked pipe to enter.',2);return}
  if(n.gate&&this.p.onPole&&n.gate.pole!==this.p.onPole){this.say('Jump off the pole before entering.',1.6);return}
  if(n.gate)return this.startPipe(n)
  if(n.type==='sleep'){this.justWoke=this.leavingDen=false;return}
  if(n.type==='timingBeacon'){
   if(!s.shelters.length){this.say('Sleep in a shelter first. Look for an amber cabin.',4);return}
   if(s.timingBeacon){this.say(this.objective());return}
   s.timingBeacon=true;this.save();this.markRoute();this.spray(this.p.x,this.p.y-22,'#ffdb93',55,180);this.emit('sound','shelter');this.emit('timingBeacon')
   return
  }
  if(!s.timingBeacon){this.say('This gate needs the timing beacon from the Helix Engine.',4);return}
  journey.startEnding(this)
 }
 travel(region,index=1,intoShelter=false){
  if(!Number.isInteger(region)||!regions[region]||!Number.isInteger(index)||index<0||index>=roomCount(region))return false
  if(this.god){
   if(intoShelter&&!denIndices(region).includes(index))return false
   // The map remains useful midway through a pipe, a cutscene or a seal.
   grip.release(this)
   this.transit=this.scene=null
   this.air=this.maxAir;this.p.food=this.maxLife
   this.hurt=this.threat=this.flash=this.pickupTime=0
   if(intoShelter)this.openDen(region,false,index)
   else this.enter(region,index,'wake')
  }else{
   if(this.done||this.scene||this.transit||this.closing||this.capture||!denIndices(region).includes(index)||!this.state.camps.includes(roomId(region,index)))return false
   this.openDen(region,true,index)
  }
  this.emit('sound','gate')
  return true
 }
 advance(dt,keys){
  if(this.done)return
  this.actionHint=null
  if(this.scene){journey.scene(this,keys,dt);return}
  // Context actions consume edges without mutating the input device state.
  if(keys.usePressed||keys.jumpPressed||keys.throwPressed||keys.swapPressed||keys.dropPressed)keys={...keys}
  const p=this.p,r=this.current
  this.t+=dt;if(!this.unlimited&&!this.closing)this.left-=dt;this.grace-=dt;this.throwWait-=dt;this.hintTime-=dt
  this.fade=Math.min(1,this.fade+dt*4)
  this.hurt=Math.max(0,this.hurt-dt*1.05);this.flash=Math.max(0,this.flash-dt*2.4);this.threat=Math.max(0,this.threat-dt*.22)
  if(!this.unlimited&&!this.closing&&this.left<=1e-8){
   this.left=0
   return this.lose('The last light went out. Reach a cabin before nightfall.')
  }
  storm.step(this)
  ecology.step(this,dt)
  if(!this.unlimited&&!this.closing)for(const threshold of [90,45,15]){
   if(this.left<threshold&&this.left+dt>=threshold){
    this.say(this.den?(this.justWoke?'Sleep until dawn':'Stay still to sleep'):'Darkness is spreading. Find an amber cabin.',3.4)
    this.emit('sound','dusk')
   }
  }
  p.invuln=this.god?1:p.invuln<=dt+1e-8?0:p.invuln-dt
  if(this.transit){this.ride(dt);return}
  if(this.closing){this.rest(dt,keys);return}
  p.noise=Math.max(0,(p.noise||0)-dt*1.7)
  p.glowing=!!(this.state.abilities.includes('light')||this.lantern||this.state.glowbug||this.flashPulse>0||this.timingBeacon)
  p.hands=this.state.hands;p.load=p.hands.filter(Boolean).length
  if(keys.swapPressed)hands.swap(this)
  if(this.capture){
   this.disarmed=Math.max(0,this.disarmed-dt)
   grip.drag(this,keys,dt)
   if(!this.done)updateFauna(r,p,dt,this.fx)
   this.tickEffects(dt)
   return
  }
  copyPlate(this)
  if(this.shrine)this.collectAbility()
  if(keys.dropPressed)hands.drop(this)
  if(keys.usePressed){
   const n=this.near()
   if(n&&n.type!=='sleep'){this.interact(n);return}
  }
  let controlled=false
  if(!this.den){
   if(shop.step(this,keys,dt)||this.done)return
   if(journey.update(this,keys,dt))return
   brood.step(this,keys,dt)
   climate.update(this,keys,dt)
   if(this.done)return
   tides.update(this,keys,dt)
   controlled=wild.update(this,keys,dt)
   if(!controlled)controlled=heights.update(this,keys,dt)
  }else brood.step(this,keys,dt)
  if(this.done)return
  hands.step(this,keys,dt)
  forms.step(this,keys,dt,controlled)
  if(controlled)articulate(p,r,dt)
  if(keys.usePressed&&!controlled){this.interact();return}
  // Directional entry requires a sustained push, never a glancing contact.
  // The arrival mouth stays disarmed until release to prevent return loops.
  const near=this.near(),e=near?.gate
  if(this.exitLock&&(!keys[this.exitLock.dir]||dist(p,this.exitLock)>41))this.exitLock=null
  const vertical=e&&(e.dir==='up'||e.dir==='down')
  const axial=e&&!e.edge&&(vertical?!(keys.left||keys.right):!(keys.up||keys.down))
  const deliberate=!e||vertical||this.activeMouth===e||Math.abs(p.vx)<110||
    (e.dir==='left'?e.x<115:e.x>845)
  if(!p.onPole&&axial&&deliberate&&this.exitLock!==e&&keys[e.dir]&&!keys.jump&&!keys.jumpPressed&&this.grace<=0&&
     (p.grounded||p.swimming||this.zeroG)&&Math.abs(p.x-e.x)<33&&Math.abs(p.y-e.y)<19){
    if(this.activeMouth!==e){this.activeMouth=e;this.holdTime=0}
    this.holdTime+=dt
    if(this.holdTime>.19){this.startPipe(near);return}
    p.vx=p.vy=0;p.x+=(e.x-p.x)*dt*15;p.y+=(e.y-p.y)*dt*15
    return
  }
  this.activeMouth=null;this.holdTime=0
  // Scale simulation time uniformly for movement, gravity and jumping.
  // Keep each physics slice short even at the fastest setting.
  const duration=dt*this.pace,parts=Math.ceil(duration*120)
  if(!controlled)for(let i=0;i<parts;i++)stepPlayer(p,r,i&&keys.jumpPressed?{...keys,jumpPressed:false}:keys,duration/parts,this.fx)
  if(!this.den){
   const edge=r.exits.find(a=>crossing(a,p,keys,this.zeroG))
   if(edge){
    if(this.god||!locked(this.state,r,edge)){this.pass(edge);return}
    if(edge.pole){
     p.y=edge.y;p.vy=0;p.perched=p.grounded=false
    }else{p.x=edge.x;p.vx=0}
   }
  }
  // A low ceiling or the recess immediately below a solid overhang blocks
  // detection. Hiding requires a deliberate pause and ends on movement.
  const underCover=p.tunnel||r.beds?.some(a=>Math.abs(a.x-p.x)<26&&Math.abs(a.y-p.y)<5)||r.platforms.some(q=>q.solid&&p.x>q.x-3&&p.x<q.x+q.w+3&&
   q.y+q.h<=p.y-18&&q.y+q.h>=p.y-116)
  const hiding=!this.den&&p.crouching&&p.grounded&&!p.onPole&&underCover&&Math.abs(p.vx)<5&&
   !keys.left&&!keys.right&&!keys.jump&&!keys.throwPressed&&this.throwWait<.36
  this.hideTime=hiding?this.hideTime+dt:0
  p.concealed=this.hideTime>=.28||!this.den&&p.crouching&&!p.onPole&&this.state.abilities.includes('veil')&&!keys.throwPressed&&this.throwWait<.36
  if(p.concealed)this.threat=Math.max(0,this.threat-dt*.75)
  const right=(r.width??960)-7
  if(p.x<7||p.x>right){p.x=clamp(p.x,7,right);p.vx=0}
  if(!keys.touch&&p.grounded&&p.ahead<9&&!p.tunnel&&!keys.down&&(keys.left||keys.right)){
   const x=p.x+p.facing*11
   const gap=r.platforms.some(q=>q.solid&&x>q.x&&x<q.x+q.w&&p.y-q.y-q.h>=18&&p.y-q.y-q.h<32)
   if(gap)this.say('Hold down and move sideways to crawl.',1.6)
  }
  if(this.den){this.rest(dt,keys);return}
  if(p.y>580)return this.lose('You fell between the towers.')
  if(!this.god&&!this.state.abilities.includes('gill')&&p.y>r.water+25){this.air-=dt;if(this.air<=0)return this.lose('You ran out of air.')}else this.air=Math.min(this.maxAir,this.air+dt*6)
  for(const b of r.berries)if(p.food<this.maxLife&&!b.gone&&Math.hypot(p.x-b.x,p.y-b.y+4)<23){
   b.gone=true;this.fx('eat',b.x,b.y-15,'Fruit')
  }
  if(r.pearl&&!this.state.pearls.includes(r.pearlId)&&dist(p,r.pearl)<25){
   this.state.pearls.push(r.pearlId)
   this.p.food=this.maxLife;this.left=Math.min(this.maxTime,this.left+30)
   this.spray(r.pearl.x,r.pearl.y-20,'#ffd696',22,125);this.emit('sound','shelter')
   this.say('Energy cells collected · '+this.state.pearls.length+' / 72. '+(this.unlimited?'Life restored.':'Life restored. Nightfall delayed by 30 s.'),4)
  }
  this.tickEffects(dt)
  updateFauna(r,p,dt,this.fx)
  if(!this.done)subwild.update(this,dt)
  if(!this.done)monsters.update(this,dt,keys,hands.dive,targets)
  if(!p.concealed&&!this.opts.peaceful){
   for(const h of r.fauna.hunters)if(!h.befriended&&!h.dead&&!h.stunned&&h.alert>0){
    this.threat=Math.max(this.threat,clamp((240-dist(h,p))/207,0,1))
   }
  }
 }
 tickEffects(dt){
  for(let i=this.particles.length-1;i>=0;i--){
   const a=this.particles[i];a.vy+=250*dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.life-=dt
   if(a.life<=0)this.particles.splice(i,1)
  }
 }
 get timingBeacon(){return this.state.timingBeacon}
}
