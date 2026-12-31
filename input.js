const $=id=>document.getElementById(id)
export const keys={}
const mapping={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',Space:'jump',KeyZ:'jump',KeyX:'throw',KeyF:'throw',KeyE:'use',ShiftLeft:'use',ShiftRight:'use',KeyQ:'swap',KeyR:'drop'}
const held=new Map(),pointers=new Map()
let stick=null,cx=0,cy=0,r=50,vertical=false
const pad=$('move'),nub=$('nub'),base=$('base')
let active=false
const buttons=[...document.querySelectorAll('[data-touch]')]
export function isTouch(){return document.body.classList.contains('touch')}
export function detectTouch(){document.body.classList.toggle('touch',matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0)}
function press(action,id){
 if(!keys[action]&&['jump','throw','use','swap','drop'].includes(action))keys[action+'Pressed']=true
 held.set(id,action);sync()
}
function sync(){
 const values=new Set(held.values())
 for(const k of Object.values(mapping))keys[k]=values.has(k)
 keys.touch=stick!==null
 keys.poleIntent=vertical||held.has('KeyW')||held.has('KeyS')||held.has('ArrowUp')||held.has('ArrowDown')
 for(const b of buttons)b.classList.toggle('held',!!keys[b.dataset.touch])
}
export function consume(){keys.jumpPressed=keys.throwPressed=keys.usePressed=keys.swapPressed=keys.dropPressed=false}
function center(){
 stick=null;vertical=false
 held.delete('joyX');held.delete('joyY')
 pad.classList.remove('steering')
 nub.style.transform='translate(-50%,-50%)'
 base.style.left=base.style.bottom=base.style.top=''
}
export function reset(){
 for(const [id,{el,timer}] of pointers){
  if(timer){clearTimeout(timer);el.classList.remove('holding')}
  if(el.hasPointerCapture?.(id))el.releasePointerCapture(id)
 }
 pointers.clear();held.clear();consume();center();sync()
}
export function enable(val){active=val;reset()}
export function keyboard(e,down){
 const key=mapping[e.code]
 if(!key||!active)return false
 if(down)press(key,e.code);else {held.delete(e.code);sync()}
 e.preventDefault();return true
}
function axis(id,value,negative,positive,start,stop){
 const dir=value<0?negative:positive
 if(Math.abs(value)>=(held.get(id)===dir?stop:start))held.set(id,dir)
 else held.delete(id)
}
function drag(e) {
 if(e.pointerId!==stick)return
 const x=e.clientX-cx,y=e.clientY-cy,len=Math.hypot(x,y),scale=Math.min(1,r/Math.max(1,len))
 nub.style.transform='translate(-50%,-50%) translate('+x*scale+'px,'+y*scale+'px)'
 const dx=x*scale/r,dy=y*scale/r
 axis('joyX',dx,'left','right',.32,.23)
 axis('joyY',dy,'up','down',.54,.42)
 // Diagonal movement still works in water and in the air. To *start*
 // climbing, the thumb must turn further toward vertical than horizontal.
 vertical=held.has('joyY')&&Math.abs(dy)>Math.abs(dx)*(vertical?1:1.25)
 sync()
}
function suppress(e){if(e.cancelable)e.preventDefault()}
function down(e){
 if(!active)return
 suppress(e)
 const el=e.currentTarget,id=e.pointerId
 if(pointers.has(id)||el===pad&&stick!==null)return
 pointers.set(id,{el,type:e.pointerType})
 // Window capture listeners below also handle a drag off the control in
 // web views where the browser has denied explicit pointer capture.
 try{el.setPointerCapture(id)}catch{}
 if(el.dataset.touch==='swap'){
  // Wait for release so a long press drops the original item, without
  // swapping twice. Pointer cancellation must never discard an object.
  const entry=pointers.get(id)
  el.classList.add('holding')
  entry.timer=setTimeout(()=>{
   if(!active||entry!==pointers.get(id))return
   entry.dropped=true
   keys.dropPressed=true
   el.classList.remove('holding')
  },580)
  return
 }
 if(el!==pad){press(el.dataset.touch,id);return}
 stick=id;pad.classList.add('steering')
 const rect=base.getBoundingClientRect()
 cx=rect.left+rect.width/2;cy=rect.top+rect.width/2;r=rect.width*.38
 if(Math.hypot(e.clientX-cx,e.clientY-cy)>rect.width*.65) {
  const outer=pad.getBoundingClientRect()
  cx=e.clientX;cy=e.clientY
  // Keep a floating base out of the system gesture strip without
  // inventing a direction when the thumb touches near a boundary.
  const inset=(v,extent,size)=>Math.max(0,Math.min(extent-size,v-size/2))+'px'
  base.style.left=inset(cx-outer.left,outer.width,rect.width)
  base.style.top=inset(cy-outer.top,outer.height,rect.height)
  base.style.bottom='auto'
 }
 drag(e)
}
function release(id,completed=false){
 const pos=pointers.get(id)
 if(!pointers.delete(id))return
 if(pos.timer){
  clearTimeout(pos.timer)
  pos.el.classList.remove('holding')
  if(completed&&!pos.dropped)keys.swapPressed=true
 }
 if(id===stick)center()
 held.delete(id);sync()
}
function up(e){
 // Ignore a stale loss of implicit capture from a child element.
 if(e.type==='lostpointercapture'&&pointers.get(e.pointerId)?.el!==e.target)return
 release(e.pointerId,e.type==='pointerup')
}
function finishTouches(e){
 if(e.type==='touchend')suppress(e)
 // Some interruptions provide only a TouchEvent. Leave the other thumb,
 // keyboard and pen alone if another control is still being held.
 if(e.targetTouches?.length!==0)return
 for(const [id,p] of pointers)if(p.type==='touch'&&p.el===e.currentTarget)release(id,e.type==='touchend')
}
for(const control of [pad,...buttons]){
 control.addEventListener('pointerdown',down)
 // These surfaces use pointer input exclusively. Cancel WebKit's native
 // long-press, callout and synthesized double-tap gestures on them only.
 for(const type of ['touchstart','touchmove','gesturechange','gestureend','dblclick'])
  control.addEventListener(type,suppress,{passive:false,capture:true})
 for(const type of ['touchend','touchcancel'])control.addEventListener(type,finishTouches,{passive:false,capture:true})
}
window.addEventListener('pointermove',drag,true)
for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,up,true)
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')document.body.classList.add('touch')},true)
for(const event of ['contextmenu','selectstart','dragstart','gesturestart'])document.addEventListener(event,suppress,{passive:false})
for(const event of ['blur','orientationchange','pagehide'])window.addEventListener(event,reset)
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
detectTouch()
