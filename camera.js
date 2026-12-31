// Front layers move together in whole pixels. The distant skyline uses
// its own smaller parallax offset. Short hops stay within a quiet band.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export class RoomCamera {
 constructor(){this.reset({})}
 reset(room){
  this.right=(room.width||960)-960
  this.top=room.top||0
  this.x=this.y=this.u=this.v=0
  this.last=null
 }
 follow(p,t){
  if(!this.right&&!this.top)return false
  const dt=this.last==null?Infinity:t-this.last
  this.last=t
  const snap=dt<0||dt>.3
  const x=clamp(p.x-480,0,this.right)
  const y=clamp(p.y-288,this.top,0)
  if(snap){
   this.u=x;this.v=y
  }else{
   const k=1-Math.exp(-dt*9)
   this.u+=(x-this.u)*k
   // At the two ends let the view settle completely onto the room edge.
   const target=y===0||y===this.top?y:clamp(this.v,y-48,y+48)
   this.v+=(target-this.v)*k
   this.u=clamp(this.u,x-112,x+112)
   this.v=clamp(this.v,y-112,y+112)
  }
  const u=Math.round(this.u),v=Math.round(this.v)
  if(u===this.x&&v===this.y)return false
  this.x=u;this.y=v
  return true
 }
}
