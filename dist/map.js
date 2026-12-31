import {cabinIcon,hatchSign} from './cabin.js'
import {t,french} from './locale.js'
import {stationInfo} from './journey.js'
import {terrain,landmarks,loadMapArt,preview,zonePreview} from './map-art.js'
import {regions, makeDen, roomId, roomCount} from './world.js'
import {buildAtlas, atlasTotal, route, paint, playerMarker, shopIcon, goalIcon, edgeAngle, edgeColor, edgePath, lockPath, sealPath} from './atlas.js'

const icon = data=>'<svg aria-hidden="true" viewBox="-13 -13 26 26">'+data+'</svg>'
const stationLabel=s=>!s?'':s.keeper||(s.read?(french?'Fiche lue':'Record read'):(french?'Fiche à lire':'Unread record'))
const stationIcon=s=>'<circle r="11" fill="#091624" stroke="'+(s.read?'#aac6d4':'#ffce7c')+'" stroke-width="1.5"/>'+
 (s.keeper?'<path fill="#ffa95e" d="M-6-5H6V4H-6Z"/><path stroke="#121424" stroke-width="3" d="M-3-2V1M3-2V1"/>':
  '<path fill="none" stroke="#e7e6c9" stroke-width="1.8" d="M-5-6H5V6H-5ZM-3-2H3M-3 2H1"/>')
const energyName=french?'Cellule d’énergie':'Energy cell'
const energyIcon='<circle r="10" stroke="#ffdd8d" stroke-width="1.6" fill="#492f28"/><circle r="6.5" fill="#ffbd6c"/><circle cx="-2" cy="-2" r="3" fill="#fff4be"/>'
const hasEnergy=(state,r)=>r?.pearl&&!state.pearls?.includes(r.pearlId)
const shopName=french?'Boutique de Nib':'Nib’s shop'
const shopInfo=french?'Améliorations permanentes contre des pièces':'Permanent upgrades for coins'
const clamp = (x,min,max)=>Math.max(min,Math.min(max,x))
const xy = e=>({x:e.clientX,y:e.clientY})
const gap = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const middle = (a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})

const crossing=french?
  {left:'Marcher à gauche',right:'Marcher à droite',up:'Monter à la perche',down:'Descendre la perche'}:
  {left:'Walk left',right:'Walk right',up:'Climb up',down:'Climb down'}
const tunnel=french?
  {left:'Tunnel à gauche',right:'Tunnel à droite',up:'Tunnel vers le haut',down:'Tunnel vers le bas'}:
  {left:'Left tunnel',right:'Right tunnel',up:'Tunnel up',down:'Tunnel down'}
