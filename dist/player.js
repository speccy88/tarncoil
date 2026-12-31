import {advanceBody,poseForDrawing} from './body.js'
import {coats,drawAnimal} from './animal-art.js'
// All world positions use the midpoint between the feet. Timers are in seconds.
const clamp = (v,lo,hi) => Math.max(lo,Math.min(v,hi));
const approach = (a,b,n) => a + clamp(b-a,-n,n);
const ease = (a,b,k,dt) => a + (b-a)*(1-Math.exp(-k*dt));
const runSpeed = 256, gravity = 1380, jumpSpeed = 564;
const tailLength = 14;

export function resetAnimalMotion(p) {
  p.gliding=p.dashing=false;
  p.dashTime=p.paddle=p.paddleWait=p.paddleX=p.paddleY=0;
  p.dashReady=true;
}

export function createPlayer(x,y) {
  const p={
    x,y,vx:0,vy:0, facing:1, invuln:0, hidden:false, food:0,
    grounded:false, onPole:null, perched:false, swimming:false, crouching:false, tunnel:false,
    wall:0, wallGrace:0, kick:0, sliding:false, slidePose:0, headroom:48, ahead:32,
    floor:null, coyote:0, jumpBuffer:0, rise:0, grabDelay:0,
    drop:0, dropY:0, charge:0, pounce:0, burst:0, wet:false,
    abilities:[], leapSpent:false, leapFlash:0, rushTime:0, rushDir:0, hook:null,
    clock:0, stride:0, run:0, lean:0, tuck:0, squash:0, polePose:0, balance:0, swimPose:0,
    tail:[], lastX:x,lastY:y,body:null,load:0,captured:false
  };
  resetAnimalMotion(p);
  return p;
}

// Solid masonry uses a full body box; hanging beams remain one-way footholds.
// Use open intervals so that a body pressed against a wall can still rise.
const radius=7, standing=32, prone=18, epsilon=.001;
function over(x,pl,margin=5) {
  return x >= pl.x-margin && x <= pl.x+pl.w+margin;
}
function spans(x,pl) {
  return x+radius>pl.x+epsilon && x-radius<pl.x+pl.w-epsilon;
}
function overlaps(y,h,pl) {
  return y>pl.y+epsilon && y-h<pl.y+pl.h-epsilon;
}
function free(platforms,x,y,height) {
  for(const q of platforms)
    if(q.solid && spans(x,q) && overlaps(y,height,q)) return false;
  return true;
}
function ignored(p,pl) {
  return !pl.solid && p.drop>0 && Math.abs(pl.y-p.dropY)<=5;
}
function support(p,room) {
  let beam=null;
  for(const pl of room.platforms) {
    if(Math.abs(p.y-pl.y)>=1.3 || ignored(p,pl)) continue;
    if(pl.solid) {
      if(spans(p.x,pl)) return pl;
    } else if(over(p.x,pl)) beam=pl;
  }
  return beam;
}
function moveX(platforms,x0,x,y,h) {
  if(x===x0) return x;
  for(const q of platforms) {
    if(!q.solid || !overlaps(y,h,q)) continue;
    const left=q.x-radius, right=q.x+q.w+radius;
    if(x0<=left+epsilon && x>left) x=left;
    if(x0>=right-epsilon && x<right) x=right;
  }
  return x;
}
function moveUp(platforms,x,y0,y,h) {
  for(const q of platforms) {
    if(!q.solid || !spans(x,q)) continue;
    const stop=q.y+q.h+h;
    if(y0>=stop-epsilon && y<stop) y=stop;
  }
  return y;
}
function wallAt(platforms,p) {
  for(const q of platforms) {
    if(!q.solid || p.y<q.y+4 || p.y-standing>q.y+q.h-4) continue;
    if(Math.abs(p.x+radius-q.x)<1) return 1;
    if(Math.abs(p.x-radius-q.x-q.w)<1) return -1;
  }
  return 0;
}
function autoCrawl(p,platforms,dx) {
  // Check only the obstacle directly ahead. A passage must admit the
  // actual prone body, so a solid wall never triggers a crouch.
  const ahead=p.x+dx*19;
  const lintel=moveX(platforms,p.x,ahead,p.y,standing);
  return lintel!==ahead && (moveX(platforms,p.x,ahead,p.y,prone)-lintel)*dx>epsilon;
}
function reachPole(p,room,dy,touch) {
  let best=null, distance=touch && p.grounded ? 12 : 15;
  for(const pole of room.poles) {
    const d=Math.abs(pole.x-p.x);
    if(d>distance || p.y<pole.top-5 || p.y>pole.bottom+24) continue;
    if(dy<0 && p.y<=pole.top && p.grounded) continue;
    // A tap near the apex of a jump can land on a tip. Don't cancel a
    // full-speed ascent or a fast fall just because it crosses the cap.
    if(dy<0 && p.y<=pole.top+5 && (Math.abs(p.vy)>165 || Math.abs(p.vx)>205)) continue;
    if(dy<0 && p.vy<0 && p.y>pole.top+5 && p.y<pole.top+30) continue;
    if(dy>0 && p.y>=pole.bottom-2 && p.grounded) continue;
    // Don't grab a pole on the far side of a floor or inside a wall.
    if(dy>0 && p.floor?.solid) continue;
    if(!free(room.platforms,pole.x,p.y,standing) ||
      moveX(room.platforms,p.x,pole.x,p.y,standing)!==pole.x) continue;
    distance=d;
    best=pole;
  }
  return best;
}
// A distant catch needs a clear horizontal path for the whole body, not
// only line of sight from the hand. Check again on every simulation slice.
function hookTarget(p,room) {
  let best=null,distance=94;
  for(const pole of room.poles) {
    const d=Math.abs(pole.x-p.x);
    if(d<=15 || d>distance || p.y<pole.top+6 || p.y>pole.bottom+12) continue;
    if(moveX(room.platforms,p.x,pole.x,p.y,standing)!==pole.x ||
       !free(room.platforms,pole.x,p.y,standing)) continue;
    best=pole; distance=d;
  }
  return best;
}

