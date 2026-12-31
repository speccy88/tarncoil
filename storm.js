// Day boundaries govern berry regrowth. Water levels belong to the room.
const {min}=Math
const key=(r,i)=>r.id*4+i

// Coprime increments distribute small roosts and feeding grounds differently
// in every district. The first two rooms feed beginners of any diet.
export function batLimit(r,n){
 const patch=(3*r.region+7*r.index)%16
 return min(n,r.id===0?5:r.id===1?3:r.index>=14?1:patch<2?5:patch<5?3:patch<10?2:1)
}
export function init(g){
 g.state.ripens??={}
}
export function restPrompt(g){
 if(g.closing)return g.closing>.68?'Sealed':'Sealing hatch'
 return 'Stay still to sleep'
}
function harvest(g,r){
 for(let i=0;i<r.berries.length;i++){
  const b=r.berries[i]
  if(!b.gone||b.unripe)continue
  const k=key(r,i)
  // A cut stalk spends one day regrowing. Sheltering in a different
  // region still advances all plants. Never extend the timer on a revisit.
  if(!g.state.ripens[k])g.state.ripens[k]=g.state.cycle+2
 }
}
export function sleep(g){
 const s=g.state
 for(const room of g.cache.values())harvest(g,room)
 for(const k in s.ripens)if(s.ripens[k]<=s.cycle+1)delete s.ripens[k]
}
export function enter(g){
 if(g.den)return
 const r=g.current
 for(let i=0;i<r.berries.length;i++){
  const b=r.berries[i]
  if(g.state.ripens[key(r,i)]>g.state.cycle)b.unripe=b.gone=true
 }
}
export function step(g){
 if(g.den)return
 const r=g.current
 for(const b of r.fauna.bats)if(b.hide>0)b.hide=Number.MAX_SAFE_INTEGER
 harvest(g,r)
}
export function draw(c,g){
 if(g.den)return
 const r=g.current
 c.save()
 for(const b of r.berries)if(b.unripe){
  c.fillStyle='#192232';c.fillRect(b.x-3,b.y-10,3,10)
  c.fillStyle='#6e9a94';c.fillRect(b.x-6,b.y-10,5,2)
  c.fillStyle='#96b7af';c.fillRect(b.x,b.y-7,5,2)
 }
 c.restore()
}
