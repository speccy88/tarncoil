// All field voices share the existing effects bus, stereo reflections and mute.
// No independent audio context, timer or playback while the game is paused.
const {sin,PI,min,max,hypot,exp}=Math,TAU=2*PI,SR=18000
const rand=(lo,hi)=>lo+(hi-lo)*Math.random()
const pan=x=>min(.96,max(-.96,x))
let active

// Each district has two types of distant sound and an acoustic scale.
// Silence between calls is randomized separately from the music clock.
const district=[
 ['bellow','flock',.86],['press','gears',.9],['flock','valve',1.06],
 ['glide','flock',.86],['valve','pipe',.76],['gears','flock',.93],
 ['glide','bellow',.72],['chime','rustle',.75],['press','glide',.89],
 ['relay','chime',1.15],['bellow','gears',.78],['rail','pipe',.68],
 ['sluice','flock',.95],['surf','chime',.88],['coil','rail',.98],
 ['pour','press',.82],['calve','glide',1.03],['croak','rustle',.94],
 ['ping','relay',.76],['bones','pipe',.69]
]
// One nearby approach sound at a time, indexed by the creature's species.
// Reusing short dry buffers keeps the CPU budget independent of the swarm.
const movement=[
 ['chitin',.83],['brine',1.36],['wing',1.32],['chitin',.57],
 ['brine',.79],['brine',1.09],['motor',1],['chitin',1.19],
 ['hop',.93],['rustle',1.43],['wing',.57],['chitin',1.51]
]
// Length followed by one or more components with start time, amplitude,
// decay in seconds, initial and final frequencies, and attack in seconds.
// A zero initial frequency selects a filtered noise band.
const voices={
 chitin:[.38,[0,.41,.037,532,239,.003],[0,.81,.046,0,.61,.006],
  [.087,.34,.03,486,314,.004],[.103,.58,.054,0,.47,.006],[.194,.52,.06,0,.28,.012]],
 wing:[.59,[0,.24,.21,119,102,.083],[.015,.23,.18,227,204,.052],
  [.03,.12,.21,345,303,.084],[.07,.78,.126,0,.31,.045],[.27,.59,.09,0,.39,.042]],
 motor:[.61,[0,.31,.2,128,172,.058],[0,.16,.24,383,518,.08],
  [.048,.13,.21,390,524,.098],[.078,.54,.137,0,.22,.05]],
 brine:[.49,[0,.71,.131,0,.18,.044],[.02,.29,.091,146,382,.025],
  [.091,.2,.108,244,591,.025],[.154,.16,.088,320,584,.019]],
 hop:[.36,[0,.47,.104,231,138,.029],[.058,.18,.078,419,284,.018],[.071,.79,.064,0,.27,.034]],
 // Falling water, a receding wave, and rattling glass on the shore.
 sluice:[2.34,[0,.87,.94,0,.21,.15],[.14,.52,.46,0,.59,.087],
  [.47,.1,.062,431,812,.006],[.58,.09,.094,622,1069,.006],[.65,.084,.11,502,976,.004]],
 surf:[3.8,[0,1.65,1.52,0,.065,.71],[.34,.75,.69,0,.263,.39],
  [.9,.62,.66,0,.499,.13],[1.2,.062,.31,1441,1441,.008],[1.39,.041,.43,1922,1921,.011]],
 // Inductive whine with a Doppler shift as a suspended carriage passes.
 coil:[2.85,[0,.45,1.35,80,61,.53],[.01,.24,1.26,161,122,.41],
  [.14,.15,1.13,484,366,.49],[.43,.86,.88,0,.19,.5],[.67,.38,.081,131,94,.009],[.89,.34,.081,125,93,.008]],
 pour:[2.43,[0,.52,.61,116,43,.085],[.1,.8,.7,0,.24,.133],[.39,.55,.114,0,.71,.01],
  [.67,.38,.071,0,.57,.018],[.79,.63,.32,0,.19,.046],[.93,.19,.52,315,314,.017]],
 // A dry fracture followed by the much slower rumble of the glacier.
 calve:[3.13,[0,.7,.079,0,.64,.003],[.017,.21,.18,608,362,.009],[.134,.82,.12,0,.33,.004],
  [.22,.52,.95,88,43,.2],[.27,1.1,.92,0,.06,.39],[.59,.14,.24,221,98,.07]],
 croak:[1.55,[0,.48,.196,432,219,.047],[.006,.23,.15,859,438,.033],[.22,.19,.094,356,221,.037],
  [.46,.43,.168,477,236,.038],[.47,.18,.16,931,477,.026],[.95,.17,.145,393,227,.03]],
 ping:[2.71,[0,.28,.44,700,671,.037],[.014,.15,.46,698,674,.036],[.03,.1,.17,1344,1344,.019],
  [.38,.12,.54,678,671,.046],[.96,.083,.71,673,671,.06],[.51,.22,.67,0,.082,.13]],
 bones:[2.23,[0,.42,.123,512,319,.003],[0,.27,.134,871,610,.006],[.17,.4,.098,703,433,.002],
  [.45,.21,.077,526,383,.002],[.67,.2,.12,439,297,.003],[.77,.17,.55,167,151,.11]],
 step:[.135,[0,.68,.028,157,72,.003],[0,.76,.025,0,.36,.003],[.028,.34,.024,0,.81,.001]],
 scrape:[.196,[0,.81,.078,0,.28,.025],[.043,.42,.06,0,.62,.014]],
 grip:[.28,[0,.66,.041,0,.37,.006],[0,.28,.036,204,135,.004],[.01,.12,.09,536,495,.004]],
 paddle:[.27,[0,.97,.077,0,.15,.029],[.05,.23,.043,172,332,.019],[.115,.14,.091,351,543,.02]],
 rustle:[.59,[0,1,.069,0,.25,.018],[.088,.73,.1,0,.37,.012],[.23,.64,.126,0,.14,.033]],
 press:[2.79,[0,1.8,.65,0,.028,.29],[.12,.42,.68,116,59,.129],[.63,.73,.33,133,41,.01],
  [.64,1.25,.24,0,.182,.012],[.653,.32,.7,307,287,.006],[.68,.13,.42,707,693,.014],[.78,.08,.76,1011,996,.014]],
 gears:[1.52,[0,.63,.25,61,46,.014],[.034,.45,.176,178,144,.009],[.042,1.18,.15,0,.124,.01],
  [.18,.14,.18,867,849,.004],[.316,.35,.19,233,220,.008],[.465,.93,.33,0,.15,.022]],
 valve:[2.01,[0,.32,.16,193,68,.017],[.06,1.42,.61,0,.37,.092],[.21,.15,.56,468,312,.136],
  [.252,.59,.57,0,.085,.23],[.91,.55,.31,0,.217,.061]],
 pipe:[1.71,[0,.51,.3,137,155,.009],[.014,.23,.31,276,315,.024],[.103,.38,.4,182,179,.011],
  [.122,.22,.18,889,796,.008],[.39,.67,.33,0,.026,.082]],
 flock:[1.45,[0,.31,.16,1664,808,.06],[.018,.13,.158,3191,1609,.046],
  [.32,.29,.145,1845,1003,.044],[.56,.19,.24,1441,891,.038],[.88,.14,.19,1427,1286,.083]],
 chime:[3.23,[0,.52,.84,206,204,.04],[.002,.32,.77,211,207,.01],[.005,.22,.95,509,508,.021],
  [.002,.085,.42,1007,990,.011],[.011,.065,.56,1427,1427,.03],[.023,1,.31,0,.098,.013]],
 relay:[1.91,[0,.46,.44,78,67,.034],[.01,.27,.52,157,133,.03],[.24,.22,.36,507,508,.109],
  [.72,.19,.32,757,752,.1],[.78,.3,.23,0,.35,.012]],
 rail:[3.03,[0,1.95,1.65,0,.073,1.25],[.28,.58,1.23,91,71,.53],[.36,.43,1.1,176,143,.68],
  [.84,.32,1.06,438,341,.66],[.52,.16,.84,612,463,.55],[1.02,.88,.98,0,.26,.64]],
 glide:[2.77,[0,.46,.67,236,115,.28],[.11,.34,.77,468,224,.32],
  [.09,.28,.49,703,340,.38],[.18,.64,.92,0,.045,.29],[1.01,.23,.52,134,177,.19]],
 bellow:[3.66,[0,.46,1.19,67,52,.31],[.035,.61,1.28,132,105,.36],
  [.25,.35,1.1,198,156,.42],[.12,.22,.97,270,201,.62],[.4,.57,.84,0,.055,.28]]
}
function bake(s,id){
 let data=s.bank.get(id)
 if(data)return data
 const [length,...layers]=voices[id]
 data=s.ac.createBuffer(1,Math.ceil(length*SR),SR)
 const a=data.getChannelData(0),living=id==='glide'||id==='bellow'||id==='flock'||id==='croak'
 for(const [start,amt,life,from,to,attack] of layers){
  let band=0,low=0,angle=0,level=amt,delta=from-to
  const release=exp(-1/(life*SR)), sweep=exp(-1/(life*.78*SR)),begin=Math.floor(start*SR)
  for(let i=begin;i<a.length;i++){
   const t=(i-begin)/SR
   let v
   if(from){
    const hz=to+delta
    angle+=TAU/SR*(living?hz*(1+.014*sin(17*t)+.024*sin(4*t)):hz)
    delta*=sweep
    v=sin(angle)
   }else{
    band+=to*(Math.random()*2-1-band)
    low+=to*.185*(band-low)
    v=band-low
   }
   a[i]+=v*level*min(1,t/attack,(length-t)*min(36,7/life))
   level*=release
  }
 }
 s.bank.set(id,data)
 return data
}

