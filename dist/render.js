import * as monsters from './monsters.js'
import {shrine,shrineImage} from './shrine-art.js'
import {statue} from './abilities.js'
import {paintCanal,canalLights} from './canal.js'
import {zone,drawZone} from './zones.js'
import {RoomCamera} from './camera.js'
export const camera=new RoomCamera()
import {prepareScenery,skyline,visitor,details,fruit} from './habitat.js'
import * as ecology from './ecology.js'
import * as hands from './hands.js'
import * as shop from './shop.js'
import {nightFrame,drawNight,signal} from './dusk-art.js'
import * as storm from './storm.js'
import * as grip from './grip.js'
import * as journey from './journey.js'
import * as forms from './forms.js'
import * as climate from './climate.js'
import * as tides from './tides.js'
import * as wild from './wild.js'
import * as heights from './heights.js'
import * as brood from './brood.js'
import * as subwild from './subwild.js'
import {prepareLand,paintLand,markEdges,landMotion,landPlants} from './subart.js'
import {drawDistance} from './distance.js'
import { drawBackdrop, drawTerrain } from './terrain.js'
import { drawFauna } from './fauna.js'
import { drawPlayer } from './player.js'
import { shelterArt, fittings, lamps, edgeLights } from './passage-art.js'

// Terrain and distant structures are only uploaded on room entry. The third
// texture holds the animated sprites. Lighting, dusk and water run per pixel.
export const shader = `
struct Frame {
  time: f32, shade: f32, water: f32, shift: f32,
  hero: vec2f, radius: f32, hurt: f32,
  tint: vec3f, fade: f32,
};
@group(0) @binding(0) var bg: texture_2d<f32>;
@group(0) @binding(1) var fg: texture_2d<f32>;
@group(0) @binding(2) var sprites: texture_2d<f32>;
@group(0) @binding(3) var<uniform> f: Frame;
@vertex fn vertex(@builtin(vertex_index) i:u32) -> @builtin(position) vec4f {
  let positions = array<vec2f,3>(vec2f(-1.,-1.),vec2f(3.,-1.),vec2f(-1.,3.));
  return vec4f(positions[i],0.,1.);
}
fn noise(p:vec2f) -> f32 {
  var a=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
fn scene(p:vec2f) -> vec3f {
  let i=clamp(vec2i(p),vec2i(0),vec2i(959,539));
  let b=vec2i(vec2f(9.+p.x*.98125+f.shift,p.y));
  let far=textureLoad(bg,clamp(b,vec2i(0),vec2i(959,539)),0).rgb;
  let near=textureLoad(fg,i,0);
  let unit=textureLoad(sprites,i,0);
  let beam=sin(p.x*.019+p.y*.009+sin(f.time*.22))*.5+.5;
  let mist=.024+.05*pow(beam,4.)*(1.-p.y/580.);
  let back=mix(far,f.tint,mist);
  let lit=mix(back,near.rgb,near.a);
  return mix(lit,unit.rgb,unit.a);
}
@fragment fn pixel(@builtin(position) pos:vec4f)->@location(0) vec4f {
  let p=pos.xy;
  let uv=p/vec2f(960.,540.)-.5;
  let away=length(p-f.hero);
  let sun=1.-f.shade*smoothstep(.25,1.2,away/f.radius);
  let t=f.time;
  let wave=sin(t*2.4+p.x*.043)+.6*sin(t*3.1-p.x*.121);
  let depth=p.y-f.water-wave;
  let dry=scene(p);
  var col=dry;
  if(depth>0.) {
    let row=floor(depth*.55);
    let k=noise(vec2f(row,floor(t*10.)));
    let jitter=sin(row*3.5+t*3.)*3.+sin(row*1.4-t*2.)*4.+12.*(k-.5);
    let reflected=scene(vec2f(p.x+jitter,f.water-depth*.97-2.+k*5.));
    let refracted=scene(vec2f(p.x+.26*jitter,p.y));
    let water=mix(vec3f(.017,.045,.096),f.tint,.24*exp(-depth/58.));
    col=mix(mix(refracted,reflected,.28),water,min(.57,.19+depth*.0039));
    let ink=textureLoad(sprites,clamp(vec2i(p),vec2i(0),vec2i(959,539)),0);
    col=mix(col,ink.rgb,ink.a*.68);
    let glint=noise(vec2f(floor(p.x/10.+t*2.),row));
    col+=f.tint*max(0.,glint-.94)*exp(-depth*.022)*2.;
  }
  if(abs(depth)<.79){ col+=f.tint*(.32+.17*wave); }
  col=mix(dry,col,sun);
  let edge=dot(uv,uv);
  col+=mix(vec3f(.07,.109,.125),vec3f(.17,.098,.021),f.shade)*exp(-away*.028);
  col*=1.-.74*edge;
  col+=vec3f(.93,.11,.19)*edge*f.hurt;
  return vec4f(max(vec3f(0.),col*f.fade),1.);
}`
function layer(){
 const el=document.createElement('canvas')
 el.width=960;el.height=540
 const c=el.getContext('2d');c.imageSmoothingEnabled=false
 return c
}
const bg=layer(),fg=layer(),dyn=layer()
let canvas,room,gpu,ctx,offset=0,starting=false,readback=false,params=new Float32Array(12)
export let backend='Initializing'
export async function initRenderer(el) {
 if(starting)return
 starting=true
 canvas=el
 try{
  if(!navigator.gpu)throw Error('Browser does not expose WebGPU')
  const a=await navigator.gpu.requestAdapter({powerPreference:'high-performance'})
  if(!a)throw Error('No WebGPU adapter')
  const d=await a.requestDevice()
  const format=navigator.gpu.getPreferredCanvasFormat()
  const code=d.createShaderModule({code:shader})
  const pipeline=await d.createRenderPipelineAsync({layout:'auto',vertex:{module:code,entryPoint:'vertex'},fragment:{module:code,entryPoint:'pixel',targets:[{format}]},primitive:{topology:'triangle-list'}})
  const g=canvas.getContext('webgpu')
  g.configure({device:d,format,alphaMode:'opaque'})
  const textures=[0,1,2].map(()=>d.createTexture({size:[960,540],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}))
  const buffer=d.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  const group=d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[...textures.map((tex,binding)=>({binding,resource:tex.createView()})),{binding:3,resource:{buffer}}]})
  gpu={d,g,buffer,pipeline,group,textures}
  d.lost.then(()=>{ if(gpu?.d===d)fallback() })
  d.onuncapturederror=e=>{console.warn('GPU',e.error);if(gpu?.d===d)fallback()}
  if(room)uploadRoom()
  backend='WebGPU'
 }catch(e){console.info(e.message);fallback()}
}
function fallback(){
 gpu=null
 let c=canvas.getContext('2d',{alpha:false})
 if(!c){const n=canvas.cloneNode();canvas.replaceWith(n);canvas=n;c=n.getContext('2d',{alpha:false})}
 c.imageSmoothingEnabled=false
 ctx=c; backend='Canvas 2D'
}
function copy(src,index,x=0,y=0){
 const target={texture:gpu.textures[index]}
 if(!readback)try{
  gpu.d.queue.copyExternalImageToTexture({source:src.canvas,origin:[x,y]},{...target,premultipliedAlpha:false},[960,540])
  return
 }catch{readback=true}
 gpu.d.queue.writeTexture(target,src.getImageData(x,y,960,540).data,{bytesPerRow:3840},[960,540])
}
function uploadRoom(){copy(bg,0);uploadView()}
function uploadView(){copy(fg,1,camera.x,camera.y-(room.top||0))}
// Retain only the two most recent panoramas at full resolution.
const panoramas=new Map()
function zoneAsset(id){
 if(panoramas.has(id))return panoramas.get(id)
 const asset={image:null},img=new Image()
 asset.ready=new Promise(done=>{
  img.onload=()=>done(asset.image=img)
  img.onerror=()=>done(null)
 })
 img.src=id==='canal'?'assets/fern-canal.webp':'assets/zones/'+id+'.webp'
 panoramas.set(id,asset)
 if(panoramas.size>2)panoramas.delete(panoramas.keys().next().value)
 return asset
}
function paintZone(c,r,place,img){
 const crop=1+[.04,.22,.12,0,.28][r.index%5]
 const w=960*crop,h=540*crop
 c.save()
 c.imageSmoothingEnabled=true
 if(r.index%2){c.translate(960,0);c.scale(-1,1)}
 c.drawImage(img,(960-w)*((r.id*7)%13)/12,(540-h)*.6,w,h)
 const mist=c.createLinearGradient(0,0,0,540)
 mist.addColorStop(0,'#11132716')
 mist.addColorStop(.55,place.color+'27')
 mist.addColorStop(1,r.palette[3]+'82')
 c.fillStyle=mist;c.fillRect(0,0,960,540)
 c.restore()
}
let scenery,land
export function setupRoom(r,beacon){
 room=r
 camera.reset(r)
 const w=r.width||960,h=r.height||540
 if(fg.canvas.width!==w||fg.canvas.height!==h){
  fg.canvas.width=w;fg.canvas.height=h
  fg.imageSmoothingEnabled=false
 }
 fg.setTransform(1,0,0,1,0,-(r.top||0))
 shrineImage(statue(r))
 const plan=scenery=prepareScenery(r,beacon)
 const scene=land=prepareLand(r,plan)
 if(r.den)shelterArt(bg,fg,r)
 else {
  if(!scene?.asset.image)drawBackdrop(bg,room)
  drawTerrain(fg,room)
  if(scene)markEdges(fg,scene)
 }
 if(plan){
  const place=zone(r)
  const asset=r.id===0?zoneAsset('canal'):place?zoneAsset(place.id):scene?.asset||plan.art
  const paint=()=>{
   if(r.id===0){paintCanal(bg,asset.image);plan.canal=true}
   else if(place)paintZone(bg,r,place,asset.image)
   else if(scene)paintLand(bg,scene)
   else skyline(bg,plan)
  }
  if(asset.image)paint()
  else asset.ready.then(image=>{
   // A late download must never paint the next room after a warp.
   if(!image||plan!==scenery)return
   paint()
   if(gpu)try{copy(bg,0)}catch(e){console.warn(e);fallback()}
  })
 }
 fittings(fg,r)
 if(gpu){try{uploadRoom()}catch(e){console.warn(e);fallback()}}
}
function glow(c,x,y,r,col,a){
 const grd=c.createRadialGradient(x,y,0,x,y,r)
 grd.addColorStop(0,col);grd.addColorStop(1,col+'00')
 c.globalAlpha=a;c.fillStyle=grd;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1
}
function line(c,color,width,...pts){
 c.beginPath();c.moveTo(pts[0],pts[1])
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function oval(c,x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
// At full height the pale seed heads sit just below the ears. The short
// front fronds leave enough of the crouching silhouette visible to steer.
function reeds(c,r,t,front){
 for(const {x,y} of r.beds||[]){
  for(let i=front?1:0;i<22;i+=2){
   const u=(i*13%23)/11-1,a=x+u*24
   const h=(front?9:19)+(i*19+x)%15
   const tip=a+u*7+Math.sin(t*1.3+i*.22+x)*2.4
   const ink=front?'#0a101b':i%4?'#1d3133':'#18212a'
   line(c,ink,2.4,a,y,a+u*2,y-h*.62,tip,y-h)
   line(c,ink,1.3,a,y-4,tip+Math.sin(i*6)*9,y-h*.74)
   if(!front&&i%6===0){
    line(c,r.tint+'ab',1.4,tip,y-h+5,tip+u*2,y-h-2)
    oval(c,tip+u*2,y-h-1,1.1,2,'#ecf3ca')
   }
  }
 }
}
function shadow(c,g,t){
 const v=room.fauna?.sky
 if(v){
  // The shadow on the ground broadens as the animal lines up a dive.
  const focus=v.mode==='aim'?Math.min(1,v.clock/1.7):v.mode==='dive'?1:0
  const x=v.x+(v.tx-v.x||0)*focus
  const s=145+focus*56
  const band=c.createLinearGradient(x-s,0,x+s,0)
  band.addColorStop(0,'#09081900');band.addColorStop(.5,focus>.5?'#07031875':'#09071e36');band.addColorStop(1,'#07031800')
  c.fillStyle=band;c.fillRect(x-s,camera.y,s*2,540)
 }
 if(g.threat>.08&&!g.opts.peaceful){
  const darkness=c.createRadialGradient(g.p.x,g.p.y,64,g.p.x,g.p.y,590)
  darkness.addColorStop(0,'#10091b00');darkness.addColorStop(1,'#0b041892')
  c.globalAlpha=g.threat*(.84+.13*Math.cos(t*6.1))
  c.fillStyle=darkness;c.fillRect(camera.x,camera.y,960,540);c.globalAlpha=1
 }
}
// The scarf catches the light of two small lantern seeds. They answer
// the cabin lamps without turning the player into a permanent light source.
function scarfLight(c,g,t){
 const p=g.p
 if(p.hidden||p.concealed||g.closing||g.capture||g.scene)return
 const grace=g.god?0:Math.min(1,p.invuln*2)
 const lit=!!g.opts.signal&&!g.god
 const x=Math.round(p.x),y=Math.round(p.y-(p.crouching||p.tunnel?9:18))
 if(grace||lit||g.timingBeacon){
  const light=g.timingBeacon?'#ffb346':grace?'#ffcf80':'#ffa452'
  glow(c,x,y,34+grace*10,light,g.timingBeacon?.53:.19+grace*.36)
 }
 if(grace){
  // A steady arc replaces the rapid disappearance of the whole sprite.
  c.save();c.globalAlpha=grace*.81;c.lineWidth=1.45
  c.strokeStyle=g.hurt?'#ffb9aa':'#ffdf9e'
  c.beginPath();c.ellipse(x,y,21,p.tunnel?10:22,0,Math.PI*.79,Math.PI*1.21)
  c.stroke();c.beginPath();c.ellipse(x,y,21,p.tunnel?10:22,0,-.21*Math.PI,.21*Math.PI)
  c.stroke();c.restore()
 }
 if(!lit||p.tunnel||p.swimming||g.den)return
 const tick=g.opts.flashes?t:0,k=signal(tick)
 for(let i=0;i<2;i++){
  const dx=-p.facing*(14+6*i)+Math.sin(tick*2+i)*2
  const u=Math.round(x+dx),v=Math.round(y-10-6*i+Math.cos(tick*2.7+i)*2)
  const size=i===0?3:2
  glow(c,u,v,7+k*5,'#ffad45',.58+.24*k)
  c.fillStyle='#9b4828';c.fillRect(u-1,v-1,size+2,size+2)
  c.fillStyle=i===0?'#fff6c5':'#ffdc7b';c.fillRect(u,v,size,size)
 }
}
function sprites(c,g,t){
 const {p,particles,timingBeacon}=g
 c.clearRect(0,0,960,540)
 if(g.scene&&['intro','dive','arrival','route'].includes(g.scene.kind)){
  journey.renderScene(c,g);return
 }
 c.save()
 c.translate(-camera.x,-camera.y)
 drawZone(c,room,t)
 if(scenery?.canal)canalLights(c,g,t,fg.canvas)
 else{
  visitor(c,scenery,g,t)
  if(land)landMotion(c,land,g,t,fg.canvas)
  else drawDistance(c,g,t,fg.canvas)
 }
 shadow(c,g,t)
 if(land)landPlants(c,land,t)
 details(c,scenery,g,t,false)
 reeds(c,room,t,false)
 lamps(c,g,t)
 shrine(c,g,t)
 if(room.pearl&&!g.state.pearls.includes(room.pearlId)){
  const x=room.pearl.x,y=room.pearl.y-23+2*Math.sin(t*2)
  glow(c,x,y,26,'#ffd89c',.64)
  oval(c,x,y,7,7,'#533649');oval(c,x,y,6,6,'#f0a470')
  oval(c,x-1,y-1,5,5,'#ffdc9b');oval(c,x-2,y-3,2.5,2.5,'#fffbee')
  for(let i=0;i<4;i++)oval(c,x+Math.sin(i*6+t*1.6)*10,y-((i*5+t*14)%28),1,1,'#fff4bf')
 }
 if(room.relic){
  const x=room.relic.x,y=room.relic.y-33+Math.sin(t*2)*4
  const color=room.region===9&&timingBeacon?'#bcd5e9':'#ffda89'
  glow(c,x,y,75,color,.58);oval(c,x,y,9,13,'#181929')
  line(c,color,3,x,y-22,x+13,y,x,y+22,x-13,y,x,y-22);oval(c,x,y,3,4,color)
 }
 for(const [i,b] of room.berries.entries())if(!b.gone)fruit(c,room,b,i,t)
 if(!room.den){
  journey.draw(c,g)
  tides.draw(c,g)
  wild.draw(c,g)
  heights.draw(c,g)
 }
 forms.draw(c,g)
 if(!room.den){
  shop.draw(c,g,t)
  ecology.draw(c,g)
 }
 drawFauna(c,room,t)
 subwild.draw(c,g)
 if(!room.den)monsters.draw(c,g)
 if(!room.den)climate.draw(c,g)
 scarfLight(c,g,t)
 if(g.closing){
  const k=Math.min(1,g.closing*2)
  drawPlayer(c,{...p,curl:k,sleeping:k>.48,crouching:true,tuck:k},t)
 }else if(p.concealed){
  c.save();c.globalAlpha=.51;drawPlayer(c,p,t);c.restore()
  // A dim ring at the feet remains readable in the deepest shadow.
  c.strokeStyle='#89f4cd99';c.lineWidth=1;c.beginPath()
  c.ellipse(p.x,p.y-2,15+Math.sin(3*t),3,0,0,Math.PI*2);c.stroke()
 }else drawPlayer(c,p,t)
 hands.draw(c,g)
 if(!p.hidden)brood.draw(c,g)
 details(c,scenery,g,t,true)
 reeds(c,room,t,true)
 for(const a of particles){c.fillStyle=a.color;c.globalAlpha=Math.min(1,a.life*3);c.fillRect(a.x,a.y,a.size,a.size)}
 c.globalAlpha=1
 if(!room.den)heights.overlay(c,g,scenery)
 storm.draw(c,g)
 if(!g.scene)edgeLights(c,g,t)
 grip.draw(c,g)
 c.restore()
 if(g.scene)journey.renderScene(c,g)
}
function cpu(g,t,night){
 const c=ctx,y=room.water-camera.y
 c.globalAlpha=1;c.drawImage(bg.canvas,Math.round(-9-offset),0,978,540)
 c.drawImage(fg.canvas,-camera.x,(room.top||0)-camera.y);c.drawImage(dyn.canvas,0,0)
 if(g.scene)return
 if(y<540){
  c.fillStyle='#15365569';c.fillRect(0,y,960,540-y)
  c.fillStyle='#a0e5efb0'
  for(let i=0;i<960;i+=4)c.fillRect(i,y+Math.round(Math.sin(i*.04+t*3)),4,1)
  for(let i=0;i<59;i++){c.fillStyle='#90e5ea48';c.fillRect((i*174+t*11)%960,y+1+(i*77)%Math.max(1,539-y),4+i%20,1)}
 }
 drawNight(c,night)
 if(g.hurt){c.globalAlpha=.25*g.hurt;c.fillStyle='#df4b70';c.fillRect(0,0,960,540);c.globalAlpha=1}
 const fade=g.fade*(night?.fade??1)
 if(fade<1){c.globalAlpha=1-fade;c.fillStyle='#000';c.fillRect(0,0,960,540);c.globalAlpha=1}
}
export function render(g,t){
 if(!room)return
 const moved=camera.follow(g.p,t)
 sprites(dyn,g,t)
 const night=nightFrame(g,t,camera)
 offset=room.den?0:(g.p.x/(room.width||960)-.5)*15
 if(gpu){
  try{
   if(moved)uploadView()
   drawNight(dyn,night)
   copy(dyn,2)
   const {d,g:context,buffer,pipeline,group}=gpu
   const rgb=parseInt(room.tint.slice(1),16)
   params.set([t,night?.shade??0,room.water-camera.y,offset,g.p.x-camera.x,
    night?.y??g.p.y-camera.y-18,night?.radius??1,g.hurt,((rgb>>16)&255)/255,((rgb>>8)&255)/255,(rgb&255)/255,g.fade*(night?.fade??1)])
   if(g.scene)params.set([t,0,600,offset,-1000,-1000,1,0,0,0,0,1])
   d.queue.writeBuffer(buffer,0,params)
   const cmd=d.createCommandEncoder()
   const pass=cmd.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),clearValue:[0,0,0,1],loadOp:'clear',storeOp:'store'}]})
   pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.draw(3);pass.end()
   d.queue.submit([cmd.finish()])
   return
  }catch(e){console.warn(e);fallback();if(night)sprites(dyn,g,t)}
 }
 if(ctx)cpu(g,t,night)
}
