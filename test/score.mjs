import test from 'node:test'
import assert from 'node:assert/strict'
import {compose} from '../dist/score.js'
import {themes,shelterScene} from '../dist/themes.js'
import {regions} from '../dist/world.js'
import {bank,buildSample} from '../dist/instruments.js'

test('Each location has its own theme and a reproducible two-phrase melody',()=>{
 assert.deepEqual(themes.map(t=>t.name),['Menu',...regions.map(r=>r.name),'Shelter'])
 assert.equal(new Set(themes.map(t=>JSON.stringify(t.lines.map(row=>row.slice(1))))).size,themes.length)
 for(const t of themes){
  assert.equal(t.lines.length,8)
  for(const row of t.lines)assert.equal(row.length%2,1)
 }
})
test('Two complete forms per theme and style stay in time, with valid samples and intentional rests',()=>{
 for(const i of themes.keys()){
  for(const style of ['adaptive','ambient','lofi','secret']){
   const secret=style==='secret'
   let rhythm=0
   for(let bar=0;bar<96;bar++){
    const {duration,events}=compose(i,bar,secret?'adaptive':style,secret,()=>.45)
    let previous=0
    for(const e of events){
     assert(e.offset>=previous&&e.offset<duration,themes[i].name+' bar '+bar+' '+e.sample)
     previous=e.offset
     assert(bank[e.sample])
     assert(e.pan>=-1&&e.pan<=1&&e.duration>0&&e.rate>0&&e.amp>0&&e.amp<1)
     if(bank[e.sample].root)assert(e.note>20&&e.note<99)
     if(e.group==='drums')rhythm++
    }
    if(style==='adaptive'&&bar===20)assert(!events.some(e=>e.group==='drums'||e.group==='lead'))
   }
   if(secret||style==='ambient')assert.equal(rhythm,0)
   else assert(rhythm>0)
  }
 }
})
test('Synthesized voices are finite and fit inside the sample range',()=>{
 for(const key of Object.keys(bank)){
  buildSample((id,length,make)=>{
   const sample=make()
   let peak=0
   for(let i=0;i<length*24000;i++)peak=Math.max(peak,Math.abs(sample(i/24000)))
   assert(peak>.002&&peak<=1,key+' peak '+peak)
  },key,Infinity)
 }
})

import {subregions} from '../dist/subregions.js'
import {sceneFor,themeFor} from '../dist/themes.js'
test('Each subregion selects its own melody and instrument, including when switching within a region',()=>{
 const leads=new Set(),motifs=new Set()
 for(const s of subregions){
  const state={region:s.region,subregionId:s.id}
  const scene=sceneFor(state)
  assert.equal(scene,s.id)
  assert.equal(sceneFor({...state,sheltered:true}),shelterScene)
  const theme=themeFor(scene)
  leads.add(theme.lead)
  motifs.add(JSON.stringify(theme.lines))
  for(const style of ['adaptive','ambient','lofi']){
   let solo=0
   for(let bar=0;bar<48;bar++){
    const {duration,events}=compose(scene,bar,style,false,()=>.45)
    for(const e of events){
     assert(bank[e.sample]&&e.offset>=0&&e.offset<duration)
     if(e.sample===theme.lead)solo++
    }
   }
   assert(solo>0,s.name+' '+style)
  }
 }
 assert.equal(leads.size,12)
 assert.equal(motifs.size,12)
})

import {frontierData} from '../dist/frontier-data.js'
import {fieldAudio} from '../dist/field-audio.js'

test('Every new region selects a distinct deferred lead and keeps the shelter separate',()=>{
 const instruments=new Set()
 for(const [i,[name]] of frontierData.entries()){
  const region=i+12,scene=sceneFor({region})
  const {lead}=themeFor(scene)
  assert.equal(themeFor(scene).name,name)
  assert.equal(themeFor(sceneFor({region,sheltered:true})).name,'Shelter')
  assert.notEqual(scene,shelterScene)
  assert(bank[lead].onDemand)
  const phrase=compose(scene,0,'lofi',false,()=>.41)
  assert(phrase.events.some(e=>e.sample===lead))
  assert(phrase.events.some(e=>e.group==='drums'))
  instruments.add(lead)
 }
 assert.equal(instruments.size,8)
})

test('Each district renders a field voice and footsteps within the existing effects bus',()=>{
 // Collect a little more than the maximum delay before a district's first
 // ambient sound. Sample data is validated without a live browser AudioContext.
 const played=[],buffers=new Set(),fx={}
 const ac={
  currentTime:0,
  createBiquadFilter(){
   return {frequency:{setTargetAtTime(){}},Q:{},connect(dest){assert.equal(dest,fx)}}
  },
  createGain(){return {gain:{},connect(){}}},
  createBuffer(ch,n){
   assert.equal(ch,1)
   const data=new Float32Array(n)
   buffers.add(data)
   return {data,getChannelData:()=>data}
  },
  createBufferSource(){
   return {playbackRate:{},connect(){},start(at){
    assert(Number.isFinite(at)&&at>=ac.currentTime)
    assert(this.playbackRate.value>0)
    played.push(this.buffer.data)
   }}
  }
 }
 for(let region=0;region<12+frontierData.length;region++){
  const p={x:790,y:400,grounded:true},current={region,width:1580,water:600}
  const g={p,current,left:100,threat:0,opts:{peaceful:true}}
  played.length=0
  fieldAudio(ac,fx,g)
  ac.currentTime+=.3;p.x+=36
  fieldAudio(ac,fx,g)
  assert.equal(played.length,1,'footstep in '+region)
  for(let i=0;i<22;i++){
   ac.currentTime+=.3
   fieldAudio(ac,fx,g)
  }
  assert(played.length>=2,'distant voice in '+region)
  assert(played[1].length>played[0].length)
 }
 for(const data of buffers){
  let peak=0
  for(const x of data)peak=Math.max(peak,Math.abs(x))
  assert(peak>0&&Number.isFinite(peak))
 }
})

