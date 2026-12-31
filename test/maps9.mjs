import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {subregions} from '../dist/subregions.js'
import {roomId,roomCount} from '../dist/world.js'
import {buildAtlas,route,atlasTotal,shopIcon} from '../dist/atlas.js'
import {roomDetail} from '../dist/map.js'
import {shopAt} from '../dist/shop.js'
import {fresh,mapView} from '../dist/campaign.js'
import {landmarks,terrain,loadMapArt} from '../dist/map-art.js'
import {translate,frenchBrowser} from '../dist/locale.js'
import {operatorFrame} from '../dist/operators.js'

test('Language follows the primary browser locale, including Canadian French',()=>{
 for(const language of ['fr','fr-CA','FR-fr','fr_CH'])assert.ok(frenchBrowser({language}))
 assert.ok(!frenchBrowser({languages:['en-CA','fr'],language:'fr'}))
 assert.ok(!frenchBrowser({language:'frank'}))
 assert.equal(translate('God mode'),'Mode dieu')
 assert.equal(translate('Sedge  ·  Signal operator'),'Sedge · Opérateur de signalisation')
})
test('A new game hides unknown places, then every revealed place has distinct art and French text',async()=>{
 const start=buildAtlas(mapView(fresh(),false))
 assert.equal(start.rooms.size,1)
 assert.equal(start.areas.size,0)
 const hidden=start.overview.nodes.filter(n=>n.unknown)
 assert.equal(hidden.length,19)
 assert.ok(hidden.every(n=>!n.name&&!n.rooms.length))
 const all=buildAtlas(mapView(fresh(),true))
 const known=all.overview.nodes
 assert.equal(known.length,20)
 assert.equal(all.rooms.size,416)
 assert.equal(all.zones.size,56)
 assert.equal(all.areas.size,12)
 assert.equal(new Set(known.map(n=>landmarks[n.code][0])).size,20)
 const urls=new Set()
 globalThis.Image=class {naturalWidth=1536;naturalHeight=1024;set src(s){this.url=s;urls.add(s);this.onload()}}
 try{await loadMapArt(subregions,known,[...all.zones.values()])}finally{delete globalThis.Image}
 for(let i=0;i<8;i++)assert.ok(urls.has('assets/frontier/mark'+i+'.webp'))
 for(let i=0;i<56;i++)assert.ok(urls.has('assets/zones/'+i+'.webp'))
 let backgrounds=0,area=null,district=null
 const gradient={addColorStop(){}}
 const c={save(){},restore(){},rect(){},fillRect(...args){assert.ok(args.every(Number.isFinite))},clip(){},beginPath(){},createLinearGradient(){return gradient},createRadialGradient(){return gradient},drawImage(img,...args){assert.ok(args.every(Number.isFinite));if(args[6]===960){
   backgrounds++
   if(district)assert.equal(img.url,'assets/zones/'+district.id+'.webp')
   else if(area)assert.equal(img.url,'assets/lands/previews/'+area.id+'.webp')
  }}}
 for(const region of known){
  assert.notEqual(translate(region.name),region.name)
  for(const n of region.rooms){
   assert.notEqual(translate(n.name),n.name,n.name)
   area=n.area;district=n.zone
   terrain(c,n.r,region.tile,320)
   terrain(c,n.r,region.tile,100)
  }
 }
 assert.equal(backgrounds,2*all.rooms.size)
})
test('All GIF and fallback poses play and repeat on the same clock',()=>{
 for(const [id,len,duration] of [[0,4,1.97],[1,4,.92],[2,8,2.33]]){
  const frames=new Set()
  for(let t=0;t<duration;t+=.015)frames.add(operatorFrame(id,t))
  assert.equal(frames.size,len)
  assert.equal(operatorFrame(id,duration+.001),0)
 }
})

test('Each subregion starts undiscovered, then reveals one room at a time on both room maps',()=>{
 const art=new Set(),previews=new Set()
 for(const area of subregions){
  const {region,start,id,name}=area
  const key=roomId(region,start)
  const save={...fresh(),seen:[0,region],visited:[0,key],region,room:start}
  const atlas=buildAtlas(save)
  assert.equal(atlas.areas.size,1)
  assert.equal(atlas.areas.get(id).rooms.length,1)
  assert.equal(atlas.world.nodes.filter(n=>n.area).length,1)
  assert.equal(atlas.local(region).nodes.length,1)
  assert.equal(atlas.rooms.get(key).area.id,id)
  assert.notEqual(translate(name),name,name)
  for(const [prefix,hashes] of [['',art],['previews/',previews]]){
   const file=readFileSync(new URL('../dist/assets/lands/'+prefix+id+'.webp',import.meta.url))
   assert.equal(file.toString('ascii',8,12),'WEBP')
   hashes.add(createHash('sha256').update(file).digest('hex'))
  }
 }
 assert.equal(art.size,12)
 assert.equal(previews.size,12)
})

