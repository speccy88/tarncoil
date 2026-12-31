import {packPlate} from './dial.js'
import {abilities,sealPath} from './abilities.js'
import {french,t} from './locale.js'
import * as hands from './hands.js'
import {upgrades} from './shop.js'
import {describe as wildlife} from './ecology.js'
import {forms,equip,recipes,resources,canMake,craft,makeBait,useItem} from './forms.js'
import {names,feed,carry} from './brood.js'
import {describe} from './climate.js'
import {journalEntries} from './journey.js'
import {regions,roomTotal,shelterTotal,pearlTotal} from './world.js'

const $=id=>document.getElementById(id)
function element(type,parent,cls,label){
 const el=document.createElement(type);el.className=cls||''
 if(label)el.textContent=label
 parent.append(el);return el
}
function button(parent,cls,label,act){
 const b=element('button',parent,cls,label);b.onclick=act;return b
}
function portrait(c,id,index){
 // Render at the same 3× resolution as the playable sprite.
 c.scale(3,3)
 const f=forms[id],ink=f.color
 const grad=c.createRadialGradient(50,27,2,50,30,64)
 grad.addColorStop(0,ink+'8a');grad.addColorStop(.74,ink+'29');grad.addColorStop(1,'#07121b')
 c.fillStyle=grad;c.fillRect(0,0,104,64)
 c.fillStyle='#0b1c2b77'
 for(let i=0;i<7;i++){
  const h=14+(15*i+index*31)%33,x=i*17-4
  c.fillRect(x,h,12,70-h);c.fillRect(x+2,h-1,8,2);c.fillRect(x+7,h-6,1,9)
  c.fillStyle=ink+'39';c.fillRect(x,h+3,12,1);c.fillRect(x,h+6,12,1);c.fillStyle='#0b1c2b77'
 }
 c.strokeStyle='#142333';c.lineWidth=.9
 c.beginPath();c.moveTo(-4,3);c.quadraticCurveTo(29,15+index*4,111,-1);c.stroke()
 c.fillStyle='#0a131e';c.fillRect(0,54,104,12)
 for(let i=0;i<90;i++){
  const x=(i*11+index*13)%104,y=51+(i*13%6)
  c.fillStyle=i%3?'#0a131e':ink+'42';c.fillRect(x,y,i%5+1,1)
  if(i%3===2){c.fillStyle=ink+'ae';c.fillRect((i*7)%104,(i*3+index*13)%49,1,1)}
 }
}
export function chooseForm(modal,selected,go,back,existing=false){
 const running=Object.hasOwn(forms,selected)?selected:'wanderer'
 modal('Choose a character','',[],back)
 const d=$('dialog');d.classList.add('selectForm')
 $('closeDialog').hidden=false
 const grid=element('div',d,'portraits')
 const order=Object.keys(forms)
 const animal=id=>id==='wanderer'?local('Red panda','Panda roux'):t(forms[id].role)
 const buttons=[]
 for(const [index,id] of order.entries()){
  const f=forms[id]
  const btn=button(grid,'portrait','',()=>choose(id))
  const art=element('span',btn,'portraitArt')
  const canvas=element('canvas',art);canvas.width=312;canvas.height=192;canvas.setAttribute('aria-hidden','true')
  portrait(canvas.getContext('2d'),id,index)
  const img=element('img',art);img.alt='';img.draggable=false;img.src='assets/portraits/'+id+'.png'
  btn.style.setProperty('--tone',f.color)
  const caption=element('span',btn,'species')
  element('b',caption,'',f.name)
  element('em',caption,'',animal(id))
  btn.setAttribute('aria-label',t(f.name)+' · '+animal(id)+(id==='wanderer'?' · '+t(f.role):''))
  buttons.push([btn,id,img])
 }
 const callout=element('div',d,'description')
 callout.setAttribute('aria-live','polite')
 const label=element('strong',callout),detail=element('span',callout)
 const actions=element('div',d,'formActions')
 const goButton=button(actions,'btn beginForm',existing?'Switch characters':'Start mission',()=>go(selected))
 function choose(id,animate=true){
  selected=id;const f=forms[id]
  for(const [b,key,img] of buttons){
   b.setAttribute('aria-pressed',String(key===id))
   const src='assets/portraits/'+key+(animate&&key===id?'.gif':'.png')
   if(img.getAttribute('src')!==src)img.src=src
  }
  label.textContent=t(f.name)+' · '+t(f.role);label.style.color=f.color;detail.textContent=t(f.skill)
  goButton.style.setProperty('--tone',f.color)
 }
 choose(running,false)
 const previous=button(actions,'btn','Back',back)
 // Respect the visible row width after turning the screen. Horizontal
 // switching from anywhere in the picker is handled by the main dialog.
 grid.onkeydown=e=>{
  if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
  const at=buttons.findIndex(([b])=>b===e.target)
  if(at<0)return
  e.stopPropagation();e.preventDefault()
  const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
  const down=e.key==='ArrowDown'
  const other=buttons[at+(down?columns:-columns)]
  if(other){other[0].focus();choose(other[1])}
  else (down?goButton:previous).focus()
 }
}
const advice=[
 'Distant calls can signal a hunter. Take cover under masonry and crouch until hidden.',
 'Look for a warning glow before steam escapes from pipe seams. Stay clear of a winding electric coil.',
 'Use solid roofs when vents heat up. Watch the wind before jumping between flues.',
 'Find shelter in snow. Jump away before the coils tighten.',
 'Pause in a glowing air pocket to refill your lungs. Jump to shake off a swarm.',
 'Keep away from the long moving tines. A stolen stone leaves you briefly unarmed.',
 'Use a sailfin in the water for a faster ride. Jump as you reach the surface. Move slowly near reeds.',
 'Use a hanging glowbug or craft an oil lamp. A light pulse scatters spiders and temporarily blinds a patrol.',
 'Catch a silk moth with Use. Reel with Up or Down and jump to release. Watch for poles that move.',
 'Steer in all directions. Jump to boost. Leave the space between paired terminals when they glow orange.',
 'Use a passing reed walker to cross red grass. Jump to dismount or escape the roots.',
 'Shelter from the spores and look for the lower pumps. Check for a lure before climbing.'
]
// Keep each resource colour consistent between recipe costs and the pack.
// All SVG paths and colours come from this table, never from save data.
const glyphs={
 ore:['#85dfff','M4 14 8 6 16 3 21 13 17 20 7 20Z M8 6 15 11 16 3 M15 11 12 20 M15 11 21 13'],
 resin:['#ffb665','M12 2C10 7 5 11 5 15A7 7 0 0 0 19 15C19 11 14 7 12 2Z M8 15Q8 18 11 18'],
 fibre:['#a1ed94','M5 21 18 5M9 16C4 10 12 4 21 3Q21 19 9 16ZM13 11 13 7M13 11 17 11'],
 coins:['#ffcb65','M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2Z M12 6L16 12L12 18L8 12Z'],
 life:['#fa806e','M12 8C1 1 -1 15 8 21L12 20L16 21C25 15 23 1 12 8Z M12 8Q12 2 18 2Q17 7 12 8Z']
}
function icon(node,id){
 const [col,path]=glyphs[id]
 const el=element('span',node,'stockIcon')
 el.setAttribute('aria-hidden','true')
 el.style.color=col
 el.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
}
const local=(en,fr)=>french?fr:en
const summary={
 lamp:local('Cave light · 120 s','Éclairage des grottes · 120 s'),
 filter:local('Shield · 90 s','Protection · 90 s'),
 salve:local('+1 fruit','+1 fruit'),flare:local('Stun','Étourdir'),
 cake:local('+2 fruits','+2 fruits')
}
function costIcons(parent,payment){
 const cost=element('span',parent,'price')
 for(const [id,n] of Object.entries(payment))if(n){
  const item=element('span',cost)
  icon(item,id);element('b',item,'',String(n))
  item.title=t(resources[id])
  item.setAttribute('aria-label',n+' '+t(resources[id]))
 }
 return cost
}
export function pack(g,modal,back,page='Pack',feedback='',scroll=0){
 modal('Field pack','',[],back)
 const d=$('dialog');d.classList.add('satchel')
 $('closeDialog').hidden=false
 const tabs=element('nav',d,'bookmarks')
 for(const name of ['Pack','Upgrades','Companions','Journal']){
  const b=button(tabs,'',name==='Upgrades'?local('Upgrades','Améliorations'):name,()=>pack(g,modal,back,name));b.setAttribute('aria-pressed',String(page===name))
 }
 const refresh=message=>pack(g,modal,back,page,message,d.scrollTop)
 const a=g.state.pack,f=forms[g.hero]
 const stats=element('div',d,'packStats')
 const tag=(k,v,id)=>{
  const el=element('span',stats,'stock')
  if(id)icon(el,id)
  element('span',el,'',k);element('strong',el,'',String(v))
 }
 function row(title,copy,parent=d){
  const r=element('div',parent,'supply')
  const info=element('div',r);element('strong',info,'',title);element('span',info,'',copy)
  return r
 }
 function action(r,name,enabled,run){
  const b=button(r,'command',name,run);b.disabled=!enabled;return b
 }
 if(feedback)element('div',tabs,'receipt',feedback).setAttribute('role','status')
 const held=g.state.hands
 const gear={spear:'Spear',stone:'Stone',repeller:'Repeller',bait:'Bait'}
 function inventory(){
  const r=row(gear[held[0]]||'Free hand','Other hand · '+(gear[held[1]]||'Empty'))
  action(r,'Swap',held.some(Boolean),()=>{hands.swap(g);refresh('Hands swapped.')})
  action(r,'Drop',!!held[0],()=>{hands.drop(g);refresh(g.den?'Dropped in shelter. Sleep to save.':'Item dropped.')})
 }
 if(page==='Pack'||page==='Upgrades'){
  tag(local('Life','Vie'),g.p.food+'/'+g.maxLife,'life')
  tag(local('Coins','Pièces'),g.state.purse.coins,'coins')
 }
 if(page==='Pack'){
  for(const [id,label] of Object.entries(resources))tag(label,a[id],id)
  const relics=element('div',d,'abilities')
  const detail=element('div',d,'relicInfo')
  for(const a of abilities){
   const has=g.state.abilities.includes(a.id)
   const b=button(relics,'',has?a.icon:'·',()=>{
    detail.textContent=a.name+' · '+a.skill
    for(const x of relics.children)x.setAttribute('aria-pressed',String(x===b))
   })
   b.disabled=!has
   b.style.setProperty('--tone',a.color)
   b.setAttribute('aria-label',has?a.name:local('Undiscovered','À découvrir'))
   if(has){
    b.title=a.name
    b.innerHTML='<svg viewBox="-12 -12 24 24" width="26" height="26" style="vertical-align:middle" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+sealPath[a.icon]+'"/></svg>'
   }
  }
  packPlate(g,d)
  inventory()
  if(g.den){
   const contents=g.current.loose.map(item=>gear[item.type]).filter(Boolean)
   row('Shelter storage',contents.length?contents.join(' · '):'Empty')
  }
  const r=row(f.name,f.role)
  if(g.den&&!g.closing)action(r,'Change',true,()=>chooseForm(modal,g.hero,id=>{
   equip(g,id);g.still=0
   g.emit('hero',id);refresh(forms[id].name+' selected')
  },()=>refresh(''),true))
  const bait=row('Bait',local('Tame a hunter','Apprivoiser un chasseur'))
  costIcons(bait.firstChild,{fibre:1})
  action(bait,'Prepare',held.includes(null)&&a.fibre>0,()=>{
   if(makeBait(g))refresh('Bait ready to throw.')
  })
  for(const item of recipes){
   const [id,title,cost]=item
   const entry=row(t(title)+(a[id]&&id!=='lamp'?' ×'+a[id]:''),summary[id])
   if(id==='lamp'&&g.lantern)element('span',entry.firstChild,'recipe',t('Equipped')+' · '+Math.ceil(a.lampTime)+' s')
   else costIcons(entry.firstChild,cost)
   if(id==='filter'&&g.warmth>0)element('span',entry.firstChild,'recipe',Math.ceil(g.warmth)+' s')
   if(a[id]&&id!=='lamp'){
    const ok=!((id==='salve'||id==='cake')&&g.p.food>=g.maxLife||id==='flare'&&(g.transit||g.den))
    action(entry,'Use',ok,()=>{if(useItem(g,id)){if(id==='flare')back();else refresh(title+' used.')}})
   }
   if(id!=='lamp'||!g.lantern)action(entry,'Craft',canMake(g,item),()=>{if(craft(g,id))refresh(title+(id==='lamp'?' equipped.':' crafted.'))})
  }
 }else if(page==='Upgrades'){
  element('p',d,'packIntro',local('Nib sells permanent upgrades. First shop · ','Nib vend des améliorations permanentes. Première boutique · ')+t('Broken Viaduct'))
  for(const upgrade of upgrades(g)){
   const {name,description,level,max,price}=upgrade
   const entry=row(name,description)
   entry.classList.add('upgradeLine')
   const filled=element('div',entry.firstChild,'upgradeSlots')
   filled.setAttribute('aria-label',name+' · '+level+'/'+max)
   for(let i=0;i<max;i++)element('i',filled,i<level?'owned':'')
   const label=element('div',entry,'upgradeCount')
   element('strong',label,'',level+' / '+max)
   if(level>=max)element('span',label,'',local('Complete','Au maximum'))
   else{
    const next=element('span',label,'nextCost')
    icon(next,'coins');element('span',next,'',String(price))
   }
  }
 }else if(page==='Companions'){
  row('Hunters',wildlife(g))
  const pack=(g.current.fauna?.hunters||[]).filter(h=>!h.dead&&h.trust)
  for(const h of pack){
   const species=['Rose','Green','Blue','Amber','Pale','Violet','Teal'][h.kind]
   row(species+' hunter · '+h.trust+'/3',h.befriended?local('Ally','Allié'):'Bait')
  }
  if(!pack.length&&!g.opts.peaceful)element('small',d,'',local('3 bait → 1 ally','3 appâts → 1 allié'))
  if(!g.state.family.length){
   element('p',d,'packIntro',local('First nest · ','Premier nid · ')+t('Broken Viaduct'))
  }
  for(const m of g.state.family){
   const r=row(names[m.id]+' · '+(m.carried?'Carried':'Following'),'Food '+m.full+'/3 · Bond '+m.bond+'/5')
   costIcons(r.firstChild,{fibre:1})
   action(r,'Feed',m.full<3&&a.fibre>0,()=>{if(feed(g,m.id))refresh('Shared food with '+names[m.id]+'.')})
   action(r,m.carried?'Release':'Carry',true,()=>{carry(g,m.id);refresh('')})
  }
  if(g.state.family.length)element('small',d,'',local('1 meal per companion each day','1 repas par compagnon chaque jour'))
 }else{
  if(!g.god){
   stats.className='chartTotals'
   const {visited,camps,pearls}=g.state
   for(const [label,n,goal] of [
    [local('Rooms','Salles'),visited.length,roomTotal],
    [local('Shelters','Abris'),camps.length,shelterTotal],
    [local('Energy cells','Cellules'),pearls.length,pearlTotal]
   ]){
    const meter=element('div',stats)
    meter.style.setProperty('--level',100*n/goal+'%')
    element('span',meter,'',label)
    element('strong',meter,'',n+' / '+goal)
   }
  }
  row(regions[g.region].name+' · '+g.current.name,describe(g))
  row('Current objective',g.objective())
  const logs=journalEntries(g)
  if(!g.god&&!g.state.won){
   const lights=g.state.abilities.length+' / '+abilities.length
   row(local('Lantern seeds','Graines de lanterne')+' · '+lights,local('Each tool lights a seed in the cabins.','Chaque outil éclaire une graine dans les abris.')+
    (logs.length?'':local(' Link two keepers or read three records to power both circuits.',' Relie deux gardiens ou lis trois fiches pour alimenter les deux circuits.')))
  }
  const notes=element('details',d,'manual')
  element('summary',notes,'','Field notes')
  row(regions[g.region].name,advice[g.region]||local('Explore the two hidden chambers.','Explore les deux chambres cachées.'),notes)
  row('Hunting grounds',wildlife(g)+' · '+(g.den?'Stored items stay here when you sleep.':'Hunter positions change while you are away. A red pulse at a pipe warns of a pursuit.'),notes)
  row('Surviving a bite','Pull away and tap Jump repeatedly. Throw a stone, spear or bait to loosen the jaws. A repeller can scare off smaller hunters.',notes)
  row(local('Fern’s lantern','Lanterne de Fern'),local('By day, follow the twin flashes to your objective. At night they point to a cabin. Choose Guide me on the map to revisit a room.','De jour, les deux éclats te guident vers ton objectif. À la tombée de la nuit, ils te mènent à un abri. Sur la carte, choisis « Guider » pour retourner dans une salle.'),notes)
  row(local('Nightfall','Tombée de la nuit'),local('Darkness closes in during the last 90 seconds. Reach a cabin and seal the door before your light runs out.','L’obscurité avance dans les 90 dernières secondes. Rejoins une cabane et ferme la porte avant que ta lumière ne s’éteigne.'),notes)
  row(local('Fruit and rest','Fruits et repos'),local('A hit costs one fruit. You are protected for three seconds. Sleep at the back of a cabin to restore all your life.','Tu perds un fruit par coup et tu es protégé pendant trois secondes. Dors au fond d’une cabane pour retrouver tous tes points de vie.'),notes)
  row('Regional filters','The blight can spread through a passage when you sleep. Use the pink filter in an affected region to stop it there permanently.',notes)
  if(!logs.length)row('No records yet',t('Speak to the keeper in Reed Nursery and look for illuminated record stations.'))
  else for(const [i,log] of logs.entries()){
   const [title,...body]=log.split(' · ')
   if(!i)row('Discoveries',log)
   else{
    const entry=element('details',d,'manual')
    element('summary',entry,'',title)
    element('span',entry,'',body.join(' · '))
   }
  }
 }
 button(d,'btn','Back',back)
 d.scrollTop=scroll
}
