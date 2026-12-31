import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startIntro,startEnding,scene,renderScene,journalEntries} from '../dist/journey.js'
import {translate} from '../dist/locale.js'

function story(hero='wanderer',journal={links:{},notes:[]}){
 const signals=[]
 return {state:{journal},hero,p:{invuln:0},signals,emit(kind,value){if(kind==='sound')signals.push(value)}}
}

// Preserve whole caption strings so their localized equivalent can be checked.
function draw(g){
 const captions=new Set(),glows=[]
 let depth=0
 const finite=(...coords)=>assert(coords.every(Number.isFinite))
 const c={
  fillText(words,x,y,w){finite(x,y,w);captions.add(words)},
  measureText(){return {width:0}},
  beginPath(){},stroke(){},fill(){},
  arc:finite,scale:finite,translate:finite,rotate:finite,lineTo:finite,
  fillRect:finite,moveTo:finite,quadraticCurveTo:finite,
  save(){depth++},restore(){assert(--depth>=0)},
  createLinearGradient(...v){finite(...v);return {addColorStop(){}}},
  createRadialGradient(...v){finite(...v);glows.push(v);return {addColorStop(){}}}
 }
 renderScene(c,g)
 assert.equal(depth,0)
 return {words:[...captions],glows}
}
test('Fern sends two light pulses, the dark arrives, and the skippable opening ends without taking health',()=>{
 const g=story()
 startIntro(g)
 const lines=new Set(),timing=[]
 for(let i=0;i<18*60;i++){
  if([11,31,54].includes(i)){
   const {glows}=draw(g)
   timing.push(Math.max(...glows.filter(([x,y])=>x===601&&y===152).map(v=>v[5])))
  }
  if(i%60===30){
   const {words}=draw(g)
   lines.add(words[0])
   for(const wordsToCheck of words)assert.notEqual(translate(wordsToCheck),wordsToCheck)
  }
  scene(g,{},1/60)
 }
 if(g.scene)scene(g,{},1/60)
 assert(!g.scene)
 assert(timing[0]>timing[1]&&timing[2]>timing[1])
 assert.equal(lines.size,4)
 assert.match([...lines].join(' '),/Fern.*beacon.*voice.*six tools/)
 assert.deepEqual(g.signals,['confirm','confirm','gate','confirm','confirm'])
 startIntro(g);scene(g,{jumpPressed:true},1/120);assert(!g.scene)
})
test('All three keepers respond to dusk and every station and link choice has French dialogue',()=>{
 for(let who=0;who<3;who++){
  const g=story()
  g.scene={kind:'talk',age:1,index:0,b:{who,note:-1}}
  const day=draw(g).words
  g.darkness=.7
  const dusk=draw(g).words
  assert.notEqual(dusk[1],day[1])
  assert.match(dusk[1],/dark|voices|beacon/)
  const check=new Set([...day,...dusk])
  for(const index of [0,1]){
   g.scene={...g.scene,done:true,index}
   for(const line of draw(g).words)check.add(line)
  }
  for(const line of check)assert.notEqual(translate(line),line,line)
 }
 for(let note=0;note<12;note++){
  const g=story()
  g.scene={kind:'note',age:1,b:{who:-1,note}}
  const {words}=draw(g)
  for(const line of words.slice(0,2))assert.notEqual(translate(line),line,line)
 }
})
test('Either two linked keepers or three records unlock both lantern circuits, and each ending reaches the journal',()=>{
 for(const n of [0,1,2,3])for(const linked of [0,1,2,3]){
  const notes=Array.from({length:n},(_,i)=>i),links={0:2,1:2,2:2}
  for(let i=0;i<linked;i++)links[i]=1
  const g=story('glider',{notes,links})
  startEnding(g)
  assert.equal(g.scene.count,n>=3||linked>=2?3:2)
 }
 const endings=new Set()
 for(const hero of ['wanderer','otter','galago','stoat','glider'])for(const index of [0,1,2]){
  const g=story(hero,{notes:[0,1,2],links:{0:1,1:1}})
  startEnding(g)
  g.scene.kind='route';g.scene.gate=3
  const route=draw(g)
  for(const line of route.words)assert.notEqual(translate(line),line,line)
  g.scene={kind:'arrival',age:1,index}
  const caption=draw(g).words[0]
  assert.match(caption,/Fern/)
  assert.notEqual(translate(caption),caption)
  endings.add(caption)
  g.state.journal.ending=index
  assert(journalEntries(g).at(-1).endsWith(caption))
 }
 assert.equal(endings.size,3)
})