test('World and local maps agree on rooms, shelters and routes to all regions',()=>{
 const atlas=buildAtlas(mapView(fresh(),true))
 const {nodes,lines}=atlas.world
 assert.equal(atlasTotal,416)
 assert.equal(new Set(nodes.map(n=>n.x+','+n.y)).size,atlasTotal)
 assert.equal(nodes.filter(n=>n.r.shelter).length,72)
 assert.equal(nodes.filter(n=>n.r.pearl).length,72)
 assert.equal(lines.length,new Set(nodes.flatMap(n=>n.gates.map(g=>[n.id,g.dest].sort().join('/')))).size)
 assert.equal(atlas.overview.lines.length,30)
 const occupied=new Set(nodes.map(n=>[n.x,n.y].join('/')))
 for(const e of lines){
  assert.deepEqual(e.path[0],[e.a.x,e.a.y])
  assert.deepEqual(e.path.at(-1),[e.b.x,e.b.y])
  for(const p of e.path.slice(1,-1))assert.ok(!occupied.has(p.join('/')),e.id)
 }
 for(const p of atlas.overview.nodes){
  if(!p.here)assert.ok(route(atlas.overview,p).size,p.name)
  const model=atlas.local(p.id)
  assert.equal(model.nodes.length,roomCount(p.id))
  assert.ok(model.lines.every(e=>e.a.r.region===p.id&&e.b.r.region===p.id))
  if(p.id>=12){
   assert.equal(new Set(model.nodes.map(n=>n.zone.id)).size,4)
   assert.equal(model.nodes.filter(n=>n.r.shelter).length,3)
  }
  for(const n of model.nodes){
   assert.equal(atlas.rooms.get(n.id),n)
   if(!n.here)assert.ok(route(atlas.world,n).size,n.name)
  }
 }
})

test('Visiting a new district reveals only its entered rooms and does not claim a shelter',()=>{
 for(let region=12;region<20;region++)for(let room=0;room<16;room+=4){
  const key=roomId(region,room)
  const save={...fresh(),region,room,visited:[0,key],seen:[0,region]}
  const atlas=buildAtlas(mapView(save,false))
  const n=atlas.rooms.get(key)
  assert.equal(n.zone.id,24+(region-12)*4+(room>>2))
  assert.equal(atlas.zones.get(n.zone.id).rooms.length,1)
  assert.equal(atlas.local(region).nodes.length,1)
  assert.equal(atlas.world.nodes.length,2)
  assert.equal(atlas.overview.nodes.filter(p=>p.unknown).length,18)
  assert.equal(atlas.places.get(region).saved,0)
  assert.deepEqual(save.visited,[0,key])
 }
})

test('Shop markers follow exploration, identify the correct cabin exterior and stay outside the hatch',()=>{
 const save=fresh(),start=buildAtlas(save)
 assert.ok(!start.overview.nodes.some(n=>n.shop))
 assert.ok(!start.world.nodes.some(n=>n.shop))
 const first=roomId(0,1)
 const visit=buildAtlas({...save,visited:[0,first]})
 assert.deepEqual(visit.world.nodes.filter(n=>n.shop).map(n=>n.id),[first])
 assert.deepEqual(visit.overview.nodes.filter(n=>n.shop).map(n=>n.id),[0])
 assert.equal(visit.places.get(0).saved,0)
 const state=mapView(save,true),all=buildAtlas(state)
 assert.equal(all.world.nodes.filter(n=>n.shop).length,20)
 for(const hub of all.overview.nodes){
  assert.ok(hub.shop)
  const stalls=all.local(hub.id).nodes.filter(n=>n.shop)
  assert.equal(stalls.length,1)
  const n=stalls[0]
  assert.ok(n.r.shelter)
  assert.deepEqual(n.shop,shopAt(n.r))
  const outside=roomDetail({...state,position:n.shop},all,{...n,here:true})
  assert.equal(outside.split(shopIcon).length-1,2)
  assert.match(outside,/Nib/)
  assert.doesNotMatch(outside,/NaN|undefined/)
  const inside=roomDetail({...state,den:true},all,{...n,here:true})
  assert.ok(!inside.includes(shopIcon))
 }
})
