// Project world-space lamps into the visible part of the camera. The
// portrait crop scrolls independently from the camera in long rooms.
import {signal} from './dusk-art.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))

export function project(b,camera,layout){
 const {width:w,height:h,pan,touch,portrait}=layout
 const f=h/540
 const x=(b.target.x-camera.x)*f-pan
 const y=(b.target.y-camera.y-16)*f
 const r=clamp(h*.037,16,27)
 const edge=r+3
 // On landscape phones the thumbs obscure both bottom corners. Keep
 // the lamp in the clear and let its pointer indicate the true direction.
 const thumb=touch&&!portrait&&(x<165||x>w-170)
 const bar=!portrait&&(x<190||x>w-224)
 const lo=bar?Math.min(h*.29,70+r):edge
 const hi=thumb?Math.max(h*.48,h-166-r):h-edge
 const rise=['plate','charge','statue','nest'].includes(b.kind)?87:b.kind==='cabin'?65:46
 const X=clamp(x,edge,w-edge)
 const Y=clamp(y-Math.max(r*1.8,rise*f),lo,hi)
 const off=x<0||y<0||x>w||y>h
 const angle=Math.atan2(Y-y,X-x)*180/Math.PI+90
 return {x:X,y:Y,angle,off}
}
export function point(el,b,g,camera,layout){
 const visible=!!b?.target&&!g.done&&!g.scene&&!g.transit&&!g.closing&&!g.capture
 if(!visible){
  if(!el.hasAttribute('hidden'))el.setAttribute('hidden','')
  return
 }
 const pos=project(b,camera,layout)
 const pulse=g.opts.flashes?signal(g.t):0
 const d=Math.hypot(g.p.x-b.target.x,g.p.y-b.target.y)
 if(el.hasAttribute('hidden'))el.removeAttribute('hidden')
 el.style.transform='translate3d('+Math.round(pos.x)+'px,'+Math.round(pos.y)+'px,0) translate(-50%,-50%)'
 el.style.opacity=d<48?.22:pos.off?.85:.89+.11*pulse
 el.style.setProperty('--flare',(3+7*pulse).toFixed(1)+'px')
 el.lastElementChild.style.transform='rotate('+Math.round(pos.angle)+'deg)'
}
