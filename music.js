import {bank,buildSample} from './instruments.js'
import {themeFor,sceneFor} from './themes.js'
import {compose} from './score.js'

// The entire music bus, including its decaying tails, passes through the
// Music control. Ambience, warnings and footsteps have their own dry paths.
export function createMusic(ac,output,pcm){
 const samples=new Map(),history=new Map()
 const gain=(dest,level)=>{
  const n=ac.createGain()
  n.gain.value=level
  n.connect(dest)
  return n
 }
 const approach=(param,value,seconds)=>param.setTargetAtTime(value,ac.currentTime,seconds)
 const tone=ac.createBiquadFilter()
 tone.type='lowpass';tone.frequency.value=5200;tone.Q.value=-4
 tone.connect(output)
 const space=gain(output,.25)
 // A single diffuse stereo impulse shared by all the instruments. Suppress
 // early reflections enough to keep hammers and quiet syncopations distinct.
 function hall(){
  if(!ac.createConvolver)return true
  const reverb=ac.createConvolver(),rate=ac.sampleRate
  const impulse=ac.createBuffer(2,Math.floor(rate*2.35),rate)
  for(let ch=0;ch<2;ch++){
   const a=impulse.getChannelData(ch)
   let smooth=0,dc=0
   const fall=Math.exp(-3.16/rate)
   let tail=1
   for(let i=Math.floor(rate*(.027+.004*ch));i<a.length;i++){
    smooth+=.26*(Math.random()*2-1-smooth)
    dc+=.012*(smooth-dc)
    tail*=fall
    a[i]=(smooth-dc)*tail*Math.min(1,(i/rate-.026)*29)
   }
  }
  reverb.buffer=impulse
  tone.connect(reverb);reverb.connect(space)
  return true
 }
 // Spread generation across tasks to avoid blocking the touch input loop.
 const tasks=Object.keys(bank).filter(key=>!bank[key].onDemand).map(key=>()=>{
  const buffer=buildSample(pcm,key,12288)
  if(buffer)samples.set(key,buffer)
  return !!buffer
 })
 tasks.splice(7,0,hall)
 let section=null,style='adaptive',mixKey='',due=0,queue=[]
 const layerNames=['harmony','lead','bed','drums']
 function fade(){
  if(!section)return
  approach(section.bus.gain,0,.47)
  for(const src of section.voices)src.stop(ac.currentTime+2.65)
  section=null;queue=[]
 }
 // Two quiet, tempo-locked reflections on the melody alone. No feedback
 // path, so the outgoing section takes its echoes with it when it fades.
 function reflections(source,bus,theme){
  const filter=ac.createBiquadFilter()
  filter.type='lowpass';filter.frequency.value=1560;filter.Q.value=-2
  source.connect(filter)
  for(const [beats,pan,level] of [[.75,-.79,.38],[1.5,.74,.21]]){
   const echo=ac.createDelay(2)
   echo.delayTime.value=beats*60/theme.bpm
   filter.connect(echo)
   const tap=gain(bus,level*theme.space)
   if(ac.createStereoPanner){
    const position=ac.createStereoPanner()
    position.pan.value=pan
    echo.connect(position);position.connect(tap)
   }else echo.connect(tap)
  }
 }
 function start(scene,secret){
  fade()
  const bus=gain(tone,0)
  const layers=Object.fromEntries(layerNames.map(k=>[k,gain(bus,1)]))
  reflections(layers.lead,bus,themeFor(scene))
  const key=scene+(secret?':secret':':open')
  const bar=history.get(key)||0
  section={scene,secret,key,bar,layers,bus,voices:new Set()}
  const solo=themeFor(scene).lead
  if(bank[solo].onDemand&&!samples.has(solo)){
   // Cancel the pending work on a rapid series of teleports. The PCM
   // cache retains a partial buffer so a later visit can resume it.
   const current=section
   function preload(){
    if(current!==section||ac.state==='closed')return
    const buffer=buildSample(pcm,solo,8192)
    if(buffer)samples.set(solo,buffer)
    else setTimeout(preload,5)
   }
   setTimeout(preload,0)
  }
  approach(bus.gain,1,bar?.39:.18)
  due=ac.currentTime+.024
  mixKey=''
 }
 function mix(state){
  if(!section)return
  const {layers,scene,secret}=section
  const {danger,darkness=0,sheltered,concealed,submerged,inPipe}=state
  const alarm=Math.round(danger*12)/12
  const night=sheltered?0:Math.round(darkness*16)/16
  const key=[alarm,night,concealed,submerged,inPipe,style].join('/')
  if(key===mixKey)return
  mixKey=key
  const dark=concealed||inPipe||submerged
  const intensity=1-.72*alarm
  const calm=style==='ambient'
  const cutoff=submerged?640:inPipe?970:concealed?1400:style==='lofi'?3450:5350
  approach(tone.frequency,cutoff*(1-.37*alarm)*(1-.55*night),inPipe?.076:.23)
  approach(space.gain,(themeFor(scene).space+(secret?.2:calm?.09:0))*(dark?.56:1),.45)
  approach(layers.lead.gain,intensity*(dark?.54:1)*(1-night*.76),.18)
  approach(layers.harmony.gain,(1-alarm*.58)*(dark?.58:1)*(1-night*.66),.25)
  approach(layers.bed.gain,(1-alarm*.25)*(dark?.7:1),.38)
  approach(layers.drums.gain,calm||secret?0:(1-alarm*.94)*(dark?.13:1)*(1-night*.94),.13)
 }
 function play(e,when){
  if(!e.note&&!samples.has(e.sample))return
  const instrument=samples.has(e.sample)?e.sample:'keys'
  const b=samples.get(instrument),spec=bank[instrument]
  const src=ac.createBufferSource(),env=gain(section.layers[e.group],0)
  src.buffer=b;src.loop=!!spec.loop
  const rate=e.rate*(spec.root?2**((e.note-spec.root)/12):1)
  src.playbackRate.value=rate
  if(ac.createStereoPanner&&e.pan){
   const pan=ac.createStereoPanner()
   pan.pan.value=e.pan;src.connect(pan);pan.connect(env)
  }else src.connect(env)
  const g=env.gain
  const releaseAt=when+Math.max(e.duration,e.attack+.01)
  const until=releaseAt+e.release
  g.setValueAtTime(0,when)
  g.linearRampToValueAtTime(e.amp,when+e.attack)
  g.linearRampToValueAtTime(e.amp*(instrument==='bass'?.57:spec.loop?.86:1),releaseAt)
  g.linearRampToValueAtTime(0,until)
  const pool=section.voices
  pool.add(src)
  src.onended=()=>pool.delete(src)
  src.start(when)
  src.stop(until+.01)
 }
 function tick(state){
  if(!samples.has('hat'))return
  const now=ac.currentTime,scene=sceneFor(state)
  const secret=!!state.secret
  if(!section||section.scene!==scene||section.secret!==secret)start(scene,secret)
  mix(state)
  // Schedule a fraction of a bar ahead, and skip missed notes after a stall.
  // Continue the same phrase when crossing ordinary rooms of one region.
  if(due<now-.25){queue=[];due=now+.025}
  if(due<now+.34){
   const {events,duration}=compose(scene,section.bar,style,secret)
   for(const e of events)queue.push({...e,time:due+e.offset})
   due+=duration
   section.bar++
   history.set(section.key,(Math.floor((section.bar-1)/4)+1)*4)
  }
  while(queue.length&&queue[0].time<=now+.34){
   const e=queue.shift()
   if(e.time>=now-.065)play(e,Math.max(e.time,now+.008))
  }
 }
 function setStyle(next){
  if(next===style)return
  style=next
  // Keep the bar position through a mode change. The drum bus switches
  // immediately, the new arrangement joins on the next downbeat.
  mixKey=''
 }
 return {tasks,tick,fade,setStyle}
}
