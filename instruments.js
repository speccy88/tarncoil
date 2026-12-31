// Short mono samples shared by all pitches. The scheduler transposes a
// single recording per instrument and applies the phrasing at playback.
const {sin,cos,exp,tanh,PI}=Math
const tau=2*PI
const noise=()=>Math.random()*2-1
const fade=(t,a)=>1-exp(-t/a)
const c4=t=>tau*261.625565*t
// Simulate slow capstan drift and a much shallower fast flutter.
// Phase rather than pitch modulation keeps the vibrato small at every note.
const tape=t=>.34*sin(tau*.68*t)+.062*sin(tau*3.8*t)+.019*sin(tau*8.3*t)

// A differentiated, band-limited noise source for hammers and brushes.
function band(hi,lo){
 let a=0,b=0
 return ()=>{
  a+=hi*(noise()-a)
  b+=lo*(a-b)
  return a-b
 }
}
const instrument=(root,length,make,loop=false)=>({root,length,make,loop})
export const bank={
 keys:instrument(60,4.7,()=>{
  const strike=band(.38,.09)
  return t=>{
   const p=c4(t)+tape(t)
   const tine=sin(p+.63*exp(-6*t)*sin(2.002*p)+.074*sin(p*.997))
   const fork=.115*sin(2.005*p)*exp(-2.1*t)+.09*sin(4.96*p)*exp(-19*t)
   const metal=.15*strike()*exp(-92*t)
   return fade(t,.005)*.89*tanh((.83*tine+.11*sin(.997*p))*exp(-1.03*t)+fork+metal)*
     (.94+.06*cos(tau*3.4*t))
  }
 }),
 // Warm sustained bed and bass. Partial periods are integral over each
 // loop, including the slow detuning, so the seams need no crossfade.
 pad:instrument(57,4,()=>t=>{
  const p=tau*220*t, a=tau*.25*t
  return .38*sin(p+.32*sin(3*a))+.23*sin(p+2*a)+.16*sin(p-3*a)
    +.135*sin(2*p-a+.6*sin(4*a))+.07*sin(3*p+2*a)+.028*sin(5*p-3*a)
 },true),
 bass:instrument(45,2,()=>t=>{
  const p=tau*110*t+.04*sin(tau*t)
  return .85*tanh(.96*sin(p)+.36*sin(p*2+.12)+.19*sin(3*p)+.08*sin(4*p))
 },true),
 kick:instrument(0,.52,()=>{
  const soft=band(.22,.045)
  return t=>fade(t,.003)*tanh(1.2*sin(tau*(52*t+1.76*fade(t,.022)))*exp(-9.8*t)
    +.39*soft()*exp(-47*t)+.19*sin(tau*107*t)*exp(-26*t))
 }),
 rim:instrument(0,.31,()=>{
  const wood=band(.38,.19),brush=band(.68,.35)
  return t=>fade(t,.001)*(.36*sin(tau*212*t)*exp(-27*t)+.22*sin(tau*478*t)*exp(-62*t)
   +.18*sin(tau*995*t)*exp(-105*t)+1.65*wood()*exp(-48*t)+brush()*exp(-17*t))
 }),
 hat:instrument(0,.21,()=>{
  const fuzz=band(.97,.68)
  return t=>fade(t,.0016)*(.94*fuzz()+.042*(sin(20741*t)+sin(32561*t)+sin(14143*t)))*exp(-32*t)
 }),
 felt:instrument(60,4.5,()=>{
  const hammer=band(.19,.04)
  return t=>{
   const p=c4(t)+tape(t)*.54
   const hit=.38*hammer()*exp(-66*t)
   const low=(.53*sin(p)+.21*sin(p*1.0022))*exp(-1.44*t)
   const high=.235*sin(2.001*p)*exp(-2.9*t)+.077*sin(3.007*p)*exp(-5.3*t)+.05*sin(4.02*p)*exp(-16*t)
   return fade(t,.0035)*(low+high+hit)
  }
 }),
 glass:instrument(72,5,()=>t=>{
  const p=2*c4(t)+tape(t)*.76
  return fade(t,.009)*((.56*sin(p)+.18*sin(p*1.0016))*exp(-.97*t)
   +.15*sin(p*2.72)*exp(-2.7*t)+.09*sin(p*3.9)*exp(-5.6*t))
 }),
 nylon:instrument(60,3.4,()=>{
  const finger=band(.36,.11)
  return t=>{
   const p=c4(t)+.26*fade(t,.017)+tape(t)*.43
   const body=.58*sin(p)*exp(-1.78*t)+.27*sin(2.002*p)*exp(-3*t)
   const attack=(.29*sin(3.002*p)+.13*sin(4.008*p))*exp(-6*t)+.36*finger()*exp(-64*t)
   return fade(t,.0027)*(body+attack+.13*sin(.996*p)*exp(-2*t))
  }
 }),
 wire:instrument(60,4.6,()=>t=>{
  const p=c4(t)+tape(t)*.93
  return fade(t,.007)*(.55*sin(p+.42*sin(3.04*p)*exp(-4*t))*exp(-1.28*t)+
   .17*sin(1.006*p)*exp(-2.7*t)+.21*sin(2.02*p)*exp(-2.44*t)+
   .106*sin(3.67*p)*exp(-4.25*t)+.053*sin(6.2*p)*exp(-8*t))
 }),
 air:instrument(60,5,()=>{
  const breath=band(.18,.045)
  return t=>{
   const p=c4(t)+.17*fade(t,.11)*sin(tau*4.7*t)+tape(t)
   const env=fade(t,.19)*exp(-.83*t)*(.94+.06*sin(tau*2.33*t))
   return env*(.67*sin(p)+.16*sin(2*p+.1)+.046*sin(3*p)+.2*breath())
  }
 }),
 bloom:instrument(60,3.2,()=>t=>{
  const p=c4(t)+tape(t)
  const env=exp((t<1.87?2.55:-4.1)*(t-1.87))
  return fade(t,.25)*env*(.5*sin(p)+.24*sin(p*.996)+.2*sin(2.007*p)+.045*sin(3.01*p))
 }),
 // Occasional surface noise between phrases. No repeating vinyl loop.
 grain:instrument(0,1.8,()=>{
  const tapeNoise=band(.45,.12)
  let pop=0
  return t=>{
   pop*=.79
   if(Math.random()<.00075)pop+=noise()*.52
   return (.21*tapeNoise()+pop)*sin(PI*t/1.8)**2
  }
 })
}

