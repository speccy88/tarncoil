import {signal} from './dusk-art.js'

// The opening room looks back across the same canal as the prologue.
// These lights belong to the far bank. Keep them on its parallax plane.
const cable=[[435,139],[470,149],[513,158],[557,164],[602,169],[656,170],[707,170],[756,167],[807,161],[859,151],[901,141]]
const {round,sin,cos}=Math

export function paintCanal(c,img){
 c.save()
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='high'
 c.drawImage(img,0,0,960,540)
 const mist=c.createLinearGradient(0,0,0,540)
 mist.addColorStop(0,'#2a255518')
 mist.addColorStop(.45,'#b7f1e414')
 mist.addColorStop(1,'#1949618a')
 c.fillStyle=mist;c.fillRect(0,0,960,540)
 c.restore()
}
export function canalLights(c,g,time,foreground){
 const t=g.opts.flashes?time:0
 const ending=g.state.journal?.ending
 const home=ending===0||ending===2,seed=ending===1||ending===2
 const pulse=home?0:signal(t)
 const shift=round((g.p.x/960-.5)*15)
 c.save()
 c.translate(-shift,0)
 function lamp(x,y,r,a){
  const light=c.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,'#ffffc8');light.addColorStop(.28,'#ffda81')
  light.addColorStop(1,'#ff961800')
  c.fillStyle=light;c.globalAlpha=a;c.fillRect(x-r,y-r,r*2,r*2)
 }
 // The amber window and both replies are visible above the first pole.
 lamp(382,121,26+pulse*49,.28+pulse*.6)
 c.fillStyle='#fff7a5';c.globalAlpha=.75*pulse
 c.fillRect(349,121,68,1)
 if(home||g.state.timingBeacon){
  const level=home?1:.38
  for(const [x,y] of cable){
   lamp(x,y,7+.95*sin(t*2+x),level)
   c.fillStyle='#fff5af';c.fillRect(x-1,y-1,3,3)
  }
 }
 // A few soft highlights in the water and falling willow leaves.
 c.fillStyle='#fff2c6'
 for(let i=0;i<35;i++){
  c.globalAlpha=.13+.11*sin(t*2+i)
  c.fillRect(528+(i*83)%270+round(sin(t+i)*6),404+(i*31)%62,6+i%13,1)
 }
 for(let i=0;i<(seed?36:15);i++){
  const y=(i*73+t*(5+i%4))%510
  const x=round(25+i*139%920+sin(y*.035+i)*20+t%200*.05)
  if(seed)lamp(x,y,8,.55)
  c.fillStyle=seed?'#fff8af':i%3?'#728955':'#ffdc6a'
  c.globalAlpha=.66+.32*cos(y*.09)
  c.fillRect(x,round(y),3,2);c.fillRect(x+2,round(y)-1,2,1)
 }
 c.restore()
 c.save();c.globalCompositeOperation='destination-out';c.drawImage(foreground,0,0);c.restore()
}