test('Nearby wildlife announces its approach, respects peaceful mode and falls silent after defeat',()=>{
 const fx={},calls=[]
 const ac={
  currentTime:1,
  createBiquadFilter(){return {frequency:{setTargetAtTime(){}},Q:{},connect(){}}},
  createGain(){return {gain:{},connect(){}}},
  createBuffer(ch,n){
   const data=new Float32Array(n)
   return {data,getChannelData:()=>data}
  },
  createBufferSource(){
   return {playbackRate:{},connect(){},start(){
    assert(this.playbackRate.value>0)
    assert(this.buffer.data.some(x=>x))
    calls.push(this.buffer.data)
   }}
  }
 }
 const p={x:500,y:360}
 const m={x:450,y:363,vx:69,vy:0,mode:'rest',stunned:0}
 const g={p,current:{region:13,water:600,beasts:[m]},opts:{peaceful:true},left:3}
 function tick(){ac.currentTime+=.3;fieldAudio(ac,fx,g)}
 tick();m.kind=0;tick()
 assert.equal(calls.length,0)
 g.opts.peaceful=false
 for(let kind=0;kind<12;kind++){
  m.kind=kind
  tick()
  assert.equal(calls.length,kind+1)
  m.dead=true
  for(let i=0;i<5;i++)tick()
  assert.equal(calls.length,kind+1)
  m.dead=false
 }
 m.mode='warning';tick()
 assert.equal(calls.length,12)
})


test('Dusk layers fade with the timer, cabin and mute controls, without a live audio device',async t=>{
 const calls=[],queue=[]
 let ac,tick
 const param=()=>({value:0,setTargetAtTime(value){assert(Number.isFinite(value));this.value=value},
   setValueAtTime(){},linearRampToValueAtTime(){}})
 const node=()=>({connect(dest){this.dest=dest}})
 class Audio {
  constructor(){ac=this;this.state='running';this.currentTime=0;this.destination={}}
  createGain(){return {...node(),gain:param()}}
  createDelay(){return {...node(),delayTime:param()}}
  createBiquadFilter(){return {...node(),frequency:param(),Q:param()}}
  createBuffer(ch,n,rate){
   const data=Array.from({length:ch},()=>new Float32Array(n))
   return {duration:n/rate,getChannelData:i=>data[i]}
  }
  createBufferSource(){return {...node(),playbackRate:{...param(),value:1},stop(){},start(at=0){
   assert(at>=0&&this.playbackRate.value>0)
   calls.push(this)
  }}}
  async close(){this.state='closed'}
  async suspend(){this.state='suspended'}
 }
 t.mock.method(globalThis,'setInterval',fn=>{tick=fn;return 1})
 t.mock.method(globalThis,'setTimeout',fn=>queue.push(fn))
 const prior=globalThis.AudioContext
 globalThis.AudioContext=Audio
 t.after(()=>{if(prior)globalThis.AudioContext=prior;else delete globalThis.AudioContext})
 const {default:sound}=await import('../dist/sound.js')
 sound.set(true,false);sound.start()
 while(queue.length)queue.shift()()
 const loops=calls.filter(c=>c.loop)
 assert.equal(loops.length,2)
 const drone=loops.find(c=>c.dest.gain.value===0)
 assert(drone)
 const mono=drone.buffer.getChannelData(0),right=drone.buffer.getChannelData(1)
 let energy=0
 for(let i=0;i<mono.length;i++)energy+=((mono[i]+right[i])*.5)**2
 assert(energy/mono.length>.01)
 sound.update(1,.3,0)
 const level=drone.dest.gain.value
 assert(level>0)
 sound.update(1,.9,0)
 assert(drone.dest.gain.value>level)
 ac.currentTime=1;tick()
 const whispers=calls.filter(c=>c.buffer.duration===2.1)
 assert.equal(whispers.length,2)
 assert(whispers[0].dest.dest.gain.value>0)
 sound.set(true,true,'ambient')
 const entry=calls.length
 sound.update(1,.9,0,true)
 assert.equal(drone.dest.gain.value,0)
 assert.equal(whispers[0].dest.dest.gain.value,0)
 assert.equal(calls.length-entry,2)
 ac.currentTime=12;tick()
 assert.equal(calls.filter(c=>c.buffer.duration===2.1).length,2)
 sound.update(1,0,0,false)
 assert.equal(drone.dest.gain.value,0)
 const before=calls.length
 sound.play('coin');sound.play('purchase');sound.play('dusk')
 assert.equal(calls.length-before,6)
 sound.set(false,true)
 ac.currentTime=32;tick();sound.play('coin')
 assert.equal(calls.length-before,6)
})
