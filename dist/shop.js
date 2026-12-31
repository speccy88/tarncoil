import {french} from './locale.js'
import {statue} from './abilities.js'
import {clearSight} from './fauna.js'

const local=(en,fr)=>french?fr:en
const {sin,cos,hypot,abs,min,max,PI}=Math
// One stall on an open, dry ledge in a shelter room in each region.
// The point is the mouse's counter at floor level, in world coordinates.
const stalls=[
 [1,194,214],[11,467,326],[1,840,347],[1,703,434],[1,230,228],
 [11,526,329],[1,767,137],[6,820,458],[6,744,470],[11,640,480],
 [6,808,450],[6,608,458],[1,160,472],[11,168,448],[1,176,472],
 [11,168,448],[1,168,472],[1,168,472],[6,168,476],[6,168,476]
]
export function shopAt(r){
 const a=stalls[r?.region]
 return a&&!r.den&&r.index===a[0]?{x:a[1],y:a[2]}:null
}

const stock=[
 {id:'life',prices:[35,60,85,110,140],name:local('Extra fruit','Fruit de vie'),
  description:local('Adds one fruit to your maximum life.','Ajoute un fruit à ta vie maximale.')},
 {id:'magnet',prices:[40,85],name:local('Coin magnet','Aimant à pièces'),
  description:local('Draws coins from farther away.','Attire les pièces de plus loin.')},
 {id:'lantern',prices:[55,90],name:local('Dusk lantern','Lanterne du soir'),
  description:local('Widens your light at dusk by 25%.','Élargit ta lumière de 25 % au crépuscule.')}
]
const uint=a=>Number.isSafeInteger(a)&&a>=0?a:0
export function init(g){
 const old=g.state.purse||{}
 const found=Array.isArray(old.found)?old.found.filter(id=>id===uint(id)):[]
 const p=g.state.purse={coins:uint(old.coins),found:[...new Set(found)]}
 for(const a of stock)p[a.id]=min(uint(old[a.id]),a.prices.length)
 g.shop=null
}
export function upgrades(g){
 const p=g.state.purse
 return stock.map(({id,name,description,prices})=>{
  const level=p[id]
  return {id,name,description,level,max:prices.length,price:prices[level]??null}
 })
}
function atCounter(g){
 const a=g.shop?.stall
 return !!a&&g.shop.room===g.current&&!g.den&&!g.transit&&!g.scene&&!g.capture&&!g.done&&
  abs(g.p.x-a.x)<=41&&abs(g.p.y-a.y)<34
}
export function buy(g,id){
 if(!atCounter(g))return false
 const p=g.state.purse
 const item=stock.find(a=>a.id===id),price=item?.prices[p[id]]
 if(price==null||p.coins<price)return false
 p.coins-=price
 p[id]++
 if(id==='life'){g.p.maxLife=g.maxLife;g.p.food=min(g.maxLife,g.p.food+1)}
 g.emit('purse',g.state)
 g.emit('sound','purchase')
 return true
}

// Place each coin on a clear foothold, away from door and item markings.
// IDs depend only on the room and slot. Neither the day nor the active
// character changes an ID, even when another coin has already been taken.
export function coinSites(r){
 if(!r||r.den)return []
 const stall=shopAt(r)
 const occupied=[...r.exits,r.shelter,r.relic,r.pearl,statue(r),...r.berries,
  ...r.pipes.flatMap(p=>[p.path[0],p.path.at(-1)])].filter(Boolean)
 const choices=[]
 for(const q of r.platforms){
  const y=q.y
  if(y<(r.top??0)+45||y>515)continue
  for(let x=q.x+18;x<=q.x+q.w-18;x+=21){
   if(x<39||x>(r.width||960)-39)continue
   // The viaduct's east shaft is sealed on both sides.
   if(r.id===177&&x>=760&&x<=874&&y>=332)continue
   if(stall&&hypot(x-stall.x,y-stall.y)<86)continue
   if(r.platforms.some(b=>b.solid&&x>b.x-14&&x<b.x+b.w+14&&y>b.y&&y-38<b.y+b.h))continue
   if(occupied.some(a=>hypot(x-a.x,y-a.y)<46))continue
   if(r.poles.some(a=>abs(a.x-x)<14&&a.top<y&&a.bottom>y-27))continue
   choices.push({x,y})
  }
 }
 const limit=r.hidden?3:r.id%3===1?1:2
 const coins=[]
 for(let i=0;i<limit&&choices.length;i++){
  const slot=(r.id*113+29+i*157)%choices.length
  const spot=choices[slot]
  coins.push({...spot,id:r.id*4+i,value:r.hidden?2:1})
  for(let j=choices.length-1;j>=0;j--){
   const {x,y}=choices[j]
   if(hypot(x-spot.x,y-spot.y)<146)choices.splice(j,1)
  }
 }
 return coins
}
export function enter(g){
 const r=g.current
 g.shop=null
 if(!r||g.den||r.den)return
 const seen=new Set(g.state.purse.found)
 const coins=coinSites(r).filter(a=>!seen.has(a.id))
 for(const a of coins)a.y-=15
 g.shop={room:r,coins,stall:shopAt(r)}
}
export function step(g,k,dt){
 const s=g.shop
 if(!s||s.room!==g.current||g.den||g.transit||g.capture||g.scene||g.done)return false
 const purse=g.state.purse
 const x=g.p.x,y=g.p.y-(g.p.crouching?9:14)
 const reach=[23,84,148][purse.magnet]
 for(let i=s.coins.length-1;i>=0;i--){
  const a=s.coins[i],d=hypot(x-a.x,y-a.y)
  if(d>reach||!clearSight(s.room,x,y,a.x,a.y))continue
  if(d>23){
   const f=min(1,dt*max(260,d*5)/d)
   a.x+=(x-a.x)*f;a.y+=(y-a.y)*f
   continue
  }
  s.coins.splice(i,1)
  purse.found.push(a.id)
  purse.coins+=a.value
  g.spray(a.x,a.y,'#ffcf63',8,92)
  g.emit('purse',g.state)
  g.emit('sound','coin')
 }
 if(!atCounter(g)||g.near())return false
 g.prompt('Visit shop')
 if(!k.usePressed)return false
 k.usePressed=false
 g.emit('sound','confirm')
 g.emit('shop')
 return true
}