// The permanent jump works with each animal’s aerial movement.
export function canAirJump(p) {
  return !p.leapSpent && !p.grounded && !p.onPole && !p.swimming &&
    !p.tunnel && !p.wallGrace && !p.coyote && p.abilities?.includes('leap');
}

function climb(p,room,dy,dt) {
  const {platforms}=room;
  const pole=p.onPole, y0=p.y;
  p.x=moveX(platforms,p.x,approach(p.x,pole.x,dt*260),y0,standing);
  // Letting go of the joystick brakes immediately. Passing through a
  // grating or brushing a side ledge does not unlatch the grip.
  if(p.vy*dy<=0) p.vy=0;
  p.vy=approach(p.vy,dy*(dy<0?158:193),dt*1850);
  p.y+=p.vy*dt;
  if(p.vy<0) {
    const y=moveUp(platforms,p.x,y0,p.y,standing);
    if(y!==p.y) p.vy=0;
    p.y=y;
  } else if(p.vy>0) {
    // The bottom is a stop, never an automatic release. A pole can
    // terminate on a grate or extend into a solid floor.
    let stop=pole.bottom;
    for(const pl of platforms) {
      if(pl.solid && spans(p.x,pl) && y0<=pl.y) stop=Math.min(stop,pl.y);
    }
    if(p.y>=stop) {p.y=stop; p.vy=0;}
  }
  if(dy<=0 && p.y<=pole.top+5 &&
     free(platforms,pole.x,pole.top,standing) &&
     moveX(platforms,p.x,pole.x,pole.top,standing)===pole.x) {
    p.x=pole.x; p.y=pole.top; p.vx=p.vy=0;
    p.perched=p.grounded=true;
  } else if(!p.vy) {
    const floor=support(p,room);
    if(floor && Math.abs(floor.y-p.y)<epsilon && (floor.solid || p.y===pole.bottom)) {
      p.floor=floor; p.grounded=true;
    }
  }
  p.stride+=(p.y-y0)*.22;
}

