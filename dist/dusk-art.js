// The clock controls both renderers. Distances are in the fixed 960×540
// view, including in shafts whose world coordinates extend above zero.
const {PI,min,max,sin,cos,abs,hypot}=Math
const tau=2*PI
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
function smooth(a,b,v){
 const f=min(1,max(0,(v-a)/(b-a)))
 return f*f*(3-2*f)
}
// Fern's signal is a pair of amber pulses. A cabin answers even if
// the keeper has not yet reached it on this trip.
export function signal(t){
 const k=t%3.6
 return Math.max(0,1-Math.min(Math.abs(k-.18),Math.abs(k-.9))/.18)
}
export function nightFrame(g,t,camera){
 if(!g.darkness||g.unlimited||g.god||g.scene)return null
 const k=min(1,max(0,g.darkness))
 const lantern=min(2,max(0,g.state.purse?.lantern||0))
 const time=reduced?.matches?0:t
 // The lantern buys sight, never extra time. In the last few seconds
 // even the light at the player's feet goes out.
 const radius=(42+386*(1-k))*(1+.25*lantern)*(1+.019*sin(2*time))
 const shelter=g.current.shelter
 const window=shelter?{x:shelter.x-camera.x,y:shelter.y-camera.y-45}:null
 return {k,radius,time,window,seed:(g.current.id%37)*.38,
  x:g.p.x-camera.x,y:g.p.y-camera.y-(g.p.crouching?9:17),
  shade:smooth(0,.90,k),fade:1-smooth(.96,1,k)}
}

// Two irregular contours drift in opposite directions. Paint the space
// outside each one, leaving a clear space for jumps immediately ahead.
const steps=48
const points=Array.from({length:steps},(_,i)=>{
 const a=tau*i/steps
 return {a,x:cos(a),y:sin(a),u:0,v:0}
})
function curtain(c,f,front){
 const {time,seed,radius}=f
 const t=front?time*.47:-time*.39
 for(const p of points){
  const a=p.a
  const d=radius*((front?1.51:1.1)+.18*sin(4*a+t+seed)
    +.105*cos(7*a-1.4*t)+.092*sin(15*a+t*1.8+seed))
  p.u=d*p.x;p.v=d*p.y
 }
 c.beginPath()
 c.rect(-f.x-1,-f.y-1,962,542)
 for(let i=0;i<steps;i++){
  const p=points[i],q=points[(i+1)%steps]
  if(!i){
   const b=points[steps-1]
   c.moveTo((p.u+b.u)/2,(p.v+b.v)/2)
  }
  c.quadraticCurveTo(p.u,p.v,(p.u+q.u)/2,(p.v+q.v)/2)
 }
 c.closePath()
 c.fillStyle=front?'#020208':'#150e28'
 c.globalAlpha=(front?.92:.42)*f.shade
 c.fill('evenodd')
}

// Each feeler has a broad root and a slowly curling tip with a thinner
// second filament. Project along its own axis instead of painting spokes.
function feelers(c,f){
 const {time,seed,radius,k}=f
 c.fillStyle='#070413'
 c.globalAlpha=.79*smooth(.18,.88,k)
 for(let i=0;i<11;i++){
  const a=i*2.39996+seed
  const phase=time*(.51+i%3*.12)+a
  const length=radius*(.84+.17*cos(phase)+.10*cos(i*4))
  const w=min(29,radius*.14)*(.81+.26*sin(phase*.43)+.23*sin(i*8))
  const bend=w*(.60+.72*sin(1.14*phase))
  c.save()
  c.rotate(a+.09*sin(phase))
  c.scale(1,i%2?1:-1)
  c.translate(length,0)
  const d=2.75*radius-length
  c.beginPath()
  c.moveTo(d,-2*w)
  c.bezierCurveTo(.68*d,2*bend,.38*d,-2.65*bend,.14*d,-w*.52)
  c.quadraticCurveTo(.05*d,w*.44,0,-.38*w)
  c.bezierCurveTo(.09*d,w*.94,.24*d,-w,.39*d,-.52*w)
  c.bezierCurveTo(.66*d,-w*.36,.79*d,1.7*w,d,1.15*w)
  c.closePath()
  if(i%3){
   c.moveTo(.58*d,-.28*w)
   c.bezierCurveTo(.43*d,.01*w,.43*d,1.8*bend,.16*d,1.3*bend)
   c.quadraticCurveTo(.38*d,2*bend,.55*d,.06*w)
  }
  c.fill()
  c.restore()
 }
}