let merchant
function halo(c,x,y,rad,alpha){
 const glow=c.createRadialGradient(x,y,0,x,y,rad)
 glow.addColorStop(0,'rgba(255,191,64,'+alpha+')')
 glow.addColorStop(1,'rgba(255,139,38,0)')
 c.fillStyle=glow
 c.fillRect(x-rad,y-rad,2*rad,2*rad)
}
function coin(c,x,y,t,value){
 halo(c,x,y,18,.28)
 c.save();c.translate(x,y)
 const scale=value===2?1.26:1
 c.scale(scale*(.22+.78*abs(cos(t*1.7))),scale)
 c.fillStyle='#30160d';c.fillRect(-6,-6,12,12);c.fillRect(-4,-8,8,16);c.fillRect(-8,-4,16,8)
 c.fillStyle='#a85513';c.fillRect(-5,-5,10,10);c.fillRect(-3,-7,6,14);c.fillRect(-7,-3,14,6)
 c.fillStyle='#ffcb40';c.fillRect(-5,-5,10,9);c.fillRect(-3,-7,6,12);c.fillRect(-7,-3,13,5)
 c.fillStyle='#d87816';c.fillRect(-4,-3,8,6);c.fillRect(-3,-4,6,8)
 c.fillStyle='#fff7ab';c.fillRect(-3,-7,6,2);c.fillRect(-6,-4,2,4)
 c.beginPath();c.moveTo(0,-4);c.lineTo(2.8,0);c.lineTo(0,4);c.lineTo(-2.8,0);c.fill()
 c.restore()
 const glint=sin(t*3)
 if(glint>.68){
  const a=(glint-.68)*11
  c.fillStyle='#fffbd9';c.fillRect(x+4-a,y-5,2*a,1.2);c.fillRect(x+4,y-5-a,1.2,2*a)
 }
}
function stall(c,a,t,signals){
 if(!merchant&&typeof Image!=='undefined'){
  merchant=new Image();merchant.src='assets/nib.webp'
 }
 const x=a.x,y=a.y
 // Nib repeats Fern’s two short signals. Keep the lamp steady with
 // flashing effects disabled, even as the surrounding light fades.
 const phase=t%4.8
 const pulse=signals?.66+.64*(Math.exp(-((phase-.48)**2)/.035)+Math.exp(-((phase-1.08)**2)/.035)):.85
 halo(c,x,y-44,86,.24*pulse)
 if(merchant?.complete&&merchant.naturalWidth){
  c.save();c.imageSmoothingEnabled=true
  c.drawImage(merchant,x-49,y-84,98,84)
  c.restore()
 }
 halo(c,x-27,y-56,34,.44*pulse)
 for(let i=0;i<4;i++){
  const age=(t*.35+i*.25)%1
  c.fillStyle='rgba(255,231,146,'+sin(age*PI)*.84+')'
  c.fillRect(x-27+sin(age*7+i*4)*9,y-59-age*37,1.7,1.7)
 }
 coin(c,x+31,y-76+sin(t*2.7)*2,t*.5,2)
}
export function draw(c,g,t=g.t){
 const s=g.shop
 if(!s||s.room!==g.current||g.den)return
 c.save()
 if(s.stall)stall(c,s.stall,t,g.opts?.flashes!==false)
 for(const a of s.coins){
  const time=t+a.id*1.2
  coin(c,a.x,a.y+sin(time*3)*2.6,time,a.value)
 }
 c.restore()
}

