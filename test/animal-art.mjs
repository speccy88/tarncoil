import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPlayer,drawPlayer,stepPlayer} from '../dist/player.js'
import {coats} from '../dist/animal-art.js'

function render(p){
 const pixels=new Map()
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity
 drawPlayer({
   save(){},restore(){},fillRect(x,y,w,h){
     if(this.fillStyle.startsWith('rgba'))return // contact shadow
     assert([x,y,w,h].every(Number.isFinite))
     assert(/^#[\da-f]{6}$/i.test(this.fillStyle))
     assert.equal(h,1)
     x-=Math.round(p.x);y-=Math.round(p.y)
     minX=Math.min(x,minX);maxX=Math.max(x+w-1,maxX)
     minY=Math.min(y,minY);maxY=Math.max(y,maxY)
     for(let i=0;i<w;i++)pixels.set([x+i,y].join(','),this.fillStyle)
   }
 },p)
 return {pixels,colors:new Set(pixels.values()),minX,maxX,minY,maxY}
}

test('The four animals have distinct profiles and closed-eye shelter poses',()=>{
 const silhouettes=new Set()
 for(const hero of ['glider','galago','stoat','otter']){
   const p={...createPlayer(15,20),hero,grounded:true}
   const rest=render({...p,tuck:1,sleeping:true})
   const idle=render(p),reverse=render({...p,facing:-1})
   assert(idle.pixels.size>300&&idle.colors.size>=15,hero)
   assert(idle.colors.has(coats[hero][12-3]),hero)
   assert(idle.colors.has('#ffffff')&&!rest.colors.has('#ffffff'),hero)
   assert(rest.minX>-20&&rest.minY>idle.minY,hero)
   assert.equal(render({...p,hidden:true}).pixels.size,0)
   assert.equal(idle.minX,-reverse.maxX)
   assert.equal(idle.maxX,-reverse.minX)
   silhouettes.add([...idle.pixels.keys()].join('/'))
 }
 assert.equal(silhouettes.size,4)
})

test('Gliding extends both membranes, dashing lowers the stoat and paddling changes the otter stroke',()=>{
 const p=createPlayer(100,100)
 const fall=render({...p,hero:'glider'})
 const sail=render({...p,hero:'glider',gliding:true})
 assert(sail.pixels.size>fall.pixels.size+130)
 assert(sail.maxY>fall.maxY)
 const run={...p,hero:'stoat',grounded:true,run:1}
 const dash=render({...run,dashing:true})
 assert(dash.minY>render(run).minY+7)
 assert(dash.colors.has('#171627'))
 const otter={...p,hero:'otter',swimming:true,swimPose:1}
 assert.notDeepEqual(render(otter).pixels,render({...otter,paddle:.16}).pixels)
})

test('Climbing and crawling update the animal rig without touching simulation data',()=>{
 const room={platforms:[{x:0,y:400,w:500,h:90,solid:true}],water:530,
   poles:[{x:180,top:140,bottom:400}]}
 for(const hero of Object.keys(coats)){
   const p=createPlayer(180,400)
   p.hero=hero
   for(let i=0;i<88;i++)stepPlayer(p,room,{up:true},1/120)
   assert(p.onPole)
   const original=structuredClone(p)
   const climb=render(p)
   assert(climb.maxY>14&&climb.minY<-25,hero)
   assert.deepEqual(p,original)
   const crawl=render({...p,onPole:null,grounded:true,tunnel:true,tuck:1,polePose:0})
   assert(crawl.minY>=-18&&crawl.pixels.size>240,hero)
 }
})
