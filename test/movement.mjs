import {createPlayer,stepPlayer,drawPlayer} from '../dist/player.js';
import * as world from '../dist/world.js';
import assert from 'node:assert/strict';
import test from 'node:test';

const {makeRoom,makeDen,regions,roomCount}=world;
const solid=(x,y,w,h)=>({x,y,w,h,solid:true});
const beam=(x,y,w)=>({x,y,w,h:10});
const ground=solid(0,400,960,140);
const fixture=(x,y,platforms,poles=[],water=600,pace=1)=>{
  const p=createPlayer(x,y), room={platforms,poles,water};
  const parts=Math.ceil(pace),dt=pace/120/parts;
  const tick=(keys={},n=1)=>{
    for(let i=0;i<n*parts;i++) {
      stepPlayer(p,room,i && keys.jumpPressed?{...keys,jumpPressed:false}:keys,dt);
      assert(Number.isFinite(p.x+p.y+p.vx+p.vy));
      const h=p.swimming||p.crouching?18:32;
      for(const b of room.platforms) if(b.solid) {
        assert(p.x<=b.x-7+.001 || p.x>=b.x+b.w+7-.001 ||
          p.y<=b.y+.001 || p.y>=b.y+b.h+h-.001,
          'Player entered solid at '+[p.x,p.y,h]+' inside '+JSON.stringify(b));
      }
    }
    return p;
  };
  return {p,tick};
};

test('Down and sideways enters a low crawl, persists on release, and exits in both directions',()=>{
  for(const clearance of [18,21,25,31]) {
    const {p,tick}=fixture(70,400,[ground,solid(120,200,90,200-clearance)]);
    tick({right:true},90);
    assert.equal(p.x,113);
    tick({down:true,right:true},16);
    assert(p.tunnel && p.crouching && p.x>120);
    tick({jumpPressed:true,jump:true},45);
    assert(p.tunnel && p.grounded && p.y===400);
    tick({right:true},123);
    assert(!p.tunnel && !p.crouching && p.x>217);
    tick({left:true},75);
    assert.equal(p.x,217);
    tick({down:true,left:true},20);
    assert(p.tunnel && p.x<210);
    tick({left:true},120);
    assert(!p.crouching && p.x<113);
  }
});

test('Touch crouches before a passable opening, stays low and stands on exit in either direction',()=>{
  for(const pace of [.65,.8,1.25]) for(const clearance of [18,24,31]) for(const dir of [-1,1]) {
    const {p,tick}=fixture(dir>0?70:260,400,[ground,solid(120,200,90,200-clearance)],[],600,pace);
    const keys={touch:true,poleIntent:false,right:dir>0,left:dir<0,up:dir<0};
    while(!p.crouching && p.clock<1) tick(keys);
    assert(p.crouching && !p.tunnel && p.grounded);
    assert((165-p.x)*dir>52);
    while(!p.tunnel && p.clock<1) tick(keys);
    assert(p.tunnel);
    tick({},30);
    assert(p.tunnel && p.crouching);
    while(p.tunnel && p.clock<3) tick(keys);
    assert(!p.tunnel && !p.crouching && p.grounded && (p.x-165)*dir>=52);
  }
});

test('Touch stays upright by a solid wall, under a high beam and at impassable gaps',()=>{
  for(const clearance of [0,17,32,45]){
    const {p,tick}=fixture(70,400,[ground,solid(120,200,90,200-clearance)],[],600,.8);
    for(let i=0;i<100;i++) {
      tick({right:true,touch:true});
      assert(!p.crouching && !p.tunnel);
    }
    assert(clearance<18?p.x===113:p.x>217);
  }
});

test('Low headroom blocks jumping and falling through solids, even when holding down',()=>{
  const {p,tick}=fixture(70,400,[ground,solid(120,200,90,183)]);
  tick({down:true,right:true},120);
  assert.equal(p.x,113);
  tick({down:true,jumpPressed:true},30);
  assert.equal(p.y,400);
  const under=fixture(150,400,[solid(120,260,90,40),ground]);
  assert.equal(under.tick({jumpPressed:true,jump:true},18).y,332);
  assert.equal(under.tick({},72).y,400);
});

test('Drop through beams, stop at solid floors, and jump through beams again',()=>{
  const {p,tick}=fixture(250,320,[beam(120,320,300),ground]);
  tick({down:true,jump:true,jumpPressed:true},10);
  tick({},65);
  assert(p.grounded && p.y===400);
  tick({jump:true,jumpPressed:true},49);
  assert(p.y>286 && p.y<288);
  tick({},78);
  assert(p.grounded && p.y===320);
});

