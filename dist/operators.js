// Draw the original transparent sheets directly, using the GIF timing.
const actors=[
 {name:'latch',seq:[0,1,2,1],time:[138,29,13,17],foot:464,scale:.102,light:'#ffbd5c'},
 {name:'brine',seq:[3,4,5,4],time:[32,14,32,14],foot:480,scale:.096,light:'#86fff1'},
 {name:'sedge',seq:[0,1,2,3,2,4,1,5],time:[92,11,12,36,9,12,10,51],foot:368,scale:.122,light:'#ff96c8'}
]
const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const sheets={}
function load(a){
 const name=a.name==='sedge'?'sedge':'keepers'
 if(!sheets[name]){
  const img=new Image()
  img.src='assets/'+name+'.webp'
  sheets[name]=img
 }
 a.sheet=sheets[name]
}
export function operatorFrame(i,time){
 const durations=actors[i].time
 let u=Math.max(0,time)*100%durations.reduce((s,n)=>s+n,0)
 for(let j=0;j<durations.length;j++){u-=durations[j];if(u<0)return j}
 return 0
}
export function drawOperator(c,i,x,y,time,face){
 const a=actors[i]
 if(!a||!globalThis.Image)return false
 if(!a.sheet)load(a)
 if(!a.sheet?.naturalWidth)return false
 if(still?.matches)time=0
 const f=operatorFrame(i,time),tile=a.seq[f],s=a.scale
 const w=i===2?480:512,h=i===2?384:512
 const image=a.sheet
 const sx=tile%3*512+(i===2?16:0)
 const sy=Math.floor(tile/3)*512+(i===2?68:0)
 c.save()
 c.translate(x,y+(i===1?-4+Math.sin(time*4)*2:0))
 c.scale(face,1)
 const g=c.createRadialGradient(0,-22,1,0,-22,34)
 g.addColorStop(0,a.light+'50');g.addColorStop(1,a.light+'00')
 c.fillStyle=g;c.fillRect(-34,-56,68,68)
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 c.drawImage(image,sx,sy,w,h,-w*s/2,-a.foot*s,w*s,h*s)
 c.restore()
 return true
}