const padlock=`<path d="${lockPath}" fill="#06141c" stroke="currentColor" stroke-linejoin="round" stroke-width="2.5"/>`
const seal=a=>`<circle r="11" fill="#06141c" stroke="${a.color}" stroke-width="1.6"/><path d="${sealPath[a.icon]}" fill="none" stroke="${a.color}" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"/>`
const chevron=g=>`<path transform="rotate(${edgeAngle[g.dir]})" d="${edgePath}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
export function roomDetail(state,atlas,n){
  const playerIcon=playerMarker(state.hero),shelterIcon=cabinIcon(n.saved)
  const r=n.here&&state.den?makeDen(n.r.region,n.r.index):n.r
  const {width=960,height=540,top=0}=r
  const sign=r.den?hatchSign(r):null
  const cabin=sign?{x:r.flip?width-sign.x:sign.x,y:sign.y+14}:r.shelter
  const symbolScale=Math.min(1.4,Math.max(width/960,height/540))
  const player=n.here?state.position:null
  const gates=r.den?[{...r.airlock,room:n.r.index,to:r.region}]:n.gates
  const goal=r.relic&&!(r.region===9?state.timingBeacon:state.won)
  const site=!r.den&&n.statue
  function statueName(){
    let direction=''
    if(player){
      const dx=site.x-player.x,dy=site.y-player.y
      if(Math.abs(dx)>45||Math.abs(dy)>47){
        direction=Math.abs(dx)>Math.abs(dy)?dx<0?'←':'→':dy<0?'↑':'↓'
      }
    }
    return `<div style="color:${site.color}">${icon(seal(site))}Statue · ${site.name} ${direction}</div>`
  }
  function destination(g){
    const b=atlas.rooms.get(roomId(g.to,g.room))
    if(!b)return 'Unexplored passage'
    return [g.to!==r.region&&regions[g.to].name,b.area&&b.area!==n.area&&b.area.name,g.room+1,b.name].filter(Boolean).join(' · ')
  }
  const path=p=>p.path.map(q=>[q.x,q.y-14].join(',')).join(' ')
  const label=(g,i)=>String.fromCharCode(65+i)
  const color=g=>g.lock?.color||(g.gold?'#ffcf69':g.edge?edgeColor:'#fbf9e9')
  const at=(a,shape,scale=1)=>`<g transform="translate(${a.x},${a.y-14}) scale(${scale*symbolScale})">${shape}</g>`
  const letter=(g,i,pos)=>at(pos,`<circle r="23" fill="#071722" stroke="${color(g)}" stroke-width="3"/><text text-anchor="middle" font-size="33" y="10" font-family="DMSans" fill="${color(g)}">${label(g,i)}</text>`)
  const ends=r.pipes.flatMap(p=>[p.path[0],p.path.at(-1)])
  const occupied=[...ends,...gates.filter(g=>!g.edge&&!g.lock),cabin,r.relic,site].filter(Boolean)
  const clear=({x,y})=>occupied.every(p=>Math.hypot(x-p.x,y-p.y)>51*symbolScale)
  const inset=26*symbolScale
  const fit=(x,y)=>({x:clamp(x,inset,width-inset),y:clamp(y,top+14+inset,554-inset)})
  function stallPosition(p){
    // Keep the awning adjacent to the shop even when a gate or an
    // airlock shares its platform. Reserve the space before labelling exits.
    const d=58*symbolScale
    const choices=[[0,0],[0,-d],[-d,0],[d,0],[0,d]].map(([dx,dy])=>fit(p.x+dx,p.y-21+dy))
    const pos=choices.find(clear)??choices[0]
    occupied.push(pos)
    return pos
  }
  const stall=!r.den&&n.shop&&stallPosition(n.shop)
  const station=stationInfo(r,state.journal,true)
  const post=station?.position&&stallPosition(station.position)
  const energy=hasEnergy(state,r)&&stallPosition(r.pearl)
  function face(){
    const pos=fit(player.x,player.y-37)
    const d=58*symbolScale
    const signs=[cabin,stall,post,energy].filter(Boolean)
    const slots=[pos,...[[0,-d],[0,d],[-d,0],[d,0],[0,-2*d],[0,2*d]].map(([x,y])=>fit(pos.x+x,pos.y+y))]
    const free=p=>signs.every(s=>Math.hypot(p.x-s.x,p.y-s.y)>=d*.95)
    return at(slots.find(free)??pos,playerIcon,1.9)
  }
  function marker(g,i){
    if(!g.edge&&!g.lock)return letter(g,i,fit(g.x,g.y))
    // Adjacent tunnel mouths often share the ledge. Stack the label and
    // chevrons when the ordinary side-by-side pair would cover a marker.
    const d=52*symbolScale
    const anchor=fit(g.x,g.y)
    const {x,y}=[anchor,...[[0,-d],[0,d],[d,0],[-d,0]].map(([dx,dy])=>fit(anchor.x+dx,anchor.y+dy))].find(clear)??anchor
    const sign=x<width/2?1:-1
    const options=[fit(x+d*sign,y),fit(x-d*sign,y),fit(x,y-d),fit(x,y+d)]
    const pos=options.find(p=>Math.hypot(x-p.x,y-p.y)>d*.93&&clear(p))??options[0]
    occupied.push({x,y},pos)
    const symbol=g.lock?`<g color="${color(g)}">${padlock}</g>`:`<g color="${color(g)}"><path transform="rotate(${edgeAngle[g.dir]})" d="${edgePath}" fill="none" stroke="#071722" stroke-width="6" stroke-linejoin="round"/>${chevron(g)}</g>`
    return at({x,y},symbol,2.2)+letter(g,i,pos)
  }
  function entry(g,i){
    const hint=g.lock?icon(padlock)+(french?'Requiert ':'Requires ')+g.lock.name:
      (g.gold?(french?'Objectif · ':'Goal · '):'')+(g.edge?icon(chevron(g))+crossing[g.dir]:g.gold?tunnel[g.dir]:'')
    return `<div style="color:${color(g)}"><b>${label(g,i)}</b><span>${destination(g)}${hint?`<small>${hint}</small>`:''}</span></div>`
  }
  const triangles=ends.map(e=>at(e,`<path transform="rotate(${({left:90,right:-90,up:180,down:0})[e.dir]})" d="M-15 -11H15L0 14Z" fill="#94fcf6" stroke="#061721" stroke-width="3"/>`)).join('')
  return `
    <div class="tc-preview" style="--ratio:${width/height}"><canvas width="${width}" height="${height}" aria-hidden="true"></canvas>
    <svg class="tc-floor" role="img" aria-label="${t(r.name)} · ${french?'Passages et conduits':'Exits and pipes'}" viewBox="0 ${top} ${width} ${height}">
     ${r.pipes.map(p=>`<polyline points="${path(p)}" stroke="#07121b" stroke-width="11" fill="none"/><polyline points="${path(p)}" stroke="#a5f6ed" stroke-width="5.5" stroke-dasharray="7 7" fill="none"/>`).join('')}
     ${triangles}${gates.map(marker).join('')}
     ${cabin?at(cabin,shelterIcon,2.5):''}${goal?at(r.relic,goalIcon,2.3):''}
     ${site?at(fit(site.x,site.y-11),seal(site),2.3):''}
     ${stall?at(stall,shopIcon,2.5):''}
     ${post?at(post,stationIcon(station),2.1):''}
     ${energy?at(energy,energyIcon,1.95):''}
     ${player?face():''}
    </svg></div>
    <div class="tc-legend">
     ${state.god&&r.shelter?'<button type="button" class="tc-den">Enter shelter</button>':''}
     ${!r.den&&n.zone?`<h3 style="color:${n.zone.color}">${n.zone.name}</h3>`:'<h3>'+(r.den?'Shelter':'Passages')+'</h3>'}
     ${site?statueName():''}
     ${post?`<div class="tc-post">${icon(stationIcon(station))}${stationLabel(station)}</div>`:''}
     ${energy?`<div class="tc-post">${icon(energyIcon)}${energyName}</div>`:''}
     ${stall?`<div class="tc-shop">${icon(shopIcon)}<span>${shopName}<small>${shopInfo}</small></span></div>`:''}
     ${gates.map(entry).join('')}
     ${r.pipes.length?'<div class="tc-short"><svg viewBox="0 0 32 32"><path fill="#97f8ff" d="M3 8H29L16 26Z"/></svg>'+(french?'Raccourci':'Shortcut')+'</div>':''}
     ${cabin?'<div>'+icon(shelterIcon)+(n.saved?'Saved shelter':'Shelter')+'</div>':''}
     ${goal?'<div>'+icon(goalIcon)+(r.region===9?'Timing beacon':'Amber Wells')+'</div>':''}
     ${player?'<div>'+icon(playerIcon)+'Your position</div>':''}
    </div>
