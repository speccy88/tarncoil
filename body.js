// Body coordinates are in world pixels. The locomotion capsule supplies a
// sliding support point so each joint can respond to an impulse independently.
const {abs,min,max,sin,cos,exp,sqrt} = Math
const clamp=(x,a,b)=>max(a,min(b,x))
function point(invMass) {
  return {x:0,y:0,vx:0,vy:0,invMass,ground:null,planted:false}
}
function rig(p) {
  return {
    x:p.x,y:p.y,vx:0,vy:0,age:0,facing:p.facing,solids:[],
    pelvis:point(.65),chest:point(1),head:point(1.24),
    feet:[point(1),point(1)],paws:[point(1),point(1)]
  }
}

// A damped spring follows muscle drive in the moving support frame. An abrupt
// change of speed leaves the heavier joints behind and produces recoil on impact.
function drive(q,x,y,dx,dy,dvx,dvy,dt,k,slack) {
  if(!dt){ q.x=x; q.y=y; q.vx=q.vy=0;return }
  const ox=q.x+dx,oy=q.y+dy
  const damping=exp(-1.55*k*dt)
  q.vx=(q.vx-dvx*.28+(x-ox)*k*k*dt)*damping
  q.vy=(q.vy-dvy*.28+(y-oy)*k*k*dt)*damping
  q.x=clamp(ox+dt*q.vx,x-slack,x+slack)
  q.y=clamp(oy+dt*q.vy,y-slack,y+slack)
}
function link(a,b,short,long) {
  const x=b.x-a.x,y=b.y-a.y
  let d=x*x+y*y
  if((d<=long*long&&d>=short*short)||d<.001)return
  d=sqrt(d)
  const excess=(1-(d>long?long:short)/d)/(a.invMass+b.invMass)
  a.x+=x*excess*a.invMass; a.y+=y*excess*a.invMass
  b.x-=x*excess*b.invMass; b.y-=y*excess*b.invMass
}
// A horizontal head may reach into a crawlway ahead of the shoulders. Clamp
// each contact against the nearest free face, damping the incoming velocity.
function contact(q,solids,rx,ry=rx){
  for(const v of solids){
    const left=q.x-v.x+rx,right=v.x+v.w-q.x+rx
    if(left<=0 || right<=0)continue
    const up=q.y-v.y+ry,down=v.y+v.h-q.y+ry
    if(up<=0||down<=0)continue
    if(min(left,right)<min(up,down)){
      q.x+=left<right?-left:right; q.vx*=.08
    }else{
      q.y+=up<down?-up:down; q.vy*=.08
    }
  }
}