const mint='<svg class="mintCoin" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="#a55519" stroke="#ffc662"/><circle cx="14" cy="13" r="9.5" fill="#f1a735" stroke="#ffdf79" stroke-width="2.3"/><path fill="#fff7bd" d="m14 6 5 7-5 7-5-7z"/></svg>'
const etch={
 life:'<path fill="#bf4342" stroke="#ffc699" d="M18 11C8 4 3 17 11 27Q15 32 18 29Q24 32 27 24C32 13 26 7 18 11Z"/><path d="M18 11Q17 5 14 3M19 9Q19 3 28 4Q26 10 19 9Z" fill="#80d096" stroke="#a8f1af"/><path stroke="#ffe2af" d="M13 14Q10 15 11 19M18 16V24M14 20H22"/>',
 magnet:'<g transform="rotate(30 18 18)"><path d="M6 6H13V20A5 5 0 0 0 23 20V6H30V20A12 12 0 0 1 6 20Z" fill="#377784" stroke="#b1ece4"/><path d="M6 6H13V13H6ZM23 6H30V13H23Z" fill="#ffc874" stroke="#fff2c3"/></g>',
 lantern:'<path d="M13 11V8A5 5 0 0 1 23 8V11M11 13L13 27H23L25 13Z" stroke="#ffcf8c"/><path d="M8 12L13 8H23L28 12ZM10 30L13 27H23L26 30Z" fill="#c5854e" stroke="#ffc574"/><path fill="#ffdf70" stroke="#fff6c9" d="M18 16Q12 24 18 24Q24 24 18 16Z"/>'
}
function dialogue(g){
 if(g.darkness>0)return local('The path is fading. Follow the gold cabin sign and close the door.','Le chemin disparaît. Suis la cabane dorée et ferme la porte.')
 const lines=local([
  'Fern gave me this lamp. Two flashes tell travelers it’s safe to come in.',
  'I heard my sister call after dark. She was asleep right beside me.',
  'See the scratches outside? That’s why I lock up before dusk.',
  'My lantern can buy you a little light. It won’t keep you alive all night.'
 ],[
  'Fern m’a donné cette lampe. Deux éclats indiquent aux voyageurs qu’ils peuvent entrer.',
  'J’ai entendu ma sœur m’appeler dans la nuit. Elle dormait juste à côté de moi.',
  'Tu vois ces griffures dehors ? C’est pour ça que je ferme avant le crépuscule.',
  'Ma lanterne t’éclairera un peu plus loin. Elle ne te protégera pas toute la nuit.'
 ])
 return lines[(g.current.region+g.state.cycle-1)%lines.length]
}
export function open(g,modal,back){
 if(!atCounter(g))return
 const title=local('Nib’s shop','Boutique de Nib')
 modal(title,'',[],back)
 const d=document.getElementById('dialog')
 d.classList.add('nibShop')
 document.getElementById('closeDialog').hidden=false
 const show=(parent,el,style,label)=>{
  const n=document.createElement(el)
  n.className=style
  if(label)n.textContent=label
  parent.appendChild(n)
  return n
 }
 const purse=show(d,'div','nibPurse')
 const seller=show(d,'div','nibSeller')
 const pic=show(seller,'img','nibPic')
 pic.src='assets/nib.webp';pic.alt=local('Nib at the counter','Nib au comptoir')
 const line=show(seller,'div','nibLine',dialogue(g))
 line.setAttribute('role','status')
 const goods=show(d,'div','nibGoods')
 show(goods,'div','nibSub',local('Permanent upgrades','Améliorations permanentes'))
 const rows=upgrades(g).map(item=>{
  const row=show(goods,'div','nibItem')
  const art=show(row,'div','nibIcon')
  art.innerHTML='<svg viewBox="0 0 36 36" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+etch[item.id]+'</svg>'
  const detail=show(row,'div','nibDetail')
  const heading=show(detail,'strong','',item.name)
  const tier=show(heading,'span','nibTier')
  show(detail,'span','nibDescription',item.description)
  const price=show(row,'button','nibPrice')
  price.onclick=()=>{
   if(!buy(g,item.id))return
   line.textContent=item.name+' · '+local('Level ','Niveau ')+g.state.purse[item.id]+' / '+item.max
   refresh()
  }
  return {price,tier}
 })
 function refresh(){
  const wallet=g.state.purse
  purse.innerHTML=mint+'<b>'+wallet.coins+'</b> '+local('coins','pièces')
  for(const [i,item] of upgrades(g).entries()){
   const {price,tier}=rows[i],cost=item.price
   tier.textContent=' '+item.level+' / '+item.max
   const maxed=cost===null,canPay=!maxed&&wallet.coins>=cost
   price.disabled=!canPay
   price.classList.toggle('nibMax',maxed)
   const status=maxed?local('Owned','Acquis'):canPay?local('Buy','Acheter'):local('Price','Coût')
   price.innerHTML=maxed?'✓ '+status:'<span>'+status+'</span><b>'+mint+cost+'</b>'
   price.setAttribute('aria-label',item.name+' · '+status+(maxed?'':' · '+cost+local(' coins',' pièces')))
  }
 }
 refresh()
 const leave=show(d,'button','btn nibBack',local('Leave shop','Quitter'))
 leave.onclick=back
}