`
}
export function showMap(el,state,close,travel,guideTo){
  el._observer?.disconnect()
  const atlas=buildAtlas(state)
  const playerIcon=playerMarker(state.hero),shelterIcon=cabinIcon(true)
  function refreshDetail(n){
    const target=detail.querySelector('canvas')
    if(!target||detail.hidden||!target.isConnected)return
    const r=n.here&&state.den?makeDen(n.r.region,n.r.index):n.r
    const ctx=target.getContext('2d')
    const render=img=>{
      if(!target.isConnected||detail.hidden)return
      ctx.save()
      ctx.translate(0,-(r.top??0))
      terrain(ctx,r,landmarks[regions[r.region].code][0],960,960,img)
      ctx.restore()
    }
    render()
    // The inspector can show the full panorama. Retain only its painted
    // pixels, not a second set of full-size images for the world diagram.
    if(!r.den&&n.zone){
      const full=new Image()
      full.onload=()=>render(full)
      full.src=zonePreview(n.zone.id)
    }
    const btn=detail.querySelector('.tc-den')
    if(btn)btn.onclick=()=>travel(r.region,r.index,true)
  }
  const place=regions[state.region]
  const current=atlas.rooms.get(atlas.here)
  const areas=[...atlas.areas.values(),...atlas.zones.values()].map(a=>({...a,district:typeof a.id==='number'}))
  const hint=state.guide
  const shortcut=hint?.shortcut
  const inn=shortcut&&!state.blockTravel&&atlas.rooms.get(shortcut.id)
  const option=inn?.saved?(shortcut.refuge?(french?'Voir le refuge':'Show refuge'):
   (french?'Voir l’abri · −'+shortcut.saved+' passages':'Show cabin · −'+shortcut.saved+' crossings')):''
  const guide=hint?`<aside class="tc-route">
     <div class="tc-mission">
       <strong><svg aria-hidden="true"><use href="#fernLamp"/></svg>${hint.title}</strong>
       <span>${hint.detail}</span>
       ${state.waypoint!=null&&state.canGuide?'<button class="tc-clear" type="button">'+(french?'Annuler le trajet':'Clear route')+'</button>':''}
       ${hint.count&&!option?'<small>'+hint.count+'</small>':''}
     </div>
     ${option?'<button type="button" class="tc-suggest" title="'+t(inn.name)+'">'+icon(shelterIcon)+option+'</button>':''}
   </aside>`:''
  const loaded=new Set()
  const tool=(id,title,path)=>`<button type="button" data-tool="${id}" aria-label="${title}" title="${title}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg></button>`
  el.innerHTML=`<section class="tc-map" aria-label="World map">
    <header class="tc-map-head">
      <h2>World map</h2>
      <nav aria-label="Map level">${['Regions','All rooms','Local rooms'].map((name,i)=>`<button type="button" data-level="${i}" title="${name} (${i+1})">${name}</button>`).join('')}</nav>
      <div class="tc-locator">${icon(playerIcon)}<span>${current.zone?.name||current.area?.name||place.name} · ${state.den?'Shelter':'Room '+(current.r.index+1)}</span></div>
      ${tool('close','Close map','m5 5 14 14M19 5 5 19')}
    </header>
    <div class="tc-chart">
    ${guide}
    <div class="tc-stage">
      <canvas tabindex="0" aria-label="Map. Use arrow keys to pan, plus and minus to zoom, Home to locate your room and Enter to inspect the selection."></canvas>
      <div class="tc-zoom">
        ${tool('in','Zoom in','M4 12h16M12 4v16')}
        ${tool('out','Zoom out','M4 12h16')}
        ${tool('fit','Fit map','M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6')}
        ${tool('here','Center on player','M12 1v4m0 14v4M1 12h4m14 0h4M12 5a7 7 0 1 0 .01 0M12 10a2 2 0 1 0 .01 0')}
      </div>
      <nav class="tc-areas" aria-label="${french?'Sous-régions découvertes':'Discovered subregions'}" hidden></nav>
    </div>
    <div class="tc-cutaway" hidden></div>
    </div>
    <footer class="tc-map-foot">
      <div class="tc-info" aria-live="polite">
        <label class="tc-pick"><i title="${shopName}" hidden>${icon(shopIcon)}</i><span></span><select aria-label="Choose a discovered location"></select></label>
        <p></p>
      </div>
      <div class="tc-key"></div>
      <div class="tc-commands">
        <button type="button" class="tc-warp" hidden>${state.god?'Teleport':icon(shelterIcon)+'Travel to shelter'}</button>
        <button type="button" class="tc-pin" hidden><svg aria-hidden="true"><use href="#fernLamp"/></svg>${french?'Guider':'Guide me'}</button>
        <button type="button" class="tc-inspect"></button>
      </div>
    </footer>
  </section>`
  const one=selector=>el.querySelector(selector)
  const panel=one('.tc-map'),canvas=one('canvas'),stage=one('.tc-stage')
  const detail=one('.tc-cutaway'),select=one('.tc-pick select')
  const inspect=one('.tc-inspect'),warp=one('.tc-warp'),key=one('.tc-key')
  const pin=one('.tc-pin'),clear=one('.tc-clear')
  if(clear)clear.onclick=()=>guideTo(null)
  pin.onclick=()=>{if(!pin.hidden)guideTo(view.pick.r)}
  const strip=one('.tc-areas')
  const tools=Object.fromEntries([...panel.querySelectorAll('[data-tool]')].map(b=>[b.dataset.tool,b]))
  const tabs=[...panel.querySelectorAll('[data-level]')]
  const pointers=new Map()
  const view={diagram:null,pick:null,path:new Set(),hover:null,cx:0,cy:0,z:1,all:false}
  let loadedLevel=-1,frame=0,level=2,min=0,max=0,fit=1,tap=null
  function draw(){
    if(frame||!detail.hidden)return
    frame=requestAnimationFrame(()=>{
      frame=0
      if(el.hidden||!canvas.isConnected||!detail.hidden)return
      const {diagram:d,z}=view
      // Keep at least part of the mapped area reachable after any drag.
      view.cx=clamp(view.cx,d.left,d.right)
      view.cy=clamp(view.cy,d.top,d.bottom)
      tools.out.disabled=z<=min+.0001
      tools.in.disabled=z>=max-.0001
      paint(canvas,atlas,state,view)
      if(!d.overview&&z*d.w>=36){
        const due=[]
        for(const n of d.nodes){
          if(!n.zone||loaded.has(n.zone.id))continue
          const x=Math.abs((n.x-view.cx)*z*view.sx),y=Math.abs((n.y-view.cy)*z*view.sy)
          if(x>canvas.clientWidth/2+d.w*z||y>canvas.clientHeight/2+d.h*z)continue
          loaded.add(n.zone.id);due.push(n.zone)
        }
        if(due.length)loadMapArt([],[],due,draw)
      }
    })
  }
  function center(n){
    view.cx=n.x;view.cy=n.y
    draw()
  }
  function fitMap(first=false){
    const {diagram:d}=view
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const edge=d.overview?18:60
    fit=Math.min(Math.max(32,w-32)/(d.right-d.left),Math.max(32,h-edge)/(d.bottom-d.top),d.overview?2.4:5.8)
    // Open up the gaps in a full regional map on a narrow phone or a
    // shallow landscape display. Room silhouettes keep their native aspect.
    const spread=!view.all&&d.nodes.length>4
    view.sx=spread?clamp((w-32)/((d.right-d.left)*fit),1,d.overview?1.64:2.3):1
    view.sy=spread?clamp((h-edge)/((d.bottom-d.top)*fit),1,d.overview?2.65:2.1):1
    min=fit*.68;max=Math.max(fit*1.65,d.overview?3.2:7.5)
    view.z=fit;view.cx=(d.left+d.right)/2
    view.cy=(d.top+d.bottom)/2+(d.overview||view.all?0:9/(fit*view.sy))
    // Newly explored land should be large enough to recognise even on
    // a phone. The fit control still reveals the entire fogged canvas.
    if(first&&d.overview&&atlas.places.size<d.nodes.length){
      const places=[...atlas.places.values()]
      const xs=places.map(n=>n.x),ys=places.map(n=>n.y)
      const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
      const scale=Math.min((w-32)/((right-left+436)*view.sx),(h-edge)/((bottom-top+310)*view.sy),1.65)
      if(scale>fit){
        view.cx=(left+right)/2;view.cy=(top+bottom)/2;view.z=scale
      }
    }
    if(first&&view.all&&fit<.42){
      view.z=.42;center(view.pick)
    }
    draw()
  }
  function zoom(factor,at){
    const old=view.z
    view.z=clamp(old*factor,min,max)
    if(at){
      const rect=canvas.getBoundingClientRect()
      view.cx+=(at.x-rect.left-rect.width/2)*(1/old-1/view.z)/view.sx
      view.cy+=(at.y-rect.top-rect.height/2)*(1/old-1/view.z)/view.sy
    }
    draw()
  }
  // Keep global shortcuts for the long subregions. Local tabs also give
  // quick access to discovered environments, without exposing hidden rooms.
  const buttons=areas.map(area=>{
    const button=document.createElement('button')
    button.type='button'
    button.style.setProperty('--area',area.color)
    const parent=t(regions[area.region].name)
    const thumb=area.district?zonePreview(area.id):preview(area.id)
    const caption=area.district?'':'<small>'+parent+' · '+area.rooms.length+'/'+area.count+'</small>'
    button.innerHTML=`<img alt="" loading="lazy" decoding="async" src="${thumb}"><span>${caption}${t(area.name)}</span>`
    button.onclick=()=>{
      if(!level)switchTo(2,area.region)
      const cells=area.rooms
      const n=cells.find(p=>p.here)||cells[0]
      pick(n)
      const {diagram:d,sx,sy}=view
      const xs=cells.map(n=>n.x),ys=cells.map(n=>n.y)
      const left=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys)
      view.cx=(left+right)/2;view.cy=(top+bottom)/2
      view.z=clamp(Math.min((canvas.clientWidth-38)/((right-left)*sx+d.w),
        (canvas.clientHeight-52)/((bottom-top)*sy+d.h),2.1),min,max)
      draw()
    }
    strip.append(button)
    return button
  })
  strip.addEventListener('wheel',e=>{
    if(Math.abs(e.deltaX)>=Math.abs(e.deltaY)||e.ctrlKey||strip.scrollWidth<=strip.clientWidth)return
    e.preventDefault()
    strip.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1)
  },{passive:false})
  function pick(n){
    const hub=level===0
    const region=hub?n.id:n.r.region
    const group=hub?n:atlas.places.get(region)
    view.pick=n
    view.path=route(view.diagram,n)
    select.value=n.id
    one('.tc-pick i').hidden=!n.shop
    one('.tc-pick span').textContent=n.name
    one('.tc-pick').style.color=n.color
    const count=group.rooms.length+' / '+roomCount(region)+' rooms'
    let active
    buttons.forEach((button,i)=>{
      const selected=!button.hidden&&(hub?areas[i].region===region:areas[i].id===(n.zone?.id??n.area?.id))
      button.setAttribute('aria-pressed',selected)
      if(selected&&!active)active=button
    })
    if(active&&!strip.hidden&&detail.hidden){
      const a=active.getBoundingClientRect(),b=strip.getBoundingClientRect()
      if(a.left<b.left||a.right>b.right)strip.scrollLeft+=(a.left+a.right-b.left-b.right)/2
    }
    const den=state.den&&n.here
    const post=stationLabel(stationInfo(n.r,state.journal))
    const status=den?'Inside shelter':post||(hasEnergy(state,n.r)?energyName:n.statue?'Statue · '+n.statue.name:n.saved?'Shelter saved':n.r?.shelter?'Shelter':n.r?.hidden?'Hidden room':'')
    one('.tc-info p').textContent=n.unknown?'Unexplored region':hub?count+' · '+group.saved+' saved '+(group.saved===1?'shelter':'shelters'):
      ((detail.hidden&&n.zone?.name)||n.area?.name||group.name)+' · Room '+(n.r.index+1)+(status?' · '+status:'')
    warp.hidden=hub||(!state.god&&(!n.saved||!state.started||den||!!state.blockTravel))
    pin.hidden=hub||!state.canGuide||!guideTo||n.here||n.saved||n.id===state.waypoint||n.unknown
    if(option){
      const chosen=!hub&&n.id===inn.id
      one('.tc-suggest').setAttribute('aria-pressed',chosen)
      one('.tc-mission span').textContent=chosen?
       (french?'Le trajet est instantané. Dors sur place pour sauvegarder.':'Travel is instant. Sleep there to save your progress.'):hint.detail
    }
    inspect.disabled=!!n.unknown
    inspect.textContent=hub?'View rooms':detail.hidden?'Inspect room':'Back to map'
    const names=level===0?[atlas.places.size,regions.length,'regions']:level===1?[atlas.rooms.size,atlasTotal,'rooms']:[group.rooms.length,roomCount(region),'rooms']
    key.textContent=state.god?'God mode':names[0]+' / '+names[1]+' '+names[2]+' mapped'
    key.hidden=!detail.hidden||!warp.hidden||!pin.hidden
    if(!detail.hidden){
      detail.innerHTML=roomDetail(state,atlas,n)
      refreshDetail(n)
      detail.scrollTop=0
    }
    draw()
  }
  function switchTo(l,region=state.region){
    pointers.clear();tap=null
    stage.hidden=false;detail.hidden=true
    view.hover=null
    level=l
    view.all=l===1
    const d=view.diagram=l===0?atlas.overview:l===1?atlas.world:atlas.local(region)
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===l))
    buttons.forEach((button,i)=>button.hidden=l===2?areas[i].region!==region:areas[i].district)
    strip.setAttribute('aria-label',l===2?(french?'Milieux découverts':'Discovered environments'):(french?'Sous-régions découvertes':'Discovered subregions'))
    strip.hidden=!buttons.some(b=>!b.hidden)
    if(loadedLevel!==l){strip.scrollLeft=0;loadedLevel=l}
    select.setAttribute('aria-label',l===0?'Choose a region':'Choose a discovered room')
    select.innerHTML=d.nodes.filter(n=>!n.unknown).map(n=>{
      const habitat=n.zone?.name||n.area?.name
      const text=[l===1&&regions[n.r.region].name,habitat,n.r&&(n.r.index+1),n.name].filter(Boolean).join(' · ')
      const post=stationLabel(stationInfo(n.r,state.journal))
      return `<option value="${n.id}">${text}${post?' · '+post:''}${hasEnergy(state,n.r)?' · '+energyName:''}${n.statue?' · Statue · '+n.statue.name:''}${n.unknown?' · Unexplored':n.saved?' · Saved shelter':''}${n.shop?' · '+shopName:''}</option>`
    }).join('')
    select.disabled=select.options.length<2
    pick(d.nodes.find(n=>n.here)||d.nodes.find(n=>!n.unknown))
    fitMap(true)
    width=canvas.clientWidth;height=canvas.clientHeight
  }
  function focus(n){
    pick(n)
    center(n)
    if(view.z<.75)zoom(.75/view.z)
  }
  function toggleDetail(){
    if(view.pick.unknown)return
    if(level===0){switchTo(2,view.pick.id);return}
    const fromMap=document.activeElement===canvas
    stage.hidden=!stage.hidden
    detail.hidden=!stage.hidden
    pick(view.pick)
    if(fromMap)inspect.focus({preventScroll:true})
  }
  // Use one camera for touch, a precision trackpad and a mouse wheel.
  function hit(p){
    const rect=canvas.getBoundingClientRect()
    const {z,cx,cy,diagram:d,sx,sy}=view
    const x=p.x-rect.left-rect.width/2,y=p.y-rect.top-rect.height/2
    let best=null,dist=Infinity
    for(const n of d.nodes){
      if(n.unknown)continue
      const a=x-(n.x-cx)*z*sx,b=y-(n.y-cy)*z*sy
      if(Math.abs(a)>Math.max(19,d.w*z*sx*.56)||b< -Math.max(18,d.h*z*(d.overview?sy:1)*.52)||b>Math.max(18,d.h*z*(d.overview?sy:1)*.52+17))continue
      const score=a*a+b*b
      if(score<dist){best=n;dist=score}
    }
    return best
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault()
    canvas.focus({preventScroll:true})
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,xy(e))
    tap=pointers.size===1?xy(e):null
  }
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId),p=xy(e)
    if(!old){
      if(e.pointerType==='mouse'){
        const hover=hit(p)
        if(view.hover!==hover){view.hover=hover;draw()}
        canvas.style.cursor=hover?'pointer':'grab'
      }
      return
    }
    if(tap&&gap(tap,p)<6)return
    tap=null;view.hover=null;canvas.style.cursor='grabbing'
    pointers.set(e.pointerId,p)
    let from=old,to=p
    if(pointers.size===2){
      const b=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1]
      from=middle(old,b);to=middle(p,b)
      zoom(gap(p,b)/Math.max(2,gap(old,b)),from)
    }
    view.cx-=(to.x-from.x)/(view.z*view.sx)
    view.cy-=(to.y-from.y)/(view.z*view.sy)
    draw()
  }
  canvas.onpointerleave=()=>{view.hover=null;draw()}
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(!pointers.delete(e.pointerId))return
    canvas.style.cursor='grab'
    const n=tap&&e.type==='pointerup'&&gap(tap,xy(e))<7&&hit(tap)
    tap=null
    if(n){pick(n);toggleDetail()}
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    if(!e.ctrlKey&&(e.shiftKey||e.deltaX)){
      view.cx+=(e.deltaX||e.deltaY)/(view.z*view.sx)
      if(!e.shiftKey)view.cy+=e.deltaY/(view.z*view.sy)
      draw();return
    }
    const delta=e.deltaMode===1?e.deltaY*16:e.deltaY
    if(view.all&&!e.ctrlKey&&(e.shiftKey||e.deltaX||e.deltaMode===0&&Math.abs(delta)<45)){
      view.cx+=(e.shiftKey?delta:e.deltaX)/view.z
      if(!e.shiftKey)view.cy+=delta/view.z
      draw();return
    }
    zoom(Math.exp(-clamp(delta*(e.ctrlKey?.011:.002),-.65,.65)),xy(e))
  },{passive:false})
  select.onchange=()=>focus(view.diagram.nodes.find(n=>n.id===Number(select.value)))
  inspect.onclick=toggleDetail
  // Selecting the suggested cabin only previews it. Travel still requires
  // the normal confirmation, just like a manually selected saved shelter.
  if(option)one('.tc-suggest').onclick=()=>{
    switchTo(2,inn.r.region)
    focus(view.diagram.nodes.find(n=>n.id===inn.id))
    warp.focus({preventScroll:true})
  }
  warp.onclick=()=>{
    const n=view.pick
    if(!warp.hidden)travel(n.r.region,n.r.index)
  }
  tabs.forEach((b,i)=>b.onclick=()=>switchTo(i))
  tools.close.onclick=()=>close()
  tools.fit.onclick=()=>fitMap()
  tools.in.onclick=()=>zoom(1.42)
  tools.out.onclick=()=>zoom(1/1.42)
  tools.here.onclick=()=>{
    const n=view.diagram.nodes.find(n=>n.here)
    if(!n)switchTo(2)
    focus(view.diagram.nodes.find(n=>n.here))
  }
  panel.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.target===select)return
    if(e.key==='Escape'&&!detail.hidden){
      e.stopPropagation();e.preventDefault();toggleDetail();return
    }
    if(['1','2','3'].includes(e.key))switchTo(Number(e.key)-1)
    else if(!detail.hidden)return
    else if(e.key==='Home')tools.here.click()
    else if(e.key==='0')fitMap()
    else if(e.key==='+'||e.key==='=')zoom(1.3)
    else if(e.key==='-')zoom(1/1.3)
    else if(e.key==='Enter'&&e.target===canvas)toggleDetail()
    else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      view.cx+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*50/(view.z*view.sx)
      view.cy+=((e.key==='ArrowDown')-(e.key==='ArrowUp'))*50/(view.z*view.sy)
      draw()
    }else return
    e.preventDefault()
  }
  let width,height
  switchTo(state.god||!state.started?0:2)
  loadMapArt([...atlas.areas.values()],atlas.places.values(),[],()=>{
    if(!canvas.isConnected)return
    draw();refreshDetail(view.pick)
  })
  el._observer=new ResizeObserver(()=>{
    if(!canvas.isConnected||el.hidden||!detail.hidden)return
    if(width===canvas.clientWidth&&height===canvas.clientHeight)return
    width=canvas.clientWidth;height=canvas.clientHeight
    fitMap(true)
  })
  el._observer.observe(canvas)
  document.fonts.ready.then(draw)
  canvas.focus({preventScroll:true})
}