test('Charging a pounce still crosses long gaps',()=>{
  const {p,tick}=fixture(160,400,[solid(0,400,190,40),solid(440,400,150,80)]);
  tick({down:true},50);
  tick({jump:true,jumpPressed:true,right:true},85);
  assert(p.grounded && p.x>440);
});

test('A wall slows a held slide and one jump press kicks away on either side',()=>{
  for(const s of [-1,1]) {
    const wall=solid(s===1?307:253,90,40,310);
    const {p,tick}=fixture(300,180,[ground,wall]);
    const toward=s>0?{right:true}:{left:true};
    tick(toward,30);
    assert(p.sliding && p.vy===99 && p.x===300);
    const y=p.y;
    tick({...toward,jump:true,jumpPressed:true},12);
    assert(!p.sliding && p.y<y-45 && (p.x-300)*s<-20 && p.vx*s<0);
  }
});

test('A wall shaft can be climbed to the upper floor with movement keys',()=>{
  const {p,tick}=fixture(130,400,[ground,solid(0,150,120,250),solid(205,150,90,250)]);
  tick({left:true,jumpPressed:true,jump:true},42);
  for(let i=0;i<2;i++) {
    const right=i%2===0;
    tick({right,left:!right,jumpPressed:true,jump:true},42);
  }
  tick({},68);
  assert(p.grounded && p.y===150 && p.x<120);
});

test('A pole beside a solid lip stays latched until a short jump lands on it',()=>{
  for(const delta of [8,24]) {
    const ledge=solid(100+delta,200,100,90);
    const pole={x:100,top:178,bottom:400};
    const {p,tick}=fixture(100,400,[ground,ledge],[pole],600,.8);
    tick({up:true,right:true},280);
    assert(p.onPole===pole && p.perched && p.x===100 && p.y===178);
    tick({right:true,jumpPressed:true,jump:true},10);
    tick({},120);
    assert(p.floor===ledge && p.x>=ledge.x && p.y===200);
  }
});

test('Solid roofs and floors stop the climb',()=>{
  const {p,tick}=fixture(100,400,[solid(40,200,260,40),ground],[{x:100,top:95,bottom:460}]);
  tick({up:true},220);
  assert(p.onPole && p.y===272);
  tick({down:true},135);
  assert(p.onPole && p.grounded && p.y===400);
  tick({down:true,jumpPressed:true});
  assert(!p.onPole && p.floor===ground);
});

test('Both touch and keyboard require Jump to release a pole even at the floor or a grate',()=>{
  const grate=beam(320,340,160);
  for(const touch of [true,false]) for(const foot of [ground,grate]) for(const drop of [false,true]){
    const pole={x:400,top:160,bottom:foot.y};
    const {p,tick}=fixture(400,foot.y,foot===grate?[ground,grate]:[ground],[pole],600,.8);
    const vertical={touch,poleIntent:true};
    tick({...vertical,up:true},115);
    assert(p.onPole===pole && !p.grounded);
    tick({...vertical,down:true},260);
    tick({},30);
    tick({touch,right:true},90);
    tick({...vertical,down:true,left:true},90);
    assert(p.onPole===pole && p.floor===foot && p.grounded && !p.crouching);
    assert.deepEqual([p.x,p.y,p.vx,p.vy],[400,foot.y,0,0]);
    tick({...vertical,down:drop,jump:true,jumpPressed:true});
    assert(!p.onPole);
    if(drop){
      tick({},70);
      assert(!p.onPole && p.floor===ground);
    }else assert(p.vy<0 && !p.grounded);
  }
});

test('Touch requires intentional climbing, brakes on release and aims a side jump',()=>{
  for(const dir of [-1,1]) {
    const pole={x:400,top:200,bottom:400};
    const {p,tick}=fixture(400,400,[ground],[pole],600,.8);
    const aim={touch:true,poleIntent:false,left:dir<0,right:dir>0,up:true};
    tick(aim,24);
    assert(!p.onPole && (p.x-400)*dir>24);
    const f=fixture(392,400,[ground],[pole],600,.8);
    f.tick({touch:true,up:true,poleIntent:true},90);
    const y=f.p.y;
    f.tick({},60);
    f.tick(aim,180);
    assert(f.p.onPole===pole && !f.p.perched && f.p.x===400 && f.p.y===y && f.p.vy===0);
    f.tick({...aim,jump:true,jumpPressed:true},10);
    assert(!f.p.onPole && f.p.vy<0 && (f.p.x-400)*dir>15);
  }
});

