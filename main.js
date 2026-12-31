import * as shop from './shop.js'
import {showDial} from './dial.js'
import {zone} from './zones.js'
import {prepareDream} from "./dreams.js"
import {localize,t} from './locale.js'
import {bearing,lesson,instruction,shortcutHint,guideTo} from './signal.js'
import {point} from './lantern.js'
import {prompt as escapeHint} from './grip.js'
import { Campaign,fresh,restore,tuning,mapView } from './campaign.js'
import { regions } from './world.js'
import { initRenderer,render,setupRoom,backend,camera } from './render.js'
import { showMap } from './map.js'
import sound,{field} from './sound.js'
import {chooseForm,pack} from './pack.js'
import {startIntro} from './journey.js'
import { keyboard,enable,consume,keys,isTouch,reset } from './input.js'
const $=id=>document.getElementById(id)
const saveKey='rustanddusk.campaign.1',optionsKey='rustanddusk.options.1'
// Copy the prior edition once. Keep it available to older installs.
try{for(const key of [saveKey,optionsKey]){
 const previous=localStorage.getItem(key.replace('rustanddusk.','rustandrain.'))??localStorage.getItem(key.replace('rustanddusk.','tarncoil.'))
 if(previous!==null&&localStorage.getItem(key)===null)localStorage.setItem(key,previous)
}}catch{}
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
let writable=true,suspended=null
function store(key,data){
 try{localStorage.setItem(key,JSON.stringify(data));if(key===saveKey)writable=true}
 catch{if(key===saveKey)writable=false}
}
const volatile='Storage unavailable. Keep this tab open to keep your progress.'
let saved=read(saveKey,null),g=null,page='home',escape=null,locTime=0,levelChange=0,idx=0,stepClock=0,prev=performance.now(),anim=0
if(saved)saved=restore(saved)
const prefs={musicStyle:"adaptive",musicVolume:100,sound:true,music:true,gentle:false,peaceful:false,god:false,cycleSeconds:600,flashes:!matchMedia('(prefers-reduced-motion: reduce)').matches,hints:true,touch:false,...tuning(read(optionsKey,{}))}
// Respect players who disabled guidance before the lantern existed.
if(typeof prefs.signal!=='boolean')prefs.signal=!!prefs.hints
if(![120,180,300,480,600,900,-1].includes(prefs.cycleSeconds))prefs.cycleSeconds=600
if(prefs.touch)document.body.classList.add('touch')
const opts=[['sound','Sound'],['music','Music'],['gentle','Gentle mode'],['hints','Gameplay tips'],['signal','Fern’s lantern'],['flashes','Light effects'],['touch','Always show touch controls']]
const menu=[...document.querySelectorAll('#choices button, #runOptions input, #runOptions select')]
function syncOptions(){
 menu[0].textContent=prefs.god?'Preview save':'Continue'
 menu[1].textContent=prefs.god?'New preview':'New game'
 for(const panel of document.querySelectorAll('.runOptions')){
  for(const input of panel.querySelectorAll('input[type=checkbox]'))input.checked=!!prefs[input.name]
  for(const field of panel.querySelectorAll('select'))field.value=String(prefs[field.name])
 }
}
function applyOptions(){
 store(optionsKey,prefs);syncOptions()
 g?.applyOptions(prefs)
 sound.play('select')
}
function switchPreview(enabled){
 if(enabled===prefs.god)return
 prefs.god=enabled
 if(!g)return
 if(enabled){
  // Suspend the entire run so even a half-finished jump, a dialogue and
  // migrating creatures resume as they were before the preview.
  suspended=g
  g=new Campaign({...prefs},suspended.state,events)
  g.p.food=suspended.p.food
  g.travel(suspended.region,suspended.room,suspended.den)
 }else{
  g=suspended;suspended=null
  if(!g){home();return}
  events('room',g.current)
 }
 hud()
}
document.addEventListener('change',({target})=>{
 if(!target.closest('.runOptions'))return
 if(target.name==='peaceful')prefs.peaceful=target.checked
 if(target.name==='god')switchPreview(target.checked)
 if(['cycleSeconds','moveSpeed','pipeSpeed','musicVolume'].includes(target.name))prefs[target.name]=Number(target.value)
 if(target.name==='musicStyle')prefs.musicStyle=target.value
 if(target.name==='musicStyle'||target.name==='musicVolume')audio()
 applyOptions()
})
syncOptions()
const timeStr=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const bars=Array.from({length:10},()=>{
 const box=document.createElement('i')
 box.innerHTML='<svg aria-hidden="true" viewBox="0 0 16 18"><use href="#ration"/></svg>'
 return box
})
$('food').append(...bars)
function dayMeter(g,set,clock){
 const fraction=g.unlimited?1:Math.max(0,Math.min(1,g.left/g.maxTime))
 const warning=g.darkness>0
 const phase=g.god?'preview-star':g.unlimited?'noon':warning?'night':fraction>.78?'dawn':fraction>.44?'noon':'dusk'
 const sky=$('skyPhase'),food=$('food')
 if(sky.getAttribute('href')!=='#'+phase){
  sky.setAttribute('href','#'+phase)
  if(g.god)$('clock').setAttribute('aria-label',t('God mode'))
  else $('clock').removeAttribute('aria-label')
 }
 set('dayLabel','Day '+g.state.cycle)
 set('clock',g.unlimited?'∞':timeStr(Math.max(0,clock)))
 $('meter').classList.toggle('nightWarning',warning)
 $('remaining').style.transform='scaleX('+fraction.toFixed(3)+')'
 set('wallet',String(g.state.purse.coins))
 if(food.dataset.total!==g.p.food+'/'+g.maxLife){
  food.dataset.total=g.p.food+'/'+g.maxLife
  bars.forEach((b,i)=>{b.hidden=i>=g.maxLife;b.classList.toggle('fed',g.p.food>i)})
  food.setAttribute('aria-label',t('Life')+' '+g.p.food+'/'+g.maxLife)
 }
 food.classList.toggle('protected',g.hurt>0&&!g.god)

}
function audio(){
 sound.set(prefs.sound,prefs.music,prefs.musicStyle,prefs.musicVolume/100)
 $('audio').setAttribute('aria-label',prefs.sound?'Mute sound':'Enable sound')
 $('audio').querySelector('use').setAttribute('href',prefs.sound?'#speaker':'#mute')
}
audio();sound.update(-1,0,0)
window.addEventListener('pointerdown',()=>sound.start(),{capture:true})
$('audio').onclick=()=>{prefs.sound=!prefs.sound;audio();store(optionsKey,prefs);sound.play('confirm')}
function soundscape(){
 field(g)
 sound.update(g.region,g.darkness,g.threat,g.den,{
  subregionId:g.current.subregion?.id,secret:g.current.hidden,concealed:g.p.concealed,inPipe:!!g.transit,
  submerged:g.p.y>g.current.water+25
 })
}
function fullscreen(){return document.fullscreenElement||document.webkitFullscreenElement}
const full=$('full')
if(!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen)full.hidden=true
full.onclick=async()=>{
 try{
 if(fullscreen())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else {const el=document.documentElement;await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}
 }catch{full.hidden=true}
}
for(const e of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(e,()=>{
 full.querySelector('use').setAttribute('href',fullscreen()?'#shrink':'#expand')
 full.setAttribute('aria-label',fullscreen()?'Exit full screen':'Full screen')
 reset()
})
function change(name){
 $('modal').classList.toggle('blackout',name==='dialog'&&g?.done&&g.left===0)
 page=name;enable(page==='playing')
 $('home').hidden=$('tools').hidden=!!g
 $('game').hidden=!g
 $('map').hidden=page!=='map';$('modal').hidden=page!=='dialog'
 $('touch').hidden=page!=='playing'
 $('home').inert=$('tools').inert=page!=='home'
 $('game').inert=page!=='playing'
 document.activeElement?.blur()
}
function choose(n,sfx=true){
 const items=menu.filter(b=>!b.hidden)
 idx=(n+items.length)%items.length
 const target=items[idx]
 if(sfx&&!target.classList.contains('current'))sound.play('select')
 menu.forEach(b=>b.classList.toggle('current',b===target))
}
function home(){
 g=suspended=null;change('home');escape=null
 menu[0].hidden=!saved
 sound.update(-1,0,0);choose(0,false)
}
function play(){
 change('playing');escape=pause
 stepClock=0;prev=performance.now()
}
function modal(title,text,actions,back,other=''){
 change('dialog');escape=back
 $('closeDialog').hidden=!['Controls','Settings'].includes(title)
 $('closeDialog').onclick=back
 const d=$('dialog')
 d.className=''
 d.innerHTML='<h2 id="modalTitle">'+title+'</h2>'+(text?'<p>'+text+'</p>':'')+other
 for(const [label,fn] of actions){
  const b=document.createElement('button');b.className='btn';b.textContent=label
  b.onclick=()=>{sound.play('confirm');fn()};d.append(b)
 }
 d.scrollTop=0
}
function controls(back){
 const touch=isTouch()
 const rows=[
  ['Move or swim',touch?'Left joystick':'W A S D / Arrow keys'],
  ['Jade bindings','Climbable pole'],
  ['Brass dashes','Jump through these ledges from below'],
  ['Grab and climb',touch?'Push straight up beside a pole':'Hold Up beside a pole'],
  ['Balance on the tip','Hold Up, then lean left or right'],
  ['Leave a pole','Aim and jump, or Down + jump to drop'],
  ['Hide','Crouch in reeds or under an overhang'],
  ['Crawl',touch?'Move into a low opening to crouch':'Down + left or right'],
  ['Jump',touch?'Double chevron button':'Space / Z'],
  ['Wall slide or jump','Hold toward a wall, then jump'],
  ['Drop through a ledge','Down + jump'],
  ['Pick up an item',touch?'Interact beside the item':'E / Shift beside the item'],
  ['Swap hands',touch?'Tap the two item icons':'Q'],
  ['Drop the active item',touch?'Hold the two item icons':'R'],
  ['Throw or attack',touch?'Aim up with the joystick':'X / F · Up to aim high'],
  ['Claw strike','Attack empty-handed'],
  ['Dive strike','Hold Down above an enemy'],
  ['Spear fishing','Hold Down and throw a spear into water'],
  ['Escape a bite','Tap Jump and pull away, or throw a stone, spear or bait'],
  ['Visit shop',touch?'Interact beside Nib':'E beside Nib'],
  ['Restore life','Pick up fruit or sleep in a cabin'],
  ['Interact, ride or enter',touch?'Top action button':'E / Shift'],
  ['Field pack and journal',touch?'Bag button':'B'],
  ['Choose in a conversation',touch?'Steer, then tap Jump':'Arrows, then E or Space'],
  ['Show or hide Fern’s signal',touch?'Lantern button':'L'],
  ['Choose a destination','Select a visited room on the map and choose Guide me'],
  ['World map',touch?'Map button':'M'],['Pause',touch?'Pause button':'Esc / P']
 ]
 modal('Controls','',[['Back',back]],back,'<p>'+t('Every hit costs one fruit. You have three seconds of protection after a hit.')+' '+t('Before nightfall, follow the amber sign into a cabin. Stay still at the back until the door seals.')+'</p>'+rows.map(([a,b])=>'<div class="row"><span>'+a+'</span><span class="value">'+b+'</span></div>').join(''))

}
function settings(back){
 const rows=opts.map(([k,n])=>'<button class="row" data-pref="'+k+'" aria-pressed="'+prefs[k]+'"><span>'+n+'</span><span class="value">'+(prefs[k]?'On':'Off')+'</span></button>').join('')
 const speed=(name,label,values)=>'<label><span>'+label+'</span><span class="duration"><select name="'+name+'" autocomplete="off">'+values.map(v=>'<option value="'+v+'">'+v+'%</option>').join('')+'</select></span></label>'
 const exploration='<div class="runOptions">'+$('runOptions').innerHTML+
  speed('moveSpeed','Movement speed',[60,65,70,75,80,85,90,95,100,110,125])+
  speed('pipeSpeed','Tunnel speed',[50,60,65,70,75,80,85,90,95,100,110,125,150])+
  '<label><span>Music style</span><span class="duration"><select name="musicStyle" autocomplete="off"><option value="adaptive">Adaptive</option><option value="lofi">Lo-fi</option><option value="ambient">Ambient</option></select></span></label>'+
  speed('musicVolume','Music volume',[10,25,40,55,70,85,100,115,130])+'</div>'
 modal('Settings','',[['Back',back]],back,exploration+rows+'<small id="backend">Renderer · '+backend+'</small>')
 syncOptions()
 $('dialog').querySelectorAll('[data-pref]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.pref;prefs[k]=!prefs[k]
  if(k==='touch')document.body.classList.toggle('touch',prefs.touch||navigator.maxTouchPoints>0)
  b.lastElementChild.textContent=prefs[k]?'On':'Off';b.setAttribute('aria-pressed',prefs[k])
  audio();applyOptions()
 })
}
function openMap(back){
 if(g?.scene&&!g.god)return
 change('map');escape=back
 const view=g?.mapState(isTouch())??mapView({...(saved??fresh()),started:false},prefs.god)
 showMap($('map'),view,back,(r,index,intoShelter=false)=>{
  if(!g&&prefs.god)g=new Campaign({...prefs},saved??fresh(),events)
  if(g?.travel(r,index,intoShelter)){play();hud()}
 },r=>{
  if(!g||!guideTo(g,r))return
  reply=g.waypoint?t('Destination')+' · '+g.waypoint.text:t('Route cleared.')
  replyUntil=g.t+3
  play();hud()
 })
}
function openPack(back=play,section='Pack'){
 if(!g||g.scene||g.transit||g.closing||g.capture)return
 pack(g,modal,back,section)
}
function pause(){
 if(!g)return
 if(g.scene&&!g.god){modal('Paused','',[['Resume',play],['Settings',()=>settings(pause)],['Main menu',quit]],play);return}
 const note=g.god?'God mode · progress is not saved.':g.objective()+(!writable?' '+t(volatile):'')
 modal('Paused',note,[['Resume',play],...(!g.transit&&!g.closing&&!g.capture?[['Field pack',()=>openPack(pause)]]:[]),['World map',()=>openMap(pause)],['Controls',()=>controls(pause)],['Settings',()=>settings(pause)],['Main menu',()=>quit()]],play)
}
function quit(){modal('Return to menu?',g.god?'Return to the main menu and leave this preview?':!writable?volatile:'You will continue from the last shelter or the beginning of the game.',[['Resume',play],['Main menu',home]],play)}
let reply='',replyUntil=0,lastSuggestion='',suggestUntil=0
function toggleSignal(){
 if(page!=='playing'||!g||g.god||g.scene||g.transit||g.capture||g.closing)return
 prefs.signal=!prefs.signal
 applyOptions()
 const b=bearing(g)
 reply=prefs.signal?(b?(lesson(g,b,isTouch(),0)||instruction(g,b,isTouch())):g.objective()):t('Fern’s signal is off.')
 replyUntil=g.t+(prefs.signal?5:2)
 hud()
}
$('signalBtn').onclick=toggleSignal
$('packBtn').onclick=()=>openPack()
$('handStatus').onclick=()=>{if(page==='playing')keys.swapPressed=true}
$('mapBtn').onclick=()=>openMap(play);$('pauseBtn').onclick=pause
function begin(data,intro=false){
 if(!prefs.god&&!saved)saved=restore(data)
 lastSuggestion='';suggestUntil=0
 g=new Campaign({...prefs},data,events);g.begin();if(intro)startIntro(g);play();hud()
}
function newGame(){
 chooseForm(modal,'wanderer',hero=>{
  const start={...fresh(),hero}
  if(!prefs.god){saved=start;store(saveKey,saved)}
  sound.play('confirm');begin(start,!prefs.god)
 },home)
}
function activate(action){
 sound.play('confirm')
 if(action==='continue')begin(saved)
 if(action==='new'){
  if(saved&&!prefs.god)modal('Start a new game?','Starting over will replace your saved progress.',[['Cancel',home],['New game',newGame]],home)
  else newGame()
 }
 if(action==='settings')settings(home)
 if(action==='controls')controls(home)
 if(action==='map')openMap(home)
}
for(const b of menu){
 if(b.dataset.act)b.onclick=()=>activate(b.dataset.act)
 b.onpointerenter=e=>{if(e.pointerType!=='touch')choose(menu.filter(b=>!b.hidden).indexOf(b))}
 b.onfocus=()=>choose(menu.filter(b=>!b.hidden).indexOf(b))
}
function events(event,data){
 switch(event){
  case 'room':
   setupRoom(data,g.beacon);levelChange=g.t;locTime=2.15;replyUntil=0
   if(g.den)prepareDream(data.region,data.index,g.hero)
   $('location').innerHTML=(zone(data)?.name||data.subregion?.name||regions[data.region].name)+'<small>'+(g.den?'Shelter':data.name)+'</small>'
   soundscape()
   break
  case 'discover':
   // Record cartography immediately without changing the sleep checkpoint.
   saved={...saved,visited:data.visited.slice(),seen:data.seen.slice()}
   store(saveKey,saved);break
  case 'purse':{
   const purse=structuredClone(data.purse)
   // New slots are filled at the checkpoint too, even if this run ends before sleep.
   const gained=Math.max(0,purse.life-(saved.purse?.life||0))
   saved={...saved,purse,food:Math.min(5+purse.life,saved.food+gained)}
   store(saveKey,saved);break
  }
  case 'locks':case 'etchings':case 'abilities':case 'climate':case 'journal':
   saved={...saved,[event]:structuredClone(data[event])};store(saveKey,saved);break
  case 'hero':
   saved={...saved,hero:data};store(saveKey,saved);break
  case 'dial':showDial(g,data,modal,play);break
  case 'shop':shop.open(g,modal,play);break
  case 'save':saved=structuredClone(data);store(saveKey,saved);break
  case 'sound':sound.play(data);break
  case 'rest':{
    modal('Day '+g.state.cycle,g.god?'God mode · progress is not saved.':(writable?t('Progress saved in '+(g.current.subregion?.name||regions[g.region].name)+'.'):t(volatile))+' '+g.objective(),[['Wake up',play],['Field pack',()=>openPack(play)],['World map',()=>openMap(play)],['Main menu',home]],play)
    $("modal").style.setProperty("--dream","url("+prepareDream(g.region,g.room,g.hero)+")")
    $("dialog").className='sleepScene'
    break
   }
  case 'timingBeacon':
   modal('Beacon recovered','Take the beacon to Amber Wells in the Basalt Galleries. Use the map to return to a saved shelter.',[['World map',()=>openMap(play)],['Continue',play]],play);break
  case 'lost':{
   if(g.left===0){render(g,g.t);hud()}
   // Keep the death count even if the player returns to the title.
   // Don't checkpoint expired health, consumed supplies or position.
   saved={...saved,deaths:g.state.deaths};store(saveKey,saved)
   const reset=()=>begin({...saved,deaths:g.state.deaths})
   const reason=saved.camps.length?'Return to the shelter in '+regions[saved.region].name+'.':
    saved.visited.includes(1)?'Try sleeping in the amber cabin on the Broken Viaduct.':'Try again from Willow Basin.'
   const kept=writable?'Your map, tools, engravings and journal are safe.':volatile
   modal('Day ended',t(data)+' '+t(reason)+' '+t(kept),[['Try again',reset],['Main menu',home]],reset)
   break
  }
  case 'won':modal('First light','You reached Amber Wells in '+g.state.cycle+' days and visited '+g.state.visited.length+' of 416 rooms.',[['Keep exploring',play],['Main menu',home]],play);break
 }
}
function keydown(e){
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(!e.repeat)sound.start()
 if(keyboard(e,true))return
 if(e.repeat)return
 const key=e.code
 // Native select handles its arrow keys, type-ahead and activation.
 if(e.target.tagName==='SELECT'){
  if(key==='Escape')e.target.blur()
  return
 }
 if(e.target.type==='checkbox'&&key==='Enter'){e.preventDefault();e.target.click();return}
 if(key==='Escape'||key==='KeyP'&&page==='playing'){escape?.();e.preventDefault();return}
 if(key==='KeyL'&&page==='playing'){e.preventDefault();toggleSignal();return}
 if(key==='KeyB'&&page==='playing'){e.preventDefault();openPack();return}
 if(key==='KeyB'&&page==='dialog'&&$('dialog').classList.contains('satchel')){e.preventDefault();escape?.();return}
 if(page==='dialog'&&$('dialog').classList.contains('selectForm')&&['ArrowLeft','ArrowRight'].includes(key)){
  const buttons=[...$('dialog').querySelectorAll('.portrait')]
  const n=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
  buttons[(n+(key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length].click()
  $('dialog').querySelector('.beginForm').focus()
  e.preventDefault();return
 }
 if(key==='KeyM'){
   if(page==='map')escape()
   else if(page==='home'||page==='playing')openMap(page==='home'?home:play)
   e.preventDefault();return
 }
 const enter=key==='Enter'||key==='Space'
 if(page==='home'){
  if(key==='ArrowDown'||key==='KeyS'||key==='ArrowUp'||key==='KeyW'){
    e.preventDefault();document.activeElement?.blur();choose(idx+(key==='ArrowDown'||key==='KeyS'?1:-1))
  }
  if(enter&&document.activeElement===document.body){
   e.preventDefault()
   const item=menu.filter(b=>!b.hidden)[idx]
   if(item.tagName==='SELECT'){
    item.focus()
    try{item.showPicker?.()}catch{/* Native keyboard selection remains available. */}
   }else item.click()
  }
 }else if(page==='dialog'){
  const buttons=[...$('dialog').querySelectorAll('button:enabled, input, select')]
  const index=buttons.indexOf(document.activeElement)
  if(key==='ArrowDown'||key==='ArrowUp'){
   e.preventDefault();buttons[(index<0?0:(index+buttons.length+(key==='ArrowUp'?-1:1))%buttons.length)]?.focus();sound.play('select')
  }
  if(enter&&index<0){e.preventDefault();buttons.find(b=>b.classList.contains('btn'))?.click()}
 }
}
window.addEventListener('keydown',keydown);window.addEventListener('keyup',e=>keyboard(e,false))
window.addEventListener('blur',()=>{if(page==='playing')pause()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){reset();sound.suspend();if(page==='playing')pause()}
 else {sound.resume();prev=performance.now()}
})
const view=$('view')
// The painted options have matching pointer hit areas in both camera modes.
view.addEventListener('pointerdown',e=>{
 const s=g?.scene
 if(page!=='playing'||!s||s.kind==='dive')return
 const rect=$('screen').getBoundingClientRect()
 const x=(e.clientX-rect.left)*960/rect.width,y=(e.clientY-rect.top)*540/rect.height
 if(s.kind==='talk'&&!s.done||s.kind==='route'){
  const first=s.kind==='route'?353:379
  const i=Math.round((y-first)/35)
  if(Math.abs(x-480)>189||i<0||i>=(s.count||2)||s.age<.32)return
  s.index=i
 }else if(s.age<.35||y<120)return
 e.preventDefault()
 keys.usePressed=true
})

let pan=0,portraitWidth=0,portraitHeight=0,isPortrait=false
function sizeCamera(){
 isPortrait=innerWidth/innerHeight<=.8
 if(!isPortrait)return
 // Keep room for the status bar, a two-line hint and both thumb pads.
 // The cap keeps dialogue choices inside even very tall portrait crops.
 portraitHeight=Math.min(innerHeight*.53,innerWidth*1.16,Math.max(innerWidth*.5625,innerHeight-326))
 portraitWidth=portraitHeight*16/9
 view.style.setProperty('--portrait-height',portraitHeight+'px')
 view.style.setProperty('--portrait-width',portraitWidth+'px')
 $('game').style.setProperty('--portrait-half',portraitHeight/2+'px')
}
function moveCamera(dt){
 if(!isPortrait)return
 const x=(g.scene?480:g.p.x-camera.x)*portraitWidth/960
 const desired=Math.max(0,Math.min(portraitWidth-innerWidth,x-innerWidth*.5+(g.scene?0:g.p.vx*.135)))
 pan+= (desired-pan)*(g.scene||g.t-levelChange<.08?1:1-Math.exp(-dt*8.5))
 view.style.setProperty('--pan',-Math.round(pan)+'px')
}
window.addEventListener('resize',sizeCamera)
sizeCamera()
function updateLamp(){
 const w=Math.min(innerWidth,innerHeight*16/9)
 point($('bearing'),bearing(g),g,camera,{
  width:isPortrait?innerWidth:w,height:isPortrait?portraitHeight:w*9/16,
  pan:isPortrait?pan:0,portrait:isPortrait,touch:isTouch()
 })
}
function hud(){
 const p=g.p,clock=Math.ceil(g.left)
 const b=bearing(g)
 $('signalBtn').hidden=g.god
 $('signalBtn').disabled=!!(g.transit||g.closing||g.capture)
 const lit=String(prefs.signal)
 if($('signalBtn').getAttribute('aria-pressed')!==lit)$('signalBtn').setAttribute('aria-pressed',lit)
 $('mapBtn').classList.toggle('shortcut',!!b?.shortcut)
 if(!g.scene&&!g.transit&&!g.closing){
  const key=b?.shortcut?.saved?b.job.title+'@'+b.shortcut.id:''
  if(key!==lastSuggestion){
   lastSuggestion=key
   suggestUntil=key?g.t+9:0
  }
 }

 const set=(name,value)=>{value=t(value);const el=$(name);if(el.textContent!==value)el.textContent=value}
 $('game').classList.toggle('scene',!!g.scene)
 $('game').classList.toggle('diving',g.scene?.kind==='dive')
 $('packBtn').disabled=!!g.transit||!!g.closing||!!g.capture
 const [held,other]=g.state.hands
 const status=$('handStatus'),pair=[held,other].join('/')
 if(status.dataset.pair!==pair){
  status.dataset.pair=pair
  for(const [id,type] of [['ready',held],['spare',other],['leading',held],['trailing',other]]){
   $(id).setAttribute('href','#'+(type||'free'))
  }
  const currentItem=held
  const otherItem=other
  status.querySelector('span').textContent=currentItem||'Free'
  $('swapBtn').setAttribute('aria-label','Active hand '+(currentItem||'empty')+'. Other hand '+(otherItem||'empty')+'. Tap to swap. Hold to drop.')
  status.title='Q to swap with '+(otherItem||'free hand')+' · R to drop'
 }
 set('pickup',g.pickupTime>0&&!g.scene?g.pickup:'')
 $('game').classList.toggle('arriving',locTime-g.t+levelChange>0)
 dayMeter(g,set,clock)
 if(isTouch()&&!isPortrait){
  const low=p.y-camera.y>326
  const underControls=x=>g.current.exits?.some(e=>e.edge&&Math.abs(e.x-camera.x-x)<130&&e.y-camera.y>300&&e.y-camera.y<552)
  $('touch').classList.toggle('edge-l',!!underControls(100))
  $('touch').classList.toggle('edge-r',!!underControls(860))
  $('touch').classList.toggle('near-left',low&&p.x-camera.x<184)
  $('touch').classList.toggle('near-right',low&&p.x-camera.x>776)
 }else $('touch').classList.remove('near-left','near-right','edge-l','edge-r')
 const close=g.transit?null:g.near()
 // Avoid advertising an immediate U-turn over the first movement cue.
 // The player can still use the entrance at any time.
 const arrival=g.t-levelChange<2.5&&(close?.type==='leave'&&!g.leavingDen||close?.gate===g.arrival)
 const nearby=arrival?null:close
 const extra=g.actionHint&&!g.transit?{text:g.actionHint.replace(/^Use to (.)/i,(_,letter)=>letter.toUpperCase()),passive:!(/^(Use to|Adopt|Talk to|Read |Pick up |Retrieve |Visit shop)/i.test(g.actionHint))}:null
 const edge=nearby?.gate?.edge&&nearby.gate
 const action=g.capture?{passive:true,text:escapeHint(g)}:nearby?.seal?
  {passive:true,text:nearby.seal.icon+' · '+t('Requires')+' · '+nearby.seal.name}:edge?
  null:p.onPole&&nearby?.gate?{passive:true,text:'Jump off the pole to enter'}:
  nearby?.type==='sleep'&&extra?extra:nearby??(extra?.passive&&!prefs.hints?null:extra)
 const use=isTouch()?'Interact':'E'
 set('context',action?(action.passive?'':use+' · ')+action.text:'')
 if(action){
  const w=Math.min(innerWidth,innerHeight*16/9),h=w*9/16
  const y=isPortrait?innerHeight*.42+(p.y-camera.y-270)*portraitHeight/540:innerHeight*.5+(p.y-camera.y-270)*h/540
  const x=isPortrait?(p.x-camera.x)*portraitWidth/960-pan:innerWidth*.5+(p.x-camera.x-480)*w/960
  const c=$('context'),pad=c.offsetWidth/2+10
  const top=y-80*(isPortrait?portraitHeight:h)/540-c.offsetHeight
  c.style.top=(top<78?y+16:top)+'px'
  c.style.left='clamp(calc(var(--safeL) + '+pad+'px), '+x+'px, calc(100% - var(--safeR) - '+pad+'px))'
 }
 let hint=g.hintTime>0&&prefs.hints?g.hint:''
 const teaching=prefs.hints?lesson(g,b,isTouch(),g.t-levelChange):''
 if(!hint&&suggestUntil>g.t&&prefs.hints&&!g.transit)hint=shortcutHint(b,isTouch())
 if(!hint&&!nearby?.seal)hint=teaching
 if(replyUntil>g.t)hint=reply
 if(nearby?.seal&&hint.startsWith('Requires · '))hint=''
 if(!writable&&!g.god&&g.t<6)hint=t(volatile)
 if(!hint&&prefs.hints&&!b&&g.current.id===0&&g.t<18&&g.t>=15)hint='Follow the double chevrons to walk or climb into the next room.'
 if(g.abilityUntil>g.t)hint=g.abilityHint
 if(p.concealed&&!g.opts.peaceful)hint='Hidden'
 if(p.swimming&&g.air<g.maxAir-.05)hint='Air · '+Math.ceil(g.air)+' s'
 if(!g.unlimited&&g.left<8&&!g.closing)hint='Nightfall · '+clock+' s'
 $('hint').classList.toggle('guidance',!!hint&&(hint===teaching||hint===reply))
 set('hint',g.capture?'':hint)
 $('location').style.opacity=Math.max(0,Math.min(1,(locTime-g.t+levelChange)*2))
}
const sky=$('fireflies'),glow=sky.getContext('2d')
const motes=Array.from({length:55},()=>({x:Math.random(),y:Math.random(),v:.35+Math.random()*.9}))
function curtain(t){
 const w=innerWidth,h=innerHeight
 if(w!==sky.width||h!==sky.height){sky.width=w;sky.height=h}
 glow.clearRect(0,0,w,h)
 if(!prefs.flashes)return
 for(let i=0;i<motes.length;i++){
  const d=motes[i],x=d.x*w+14*Math.sin(t*.56+i),y=(1-(d.y+t*.018*d.v)%1)*h
  glow.fillStyle=i%4?'#ffcb68':'#fff8dd'
  glow.globalAlpha=.34+.29*Math.sin(d.x*63+t*1.7)
  glow.beginPath();glow.arc(x,y,1.55*d.v,0,7);glow.fill()
  glow.globalAlpha*=.19;glow.beginPath();glow.arc(x,y,4.1*d.v,0,7);glow.fill()
 }
}
function tick(now){
 if(now<=prev)return
 const dt=Math.min(.12,(now-prev)*.001);prev=now
 if(page==='playing'){
  stepClock+=dt
  while(stepClock>=1/120&&page==='playing'){
   g.advance(1/120,keys);consume();stepClock-=1/120
  }
  if(page==='playing'){
   render(g,g.t);moveCamera(dt);updateLamp()
   if(now-anim>60){anim=now;hud();soundscape()}
  }
 }else if(page==='home'&&now-anim>25){
   anim=now;curtain(now/1000)
 }
}
function frame(now){
 tick(now)
 requestAnimationFrame(frame)
}
// Keep input and physics moving when a visible web view throttles its compositor.
setInterval(()=>{
 const now=performance.now()
 if(page==='playing'&&!document.hidden&&now-prev>55)tick(now)
},46)
localize(document.body)
document.body.removeAttribute("data-starting")
home()
initRenderer($('screen')).then(()=>{if($('backend'))$('backend').textContent='Renderer · '+backend})
requestAnimationFrame(frame)
