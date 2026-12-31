// Small transparent PNG parts, decoded on first use and moved by the live
// skeletons. Plain HTMLImageElement sources keep alpha on iOS canvas.
const parts=new Map()
export function giantPart(name){
 if(typeof Image==='undefined')return null
 let img=parts.get(name)
 if(!img){
  img=new Image()
  img.decoding='async'
  parts.set(name,img)
  img.src='assets/giants/'+name+'.png'
 }
 return img.complete&&img.naturalWidth>0?img:null
}

// Align the ball at the top with the proximal joint. The tip overlaps
// the next joint a little so no seam opens at a deep bend.
export function carapace(c,img,x,y,u,v,w){
 const length=Math.hypot(v-y,u-x)
 if(length<1)return
 c.save()
 c.translate(x,y)
 c.rotate(Math.atan2(y-v,x-u)+Math.PI/2)
 c.drawImage(img,-w*.5,-length*.061,w,length*1.09)
 c.restore()
}
