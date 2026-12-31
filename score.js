import {themeFor,chords,shelterScene} from './themes.js'

// A, answer, interlude and return. Each row covers four bars:
// melody bank, rhythm density, presence of keys, lead mode, sustain level.
// A quiet passage near the middle lets wind, birds and footfalls come through.
const form=[
 [0,.54,.92,1,.78],[4,.79,.75,2,.92],[0,1,.83,3,.54],[4,.86,.94,1,.65],
 [4,.18,.18,0,1],[0,0,0,0,.57],[4,.22,.46,2,1],[0,.67,.71,1,.88],
 [4,1,1,3,.48],[0,.98,.84,2,.64],[4,.46,.62,1,.9],[0,0,.27,0,1]
]
// Beat positions, before swing. Alternate kicks follow the bass pickups.
const patterns={
 spray:  [[0,2.25],[0,1.5,3.25],[1,3],.08],
 swell:  [[0,3.5],[0,2.5,4.5],[1.5,4.5],.045],
 freight:[[0,1.75,2.5],[0,.75,2,3.25],[1,3],.067],
 cast:   [[0,2],[0,2,3.75],[1,3.5],.042],
 climb:[[0,2.5,4],[0,1.5,3],[1.5,3.5],.073],
 fault:[[0,1.25,3.5],[0,2.75,4],[1.75,4.25],.023],
 beacon:[[0,2.75],[0,1.25,2.5],[1.5,3.25],.038],
 lazy: [[0,2.5],[0,1.75,2.5],[1,3],.082],
 press:[[0,1.5,2.75],[0,2,3.5],[1,3],.039],
 skip: [[0,.75,2.5],[0,1.5,2.75],[1,3],.094],
 tide: [[0],[0,2.5],[2],.055],
 hush: [[0],[0,3.5],[2],.051],
 waltz:[[0],[0,2.5],[1.5],.035],
 drip: [[0,3],[0,2.5,4.5],[1.5,4],.057]
}
const alternatives={m:'e',p:'u',u:'m',e:'m',b:'l',l:'b',w:'n',n:'w',f:'g',g:'f',z:'p'}
const low=n=>n<32?n+12:n>45?n-12:n
const between=(x,a,b)=>Math.max(a,Math.min(b,x))
const distant=new Set([4,5,8,9,12,14,17,18,19,20,'hoist','ridge','rigging','cloister','lagoon','ferrite'])