test('A hanging pole catches the descent at its foot until Down and Jump',()=>{
  const pole={x:400,top:130,bottom:300};
  const {p,tick}=fixture(400,220,[ground],[pole],600,.8);
  const down={touch:true,down:true,poleIntent:true};
  tick(down,180);
  assert(p.onPole===pole && p.y===300 && !p.grounded);
  tick({right:true},75);
  assert(p.onPole===pole && p.x===400 && p.y===300);
  tick({up:true},30);
  assert(p.onPole===pole && p.y<280);
  tick(down,80);
  tick({...down,jumpPressed:true,jump:true},80);
  assert(!p.onPole && p.floor===ground);
});

test('Climbing past a grate or up a free pole gives a stable stance on the actual cap',()=>{
  for(const walkway of [[],[beam(70,218,75)]]) {
    const pole={x:100,top:200,bottom:400};
    const {p,tick}=fixture(92,400,[ground,...walkway],[pole]);
    tick({up:true},200);
    assert(p.perched && p.grounded && p.onPole===pole && !p.floor);
    tick({},360);
    assert.deepEqual([p.x,p.y,p.vx,p.vy],[100,200,0,0]);
    assert(p.balance>.99 && p.polePose<.01 && !p.crouching);
    const tip={...p.tail.at(-1)};
    tick({up:true},60);
    assert(p.perched && p.y===200 && Math.abs(p.tail.at(-1).y-tip.y)>1);
    tick({down:true},40);
    assert(!p.perched && !p.grounded && p.onPole===pole && p.y>230);
    tick({down:true},120);
    assert(p.floor===ground && p.onPole===pole && !p.perched);
  }
});

test('A deliberate jump from the pole tip launches in either direction without an extra midair jump',()=>{
  for(const dir of [-1,1]) {
    const pole={x:400,top:200,bottom:400};
    const {p,tick}=fixture(400,400,[ground],[pole]);
    tick({up:true},200);
    const keys={left:dir<0,right:dir>0,up:true,jump:true,jumpPressed:true};
    tick(keys,5);
    const vy=p.vy;
    assert(!p.perched && !p.onPole && !p.grounded && vy<-460);
    tick(keys,27);
    assert(p.vy>vy+260 && p.y<110 && (p.x-400)*dir>62);
  }
});

test('Left and right visibly lean on the cap without stepping onto a ledge',()=>{
  const ledge=solid(120,218,140,110), pole={x:100,top:200,bottom:400};
  const {p,tick}=fixture(100,400,[ground,ledge],[pole],600,.8);
  tick({up:true},240);
  const eyes=()=>{
    let pixels=0,sum=0;
    drawPlayer({save(){},restore(){},fillRect(x,y,w){
      if(this.fillStyle==='#0c141c' && y<p.y-13){pixels+=w;sum+=w*(x+w/2);}
    }},p,0);
    return sum/pixels;
  };
  for(const dir of [-1,1]){
    const aim={left:dir<0,right:dir>0,touch:true,poleIntent:false,down:true};
    tick(aim,240);
    assert(p.perched && p.onPole===pole && p.y===200 && p.x===100 && !p.floor);
    assert.equal(p.facing,dir);
    assert(p.lean>.99);
    const offset=eyes();
    tick({},75);
    assert((offset-eyes())*dir>6 && p.lean<.01);
  }
  tick({right:true,touch:true,down:true,poleIntent:false,jumpPressed:true,jump:true},5);
  assert(!p.onPole && p.vy<0 && p.vx>0);
});

test('Sideways input holds a grip even at a walkway, Down and Jump drops through it',()=>{
  const ledge=beam(60,218,110), pole={x:100,top:200,bottom:400};
  for(const fromTip of [false,true]){
    const {p,tick}=fixture(100,218,[ground,ledge],[pole],600,.8);
    tick({up:true},fromTip?45:1);
    const y=p.y;
    tick({right:true},240);
    assert(p.onPole===pole && !p.floor && p.perched===fromTip && p.x===100 && p.y===y);
    tick({down:true,jumpPressed:true,jump:true,touch:true,poleIntent:true});
    tick({},100);
    assert(p.floor===ground && !p.onPole && !p.perched);
  }
});

test('Up catches a pole tip on descent, and a hit can knock the player off',()=>{
  const pole={x:100,top:200,bottom:400};
  const {p,tick}=fixture(104,196,[ground],[pole]);
  p.vy=108;
  tick({up:true});
  tick({},23);
  assert(p.perched && p.x===100 && p.y===200);
  p.onPole=null; p.vy=-245; p.vx=-300;
  tick({},10);
  assert(!p.perched && !p.grounded && p.y<190 && p.x<85);
});