export function buildSample(pcm,key,budget){
 const {length,make,loop}=bank[key]
 return pcm('music:'+key,length,()=>{
  const fn=make()
  if(loop)return fn
  // Round only the loudest transient peaks in the sampled instruments.
  return t=>{
   const v=fn(t)*Math.min(1,(length-t)*25)
   return Math.abs(v)<=.9?v:Math.sign(v)*(.9+.1*tanh((Math.abs(v)-.9)*10))
  }
 },1,budget)
}

// Only render these voices on entering their district. The restored room's
// instrument takes priority over timbres for undiscovered areas.
const solo=(length,make)=>({...instrument(60,length,make),onDemand:true})
Object.assign(bank,{
 suspension:solo(4.1,()=>{
  const pick=band(.31,.11)
  return t=>{
   const p=c4(t)+tape(t)*.6+.36*fade(t,.04)
   return fade(t,.004)*(.56*sin(p)*exp(-1.12*t)+.19*sin(p*2.012)*exp(-2.4*t)
    +.184*sin(p*4.06)*exp(-4.5*t)+.22*pick()*exp(-45*t))
  }
 }),
 guyWire:solo(5.1,()=>t=>{
  const p=c4(t)+.72*fade(t,.23)+tape(t)*1.35
  return fade(t,.071)*exp(-.76*t)*(.49*sin(p)+.21*sin(.995*p)
   +.19*sin(2.88*p)*exp(-1.86*t)+.088*sin(5.73*p)*exp(-2.4*t))
 }),
 highReed:solo(4.8,()=>{
  const air=band(.22,.05)
  return t=>{
   const p=c4(t)+.24*fade(t,.27)*sin(28*t)+tape(t)*.56
   return fade(t,.128)*exp(-.82*t)*(.62*sin(p)+.24*sin(3*p)*exp(-1.3*t)
    +.11*sin(2*p)+.15*air())
  }
 }),
 hollowBone:solo(2.1,()=>{
  const mallet=band(.17,.08)
  return t=>{
   const p=c4(t)+.4*fade(t,.008)
   return fade(t,.003)*(.68*sin(p)*exp(-3.2*t)+.23*sin(2.61*p)*exp(-8.2*t)
    +.18*sin(4.21*p)*exp(-14*t)+.57*mallet()*exp(-70*t))
  }
 }),
 reservoir:solo(3.3,()=>t=>{
  const p=c4(t)-1.95*fade(t,.029)+tape(t)*.8
  return fade(t,.011)*(.62*sin(p)*exp(-1.79*t)
    +.14*sin(1.49*p)*exp(-3.3*t)+.22*sin(3.013*p)*exp(-3.7*t))
 }),
 voidChoir:solo(6.2,()=>t=>{
  const p=c4(t)+tape(t)*.5
  const a=.38+.16*sin(3*t)
  return fade(t,.41)*exp(-.54*t)*(.36*sin(p)+.25*sin(.997*p)+.18*sin(1.002*p)
   +a*.28*sin(2*p)+(.9-a)*.29*sin(3*p)+.081*sin(4.01*p))
 }),
 receiver:solo(3.7,()=>t=>{
  const p=c4(t)+tape(t)*.48
  return fade(t,.013)*exp(-1.65*t)*(.56*sin(p+.25*sin(2*p))+.18*sin(1.008*p)
   +.094*sin(p*3.99)*exp(-4*t))*(.85+.15*cos(tau*7*t))
 }),
 porcelain:solo(5.25,()=>t=>{
  const p=c4(t)+tape(t)*.52
  return fade(t,.009)*(.52*sin(p)*exp(-.98*t)+.19*sin(1.003*p)*exp(-1.52*t)
   +.14*sin(2.39*p)*exp(-2.32*t)+.084*sin(4.86*p)*exp(-3.67*t))
 }),
 fracture:solo(3.7,()=>t=>{
  const p=c4(t)+tape(t)*1.5
  return fade(t,.016)*exp(-1.55*t)*(.6*sin(p+.88*sin(1.42*p)*exp(-3*t))
   +.17*sin(1.013*p)+.12*sin(2.02*p))*(.81+.19*sin(42*t+.76*sin(22*t)))
 }),
 prism:solo(3.4,()=>t=>{
  const p=c4(t)+.33*fade(t,.01)
  return fade(t,.006)*exp(-1.77*t)*(.54*sin(p+.59*sin(2*p)*exp(-3*t))
   +.19*sin(2.001*p)+.114*sin(4.003*p)*exp(-3.2*t))
 }),
 resonator:solo(5.2,()=>t=>{
  const p=c4(t)+tape(t)+.11*sin(21*t)
  return fade(t,.125)*exp(-.7*t)*(.57*sin(p)+.12*sin(1.004*p)
   +.16*sin(1.997*p)*exp(-1.2*t)+.14*sin(3.04*p)*exp(-.88*t))
 }),
 relay:solo(2.5,()=>t=>{
  const p=c4(t)+tape(t)*.37+.08*sin(9*t)
  return fade(t,.004)*exp(-2.34*t)*.78*tanh(1.1*sin(p)+.13*sin(3*p)+.16*sin(2*p))
 })
})