// This function produces a short list of events, never audio at game frame
// rate. Given the same RNG, the same region and play state are reproducible.
export function compose(scene,bar,style='adaptive',secret=false,rng=Math.random){
 const theme=themeFor(scene)
 const {root,bpm,beats,lead,reply,lines,beat}=theme
 const den=scene===shelterScene,soft=den||secret
 const noBeat=style==='ambient'||secret
 const lofi=style==='lofi'
 const phrase=Math.floor(bar/4),pos=bar%4,round=Math.floor(phrase/form.length)
 const [bank,weight,keys,mode,pad]=form[phrase%form.length]
 const part=(bank+(round%2)*4)%8
 const [id,...melody]=lines[part+pos]
 const voicing=round&&phrase%3===1&&alternatives[id]||id
 const [base,...tones]=chords[voicing]
 const bass=low(root+base-12)
 const beatTime=60/bpm
 const events=[]
 const random=(a,b)=>a+rng()*(b-a)
 const add=(group,sample,at,note,amp,pan=0,len=1,attack=.012,release=.32,rate=1)=>{
  if(amp<.0001)return
  const offset=Math.max(0,at*beatTime+random(-.009,.009))
  events.push({group,sample,offset,note,amp:amp*random(.92,1.05),pan,duration:len*beatTime,attack,release,rate})
 }
 const bed=pad*(noBeat?1.18:lofi?.72:1)
 const rhythm=noBeat?0:lofi?.86+weight*.14:weight*(distant.has(scene)?.6:1)
 const groove=rhythm*(den?.29:scene==='wells'&&!lofi?.18:.98)
 const piano=keys*(lofi?1.11:noBeat?.68:.96)
 const [main,alt,snares,swing]=patterns[beat]
 const lag=t=>t%1===.5?t+swing:t
 // Common tones ring across chord changes, but bass notes release early.
 // Split-register fifths leave space at the center for the foreground.
 const padNotes=[root+base,root+tones[1],root+tones[2],root+tones[3]]
 for(let i=0;i<4;i++){
  if(i===2&&phrase%4===1)continue
  add('bed','pad',i*.095,padNotes[i],bed*[.038,.027,.022,.015][i],[.06,-.56,.52,-.21][i],
   beats*.88,bar===0?.76:1.14,1.72)
 }
 const lowStrength=soft?.57:lofi?1.07:1
 const length=beats*(groove>.56?.43:.85)
 add('bed','bass',0,bass,(.033+.032*groove)*lowStrength,0,length,.055,.45)
 if(groove>.48){
  const at=(pos%2?alt:main).at(-1)||beats*.65
  if(at>length&&at<beats-.35){
   const lift=pos===3||rng()<.25
   add('bed','bass',lag(at),lift?bass+12:bass,.047*lowStrength,0,beats-at-.2,.036,.26)
  }
 }
 // Broken, rolled and clipped chords alternate instead of always sounding
 // all four notes on the downbeat. Place the lead in a separate register.
 const chord=den||(!lofi&&phrase%4===2)?'felt':'keys'
 const roll=noBeat||soft||phrase%4===1
 const offset=pos%2===1&&groove>.4?.55:.01
 const inversion=(phrase+round+pos)%4
 const notes=tones.map((v,i)=>root+v+(i===0&&inversion===3?12:0)).sort((a,b)=>a-b)
 for(let i=0;i<4;i++){
  if(i===1&&rng()<.26)continue
  add('harmony',chord,offset+i*(roll?.235:.027),notes[i],
    piano*[.044,.04,.034,.03][i],[-.31,.06,.27,-.08][i],roll?2.7:1.65,.01,.37)
 }
 if(!roll&&groove>.53&&pos%2===0){
  for(const i of [1,3])add('harmony','keys',beats-1+swing+i*.017,notes[i],piano*.024,.22,.59,.24,.33)
 }
 // A melody returns on another instrument, in a different register, or
 // as a short call followed by an echo from the upper chord tones.
 const local=typeof scene==='string'
 const leadType=secret?(local?lead:'glass'):mode===2?reply:mode===3?'keys':lead
 const sparse=mode===3||phrase%4===1
 const lift=leadType==='air'||leadType==='highReed'||leadType==='voidChoir'?1.2:leadType==='wire'?.89:1
 if(mode||secret)for(let j=0;j<melody.length;j+=2){
  if(sparse&&j%4===2&&rng()<.68)continue
  let note=root+12+melody[j+1]
  if(mode===3&&note>=67)note-=12
  if(note>80)note-=12
  const at=melody[j],next=melody[j+2]??beats+.36
  const strength=(j===0?.084:.066)*lift*(soft?.81:1)
  const pan=(mode===2?-.2:.17)+random(-.065,.065)
  add('lead',leadType,lag(at),note,strength,pan,between(next-at,.34,2.9),.008,.42)
 }
 if(!mode||pos===3||secret){
  const note=root+tones[(phrase+pos)%4]
  add('harmony','bloom',.05,note,.036,random(-.68,.68),beats,.3,1)
  if(pos===3||secret)add('lead',secret?'glass':reply,beats-.5,root+tones[2]+12,.027,-.39,1.58,.009,.52)
 }
 if(pos===2&&!soft&&rng()<.48)add('lead',reply,beats-.47,root+tones[1],.036,-.48,1,.012,.38)
 // Light backbeats and softer late offbeats, with space at phrase ends.
 if(groove>0){
  const kicks=pos%2?alt:main
  for(const t of kicks){
   if(t>0&&(groove<.4||rng()<.14))continue
   add('drums','kick',lag(t),0,(t===0?.099:.073)*groove,0,.61,.002,.08,random(.955,1.02))
  }
  for(const t of snares){
   if(pos===3&&t>beats-1.25&&rng()<.45)continue
   add('drums','rim',t+.026,0,.087*groove,.1,.4,.002,.08,random(.81,.95))
   if(groove>.66&&rng()<.26)add('drums','rim',t+.28,0,.026*groove,-.22,.36,.002,.07,.73)
  }
  for(let i=0;i<beats*2;i++){
   if(rng()>(i%2?.9:.49)||groove<.33)continue
   add('drums','hat',lag(i*.5),0,(i%2?.052:.032)*groove,random(-.36,-.13),.32,.001,.04,random(.68,1.05))
  }
 }
 if(!noBeat&&rng()<(lofi?.92:.44))add('harmony','grain',random(0,.72),0,.026,random(-.48,.48),2,.06,.26,random(.72,1.17))
 return {duration:beatTime*beats,events:events.sort((a,b)=>a.offset-b.offset)}
}