test('A tap of Up can balance near the jump apex without cancelling a fast jump',()=>{
  const pole={x:100,top:200,bottom:400};
  for(const speed of [-350,-70,420]) {
    const {p,tick}=fixture(100,203,[ground],[pole]);
    p.vy=speed;
    tick({up:true});
    if(speed===-70) assert(p.perched && p.y===200);
    else assert(!p.perched && !p.onPole && Math.sign(p.vy)===Math.sign(speed));
  }
});

test('A low roof above the grate stops the climb until Jump lands on the grate',()=>{
  const pole={x:100,top:200,bottom:400}, grate=beam(60,218,120);
  const {p,tick}=fixture(100,400,[solid(50,65,110,115),ground,grate],[pole]);
  tick({up:true},228);
  assert(!p.perched && p.onPole===pole && p.y===212);
  tick({jumpPressed:true,jump:true},35);
  assert(!p.perched && p.floor===grate && p.y===218);
});

test('Submerged solids block divers and swimmers can follow low channels',()=>{
  const {p,tick}=fixture(80,326,[ground,solid(120,140,160,239)],[],310);
  tick({right:true},60);
  assert.equal(p.x,113);
  tick({right:true,down:true},95);
  assert(p.swimming && p.y===400 && p.tunnel);
  tick({up:true,jump:true,jumpPressed:true},42);
  assert.equal(p.y,397);
  tick({right:true},180);
  assert(!p.tunnel && p.x>287 && p.y<335);
});

test('Crawling keeps the visible head and ears below the lintel while moving',()=>{
  const {p,tick}=fixture(130,400,[ground,solid(120,200,240,179)]);
  let top;
  const ctx={save(){},restore(){},fillRect(x,y){
    if(this.fillStyle.startsWith('#')) top=Math.min(top,y);
  }};
  for(let i=0;i<120;i++) {
    top=Infinity;
    tick({right:true});
    drawPlayer(ctx,p);
    assert(top>=p.y-18 && top<p.y-10);
  }
});

test('Every regional pole can be climbed from its foot without passing through masonry',()=>{
  const pace=.8;
  for(let region=0;region<regions.length;region++) for(let index=0;index<roomCount(region);index++) {
    const room=makeRoom(region,index);
    if(world.roomId) assert.equal(room.id,world.roomId(region,index));
    for(const pole of room.poles) {
      const {p,tick}=fixture(pole.x,pole.bottom,room.platforms,room.poles,room.water,pace);
      const limit=120*(1+Math.ceil((pole.bottom-pole.top)/158))/pace;
      for(let j=0;j<limit;j++) {
        tick({up:true,touch:true,poleIntent:true});
        if(p.perched) break;
      }
      assert(p.y<=pole.top+32,room.name+' has a blocked pole at '+pole.x);
      const roof=room.platforms.some(q=>q.solid && pole.x+7>q.x && pole.x-7<q.x+q.w &&
        q.y<pole.top && q.y+q.h>pole.top-32);
      if(!roof) assert(p.perched && p.onPole===pole && p.x===pole.x && p.y===pole.top,
        room.name+' has an unreachable pole tip at '+pole.x);
    }
  }
});

test('Every shelter hatch allows an automatic touch crawl and a manual keyboard crawl',()=>{
  for(let region=0;region<regions.length;region++) for(const index of world.denIndices(region)) {
    const room=makeDen(region,index);
    assert.equal(room.index,index);
    const {p,tick}=fixture(room.airlock.x,room.airlock.y,room.platforms);
    const inward={left:room.flip,right:!room.flip};
    const outward={left:!room.flip,right:room.flip};
    tick(inward,180);
    assert(Math.abs(p.x-room.nest.x)>130 && !p.tunnel);
    tick({...inward,down:true},40);
    assert(p.tunnel);
    for(let i=0;i<250 && Math.abs(p.x-room.nest.x)>6;i++) tick(inward);
    assert(Math.abs(p.x-room.nest.x)<7 && !p.crouching);
    for(let i=0;i<440 && Math.abs(p.x-room.airlock.x)>6;i++) tick({...outward,down:true});
    assert(Math.abs(p.x-room.airlock.x)<7 && !p.tunnel);
    const f=fixture(room.airlock.x,room.airlock.y,room.platforms,[],600,.8);
    for(const [keys,target] of [[inward,room.nest],[outward,room.airlock]]){
      let crawled=false;
      for(let i=0;i<650 && Math.abs(f.p.x-target.x)>6;i++){
        f.tick({...keys,touch:true});
        crawled ||= f.p.tunnel && f.p.crouching;
      }
      assert(crawled && !f.p.crouching && Math.abs(f.p.x-target.x)<7);
    }
  }
});