// The new solo voices share the deferred PCM budget. Their replies use
// the common bank so a rapid map hop only schedules one new instrument.
Object.assign(bank,{
 seedHarp:solo(3.6,()=>{
  const scrape=band(.31,.07)
  return t=>{
   const p=c4(t)+.32*fade(t,.017)+tape(t)*.41
   const strings=.57*sin(p)*exp(-1.85*t)+.25*sin(2.004*p)*exp(-3.1*t)+.12*sin(5.012*p)*exp(-9.6*t)
   return fade(t,.004)*(strings+.27*scrape()*exp(-72*t)+.11*sin(.998*p)*exp(-1.6*t))
  }
 }),
 seaGlass:solo(5.3,()=>{
  const bow=band(.15,.06)
  return t=>{
   const p=c4(t)+tape(t)*.54
   return fade(t,.166)*exp(-.64*t)*(.46*sin(p)+.32*sin(1.003*p)+.13*sin(2.653*p)*exp(-.87*t)+.05*bow())
  }
 }),
 railTine:solo(3.3,()=>t=>{
  const p=c4(t)+tape(t)*1.1
  const reed=sin(p+.68*exp(-4*t)*sin(3*p))
  return fade(t,.004)*exp(-1.83*t)*(.64*reed+.19*sin(1.008*p)+.11*sin(p*1.99)*exp(-3.6*t))
 }),
 bronze:solo(5.1,()=>{
  const clack=band(.28,.1)
  return t=>{
   const p=c4(t)+tape(t)*.29
   const ring=.17*sin(2.425*p)*exp(-1.42*t)+.095*sin(4.16*p)*exp(-2.35*t)
   return fade(t,.007)*(.54*sin(p)*exp(-.79*t)+.16*sin(.994*p)*exp(-1.33*t)+ring+.27*clack()*exp(-44*t))
  }
 }),
 frostFlute:solo(5.8,()=>{
  const breath=band(.26,.037)
  return t=>{
   const p=c4(t)+tape(t)*.84+.16*sin(26*t)*fade(t,.53)
   return fade(t,.169)*exp(-.74*t)*(.72*sin(p)+.082*sin(2.01*p)+.062*sin(3*p)*exp(-.6*t)+.24*breath())
  }
 }),
 bogOcarina:solo(4.2,()=>{
  const air=band(.12,.04)
  return t=>{
   const p=c4(t)+tape(t)*.35-1.83*fade(t,.073)+.11*sin(31*t)
   return fade(t,.084)*exp(-1.2*t)*(.79*sin(p)+.17*sin(2*p)*exp(-1.6*t)+.2*air())
  }
 }),
 pulseEcho:solo(3.8,()=>t=>{
  const p=c4(t)+tape(t)*.44
  const signal=.62*sin(p+.41*sin(1.5*p)*exp(-5*t))+.18*sin(2.002*p)
  return fade(t,.016)*exp(-1.69*t)*signal*(.83+.17*cos(38*t))
 }),
 ossuary:solo(6.2,()=>t=>{
  const p=c4(t)+tape(t)*.7
  const pipes=.44*sin(p)+.23*sin(1.004*p)+.13*sin(1.996*p)+.094*sin(3.005*p)
  return fade(t,.249)*exp(-.49*t)*pipes*(.88+.12*sin(3.7*t))
 })
})
