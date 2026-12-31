// The same canvas layer feeds both WebGPU and the software renderer.
// Local coordinates face right. Animated joints follow the simulation clock.
const {sin,cos,min,max,abs,PI,atan2}=Math
const tau=PI*2,ink='#101020',shade='#27203a',shell='#52445e',white='#fff8de'
function stroke(c,col,width,...points){
 c.strokeStyle=col;c.lineWidth=width
 c.beginPath();c.moveTo(points[0],points[1])
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.stroke()
}
function fill(c,col,...points){
 c.fillStyle=col;c.beginPath();c.moveTo(points[0],points[1])
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.closePath();c.fill()
}
function disk(c,col,x,y,r,h=r,a=0){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,a,0,tau);c.fill()
}
function ring(c,col,x,y,r,w=1,h=r,a=0){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.ellipse(x,y,r,h,a,0,tau);c.stroke()
}
function glow(c,col,x,y,r,power=.52){
 const grad=c.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,col);grad.addColorStop(1,col+'00')
 const old=c.globalAlpha;c.globalAlpha=old*power
 c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=old
}
function lens(c,col,x,y,r){
 disk(c,ink,x,y,r+1.5)
 disk(c,col,x,y,r);disk(c,white,x+.2*r,y-.26*r,.53*r)
 glow(c,col,x,y,r*4,.45)
}
function arm(c,col,x,y,u,v,xx,yy,w=2.4){
 stroke(c,ink,w+1.6,x,y,u,v,xx,yy)
 stroke(c,col,w*.54,x,y-.45,u,v-.65,xx,yy)
 disk(c,ink,u,v,w+1);disk(c,col,u,v-.5,w*.54)
}
function air(c,s){
 const {age:t,jet:f,color:a,source:x,base:b,top:y,y0,h,w}=s
 const dir=x>s.x0?-1:1,signal=min(1,max(0,(s.clock-.48)*7.15))
 const p=sin(f*PI),power=signal*(1-f)
 if(!power)return
 c.save()
 c.globalAlpha*=power
 switch(s.id){
  case 'cloister':
   fill(c,a+'48',s.x0,y,s.scanX-24,b,s.scanX+24,b)
   stroke(c,a,1,s.x0,y,s.scanX,b)
   disk(c,a,s.scanX,b-1,16,1.7)
   break
  case 'hoist':case 'rigging':{
   const jet=s.id==='hoist'?1:-1,src=jet===1?b:y
   stroke(c,ink,6,x-13,src,x+13,src)
   stroke(c,a,2,x-12,src,x+12,src)
   for(let i=0;i<10;i++){
    const u=(t*1.46+i*.239)%1
    const X=x+sin(i*11+u)*13*(1+u),Y=src-jet*u*h*(.09+.87*p)
    disk(c,a+'4d',X,Y,1.4+u*4,3+u*8)
    stroke(c,white+'7a',1,X,Y,X+1,Y+jet*10)
   }
   break
  }
  case 'charcoal':case 'corrosion':{
   for(let i=0;i<13;i++){
    const ph=i*4.01+t,d=(.18+.82*p)*(14+26*(i%3)/2)
    const X=x+sin(ph)*d,Y=(s.id==='charcoal'?b-24:y0)+cos(ph)*d*.68
    disk(c,a+'24',X,Y,9,9)
    disk(c,a,X,Y,1.4)
   }
   break
  }
  case 'aerial':
   for(let i=0;i<3;i++)ring(c,a+'af',s.x,s.y,3+max(0,105*f-i*11),1.3)
   break
  case 'ridge':case 'lagoon':
   for(let i=0;i<11;i++){
    const X=s.x0+dir*((i*.274+t*1.04)%1-.5)*w
    const Y=y+12+(h-21)*((i*.38)%1)+sin(t*3+i)*5
    stroke(c,a+'b4',.95,X,Y,X+dir*22,Y-3)
    if(s.id==='lagoon')ring(c,a,X,Y,2+(i%3))
   }
   break
  case 'wells':case 'prisms':case 'ferrite':
   for(let i=0;i<5;i++){
    const rot=t*dir+i*.83
    const r=(i+1)*(5+6*p)
    if(s.id==='prisms')ring(c,a+'9b',x,y0,r,1,r*.49,rot)
    else if(s.id==='ferrite')disk(c,a+'ae',x+r*cos(rot),y0+r*sin(rot),1.7)
    else ring(c,a+'aa',x,y0+(i-2)*11+10*cos(t*4),35+sin(rot)*9,1,6)
   }
   break
  case 'switchboard':
   stroke(c,a,1,x,b,x-6,y0+8,x+8,y0-9,x,y)
   glow(c,a,x,y0,35)
   break
 }
 c.restore()
}
function spine(c,s){
 const {age:t,color:a,track}=s
 for(let i=track.length-1;i>=0;i--){
  const p=track[i],prev=track[i-1]||s,r=1+5*(1-i/track.length)
  const d=atan2(prev.y-p.y,prev.x-p.x)
  disk(c,ink,p.x,p.y,r+2,r+1,d)
  disk(c,i%2?shade:shell,p.x,p.y-.55,r+.8,r,d)
  disk(c,a,p.x,p.y-r*.6,r*.62,.81,d)
  if(s.id==='charcoal'){
   const u=sin(s.stride+i)
   stroke(c,ink,1.4,p.x,p.y+2,p.x+3*u,s.base-4,p.x+3*u-1,s.base-1)
  }else if(i%2===0){
   const k=cos(t*7+i)
   stroke(c,a+'ac',1.3,p.x,p.y,p.x-6*k,p.y+7,p.x-8*k,p.y+13)
  }
 }
}
function crab(c,s,t,a){
 const p=s.charge+.3*s.stretch
 for(const d of [-1,1]){
  for(let j=0;j<3;j++){
   const f=cos(t*4+j)
   arm(c,shell,d*4,0,d*(12+j*3),-9+j*4,d*(16+j*3+2*f),2+j*4+f,1.7)
  }
  arm(c,a,d*6,1,d*(14+p*6),7,d*(9+p*11),14,3)
  fill(c,ink,d*(8+p*11),10,d*(15+p*11),14,d*(4+p*9),22)
  stroke(c,a,1.3,d*(14+p*11),14,d*(4+p*9),22)
 }
 disk(c,ink,0,0,13,10)
 for(let j=0;j<3;j++){
  disk(c,j%2?shell:shade,0,3-j*4,11-j*1.45,4)
  stroke(c,a,1,-6+j,-j*4,6-j,-j*4)
 }
 lens(c,a,0,4,3.3)
}
function eel(c,s,t,a){
 for(const d of [-1,1]){
  fill(c,a+'8f',-4,d*4,-20,d*(7+3*cos(4*t)),-10,0)
  stroke(c,a,1.1,5,d*2,12,d*7,21,d*(9+4*cos(t*6)))
 }
 disk(c,ink,0,0,13,7)
 disk(c,'#346269',1,-1,12,4.5)
 lens(c,a,6,-1,2.7)
 disk(c,ink,10,3,3,2)
 if(s.arm>0)for(let j=0;j<2;j++){
  const radius=17+s.arm*21
  ring(c,a+'86',0,0,radius+j*4,1.4)
  for(let i=0;i<5;i++){
   const f=i*1.256+j+t
   stroke(c,a,1,9*cos(f),9*sin(f),.62*radius*cos(f+.25),.62*radius*sin(f+.25),radius*cos(f),radius*sin(f))
  }
 }
}
function kite(c,s,t,a){
 const flap=s.attack?.4:sin(7*t)
 for(let j=0;j<2;j++){
  const col=j?shade:ink,d=j?1:-1,y=flap*20+5*d
  fill(c,col,3,2,-8,y*.6,-31,y,-18,3,-3,4)
  for(let i=0;i<4;i++){
   const X=-38+i*5,Y=y+i*3
   fill(c,col,1,0,X,Y,X+7,Y+4)
   stroke(c,a+'ba',1,X,Y,X+16,Y*.55)
  }
 }
 fill(c,ink,-29,12,-10,-4,7,-3,5,5,-7,6)
 fill(c,a,8,-4,23,2,9,4)
 disk(c,ink,5,-1,8,6)
 lens(c,a,9,-2,2.1)
}
function runner(c,s,t,a){
 for(const d of [-1,1]){
  const f=d*cos(s.stride),y=20-max(0,d*sin(s.stride))*7
  arm(c,d===1?a:shell,-4,0,6+f*7,7,-3+f*14,y,2)
  stroke(c,ink,2,-3+f*14,y,4+f*14,y)
  fill(c,ink,0,-4,-18,-7-d*6,-11,1)
 }
 disk(c,ink,-2,-2,16,9,-.12)
 disk(c,shell,-3,-5,12,4,-.12)
 for(let i=0;i<4;i++)stroke(c,a,1,-13+4*i,-5,-15+4*i,0)
 const x=11+9*s.arm,y=-9+9*s.arm
 stroke(c,ink,7,5,0,x,y)
 disk(c,ink,x,y,8,7)
 const spread=1+s.charge*7+sin(t*2)
 for(const d of [-1,1]){
  fill(c,ink,x+2,y,x+32,y+d*spread,x+3,y+d*5)
  stroke(c,d>0?a:white,1.5,x+5,y+2*d,x+32,y+d*spread)
 }
 lens(c,a,x+1,y-2,2.3)
}
function crawler(c,s,t,a){
 disk(c,ink,-2,0,13,8)
 for(let i=0;i<4;i++){
  const v=sin(t*5+i)
  stroke(c,a,1.1,4,-2,11+i*2,-4+i-3*v,17+i*2,-11+4*i-4*v)
  disk(c,white,17+i*2,-11+4*i-4*v,1)
 }
 for(let i=0;i<3;i++){
  disk(c,i%2?shade:shell,-6+i*4,-2,5,5)
  disk(c,a,-7+i*4,-5,1.1)
 }
 stroke(c,ink,2,8,0,16,-3,15,3)
}
function keeper(c,s,t,a){
 const k=sin(t*2)
 for(const side of [-1,1]){
  for(let j=0;j<2;j++){
   const y=9+j*10+s.arm*7
   arm(c,a,0,-4,side*(10+7*j),y*.23,side*(15+10*j+s.arm*8),y+side*k*5,2.7)
   disk(c,white,side*(15+10*j+s.arm*8),y+side*k*5,1.8)
  }
  fill(c,shade,side*9,-6,side*2,21,side,4)
 }
 fill(c,ink,-12,-8,0,-15,12,-8,0,27)
 fill(c,a,-7,-1,0,-5,7,-1,0,13)
 disk(c,ink,0,-8,13,8)
 lens(c,a,0,-8,3)
 for(let j=0;j<3;j++)ring(c,a+'c4',0,-17-j*4+2*k,24-j*4,1.2,4,cos(t+j)*.23)
}
function moth(c,s,t,a){
 const f=.25+.58*abs(sin(10*t))+.36*s.arm
 for(const d of [-1,1]){
  c.save();c.scale(d,f)
  for(let i=0;i<2;i++){
   const x=10+6*i,y=-5-i*8
   disk(c,ink,x,y,15+i,8,-.77)
   disk(c,i?'#9472b7':'#523e76',x,y-1,14+i,6,-.77)
   disk(c,a,x+2,y-2,4.4-i,3,-.77)
   disk(c,ink,x+2,y-2,2-i)
   stroke(c,a,1,2,1,x+10,y-10)
  }
  c.restore()
  stroke(c,a,1,2*d,-5,5*d,-12,12*d,-14+cos(t*3))
 }
 disk(c,ink,0,0,4.8,11)
 for(let i=0;i<3;i++)disk(c,a,0,i*4-1,2.3,1.1)
 lens(c,white,0,-6,2.1)
}
function bell(c,s,t,a){
 const k=sin(t*4)
 for(let i=-3;i<4;i++){
  const x=i*3,u=5*cos(t*3+i),y=24+6*cos(i)
  stroke(c,a+'b3',1.3,x,0,x+u,9,x-u,16,x+u*.72,y)
  disk(c,white,x+u*.72,y,1)
 }
 const r=16+k*3
 disk(c,'#132947',0,-4,r,10)
 disk(c,'#43b9ce',0,-6,r-2,8)
 disk(c,a,0,-8,r*.65,5)
 stroke(c,white,1.2,-r+1,-3,-r*.64,-10,-r*.3,-12)
 for(let j=-2;j<=2;j++)disk(c,a,j*r/2.6,2,2.5,2)
 lens(c,white,4,-3,2)
}
function bloom(c,s,t,a){
 for(let i=0;i<8;i++){
  const u=i*PI/4+t*.27,r=15+3*sin(t*4+i)
  const x=r*cos(u),y=r*sin(u)
  stroke(c,ink,4,0,0,x,y,x*1.44+sin(t+i)*4,y*1.44)
  disk(c,'#6c2347',x*.74,y*.74,6.5,6)
  disk(c,a,x*.79,y*.79,4,4)
  disk(c,ink,x*.83,y*.83,2.7)
 }
 disk(c,ink,0,0,11,10)
 lens(c,a,0,0,4.6+2*s.charge)
}
function prism(c,s,t,a){
 c.save();c.rotate(s.look)
 for(let i=0;i<6;i++){
  c.rotate(PI/3)
  fill(c,ink,2,-6,20,-9,11,9,0,4)
  fill(c,i%2?a:'#995c5d',4,-5,18,-8,11,7)
  stroke(c,white,.8,4,-4,18,-8)
 }
 c.restore()
 disk(c,ink,0,0,9)
 lens(c,a,0,0,5)
}
function ribbon(c,s,t,a){
 for(let j=0;j<4;j++){
  const shift=j*3-5,dy=shift+sin(t*7+j)*5
  stroke(c,j%2?'#7dbad4':a,1.5,-4,0,-14,dy,-26,shift-dy,-41,dy)
  fill(c,a+'b4',-2,-2,-12,-9-j*4+sin(t*8)*6,-14,1)
 }
 disk(c,ink,0,0,11,5)
 fill(c,a,7,-2,15,0,7,2)
 lens(c,a,4,-1,2)
}
function weaver(c,s,t,a){
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const x=(11+i*4)*side,y=-9+5*i
  arm(c,i===0?a:shell,0,0,x,y+2*sin(s.stride+i),x+side*5,s.y0-s.y,1.9)
 }
 disk(c,ink,-2,0,12,10)
 for(let i=0;i<3;i++)disk(c,i===1?'#99472f':a,-9+i*5,-2,3,6,.4)
 lens(c,a,8,0,3)
}
const portraits={hoist:crab,rigging:eel,ridge:kite,cloister:runner,charcoal:crawler,wells:keeper,aerial:moth,lagoon:bell,corrosion:bloom,prisms:prism,ferrite:ribbon,switchboard:weaver}
export function paint(c,s,alive){
 const {age:t,x,y,color:a,charge:q}=s
 air(c,s)
 if(!alive)return
 if(s.id==='hoist'||s.id==='rigging'||s.id==='corrosion'){
  stroke(c,ink,3,s.x0,s.roof,x,y)
  stroke(c,a+'aa',.8,s.x0+1,s.roof,x+1,y)
  disk(c,ink,s.x0,s.roof,7,5)
 }
 if(s.id==='switchboard'){
  stroke(c,ink,3,s.l,s.y0,s.r,s.y0)
  stroke(c,a,.95,s.l,s.y0,s.r,s.y0)
  for(const X of [s.l,s.r])lens(c,a,X,s.y0,2)
  if(s.arm){
   for(let i=0;i<16;i++){
    const u=i*s.w/16
    stroke(c,white,1.4,s.l+u,s.y0,s.l+u+s.w/32,s.y0+s.arm*9*sin(i*5+t*23),s.l+u+s.w/16,s.y0)
   }
  }
 }
 if(s.id==='prisms'){
  ring(c,a+'4f',s.x0,s.y0,s.w*.43,1,s.h*.335)
 }
 if(s.id==='ferrite'){
  for(let i=0;i<s.track.length;i+=2)disk(c,a+'72',s.track[i].x,s.track[i].y,1)
 }
 if(s.id==='corrosion'&&s.stretch){
  const v=sin(t*13)*6
  stroke(c,ink,6,s.x,s.y,(s.x+s.tipX)/2+v,(s.y+s.tipY)/2,s.tipX,s.tipY)
  stroke(c,a,1.5,s.x,s.y,(s.x+s.tipX)/2+v,(s.y+s.tipY)/2,s.tipX,s.tipY)
  lens(c,a,s.tipX,s.tipY,5)
 }
 if(q){
  glow(c,a,x,y,35+19*q,.8*q)
  ring(c,a,x,y,15+(1-q)*13,1.2)
  if(['ridge','corrosion','cloister'].includes(s.id)){
   stroke(c,a+'99',.95,x,y,s.tx,s.ty)
   ring(c,a,s.tx,s.ty,6,1)
  }
 }
 if(s.effect)ring(c,a,x,y,9+30*(1-s.effect),1)
 if(s.id==='rigging'||s.id==='charcoal')spine(c,s)
 c.translate(x,y)
 c.scale(s.face,1)
 if(s.stun){c.globalAlpha*=.6;c.rotate(.4)}
 if(s.passive)glow(c,a,0,0,36,.35)
 portraits[s.id](c,s,t,a)
}