export function stepPlayer(p,room,keys,dt,fx=()=>{}) {
  if(p.hidden) {resetAnimalMotion(p);return;}
  p.gliding=p.dashing=false;
  p.hook=null;
  p.leapFlash=Math.max(0,p.leapFlash-dt);
  if(p.captured) {
    resetAnimalMotion(p);
    p.rushTime=0;
    p.clock+=dt;
    articulate(p,room,dt);
    return;
  }
  const dx=Number(!!keys.right)-Number(!!keys.left);
  const dy=Number(!!keys.down)-Number(!!keys.up);
  const water=room.water ?? 600;
  const spring=p.hero==='galago' ? 716 : jumpSpeed;
  const otter=p.hero==='otter';
  p.paddleWait=Math.max(0,p.paddleWait-dt);
  p.paddle=Math.max(0,p.paddle-dt);
  const platforms=room.platforms;
  if(Math.abs(p.lastX-p.x)>40 || Math.abs(p.lastY-p.y)>40 ||
    (p.onPole && !room.poles.includes(p.onPole))) {
    p.tail.length=0;
    p.onPole=null; p.drop=p.grabDelay=p.jumpBuffer=p.coyote=p.burst=0;
    p.wall=p.wallGrace=p.kick=p.slidePose=0;
    p.wet=p.y>water+2;
    p.rushTime=p.leapFlash=0;
    resetAnimalMotion(p);
  }
  p.clock+=dt;
  p.kick=Math.max(0,p.kick-dt);
  p.sliding=false;
  p.grabDelay=Math.max(0,p.grabDelay-dt);
  p.drop=Math.max(0,p.drop-dt);
  p.burst=Math.max(0,p.burst-dt);
  p.pounce=Math.max(0,p.pounce-dt);
  p.jumpBuffer=keys.jumpPressed ? .13 : Math.max(0,p.jumpBuffer-dt);
  if(dx && !p.kick) p.facing=dx;
  if(!p.onPole || p.vy || p.vx) p.perched=false;
  p.floor=(!p.onPole && p.vy>=0 && p.vy<40) ? support(p,room) : null;
  p.grounded=!!p.floor || p.perched;
  if(p.floor) {
    p.y=p.floor.y;
    p.vy=0;
  }
  const wasGrounded=p.grounded;
  p.coyote=p.grounded ? .105 : Math.max(0,p.coyote-dt);
  p.tunnel=!free(platforms,p.x,p.y,standing);
  // A diagonal thumb movement can steer a jump or enter a crawl without
  // being a request to grab a pole or descend from a perch.
  const vertical=!keys.touch || keys.poleIntent!==false ? dy : 0;
  const crawl=!!(keys.touch && dx && p.floor && !vertical && !p.swimming && !p.jumpBuffer &&
    !p.tunnel && autoCrawl(p,platforms,dx));
  p.crouching=(p.tunnel || crawl || (dy>0 && !!p.floor)) && !p.swimming;
  if(p.crouching && dy>0 && !dx && !p.tunnel) {
    p.charge=Math.min(1,p.charge+dt/.35);
  } else {
    if(p.charge>=1 && dy<=0 && p.grounded) p.pounce=.205;
    p.charge=0;
  }
  if(!p.onPole && vertical && !p.grabDelay && !p.jumpBuffer && !p.drop &&
     !p.tunnel && !(dy>0 && dx && (p.grounded || p.swimming))) {
    p.onPole=reachPole(p,room,dy,keys.touch);
    if(p.onPole) {
      p.vx=p.vy=p.burst=p.coyote=p.wallGrace=p.kick=0;
      p.grounded=p.crouching=false; p.floor=null;
    } else if(vertical<0 && !room.den && !p.grounded && p.y<=water+8 &&
              !p.burst && !p.kick && p.abilities?.includes('hook')) {
      p.hook=hookTarget(p,room);
    }
  }
  if(p.grounded || p.onPole || p.swimming) p.leapSpent=false;
  // Charge only while running on a surface. Keep the earned speed through
  // the jump, but braking, turning, climbing or crawling ends the run.
  if(p.rushDir!==dx || !dx || p.crouching || p.onPole || p.swimming ||
     p.hook || p.kick || !p.abilities?.includes('rush')) p.rushTime=0;
  p.rushDir=dx;
  if(dx && p.grounded && !p.crouching && !p.onPole && !p.swimming &&
     p.abilities?.includes('rush')) p.rushTime=Math.min(.75,p.rushTime+dt);
  else if(p.rushTime<=.55) p.rushTime=0;
  // Only sprint from rest. A wall cannot repeatedly refresh the burst,
  // and turning, crouching or jumping cancels it.
  if(p.hero==='stoat') {
    const running=p.grounded && !p.crouching && !p.onPole && p.y<=water+8 && !p.jumpBuffer;
    if(!dx && running && Math.abs(p.vx)<1) p.dashReady=true;
    if(!running || !dx || dx*p.vx<0) p.dashTime=0;
    else if(p.dashReady && Math.abs(p.vx)<1) p.dashTime=.21;
    else p.dashTime=Math.max(0,p.dashTime-dt);
    if(dx || !running) p.dashReady=false;
    p.dashing=p.dashTime>0;
  }
  // A pole can pass through grating, but stops at solid roofs and floors.
  if(p.onPole) {
    p.swimming=false;
    if(p.perched && vertical>0 && !p.jumpBuffer) {
      p.perched=p.grounded=false; p.coyote=0;
    }
    if(p.jumpBuffer) {
      const leap=vertical<=0;
      if(!leap) {
        const grate=platforms.find(q=>!q.solid && over(p.x,q) && q.y>=p.y && q.y<=p.y+31);
        if(grate) {p.drop=.23; p.dropY=grate.y;}
      }
      p.coyote=0;
      p.perched=p.grounded=false;
      p.onPole=null; p.grabDelay=.22;
      p.vx=dx*(leap ? runSpeed : 145);
      p.vy=leap ? -spring : 48;
      p.jumpBuffer=p.rise=0;
      if(leap) fx('jump',p.x,p.y);
    } else if(!p.perched) {
      climb(p,room,vertical,dt);
    }
  }
  if(!p.onPole) {
    p.swimming=p.y>water+8 && p.vy>-270;
    const wall=p.swimming || p.grounded || p.tunnel ? 0 : wallAt(platforms,p);
    if(wall) {p.wall=wall; p.wallGrace=.09;}
    else p.wallGrace=p.grounded || p.swimming || p.tunnel ? 0 : Math.max(0,p.wallGrace-dt);
    // Keep near-surface jumps available. Down + Jump starts a dive,
    // including inside a submerged tunnel. A stroke needs a fresh press.
    if(otter && p.swimming && p.jumpBuffer && (p.y>=water+38 || dy>0)) {
      if(keys.jumpPressed && !p.paddleWait) {
        p.paddle=.32; p.paddleWait=.65;
        p.paddleX=dx || (dy?0:p.facing); p.paddleY=dy;
        fx('splash',p.x,p.y-8);
      }
      p.jumpBuffer=0;
    } else if(p.jumpBuffer && p.tunnel) {
      p.jumpBuffer=0;
    } else if(p.swimming && p.jumpBuffer && p.y<water+38) {
      p.swimming=false; p.grounded=false;
      p.vy=-608; p.rise=p.jumpBuffer=p.coyote=0;
      fx('splash',p.x,water);
    } else if(p.jumpBuffer && p.coyote) {
      if(dy>0) {
        if(p.floor && !p.floor.solid) {
          p.drop=.23; p.dropY=p.y;
          p.vy=97; p.grounded=p.crouching=false;
        }
      } else {
        const launch=p.pounce>0;
        p.vy=launch ? -458 : -spring;
        if(launch) {p.vx=p.facing*470; p.burst=.46;}
        p.grabDelay=.13;
        p.rise=0;
        p.grounded=p.crouching=false;
        fx('jump',p.x,p.y);
      }
      p.jumpBuffer=p.coyote=p.pounce=p.charge=0;
    } else if(p.jumpBuffer && p.wallGrace && dy<=0 && !p.kick) {
      // A short impulse away lets a single jump press work on a touch stick.
      p.facing=-p.wall;
      p.vx=p.facing*runSpeed*1.12; p.vy=-jumpSpeed;
      p.kick=.115; p.grabDelay=.14;
      p.jumpBuffer=p.wallGrace=p.rise=p.burst=0;
      fx('jump',p.x,p.y);
    } else if(p.jumpBuffer && keys.jumpPressed && dy<=0 && !room.den && canAirJump(p)) {
      p.leapSpent=true;
      p.vy=-jumpSpeed*.94;
      p.jumpBuffer=p.rise=p.burst=p.kick=0;
      p.grabDelay=.13;
      p.leapFlash=.24; p.leapX=p.x; p.leapY=p.y;
      fx('jump',p.x,p.y);
    }
    if(!p.swimming) p.paddle=0;
    // A released stick completes the current stroke in its last direction.
    if(p.paddle && (dx || dy)) {p.paddleX=dx; p.paddleY=dy;}
    const swimY=p.paddle ? p.paddleY : dy;
    const gill=p.swimming && p.abilities?.includes('gill');
    const boost=1+Math.max(0,p.rushTime-.55)*1.9;
    const swimSpeed=p.paddle ? 425 : otter ? 252 : 169;
    const speed=p.swimming ? swimSpeed*(gill?1.2:1)
      : p.crouching ? (p.hero==='stoat'?176:102)
      : p.dashing ? 375 : runSpeed*boost;
    if(p.hook) {
      // Reel in over several frames. Ordinary pole capture takes over in
      // the final 15 pixels, so releasing Up early cancels the pull.
      p.vx=clamp((p.hook.x-p.x)/dt,-380,380);
      p.vy=0;
    } else if(!p.kick && (!p.burst || dx*p.vx<0)) {
      p.burst=0;
      const acceleration=p.dashing ? 5450 : p.paddle ? 3700 : p.swimming ? 1110 : p.grounded ? (dx?2750:3450) : dx ? 1920 : 1130;
      // A laden torso takes more force to start or reverse. Retain the same
      // cruising speed and jump impulse so every route remains traversable.
      const inertia=1+clamp(p.load||0,0,2)*(p.swimming?.18:p.grounded?.11:.08);
      const steer=p.paddle ? p.paddleX : dx;
      p.vx=approach(p.vx,steer*speed,acceleration*dt/inertia);
    }
    const x0=p.x, y0=p.y;
    const height=p.swimming || p.crouching ? prone : standing;
    const toX=x0+p.vx*dt;
    p.x=moveX(platforms,x0,toX,y0,height);
    if(p.x!==toX) {
      p.vx=p.burst=p.rushTime=p.dashTime=0;
      p.dashing=false;
    }
    if(p.swimming) {
      // Buoyancy holds the head clear with no input. Submersion is deliberate.
      const depth=p.y-water;
      const target=swimY>0 ? 143 : swimY<0 ? -177 : clamp((14-depth)*9,-138,100);
      const stroke=p.paddle ? 2.2 : otter ? 1.35 : 1;
      const verticalSpeed=swimY ? target*stroke*(gill?1.2:1) : target;
      // The swimming solver reserves speeds below -270 for water exits.
      p.vy=approach(p.vy,otter ? Math.max(-264,verticalSpeed) : verticalSpeed,dt*2150);
      if(swimY<=0 && depth<14) p.vy=Math.max(p.vy,(10-depth)*18);
      p.burst=0;
    } else if(!p.hook) {
      p.rise+=dt;
      if(!keys.jump && p.rise>.048 && p.vy < -260 && !p.burst && !p.kick) p.vy=-260;
      p.vy=Math.min(670,p.vy+gravity*dt);
      if(wall && dx===wall && dy<=0 && p.vy>0 && !p.kick) {
        p.sliding=true;
        p.vy=Math.min(99,p.vy);
      } else if(p.hero==='glider' && keys.jump && dy<=0 && p.vy>0 &&
                !p.grounded && !p.tunnel && !p.drop && !p.kick && !room.den) {
        p.gliding=true;
        p.jumpBuffer=0;
        p.vy=Math.min(p.vy,94);
      }
    }
    p.y+=p.vy*dt;
    if(p.vy<0) {
      const y=moveUp(platforms,p.x,y0,p.y,height);
      if(y!==p.y) p.vy=0;
      p.y=y;
    }
    let floor=null;
    if(p.vy>=0) {
      for(const pl of platforms) {
        if(pl.y>p.y+.01 || ignored(p,pl)) continue;
        if(pl.solid ? !spans(p.x,pl) : !over(p.x,pl)) continue;
        if(!pl.solid && pl.y>water+10 && p.swimming && swimY>0) continue;
        const crossed=y0<=pl.y+.05;
        // Catch an approaching edge by the paws on a narrowly missed jump.
        const edge=!pl.solid && dy<=0 && !p.swimming && y0<pl.y+11 &&
          ((p.vx>0 && x0<pl.x+1) || (p.vx<0 && x0>pl.x+pl.w-1));
        if((crossed || edge) && (!floor || pl.y<floor.y || (pl.y===floor.y && pl.solid)) &&
            (pl.solid || free(platforms,p.x,pl.y,height))) floor=pl;
      }
    }
    if(floor) {
      if(!wasGrounded && p.vy>130) {
        p.squash=clamp(p.vy/580,.25,1);
        fx('land',p.x,floor.y);
      }
      p.y=floor.y;
      p.vy=p.burst=p.kick=0;
      p.sliding=false;
      p.coyote=.105;
    }
    p.grounded=!!floor;
    p.floor=floor;
    if(p.grounded) p.stride+=Math.abs(p.x-x0)*.173;
    else if(p.swimming) p.stride+=dt*(8+Math.abs(p.vx)*.043);
  }
  const wet=p.y>water+2;
  if(wet && !p.wet && p.vy>170) {
    fx('splash',p.x,water);
    p.vy=165;
  }
  if(water<=520 && p.y>532) {p.y=532; p.vy=Math.min(p.vy,0);}
  p.wet=wet;
  if(p.grounded || wet) p.gliding=false;
  if(!p.grounded || wet) {p.dashing=false; p.dashTime=0;}
  if(!p.swimming) p.paddle=0;
  // The ears and nose extend past the collision box. Pull them back near
  // stonework instead of letting the sprite poke through the tunnel lining.
  p.headroom=48; p.ahead=32;
  for(const q of platforms) {
    if(!q.solid || q.y>=p.y) continue;
    const gap=p.y-q.y-q.h;
    if(spans(p.x,q)) p.headroom=Math.min(p.headroom,gap);
    else if(gap<(p.crouching || p.swimming ? prone : standing)) {
      const d=p.facing>0?q.x-p.x:p.x-q.x-q.w;
      if(d>=0) p.ahead=Math.min(p.ahead,d);
    }
  }
  p.tunnel=p.headroom<standing-epsilon;
  p.crouching=!p.swimming && (p.tunnel || (p.grounded && !p.onPole && (dy>0 || crawl) && !p.drop));
  p.slidePose=ease(p.slidePose,p.sliding?1:0,26,dt);
  p.run=ease(p.run,p.grounded ? Math.min(1,Math.abs(p.vx)/runSpeed) : 0,18,dt);
  const lean=p.onPole ? Math.abs(dx)*(p.perched?1:.6) : clamp(Math.abs(p.vx)/runSpeed,0,1);
  p.lean=ease(p.lean,lean,18,dt);
  p.tuck=p.tunnel?1:ease(p.tuck,p.crouching?1:0,22,dt);
  p.squash*=Math.exp(-14*dt);
  p.polePose=ease(p.polePose,p.onPole && !p.perched?1:0,22,dt);
  p.balance=ease(p.balance,p.perched?1:0,20,dt);
  p.swimPose=ease(p.swimPose,p.swimming?1:0,18,dt);
  articulate(p,room,dt);
}