// Pairs of eyes slowly open in the margins. They stay put when the player
// moves and shut as the circle of light passes over them.
function watchers(c,f){
 const {k,time,x,y,seed,radius}=f
 const darkness=smooth(.30,.70,k)
 if(!darkness)return
 for(let i=0;i<9;i++){
  const a=i*9.39+seed
  const u=52+(i*283+Math.round(seed*41))%856
  const v=58+(i*177+Math.round(seed*15))%429+2*sin(.8*time+a)
  const light=smooth(1.06,1.58,hypot(u-x,v-y)/radius)
  const blink=smooth(.22,.83,cos(time*.77+a*1.67))
  const open=blink*light*darkness
  if(open<.03)continue
  c.save();c.translate(u-x,v-y)
  c.rotate(.18*sin(a))
  const size=.75+.32*cos(a*.51)
  c.scale(size,size)
  for(const side of [-1,1]){
   const halo=c.createRadialGradient(7*side,0,0,7*side,0,17)
   halo.addColorStop(0,'#e36a81')
   halo.addColorStop(1,'#e36a8100')
   c.fillStyle=halo;c.globalAlpha=.23*open
   c.fillRect(7*side-17,-17,34,34)
   c.fillStyle=i%3?'#fab18d':'#dabdff'
   c.globalAlpha=.8*open
   c.beginPath();c.ellipse(7*side,0,3.3,1.8*blink,-side*.29,0,tau);c.fill()
   c.fillStyle='#22142e';c.fillRect(7*side+(x-u)*.002-.6,-2,1.2,4)
  }
  c.restore()
 }
}

// This layer is composited into the existing sprite texture. The shader
// attenuates ripples and reflections outside the same light radius.
export function drawNight(c,f){
 if(!f)return
 const {x,y,radius,k,shade,time,seed}=f
 c.save()
 const sky=c.createRadialGradient(x,y,0,x,y,1.33*radius)
 sky.addColorStop(0,'#ffc0553a')
 sky.addColorStop(.24,'#ff993d22')
 sky.addColorStop(.42,'#8a48692b')
 sky.addColorStop(.68,'#3120489e')
 sky.addColorStop(1,'#0a0a22f6')
 c.fillStyle=sky;c.globalAlpha=.76*shade+.24*smooth(0,.33,k)
 c.fillRect(0,0,960,540)
 c.translate(x,y)
 // Tiny sparks peel away from the lamp and go out at the boundary.
 c.fillStyle='#ffe09c'
 for(let i=0;i<12;i++){
  const u=(i*.61+time*.36)%1,a=i*5.71+seed+.15*sin(time*2+i)
  const d=(.16+.55*u)*radius
  c.globalAlpha=.76*shade*sin(u*PI)
  c.fillRect(Math.round(cos(a)*d),Math.round(sin(a)*d-u*13),1+i%2,1)
 }
 curtain(c,f,false)
 if(k>.18)feelers(c,f)
 curtain(c,f,true)
 watchers(c,f)
 c.restore()
 // The cabin lamp remains just visible beyond the player's light. Like
 // the rest of the world it vanishes as the final seconds expire.
 if(f.window){
  const {x:u,y:v}=f.window
  const pulse=signal(time)
  const strength=shade*smooth(.50,1.1,hypot(u-x,v-y)/radius)
  if(strength>0){
   c.save()
   c.globalAlpha=strength*(.38+.61*pulse)
   const glow=c.createRadialGradient(u,v,0,u,v,26)
   glow.addColorStop(0,'#ff8b3b')
   glow.addColorStop(1,'#ff8b3b00')
   c.fillStyle=glow;c.fillRect(u-26,v-26,52,52)
   c.fillStyle='#ffe8a4';c.fillRect(u-2,v-3,4,6)
   c.restore()
  }
 }
}
