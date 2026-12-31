// Simulate the real input handlers and a single update per physics frame.
import {test,beforeEach} from 'node:test'
import assert from 'node:assert/strict'
import {createPlayer,stepPlayer} from '../dist/player.js'

class Control extends EventTarget{
 constructor(touch){
  super()
  this.dataset={touch};this.style={}
  const flags=new Set()
  this.classList={add:k=>flags.add(k),remove:k=>flags.delete(k),contains:k=>flags.has(k),
   toggle:(k,v)=>v?flags.add(k):flags.delete(k)}
  this.pointers=new Set()
 }
 getBoundingClientRect(){return {left:0,top:0,width:100,height:100}}
 setPointerCapture(id){this.pointers.add(id)}
 hasPointerCapture(id){return this.pointers.has(id)}
 releasePointerCapture(id){this.pointers.delete(id)}
}
const ui={base:new Control(),move:new Control(),nub:new Control()}
const jump=new Control('jump'),rock=new Control('throw'),use=new Control('use'),swap=new Control('swap')
globalThis.window=new EventTarget()
globalThis.document=Object.assign(new EventTarget(),{
 body:new Control(),getElementById:id=>ui[id],querySelectorAll:()=>[jump,rock,use,swap]
})
globalThis.matchMedia=()=>({matches:true})
const {keys,enable,consume,keyboard}=await import('../dist/input.js')
beforeEach(()=>enable(true))
function send(el,type,props={}){
 const {target,...rest}=props
 const event=Object.assign(new Event(type,{cancelable:true}),rest)
 if(target)Object.defineProperty(event,'target',{value:target})
 el.dispatchEvent(event)
 return event.defaultPrevented
}
const point=(el,type,pointerId,x=0,y=0)=>send(el,type,{pointerId,pointerType:'touch',
 clientX:50+x*38,clientY:50+y*38})
const steer=(x,y)=>point(window,'pointermove',1,x,y)
const down=(el,id)=>point(el,'pointerdown',id)

test('One thumb climbs deliberately, balances and aims while the other jumps',()=>{
 const p=createPlayer(150,400),pole={x:150,top:260,bottom:400}
 const room={platforms:[{x:0,y:400,w:960,h:140,solid:true}],poles:[pole]}
 const tick=n=>{while(n--){stepPlayer(p,room,keys,.8/120);consume()}}
 assert(down(ui.move,1))
 steer(.7,-.7);assert(keys.touch&&keys.right&&keys.up&&!keys.poleIntent)
 tick(1);assert(!p.onPole)
 steer(.1,-.9);tick(220);assert(p.perched&&p.onPole===pole)
 steer(.9,.7);assert(keys.right&&keys.down&&!keys.poleIntent)
 tick(600);assert(p.perched&&p.onPole===pole&&p.y===pole.top)
 down(jump,2);tick(1);assert(!p.onPole&&p.vy<0&&p.vx>0)
 assert(keys.jump&&!keys.jumpPressed)
 point(window,'pointerup',2);assert(keys.right&&!keys.jump)
 point(window,'pointerup',1);assert(!keys.touch&&!keys.right)
})

test('Joystick thresholds resist thumb jitter, a second stick contact and unintentional grabs',()=>{
 down(ui.move,1)
 steer(.28,-.46);assert(!keys.up&&!keys.right&&!keys.poleIntent)
 steer(.9,-.6);assert(keys.right&&keys.up&&!keys.poleIntent)
 steer(.25,-.8);assert(keys.poleIntent)
 steer(.58,-.63);assert(keys.poleIntent)
 down(ui.move,4);point(window,'pointermove',4,-.9,0);point(window,'pointerup',4)
 assert(keys.touch&&keys.poleIntent&&keys.right)
 steer(.84,-.58);assert(!keys.poleIntent)
 steer(.24,-.38);assert(!keys.up&&keys.right)
 steer(.2,0);assert(!keys.right)
})

test('Horizontal steering alone clears a low passage in either direction',()=>{
 const room={platforms:[
  {x:0,y:400,w:960,h:140,solid:true},
  {x:200,y:300,w:90,h:78,solid:true}
 ],poles:[]}
 down(ui.move,1)
 for(const direction of [1,-1]){
  const p=createPlayer(245-direction*96,400)
  steer(direction,0)
  assert(keys.touch&&!keys.up&&!keys.down)
  let entered=false
  for(let n=0;n<250;n++){
   stepPlayer(p,room,keys,.8/120)
   if(p.tunnel){assert(p.crouching);entered=true}
  }
  assert(entered&&direction*(p.x-245)>60&&!p.crouching)
 }
})