// World-space stance contacts prevent sliding feet and alternating grips from
// drifting when the ground ends, direction reverses or a pole ends at a roof.
function plant(q,p,x,stance){
  const f=p.floor
  if(!f){ q.ground=null; return x }
  if(stance&&q.ground===f&&abs(q.x-p.x)<12)return q.x
  q.ground=stance?f:null
  return clamp(x,f.x+1,f.x+f.w-1)
}
function reach(q,p,offset,swing,grip){
  const pole=p.onPole
  q.x=pole.x
  if(!grip||q.ground!==pole||abs(q.y-(p.y-offset))>8)
    q.y=clamp(p.y-offset+swing,pole.top,pole.bottom)
  q.ground=grip?pole:null
  q.planted=grip
}
function solvePaws(p,b,i,t,dt,dx,dy,dvx,dvy){
  const foot=b.feet[i], paw=b.paws[i], s=p.facing, side=i?-1:1
  const wave=side*sin(p.stride), arc=side*cos(p.stride)
  const x=p.x,y=p.y
  const carry=!!p.hands?.[i]||(!p.hands&&p.load>i)
  const crawl=p.crouching&&!p.onPole
  const water=p.swimming||p.swimPose>.57
  const pole=p.onPole&&!p.perched
  const hard=b.solids
  let fx,fy,hx,hy
  if(b.facing!==p.facing){foot.ground=paw.ground=null}
  foot.planted=paw.planted=false
  if(!p.grounded||p.perched||pole||water||p.captured){
    if(!pole)foot.ground=paw.ground=null
  }
  if(p.captured){
    const wriggle=side*sin(24*t)
    fx=x-s*(6+6*wriggle);fy=y-4+3*side*cos(24*t)
    hx=x+s*(side*8+4*wriggle);hy=y-13+side*6*cos(19*t)
  }else if(pole){
    // Signed climbing stride makes the planted half follow the same physical
    // section of pole on descent as on ascent.
    reach(foot,p,6,-5.6*wave,arc>=0||!p.vy)
    reach(paw,p,20,6*wave,arc<0||!p.vy)
    fx=foot.x; fy=foot.y
    hx=paw.x; hy=paw.y
  }else if(p.perched){
    fx=x+s*(side*2-1); fy=y-1.85
    foot.planted=true
    hx=x+s*(-10*side+1.5*p.lean)
    hy=y-16+side*(2.2*sin(t*2.6)+p.lean*3.5)
  }else if(p.sliding){
    fx=x+s*4.9; fy=y-5+side*2
    hx=x+s*5.2;hy=y-17+side*3
    foot.planted=paw.planted=true
  }else if(water){
    fx=x-s*(12+3*wave); fy=y-8-3*arc
    hx=x+s*(7+7*wave);hy=y-10+arc*4
  }else if(p.grounded){
    const stance=arc>=0||abs(p.vx)<2
    foot.planted=stance
    fx=plant(foot,p,x+s*((crawl?-7:-1)-side*(1-p.run)*3-7.4*p.run*wave),stance)
    fy=y-1.85+min(0,arc)*p.run*(crawl?3.4:5.2)
    if(crawl){
      paw.planted=arc<0||abs(p.vx)<2
      hx=plant(paw,p,x+s*(5+wave*4),paw.planted)
      hy=y-1.8-max(arc,0)*p.run*3.6
    }else{
      paw.ground=null
      hx=b.chest.x+s*(2-side*3+wave*p.run*6.1)
      hy=b.chest.y+7-p.run*(1.8+1.7*wave)
    }
  }else{
    const lift=clamp(-p.vy/525,-1,1)
    fx=x-s*(5-side*5);fy=y-5-side*2.35-lift*1.4
    hx=x+s*(4-side*8);hy=y-15+4.7*side-3.6*lift
    // Extend the leading hand to an approaching lip during a narrow landing.
    if(i&&p.vy>0)for(const q of b.solids){
      const lip=s>0?q.x:q.x+q.w
      if((lip-x)*s>0&&(lip-x)*s<14&&abs(q.y-y+12)<7){
        hx=lip;hy=q.y-1.6;paw.planted=true;break
      }
    }
  }
  if(carry&&!p.captured&&!pole&&!p.sliding){
    hx=x+s*(i?-7:9.5)
    hy=b.chest.y+2.1+(p.load||0)*.6+side*.6
    paw.ground=null;paw.planted=false
  }
  if(foot.planted||pole)drive(foot,fx,fy,0,0,0,0,0,0,0)
  else drive(foot,fx,fy,dx,dy,dvx,dvy,dt,64,3.5)
  if(paw.planted||pole)drive(paw,hx,hy,0,0,0,0,0,0,0)
  else drive(paw,hx,hy,dx,dy,dvx,dvy,dt,carry?42:60,carry?2.2:4)
  contact(foot,hard,1.8);contact(paw,hard,1.62)
}