// Forced movement (riding, grapple or capture) can share the same pose solver.
export function articulate(p,room,dt) {
  p.lastX=p.x; p.lastY=p.y;
  advanceBody(p,room,dt);
  updateTail(p,room.platforms,dt);
}

// A chain of constant-length joints follows the pelvis. Its terrain contacts
// let the tail trail over ledges, hang from bars and follow changes of direction.
function updateTail(p,platforms,dt) {
  const s=p.facing, t=p.clock;
  const {x:rootX,y:rootY}=p.body.pelvis;
  const n=tailLength;
  const drag=Math.exp(-dt*(p.swimming?26:23));
  const pull=dt*dt*(p.swimming?590:354);
  const force=p.swimming?-25:p.onPole?25:p.grounded?55:310;
  const carryX=p.body.vx*(1-drag),carryY=p.body.vy*(1-drag);
  let prev=p.tail[0] ?? (p.tail[0]={});
  prev.x=rootX; prev.y=rootY;
  let aimX=rootX, aimY=rootY;
  for(let i=1;i<=n;i++) {
    const f=i/n, len=3.05;
    let slope=.64*Math.exp(-f*6)-f*f*.37+Math.sin(t*2.6-f*4)*.17;
    if(p.captured) slope=.67*Math.sin(t*17-f*6);
    else if(p.tunnel) slope=.18*Math.sin((p.swimming?t*8:p.stride)-f*5);
    else if(p.sliding) slope=-.45-.5*f+.17*Math.sin(t*9-f*4);
    else if(p.swimming) slope=.73*Math.sin(t*9-f*7);
    else if(p.perched) slope=.45-.92*f+.32*Math.sin(t*2.6-f*2);
    else if(p.onPole) slope=1.52+Math.sin(t*2.2-f*4.6)*.145;
    else if(!p.grounded) slope+=clamp(-p.vy/500,-.93,.85);
    else {
      slope+=f*f*(.44*Math.sin(t*2.55-f*3.2)-.95)*(1-p.run)-.22*p.run;
      if(p.charge>=1) slope+=f*f*(.47*Math.sin(t*21-f*4)-.6);
      if(f>.28 && !platforms.some(pl=>over(aimX,pl,0) && Math.abs(rootY-pl.y)<12)) slope+=1;
    }
    aimX-=s*len*Math.cos(slope);
    aimY+=len*Math.sin(slope);
    let cur=p.tail[i] ?? (p.tail[i]={x:aimX,y:aimY});
    const oldX=cur.x,oldY=cur.y;
    let vx=cur.x+((cur.vx||0)*drag+carryX)*dt+(aimX-cur.x)*pull-prev.x;
    let vy=cur.y+((cur.vy||0)*drag+carryY)*dt+(aimY-cur.y)*pull+force*dt*dt-prev.y;
    // The thick base follows the pelvis. The lighter tip can trail and curl.
    const tension=.49*(1-f)**5;
    vx+=(aimX-prev.x-vx)*tension;
    vy+=(aimY-prev.y-vy)*tension;
    if(Math.abs(vx)+Math.abs(vy)<.01) vx=-s;
    const size=len/Math.hypot(vx,vy);
    cur.x=prev.x+vx*size;
    cur.y=prev.y+vy*size;
    // Keep the articulated tail outside the masonry even when reversing in
    // a narrow shaft. A grating only constrains a tail draped on it from above.
    const r=p.tunnel?3.78:4.06+1.48*Math.sin(f*3.2)-Math.max(0,f-.82)*6.41;
    for(const pl of platforms) {
      if(cur.x+r<=pl.x || cur.x-r>=pl.x+pl.w || cur.y+r<=pl.y) continue;
      if(pl.solid) {
        if(cur.y-r>=pl.y+pl.h) continue;
        if(prev.x+r<=pl.x) {cur.x=pl.x-r; continue;}
        if(prev.x-r>=pl.x+pl.w) {cur.x=pl.x+pl.w+r; continue;}
        if(prev.y-r>=pl.y+pl.h) {cur.y=pl.y+pl.h+r; continue;}
        if(prev.y>pl.y+1) continue;
      } else if(p.onPole || p.swimming || p.drop || oldY>pl.y+1 || prev.y>pl.y+2 || !over(cur.x,pl,0)) continue;
      cur.y=pl.y-r;
      const d=cur.y-prev.y;
      if(Math.abs(d)<len) cur.x=prev.x+Math.sign(vx||-s)*Math.sqrt(len*len-d*d);
    }
    // The contact-projected displacement is next frame's velocity, so a
    // wall absorbs the impact instead of storing spring energy inside it.
    cur.vx=clamp((cur.x-oldX)/(dt||1),-590,590);
    cur.vy=clamp((cur.y-oldY)/(dt||1),-690,690);
    prev=cur;
  }
}