test('Multi-touch interruption releases only its owner, including on WebKit touch-only cancellation',()=>{
 down(ui.move,1);steer(-.85,0)
 down(jump,2);down(rock,3)
 assert(keys.jump&&keys.throw&&keys.left)
 point(window,'pointercancel',3);assert(!keys.throw&&keys.left&&keys.jump)
 send(window,'lostpointercapture',{pointerId:1,target:ui.base})
 assert(keys.left)
 send(window,'lostpointercapture',{pointerId:1,target:ui.move})
 assert(!keys.touch&&!keys.left&&keys.jump)
 down(ui.move,1);steer(-.85,0)
 send(ui.move,'touchcancel',{targetTouches:[]})
 assert(!keys.touch&&!keys.left&&keys.jump)
 send(jump,'touchend',{targetTouches:[]})
 assert(!keys.jump)
 down(ui.move,1);steer(1,0);assert(keys.right)
 send(window,'blur')
 assert(!keys.right&&!keys.touch&&!keys.jumpPressed&&!keys.throwPressed)
 assert(!ui.move.hasPointerCapture(1))
})

test('Game controls suppress default touch gestures even on a prolonged hold',()=>{
 down(ui.move,1);steer(.98,-.1)
 down(use,3);consume()
 for(const target of [ui.move,jump,rock,use,swap]){
  for(const name of ['touchstart','touchmove','touchend','dblclick','gesturechange','gestureend'])
   assert(send(target,name,{targetTouches:[{}]}))
 }
 for(const name of ['selectstart','dragstart','gesturestart','contextmenu'])assert(send(document,name))
 assert(keys.use&&keys.right&&!keys.usePressed)
 send(window,'pagehide');assert(!keys.touch&&!keys.use)
})

test('Input resets preserve keyboard support and partial capture fallback',()=>{
 const old=ui.move.setPointerCapture
 ui.move.setPointerCapture=()=>{throw Error('unavailable')}
 try {
  down(ui.move,1);steer(.98,0);assert(keys.right&&keys.touch)
  keyboard({code:'KeyW',preventDefault(){}},true)
  assert(keys.up&&keys.poleIntent)
  point(window,'pointercancel',1);assert(keys.up&&!keys.touch&&!keys.right)
  enable(false);assert(!keys.up)
  down(ui.move,1);steer(.99,0);assert(!keys.right)
 }finally{ui.move.setPointerCapture=old}
})

test('Repositioning the visual joystick respects its safe bounds without moving on initial touch',()=>{
 const old=ui.move.getBoundingClientRect
 ui.move.getBoundingClientRect=()=>({left:26,top:20,width:270,height:200})
 try {
  point(ui.move,'pointerdown',1,6,4)
  assert.equal(ui.base.style.left,'170px')
  assert.equal(ui.base.style.top,'100px')
  assert(keys.touch&&!keys.right&&!keys.down)
  steer(5,4)
  assert(keys.left&&!keys.down)
  send(window,'orientationchange')
  assert.equal(ui.base.style.left,'')
  assert(!keys.touch&&!keys.left)
 }finally{ui.move.getBoundingClientRect=old}
})

test('Tap swaps once while cancellation or losing focus leaves both hands untouched',()=>{
 down(ui.move,1);steer(.98,0)
 down(swap,2)
 assert(!keys.swapPressed&&keys.right)
 point(window,'pointerup',2)
 assert(keys.swapPressed&&!keys.dropPressed&&keys.right)
 consume()
 send(swap,'touchend',{targetTouches:[]})
 assert(!keys.swapPressed)
 down(swap,3);point(window,'pointercancel',3)
 assert(!keys.swapPressed&&!keys.dropPressed&&keys.right)
 down(swap,4);send(window,'blur')
 assert(!keys.swapPressed&&!keys.dropPressed&&!swap.classList.contains('holding'))
 for(const [code,action] of [['KeyQ','swapPressed'],['KeyR','dropPressed']]){
  keyboard({code,preventDefault(){}},true)
  assert(keys[action])
  keyboard({code,preventDefault(){}},false)
  consume()
 }
})