// Restore the unconstrained pose for still portraits and sleep animations.
// During play the same targets drive the physical body each fixed time step.
export function posture(p,t,b={}){
  const s=p.facing,run=p.run,swim=p.swimPose,pole=p.polePose
  const tuck=p.tuck,brace=p.slidePose
  const lift=p.grounded||p.onPole||p.swimming?0:clamp(-p.vy/525,-1,1)
  const aim=p.balance*p.lean,sway=p.balance*sin(t*2.6)*(1-aim*.65)
  const fly=max(0,1-pole-swim-brace-tuck)*(p.grounded?0:1)
  const dip=1.24*run*cos(2*p.stride)+.51*sin(t*3.1)*(1-run)
  const weight=(p.load||0)*.53*(1-tuck)
  const pinch=clamp(p.squash*3.75+swim*5.85+weight,0,9)
  const lean=b.lean=clamp(p.lean*.68+swim*.5+tuck+run*.15,0,1)
  const wriggle=p.captured?sin(19*t)*3:0
  b.hipX=-s*(2+p.lean*2+tuck*2+pole*3+brace*3+weight+ (p.captured?4:0))
  b.hipY=-7.55+tuck*1.55-swim*2+p.squash*1.42+dip*.42+pole*.55+wriggle*.5
  b.ax=s*(.3+lean*2.9-pole*5.2+tuck*1.4-brace*3.4+sway*1.55+aim*2.7-weight*.4)
  b.ay=(-15.4+pinch*.69+dip*.8+run*.85-swim*2.1+aim*1.25)*(1-tuck)+(-7.4+dip*.33)*tuck
  b.headX=s*min(p.ahead-9.5,(s*b.ax+.7+lean*3.8+fly*.39+tuck*2.6+aim*1.65)*(1-brace)-2.7*brace+wriggle)
  b.headY=max(14-4*tuck-p.headroom,
    (-23.15+pinch+dip+run*2.72+aim*2.35-pole*.7-fly*lift*1.28-swim*1.1)*(1-tuck)+(-8.35+dip*.23)*tuck)
  if(p.captured){
    b.headX=s*(8+wriggle);b.headY=-14+wriggle
    b.ax=0;b.ay=-11
  }
  return b
}
export function advanceBody(p,room,dt){
  let b=p.body
  if(!b||abs(p.x-b.x)>40||abs(p.y-b.y)>40||!p.tail.length)b=p.body=rig(p)
  const dx=p.x-b.x,dy=p.y-b.y
  const speedX=dt?dx/dt:0,speedY=dt?dy/dt:0
  const dvx=clamp(speedX-b.vx,-620,620),dvy=clamp(speedY-b.vy,-730,730)
  b.vx=speedX;b.vy=speedY;b.x=p.x;b.y=p.y
  b.age=p.clock
  const solids=b.solids;solids.length=0
  for(const q of room.platforms)if(q.solid&&q.x<p.x+26&&q.x+q.w>p.x-26&&q.y<p.y+9&&q.y+q.h>p.y-47)solids.push(q)
  const {pelvis:a,chest:c,head:h}=b
  posture(p,p.clock,b)
  const load=clamp(p.load||0,0,2)
  const snap=!p.tail.length||p.tunnel&&!b.inCrawl?0:dt
  b.inCrawl=p.tunnel;b.tuck=p.tuck
  c.invMass=1/(1+.25*load)
  drive(a,p.x+b.hipX,p.y+b.hipY,dx,dy,dvx,dvy,snap,53,3)
  drive(c,p.x+b.ax,p.y+b.ay,dx,dy,dvx,dvy,snap,47-load*4,4.7)
  drive(h,p.x+b.headX,p.y+b.headY,dx,dy,dvx,dvy,snap,41,5.2)
  for(let i=0;i<2;i++){
    link(a,c,5.2,12.1);link(c,h,5.1,10.7)
    contact(a,solids,5.6);contact(c,solids,4.9);contact(h,solids,8.1,6.8)
  }
  if(!p.captured){
    h.y=max(h.y,p.y+14-4*p.tuck-p.headroom)
    if(p.tunnel)h.y=clamp(h.y,p.y-8.4,p.y-7)
  }
  for(let i=0;i<2;i++)solvePaws(p,b,i,p.clock,snap,dx,dy,dvx,dvy)
  b.facing=p.facing
  return b
}

export function poseForDrawing(p,t){
  const body=p.body
  if(body&&body.age===p.clock&&body.x===p.x&&body.y===p.y&&
     body.inCrawl===p.tunnel&&!p.sleeping&&p.tuck===body.tuck)return body
  const b=posture(p,t,rig(p))
  b.pelvis.x=p.x+b.hipX;b.pelvis.y=p.y+b.hipY
  b.chest.x=p.x+b.ax;b.chest.y=p.y+b.ay
  b.head.x=p.x+b.headX;b.head.y=p.y+b.headY
  for(let i=0;i<2;i++)solvePaws(p,b,i,t,0,0,0,0,0)
  return b
}