function play(s,id,position,level,rate,delay=0,to=position){
 const {ac,tone}=s,at=ac.currentTime+.006+delay
 const voice=ac.createBufferSource(),amp=ac.createGain()
 voice.buffer=bake(s,id)
 voice.playbackRate.value=rate
 amp.gain.value=level
 voice.connect(amp)
 if(ac.createStereoPanner){
  const stereo=ac.createStereoPanner()
  stereo.pan.value=pan(position)
  if(position!==to){
   stereo.pan.setValueAtTime(pan(position),at)
   stereo.pan.linearRampToValueAtTime(pan(to),at+voices[id][0]/rate)
  }
  amp.connect(stereo);stereo.connect(tone)
 }else amp.connect(tone)
 voice.start(at)
}
function create(ac,fx){
 const tone=ac.createBiquadFilter()
 tone.type='lowpass';tone.frequency.value=12600;tone.Q.value=.15
 tone.connect(fx)
 return {ac,fx,tone,bank:new Map(),since:0,balance:1,stepAt:0,lastCreep:0,next:0}
}
export function fieldAudio(ac,fx,g){
 if(!g?.current||!g.p||!fx||!ac.createBiquadFilter)return
 if(active?.ac!==ac||active?.fx!==fx)active=create(ac,fx)
 const s=active,r=g.current,p=g.p,now=ac.currentTime
 const scene=district[r.region]
 if(!scene)return
 const submerged=p.y>r.water+25
 const cutoff=submerged?610:g.transit?1030:p.tunnel?1800:g.den?3900:12600
 if(s.cutoff!==cutoff){
  s.tone.frequency.setTargetAtTime(cutoff,now,.073)
  s.cutoff=cutoff
 }
 const entered=s.player!==p||s.r!==r||now-(s.last??now)>.41
 const dx=p.x-s.x,dy=p.y-s.y
 s.x=p.x;s.y=p.y;s.last=now
 if(entered){
  s.player=p;s.r=r;s.since=0
  if(s.area!==r.region||s.next<now){
   s.next=now+rand(2,5.8);s.area=r.region
  }
  return
 }
 if(g.transit||g.closing||g.done)return
 // Accumulate actual travel. A stationary player doesn't produce footsteps,
 // even if pushing against a wall. Mouth transitions reset the step phase.
 const stroke=p.swimming?'paddle':p.onPole?'grip':p.grounded?p.crouching?'scrape':'step':null
 if(stroke){
  const travel=hypot(dx,dy)
  if(travel<54)s.since+=travel
  const dist=p.swimming?58:p.onPole?29:p.crouching?27:34
  if(s.since>=dist&&now>s.stepAt&&!p.concealed){
   s.since%=dist;s.balance*=-1;s.stepAt=now+.104
   const amp=p.swimming?.061:p.crouching?.028:p.onPole?.038:.041
   // Long rooms scroll with the player. Keep their footsteps centered
   // while the camera travels, panning only near the two fixed margins.
   const center=max(480,min((r.width||960)-480,p.x))
   play(s,stroke,(p.x-center)/1060+.047*s.balance,amp*rand(.81,1.09),
    rand(.88,1.09)*(1+s.balance*.049)*([4,7,11,15,18,19].includes(r.region)?.84:1))
  }
 }else s.since=0
 if(g.den)return
 const threat=g.opts?.peaceful?0:g.threat||0
 // The apparent source of an approaching scratch follows the hunter even
 // after breaking eye contact. A short pause in ambient calls leaves it audible.
 if(!g.opts?.peaceful&&now>s.lastCreep){
  let target=null,d=265
  for(const h of r.fauna?.hunters||[]){
   if(h.dead||h.befriended||h.stunned||h.nap||Math.abs(h.vx)<20)continue
   const v=hypot(h.x-p.x,h.y-p.y)
   if(v<d){d=v;target=h}
  }
  let call='rustle',pitch=.76
  for(const m of r.beasts||[]){
   if(m.dead||m.stunned>0||m.mode!=='rest'||hypot(m.vx,m.vy)<20)continue
   const v=hypot(m.x-p.x,m.y-p.y)
   if(v>=d||!movement[m.kind])continue
   d=v;target=m
   const cue=movement[m.kind]
   call=cue[0];pitch=cue[1]*(m.elite?.76:1)
  }
  if(target){
   const x=(target.x-p.x)/181
   play(s,call,x,(.02+.049*(1-d/265))*(1+.4*threat),pitch*rand(.86,1.11),0,x+(target.vx||0)/730)
   s.lastCreep=now+rand(.51,1.28)
  }
 }
 if(now<s.next||threat>.2||p.concealed||g.darkness>.72||(!g.unlimited&&g.left<8))return
 const id=scene[Math.random()<.59?0:1],side=rand(.29,.89)*(Math.random()<.5?-1:1)
 const moving=id==='rail'||id==='glide'||id==='flock'||id==='coil'
 const gain=(id==='flock'?.035:.064)*rand(.78,1.07)*(submerged?.78:1)
 const pitch=scene[2]*rand(.86,1.1)
 play(s,id,side,gain,pitch,0,moving?-side:side*.61)
 if(id==='flock'||id==='gears'||id==='pipe')
  play(s,id,-side*.87,gain*.56,pitch*rand(.69,1.17),rand(.64,1.83))
 s.next=now+rand(9.8,22.8)*(r.hidden?1.43:1)
}
