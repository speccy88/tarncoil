import {locked,sealPath} from './abilities.js'

const cache=new Map()
export function shrineImage(a){
 if(!a||typeof Image==='undefined')return
 if(!cache.has(a.id)){
  const pic=new Image()
  pic.src='assets/shrines/'+a.id+'.png'
  cache.set(a.id,pic)
 }
 const img=cache.get(a.id)
 return img.complete&&img.naturalWidth?img:null
}
const paths=new Map()
function glyph(c,a,x,y){
 if(!paths.has(a.id))paths.set(a.id,new Path2D(sealPath[a.icon]))
 const path=paths.get(a.id)
 c.save();c.translate(x,y);c.lineJoin=c.lineCap='round'
 c.strokeStyle='#100d18';c.lineWidth=4;c.stroke(path)
 c.strokeStyle=a.color;c.lineWidth=1.9;c.stroke(path);c.restore()
}
// Orb center and radius in the cropped guardian art.
const jewel={leap:[.875,.308,.072],gill:[.88,.338,.078],rush:[.884,.287,.074],
 hook:[.878,.405,.064],light:[.877,.346,.059],veil:[.88,.345,.072]}
function glow(c,color,x,y,d,a){
 const l=c.createRadialGradient(x,y,0,x,y,d)
 l.addColorStop(0,color+'ff');l.addColorStop(.36,color+'72');l.addColorStop(1,color+'00')
 c.save();c.globalAlpha=a;c.fillStyle=l;c.fillRect(x-d,y-d,2*d,2*d);c.restore()
}
export function shrine(c,g,t){
 const a=g.shrine
 if(!a||g.den)return
 const got=g.state.abilities.includes(a.id),im=shrineImage(a)
 const w=84,h=im?w*im.naturalHeight/im.naturalWidth:84
 const [u,v,r]=jewel[a.id],x=a.x-w*.5,y=a.y-h+1,b=x+w*u,d=y+h*v
 c.save()
 c.imageSmoothingEnabled=true
 if(im){
  c.save()
  if(got){
   // Carve the empty space above the raised hand out of the silhouette.
   c.beginPath();c.rect(x-1,y-1,w+2,h+2)
   c.rect(x+w*.755,y-1,w*.25,h*(v+r)+1.4)
   c.clip('evenodd')
  }
  c.drawImage(im,x,y,w,h)
  c.restore()
 }
 if(!got){
  const pulse=.73+.14*Math.sin(3*t)
  glow(c,a.color,b,d,36,pulse)
  if(!im){c.fillStyle=a.color;c.beginPath();c.arc(b,d,7,0,Math.PI*2);c.fill()}
  c.fillStyle='#fff9cd'
  for(let i=0;i<8;i++){
   const f=(t*.53+i/8)%1;c.globalAlpha=1-f
   c.fillRect(b+Math.sin(t*1.4+i*5)*(6+f*15),d-4-f*34,1.6,1.6)
  }
  c.globalAlpha=1
  glyph(c,a,b,d-22)
 }
 c.restore()
}
export function sealed(c,g,e,t){
 const a=!g.god&&locked(g.state,g.current,e)
 if(!a)return false
 const x=e.x,y=e.y-14
 c.save()
 c.translate(x,y)
 glow(c,a.color,0,0,27,.52+.09*Math.sin(2.5*t))
 c.fillStyle='#101222';c.strokeStyle=a.color;c.lineWidth=1.6
 c.beginPath();c.arc(0,0,13,0,2*Math.PI);c.fill();c.stroke()
 c.lineWidth=2
 c.beginPath();c.arc(0,-10,6,Math.PI,Math.PI*2);c.stroke()
 glyph(c,a,0,1)
 c.restore()
 return true
}