// Small index buffer keeps the silhouette and moving joints on the same pixel
// grid without relying on the browser's antialiasing or generated sprite sheets.
const S=typeof document==='undefined'?1:3
const W=132*S, H=116*S, ox=66*S, oy=64*S
// Safari may defer drawImage until the destination canvas is composited.
// Never repaint a portrait's source when drawing a different card.
const spriteLayers=new WeakMap()
let inks
function inkTable(colors){
 return palette.map((value,i)=>{
  const hex=colors?.[i-3]||value
  return [1,3,5].map(j=>parseInt(hex.slice(j,j+2),16)||0)
 })
}
const px=new Uint8Array(W*H);
// The scarf has five shades. The fur remains auburn, with cream
// tear marks and the same copper rings visible in every lighting condition.
const palette=[
 '', '#150f19','#211522', '#503335','#8d5e4b','#cb9c65','#ffdfa2','#fff4d6',
 '#0c141c','#492333','#722633','#a03c28','#cf5021','#f67b26','#ffad4c','#ffcd86',
 '#c78962','#f5d5a9','#ffefcf','#fffced','#39212b','#552e32','#704140','#ff9779',
 '#728794','#ffffff','#f4aa62','#24151d',
 '#733024','#b45a31','#df864b','#edaa70','#4c2022','#8c3427','#ad492e','#35232a'
]
let lo,hi
function oval(x,y,rx,ry,col) {
  x=x*S+ox; y=y*S+oy; rx*=S; ry*=S;
  const a=Math.max(1,Math.ceil(y-ry)), b=Math.min(H-2,Math.floor(y+ry));
  lo=Math.min(lo,a-1); hi=Math.max(hi,b+1);
  for(let i=a;i<=b;i++) {
    const f=(i-y)/ry;
    const half=rx*Math.sqrt(Math.max(0,1-f*f));
    const start=Math.max(1,Math.ceil(x-half));
    const end=Math.min(W-2,Math.floor(x+half));
    if(end>=start) px.fill(col,i*W+start,i*W+end+1);
  }
}
function bone(x,y,r,u,v,q,c) {
  const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)*(Math.min(r,q)<.7?1.65:.87)));
  for(let i=0;i<=n;i++){
    const f=i/n, d=r+(q-r)*f;
    oval(x+(u-x)*f,y+(v-y)*f,d,d,c);
  }
}
function limb(x,y,bx,by,tx,ty,w,front){
  bone(x,y,w,bx,by,w*.82,2)
  bone(bx,by,w*.82,tx,ty,w*.71,2)
  bone(x,y-.83,w*.72,bx,by-.77,w*.52,front?21:20)
  bone(bx,by-.53,w*.5,tx,ty-.78,w*.36,front?20:2)
  if(front)bone(x-1,y-1,w*.31,bx-.68,by-1.25,.4,22)
}
function paw(x,y,d,foot,front){
  const w=foot?2.95:2.18
  oval(x+d*.45,y+.09,w,1.87,2)
  oval(x+d*.38,y-.52,w*.81,1.24,front?20:2)
  for(const j of [0,1])oval(x+d*(w-.41-j*1.21),y+.65+j*.33,.46,.54,front?16:22)
}
function face(x,y,s,t,tilt,fold,asleep){
  // Project local facial markings toward the facing direction. Keep the
  // far eye and eyebrow visible even in a sustained running lean.
  const X=u=>x+s*u
  const Y=v=>y+v*(1-.16*fold)
  const bob=Math.sin(t*3.1),looking=tilt*.63+Math.sin(t*1.64)*.18
  for(const d of [-1,1]){
    const flick=Math.max(0,Math.sin(t*2+d*.31)-.94)*18
    const u=X(d*(6.4+fold*1.36)-.83-tilt),v=Y(-6.08+fold*2.32+flick+.25*bob*d)
    const w=d<0?3.66:3.29
    oval(u,v,w+1,4.96,10)
    oval(u,v-.38,w+.56,4.56,18)
    oval(u,v-.81,w-.36,3.64,19)
    oval(u+.12*s,v+.12,w-.79,3.62,21)
    oval(u+.25*s,v-.1,w-1.26,2.77,9)
    oval(u+.53*s,v+.61,w-1.96,1.98,23)
    bone(u-s*d*1.42,v-2.95,.62,u-s*d*1.93,v-.72,.21,18)
  }
  // Low, broad skull and a pair of outward-pointing cheek tufts.
  oval(x,Y(.67),10.19,7.41-fold,10)
  oval(x,Y(-.42),10.07,7.44-fold,12)
  oval(X(-.36),Y(-1.58),9.46,6.46-fold,13)
  oval(X(.77),Y(-.78),8.45,6.51-fold,12)
  for(const d of [-1,1]){
    const u=6.66*d-.24
    bone(X(u),Y(.39),3.1,X(u+d*4.62),Y(1.98),.4,12)
    bone(X(u),Y(1.12),2.6,X(u+d*4.81),Y(3.25),.35,17)
    bone(X(u-1.42*d),Y(2.68),3.37,X(u+d*3.07),Y(5.32),.3,17)
    oval(X(u-d*.49),Y(2.19),3.49,3.47-fold*.47,18)
    bone(X(u-2*d),Y(4),2.26,X(u+d*1.12),Y(6.6),.31,17)
    bone(X(u),Y(2),1.58,X(u+d*3.5),Y(3.38),.24,19)
    bone(X(u+d*.91),Y(.31),1.34,X(u+d*2.09),Y(-2.65),.27,18)
  }
  // A sweep of lighter guard hairs around the crown.
  for(let j=0;j<4;j++){
    const u=-5.64+2.1*j
    const h=Y(-6.82-.94*Math.sin(j*.8))
    bone(X(u),h+1.15,.96,X(u-2.01),h-.56,.21,j%2?13:14)
  }
  bone(X(-4.1),Y(-5.46),.74,X(-1.18),Y(-7.07),.49,14)
  bone(X(.4),Y(-5.35),.37,X(1.66),Y(-6.81),.53,13)
  const blink=(t+.6)%4.37<.104||(t+.5)%11.43<.072
  for(const d of [-1,1]){
    const near=d<0,u=(near?-2.94:5.49)+looking
    const w=near?2.31:1.97
    const v=Y(.32)
    // Long russet eye patches separate the cheeks and muzzle.
    oval(X(u-.26*d),v+.15,w+1.38,3.13,11)
    bone(X(u),v,2.46,X(u+d*(near?3.1:2.25)),Y(4.91),.43,11)
    bone(X(u),v,2.16,X(u+d*2.07),Y(3.79),.36,10)
    const brow=Y(-3.39+fold*.29+.18*bob)
    bone(X(u-d*1.07),brow+.16,1.08,X(u+d*1.78),brow-.1,.85,17)
    bone(X(u-d*1.25),brow-.11,.92,X(u+d*.29),brow-.72,.91,19)
    bone(X(u+d*.29),brow-.72,.91,X(u+d*1.69),brow-.35,.61,19)
    if(blink||asleep){
      bone(X(u-1.62),v,.53,X(u),v+.78,.69,8)
      bone(X(u),v+.78,.69,X(u+1.6),v,.54,8)
    }else{
      oval(X(u),v,w+.25,2.43,8)
      oval(X(u),v+.65,w-.19,1.61,21)
      oval(X(u+.23),v-.31,w-.38,1.74,8)
      oval(X(u),v+1.52,1.15,.48,26)
      oval(X(u)-.68,v-.93,.94,.91,25)
      oval(X(u)+.71,v+.34,.38,.41,19)
    }
    oval(X(u+d*2.02),Y(2.57),1.19,.57,23)
  }
  const mid=1.73+looking
  oval(X(mid),Y(4.51),4.66,2.86,17)
  oval(X(mid),Y(3.96),4.91,2.72,18)
  oval(X(mid+.63),Y(3.63),3.26,2.41,19)
  bone(X(mid-.39),Y(-1.5),.43,X(mid),Y(2.04),1.11,13)
  const a=X(mid+.62),b=Y(3.1)
  oval(a,b,1.58,1.03,27);oval(a,b+.54,.87,.84,27)
  oval(a-.41,b-.33,.6,.27,24)
  if(!asleep){
    bone(a,b+1.1,.29,a,b+1.77,.37,21)
    bone(a,b+1.77,.4,a-1.19,b+1.49,.22,21)
    bone(a,b+1.77,.4,a+1.19,b+1.49,.22,21)
  }
}
function brush(p,t,x,y,s,front){
  // The tip coils across the chest at rest. Preserve individual ring positions
  // through turns by attaching the bands to the simulated tail joints.
  const curl=p.curl??(p.sleeping?1:0)
  let r=3.88
  for(let i=1;i<=tailLength;i++){
    const pt=p.tail[i]
    const f=i/tailLength
    let u=pt?pt.x-p.x:-s*(3+2.89*i),v=pt?pt.y-p.y:-6-11*f*f+2*Math.sin(t*3-f*6)
    if(curl){
      const a=-2.28-f*3.85
      u+=(s*(12*Math.cos(a)+2)-u)*curl
      v+=(-6.71+2.67*Math.sin(a)-v)*curl
    }
    const width=(p.tunnel?3.29:4.12)+1.61*Math.sin(f*3.2)-Math.max(0,f-.81)*7.82
    if(!front||i>=6){
      const amber=Math.floor(i/2)%2===1,tip=i>12
      const shade=tip?1:amber?28:32
      const body=tip?2:amber?29:33
      const guard=tip?35:amber?30:34
      const rim=tip?21:amber?31:29
      bone(x,y,r,u,v,width,shade)
      bone(x,y-.7,r*.87,u,v-.7,width*.87,body)
      bone(x,y-r*.32,r*.56,u,v-width*.32,width*.56,guard)
      const nx=x*.52+u*.48,ny=y*.52+v*.48
      bone(nx,ny-width*.63,.81,u,v-width*.85,.53,rim)
      if(i%2){
        bone(nx,ny-width*.72,.71,nx+s*1.7,ny-width-.26,.27,guard)
        bone(nx+s*.52,ny+width*.51,.72,nx+s*1.83,ny+width*.87,.23,body)
      }
    }
    x=u;y=v;r=width
  }
}
function scarf(p,x,y,s,t,bent){
  if(p.cub)return
  const flow=p.run*2.1+p.swimPose*2
  const rise=Math.sin(t*5.3+p.stride*.25)*(1+flow*.65)
  const back=x-6*s
  if(bent<.7){
    for(let n=0;n<2;n++){
      const a=back-(7+flow+3*n)*s,v=y+(6-6*n-flow+rise)
      bone(back,y,2.1,a,v,1.36,3)
      bone(back,y-.51,1.62,a,v-.38,1.22,n?6:5)
      bone(a,v-1,.46,a+s,v+.64,.57,7)
    }
  }
  bone(x-5*s,y,2.08,x+4*s,y+1.38,2.42,3)
  bone(x-5*s,y-.54,1.67,x+4*s,y+.94,1.89,5)
  bone(x-5*s,y-.82,.79,x+4*s,y+.43,.99,6)
  oval(x+3*s,y+2.25,1.69,1.95,4)
  oval(x+3*s,y+2.11,1.25,1.62,7)
}
function climbingPanda(p,b,s,t,x,y,ax,ay,headX,headY){
  // Back view on a shaft. Contact points follow the gripped pole as the
  // near and far shoulder alternately rise over the head.
  const sway=Math.sin(p.stride)*.97
  const torso=.58*ax+sway
  const brow=headY-2.66
  const glance=-s
  const hx=headX+glance*(5.29+Math.sin(1.83*t)*.81)
  for(let i=0;i<2;i++){
    const d=i?1:-1
    const hand=b.paws[i],foot=b.feet[i]
    const u=hand.x-p.x,v=hand.y-p.y
    const fx=foot.x-p.x,fy=foot.y-p.y
    const shoulder=torso+d*5.38
    const elbow=shoulder+d*(3.14+Math.min(1,(v-ay)*.17))
    limb(shoulder,ay-2,elbow,v+2,u,v,3.87,true)
    paw(u,v,-d,false,true)
    limb(x+d*3,y,x+d*7,fy-2,fx,fy,3.41,true)
    paw(fx,fy,-d,true,true)
  }
  face(hx,brow,glance,t,.54,0,false)
  // The dark lower ruff joins the shoulders and the russet saddle.
  bone(x,y,6.48,torso,ay-1,7.52,2)
  bone(x-.5,y+.52,6.36,torso,ay,6.53,10)
  bone(x,y+.72,5.98,torso+.21,ay+.67,5.96,11)
  bone(x-s*.72,y+.78,4.79,torso-s*.73,ay+.31,5.45,12)
  bone(x-s*2.17,y-.71,2.71,torso-s*2.18,ay-.64,3.18,13)
  for(let j=0;j<4;j++){
    const h=ay+j*2.02
    bone(torso-3*s,h,.74,torso-s*(4.56+j*.14),h+1.54,.25,14)
  }
  if(!p.cub){
    bone(torso-5.11,ay-3.64,1.63,torso+5.11,ay-2.18,1.74,3)
    bone(torso-5.11,ay-4.05,1.05,torso+5.11,ay-2.59,1.13,6)
    const dx=torso+4.41*s
    bone(dx,ay-2.45,1.86,dx+s*(6.2+sway),ay+2.5,1.17,5)
    bone(dx,ay-2.6,1.42,dx+s*(7.62+sway),ay-1,1.16,6)
  }
}
function drawPanda(p,b,t){
  const s=p.facing,swim=p.swimPose,tuck=p.tuck;
  const hipX=b.pelvis.x-p.x,hipY=b.pelvis.y-p.y;
  const ax=b.chest.x-p.x,ay=b.chest.y-p.y;
  const headX=b.head.x-p.x,headY=b.head.y-p.y,lean=b.lean;
  brush(p,t,hipX,hipY,s,false)
  // Two-link inverse kinematics for knees and elbows. Shortening a reach
  // bends the joint, while a braced limb stretches toward its fixed contact.
  function reach(x,y,tx,ty,r,bend,w,front) {
    const dx=tx-x,dy=ty-y,d2=dx*dx+dy*dy;
    const k=bend*Math.sqrt(Math.max(0,r*r-d2*.25)/Math.max(1,d2));
    const bx=x+dx*.5+dy*k,by=y+dy*.5-dx*k;
    limb(x,y,bx,by,tx,ty,w,front);
  }
  function leg(front) {
    const foot=b.feet[front?0:1],footX=foot.x-p.x,footY=foot.y-p.y;
    reach(hipX,hipY,footX,footY,6.8,s*(front?.69:.53),2.8,front);
    paw(footX,footY,s,true,front)
  }
  function arm(front) {
    const hand=b.paws[front?0:1],handX=hand.x-p.x,handY=hand.y-p.y;
    const sx=ax+s*(front?-2.8:3.25),sy=ay-.7;
    reach(sx,sy,handX,handY,6.3,-s*.66,2.44,front);
    paw(handX,handY,s,false,front)
  }
  if(p.onPole&&!p.perched&&!p.captured&&!p.sleeping){
    climbingPanda(p,b,s,t,hipX,hipY,ax,ay,headX,headY)
  }else{
    leg(false);arm(false)
    bone(hipX,hipY,6.29,ax,ay,5.88,10)
    bone(hipX-s,hipY-.84,5.81,ax-s,ay,5.46,12)
    bone(hipX-2.27*s,hipY-2.13,4.09,ax-2.4*s,ay-1.07,4.44,13)
    bone(hipX-3*s,hipY-3.27,2.77,ax-3.35*s,ay-2.3,2.7,14)
    bone(hipX+s*1.77,hipY+.66,4.61,ax+s*1.58,ay+.26,4.29,20)
    bone(ax,ay,4.57,headX,headY+2,4,10)
    leg(true);arm(true)
    const fold=Math.max(tuck,swim)
    scarf(p,ax,ay+1,s,t,fold)
    face(headX,headY-(p.sleeping?4.73:0),s,t,lean,fold,p.sleeping)
    if(p.sleeping)brush(p,t,hipX,hipY,s,true)
  }
}
export function drawPlayer(ctx,p,t=p.clock) {
  if(p.hidden) return;
  const colors=coats[p.hero];
  px.fill(0); lo=H-1; hi=0;
  const b=poseForDrawing(p,t);
  // Soft horizontal contact shadow.
  ctx.save();
  const cx=Math.round(p.x), cy=Math.round(p.y);
  if(p.grounded && p.floor) {
    ctx.fillStyle='rgba(5,11,20,.38)';
    const left=Math.max(cx-12,p.floor.x), right=Math.min(cx+12,p.floor.x+p.floor.w);
    ctx.fillRect(Math.ceil(left),cy,Math.max(1,Math.floor(right-left)),2);
  }
  // The protective light is painted behind the body by the renderer.
  // Keep the sprite fully readable even on the first frame in a room.
  if(Object.hasOwn(coats,p.hero))drawAnimal(p,b,t,oval,bone)
  else drawPanda(p,b,t)
  if(p.tunnel){
    const ceiling=oy-18*S+1
    px.fill(0,0,W*ceiling)
    lo=Math.max(lo,ceiling-1)
  }
  // Thin silhouette edge for readability in brightly exposed rooms.
  for(let i=lo*W;i<(hi+1)*W;i++) {
    if(px[i]<2) continue;
    if(!px[i-1]) px[i-1]=1;
    if(!px[i+1]) px[i+1]=1;
    if(!px[i-W]) px[i-W]=1;
    if(!px[i+W]) px[i+W]=1;
  }
  if(S>1 && ctx.drawImage){
    let surface=spriteLayers.get(ctx)
    if(!surface){
      const canvas=document.createElement('canvas')
      canvas.width=W; canvas.height=H
      const layer=canvas.getContext('2d')
      surface={layer,raster:layer.createImageData(W,H)}
      spriteLayers.set(ctx,surface)
      inks??=new Map([undefined,...Object.values(coats)].map(f=>[f,inkTable(f)]))
    }
    const {layer,raster}=surface
    const table=inks.get(colors), data=raster.data
    for(let i=lo*W;i<(hi+1)*W;i++){
      const index=px[i], j=i*4
      if(!index){data[j+3]=0;continue}
      const rgb=table[index]
      // Cool reflected light at lower edges and a warm rim above the moving joints.
      const fur=index>=10&&index<=18||index>=28
      const shadow=fur && px[i+4*W]<3
      const rim=fur && px[i-4*W-2]<3
      // Small, stable changes in brightness soften the flat bands.
      const grain=fur?(((i*17+(i/W|0)*41+(i>>1))%19)-9):0
      data[j]=rgb[0]+(rim?25:shadow?-44:grain)
      data[j+1]=rgb[1]+(rim?19:shadow?-29:grain*.73)
      data[j+2]=rgb[2]+(rim?12:shadow?-12:grain*.41)
      data[j+3]=255
    }
    layer.putImageData(raster,0,0,0,lo,W,hi-lo+1)
    ctx.imageSmoothingEnabled=true
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(layer.canvas,0,lo,W,hi-lo+1,cx-ox/S,cy+(lo-oy)/S,W/S,(hi-lo+1)/S)
    ctx.restore()
    return
  }
  for(let y=lo;y<=hi;y++) {
    const row=y*W;
    for(let x=0;x<W;) {
      const color=px[row+x];
      if(!color) {x++;continue;}
      const start=x;
      while(x<W && px[row+x]===color) x++;
      ctx.fillStyle=colors?.[color-3] || palette[color];
      ctx.fillRect(cx-ox+start,cy-oy+y,x-start,1);
    }
  }
  ctx.restore();
}
