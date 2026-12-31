// Static layers, generated once per room. Integer spans keep the small mechanical
// details crisp when the camera translates the two textures at different rates.
const W=960, H=540, TAU=Math.PI*2;
const {sin,cos,round,sqrt,abs,min,max,floor}=Math;
const rgb=(r,g,b)=>0xff000000|b<<16|g<<8|r;
const parse=s=>{
  if(s.length===4) s='#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3];
  const c=parseInt(s.slice(1),16);
  return rgb(c>>>16,c>>8&255,c&255);
};
const mix=(a,b,t)=>rgb(
  (a&255)*(1-t)+(b&255)*t,
  (a>>8&255)*(1-t)+(b>>8&255)*t,
  (a>>16&255)*(1-t)+(b>>16&255)*t);
const faint=(c,a)=>(c&0xffffff)|(a*255)<<24;
const black=rgb(7,6,16), white=rgb(254,252,225);
// The hue of the haze shifts between the open sky and sheltered chambers.
// Foreground solids stay dark enough to read against the fog in every district.
const haze=[
  ['b3b2c2','aac3bf','7895a9','f4c5a6'], ['a9a4af','d5cdca','849abc','db9975'],
  ['cca681','d4cdc2','e1beac','c4816f'], ['fac799','f6aa83','cabae0','8467a6'],
  ['6491a4','546f8c','488088','bbccaa'], ['b8aa66','a09977','cacfaa','7d9b69'],
  ['e4f6eb','8fbec7','94adc2','ffc78e'], ['786c85','a897bb','72709a','55576d'],
  ['d3cbcb','9f94a4','eca789','ffd3af'], ['f7b685','b47486','b66762','ffc598'],
  ['caa785','eb9871','7a634a','f7bf7d'], ['94816c','c28f6c','6d706d','ffce76'],
  ['bce996','6db8ab','e1d086','92ddad'], ['8ef5fb','9fcbd7','5c83c6','66c8d6'],
  ['ffb570','eb9573','ce9e92','ffc278'], ['eca65d','dd725b','ff9654','aa6858'],
  ['a0cbf3','78bdd3','a396ef','8af3da'], ['af98cc','ca81bd','b676a7','93acc4'],
  ['68a1c6','5aecc6','648dd8','6495b6'], ['dcc395','a7a598','d9c8b7','c5aa8b']
].map(row=>row.map(c=>parse('#'+c)));
// Landmarks in route order, from the first branching room to the two
// concealed rooms. Each region has its own horizon, colour and weather.
const landmarks=[
  'mast span drain fins sluice arcade coils cistern pump stack beacon roots',
  'rotor belt pump kiln lift drums stack cistern works crane ballast core',
  'cistern stack ballast fans span kiln rig drain works belt core mast',
  'span mast ballast fins dish float stack lift lens rig beacon coils',
  'lift fans drain sluice pump works ducts drums arcade rig cistern core',
  'works drums bunker sluice crane coils ballast lift cistern belt freight roots',
  'mast span beacon arcade fins cave crane rig belt stack ballast lens',
  'fins arcade bunker sluice bell span beacon ballast cave rig core lens',
  'stack crane coils rig fins ballast belt bunker lift float core span',
  'ducts works pump bunker core rig fins ballast stack coils lens cistern',
  'stack belt bunker rotor cave span arcade freight fins rig drums roots',
  'cave works bunker freight belt sluice lift ballast ducts span core roots',
  'arcade rig sluice roots cistern pump lift roots fins ducts span mast crane rig drain roots',
  'mast lens beacon fins sluice pump cistern drain ballast ducts cave lift rig cave fins roots',
  'freight rig span belt lift works belt rig freight span ballast freight crane stack rig bunker',
  'kiln drums stack works belt crane rotor coils ducts kiln mill stack lift bunker core lens',
  'mast rig dish fins beacon ballast lens cave lift span crane mast dish rig float beacon',
  'roots arcade fins bell sluice cave roots pump cistern drain bell lift cave roots bunker fins',
  'ducts works ballast lens core rotor dish mast sluice drain bunker ducts lens coils lift core',
  'cave bell bunker arcade roots lift cave cistern ballast cave fins ducts bell lift roots core'
].map(row=>row.split(' '));
function colors(room){
  const id=room.id, r=room.region,k=room.index;
  const tint=r>=12?haze[r][k>>2]:k<4?haze[r][k]:mix(haze[r][(k+(k>>2)+r)%4],haze[r][(k*3+r)%4],.37);
  if(id===0)return ['#c4c8d2','#999fae','#7a8490','#596372','#413e4f','#110e1d','#423846','#80ef9b'].map(parse);
  if(id===5)return ['#fff2de','#bdb7c1','#88828b','#5f5661','#3b3342','#100d18','#4c4450','#f1d9ba'].map(parse);
  if(id===9)return ['#cbc6ae','#b8a795','#8c8882','#52555b','#38343d','#120e21','#413946','#e58e79'].map(parse);
  if(id===12)return ['#ffdb9b','#ee9771','#cb7a53','#914153','#602540','#230d24','#5b2540','#ffc77f'].map(parse);
  if(id===32)return ['#ffd8ad','#f3ae75','#aa8779','#665455','#404056','#0e0c1a','#413746','#fedd92'].map(parse);
  const shade=k<4?[.23,.46,.32,.21,.08,0,.085,0]:[.41,.73,.47,.26,.09,0,.085,0];
  const p=room.palette.map((c,i)=>mix(parse(c),tint,shade[i]));
  if(room.hidden){
    p[0]=mix(p[0],p[7],.28);
    p[1]=mix(p[1],p[4],.44);
    p[2]=mix(p[2],p[3],.24);
  }
  return p;
}
function layer(ctx,room,salt,W=960,H=540){
  let seed=(Math.imul(room.id+1,0x9e3779b1) ^ Math.imul(room.region+1,607)^salt)>>>0;
  const random=()=>{
    seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5;
    return (seed>>>0)/4294967296;
  };
  const I=(a,b)=>floor(a+random()*(1+b-a));
  const oneIn=n=>random()*n<1;
  const data=ctx.createImageData(W,H), pixels=new Uint32Array(data.data.buffer);
  function dot(x,y,c){
    x=round(x);y=round(y);
    if(x>=0&&y>=0&&x<W&&y<H)pixels[x+y*W]=c;
  }
  function rect(x,y,w,h,c){
    const a=max(0,round(x)),b=min(W,round(x+w)),end=min(H,round(y+h));
    if(a>=b)return;
    const aw=b-a;
    for(let row=max(round(y),0);row<end;row++){
      const i=row*W+a;
      if(aw<11){for(let j=i;j<i+aw;j++)pixels[j]=c;}
      else pixels.fill(c,i,i+aw);
    }
  }
  function line(x0,y0,x1,y1,c,w=1){
    x0=round(x0);x1=round(x1);y0=round(y0);y1=round(y1);
    const dx=abs(x1-x0),dy=-abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;
    let err=dx+dy;
    for(;;){
      if(w===1){if(x0>=0&&y0>=0&&x0<W&&y0<H)pixels[x0+y0*W]=c;}
      else rect(x0,y0,w,w,c);
      if(x0===x1&&y0===y1)break;
      const next=err*2;
      if(next>=dy){err+=dy;x0+=sx;}
      if(next<=dx){err+=dx;y0+=sy;}
    }
  }
  function oval(x,y,rx,ry,c){
    for(let j=-floor(ry);j<=ry;j++){
      const r=round(rx*sqrt(1-j*j/(ry*ry)));
      rect(x-r,y+j,r*2+1,1,c);
    }
  }
  function ring(x,y,r,c,w=1){
    for(let i=0;i<=r*.71;i++){
      const k=round(sqrt(r*r-i*i));
      for(let j=-1;j<=1;j+=2)for(let d=-1;d<=1;d+=2){
        rect(x+i*j,y+k*d,w,w,c);rect(x+k*d,y+i*j,w,w,c);
      }
    }
  }
  // Suspended cable, with optional corroded sleeve and fragments of hanging growth.
  function sag(ax,ay,bx,by,drop,c,thick=1,growth=0){
    const n=max(4,round(max(abs(bx-ax),abs(by-ay)+drop)*.4));
    let x=ax,y=ay;
    for(let i=1;i<=n;i++){
      const t=i/n,u=ax+(bx-ax)*t,v=ay+(by-ay)*t+4*drop*t*(1-t);
      line(x,y,u,v,c,thick);
      if(growth&&oneIn(3)){
        rect(u,v,I(1,4),I(1,growth),c);
        if(oneIn(9))rect(u+1,v,1,I(5,growth*3),c);
      }
      x=u;y=v;
    }
  }
  function rail(x,y,w,c,h=10,broken=false){
    let start=x;
    for(let i=x;i<x+w;i+=14){
      if(i+14<x+w && broken && oneIn(10)){
        line(start,y-h,i,y-h,c);line(i,y-h,i+8,y-h+4,c);
        start=i+14;continue;
      }
      rect(i,y-h,1,h,c);
    }
    line(start,y-h,x+w,y-h,c);rect(x+w,y-h,1,h,c);
  }
  function splinters(x,y,w,n,col,scale=1){
    for(let j=0;j<n;j++){
      const u=x+I(0,w),h=I(1,10)*scale;
      rect(u,y-h,I(1,4),h+1,col);
      if(oneIn(6))line(u,y,u+I(-7,7),y-h*2,col);
    }
  }
  function finish(){ctx.putImageData(data,0,0);}
  return {I,oneIn,random,pixels,rect,dot,line,oval,ring,sag,rail,splinters,finish};
}

export function drawBackdrop(ctx,room){
  const {I,oneIn,random,pixels,rect,dot,line,oval,ring,sag,rail,splinters,finish}=layer(ctx,room,33);
  const [light,sky,far,mid,near,deep,hi,accent]=colors(room);
  const r=room.region, section=room.index,id=room.id;
  const feature=landmarks[r][r>=12?section:section-4];
  const boxed=room.hidden || ['bunker','cistern','kiln','cave','roots','core','pump','ducts','freight','drain','drums'].includes(feature);
  const indoor=boxed||[2,5,6,21,42].includes(id)||r===4||[7,9,11,15,18,19].includes(r);
  const green=[0,5,6,10,12,17].includes(r);
  const source=I(320,680), bright=mix(light,white,indoor?.08:.21);
  const far2=mix(far,light,.37),mid2=mix(mid,far,.45),near2=mix(near,mid,.36);
  const lamp=mix(accent,white,.50);
  const lower=mix(mid,light,.46);
  for(let y=0;y<H;y++){
    const v=y/H;
    const c=v<=.52?mix(sky,light,sqrt(v/.52)):mix(light,lower,Math.pow((v-.52)/.48,1.4));
    pixels.fill(c,y*W,y*W+W);
  }
  function cloud(cx,cy,width,col){
    const cnt=I(10,17);
    for(let i=0;i<cnt;i++){
      const dx=I(-width,width);
      oval(cx+dx,cy+I(-5,5),I(16,63),I(3,15)*(1-abs(dx/width)*.75),col);
      rect(cx+dx,cy+I(0,17),I(20,95),I(1,2),col);
    }
  }
  // Trusses, maintenance gantries and distant pipes.
  function bridge(x,y,w,h,col,handrail=true){
    rect(x,y,w,3,col);rect(x,y+h,w,2,col);
    for(let i=0;i<w-h;i+=h){
      line(x+i,y+2,x+i+h,y+h,col,2);
      if(oneIn(2))line(x+i,y+h,x+i+h,y+2,col);
      rect(x+i,y,2,h,col);
      if(oneIn(4))rect(x+i,y+h,I(1,3),I(3,16),col);
    }
    if(handrail)rail(x,y,w,col,9,true);
    if(w>100)sag(x,y+h,x+w,y+h,I(12,49),col,1,oneIn(3)?4:0);
  }
  function duct(x,y,w,h,c,vert=true){
    const shade=mix(c,near,.3),edge=mix(c,light,.16);
    rect(x,y,w,h,shade);
    if(vert){
      rect(x+1,y,w*.63,h,c);rect(x+w*.16,y,w*.08,h,edge);
      for(let q=y+I(0,30);q<y+h;q+=44){
        rect(x-2,q,w+4,4,shade);rect(x-2,q,w+4,1,edge);
      }
    }else{
      rect(x,y,w,h*.68,c);rect(x,y+1,w,1,edge);
      for(let q=x+I(0,30);q<x+w;q+=44){
        rect(q,y-2,4,h+4,shade);rect(q,y-2,1,h+4,edge);
      }
    }
  }
  function mast(x,y,h,c,level=0){
    const w=level?I(4,8):I(1,4);
    line(x-w,y,x,y-h,c,2);line(x+w,y,x,y-h,c,2);
    if(level)for(let i=0;i<h*.83;i+=10){
      const dx=w*(1-i/h);
      line(x-dx,y-i,x+dx,y-i-5,c);line(x+dx,y-i-5,x-dx,y-i-10,c);
    }
    for(let i=0;i<3;i++){
      const l=I(w+1,w+(level?13:6));
      rect(x-l,y-h+I(4,26),l*2,2,c);
    }
    rect(x,y-h-15,1,16,c);
    if(level)rect(x-1,y-h-16,3,2,lamp);
  }
  function tower(x,y,w,c,kind=0,base=H+8){
    const h=base-y,shade=mix(c,near,.27),wash=mix(c,light,.20);
    if(h<0)return;
    const railW=I(6,15),inward=x<source?1:-1;
    if(kind===2){
      // Narrow supported reservoirs.
      for(let f=0;f<4;f++)rect(x+f*w*.31,y,w*.065,h,c);
      for(let j=y+13;j<base-30;j+=53){
        line(x,j,x+w,j+42,c,2);line(x+w,j,x,j+42,c,2);rect(x,j,w,3,c);
      }
      rect(x-4,y,w+8,min(89,h),c);
      rect(x-4,y+83,w+8,5,shade);
    }else{
      rect(x,y,w,h,c);
      if(kind===1){
        // Rounded silos, segmented tops and bands.
        oval(x+w/2,y,w/2,min(w/8,8),c);
        rect(x+.06*w,y,.87*w,h,c);
        rect(x,y,w*.16,h,shade);rect(x+w*.86,y,w*.14,h,shade);
        rect(x+w*(inward>0?.73:.23),y,w*.055,h,wash);
        for(let j=y+15;j<base;j+=I(30,48)){
          rect(x-2,j,w+4,3,shade);rect(x+2,j,w-4,1,wash);
          if(oneIn(5)){rect(x-6,j,w+12,4,shade);rail(x-5,j,w+10,c,8);}
        }
      }else{
        const side=w*I(2,5)*.1;
        rect(inward>0?x:x+w-side,y,side,h,shade);
        rect(inward>0?x+w-3:x+1,y,2,h,wash);
        for(let j=y+19;j<base;j+=30){
          rect(x,j,w,2,shade);
          if(oneIn(4)){rect(x-4,j,w+8,3,shade);continue;}
          for(let k=x+5;k<x+w-9;k+=11){
            if(oneIn(4))continue;
            rect(k,j-13,7,8,oneIn(4)?wash:shade);
            if(oneIn(32))rect(k,j-12,4,3,mix(lamp,c,.58));
          }
        }
        for(let j=0;j<w/38;j++)rect(x+I(0,w-5),y,I(1,4),h,shade);
      }
      if(w>40&&oneIn(2))duct(x+I(3,w-14),y+15,I(6,11),h-15,c);
    }
    rect(x-2,y,w+4,4,shade);
    if(oneIn(2))rail(x-2,y,w+4,c,railW,true);
    if(green||oneIn(4))splinters(x,y,w,w*.62,c);
    if(oneIn(2))mast(x+w*.27,y,I(32,84),c);
    if(w>50 && oneIn(3)){
      rect(x+w*.55,y-20,w*.33,21,c);
      rect(x+w*.58,y-22,w*.21,4,shade);
    }
    if(green&&w>40){
      const foliage=mix(c,accent,.09);
      for(let xx=x;xx<x+w;xx+=4){
        const d=round(1+3*sin(xx*.06)+5*sin(xx*.12));
        if(d<0)continue;
        rect(xx-3,y-d,8,d+3,shade);
        if(oneIn(2))rect(xx-1,y-d-2,I(2,6),I(1,4),foliage);
        if(oneIn(4)){
          const len=I(8,43);
          for(let i=0;i<len;i+=2){
            const u=xx+sin(i*.22)*2;
            rect(u,y+i,I(1,4),3,shade);
            if(oneIn(4))rect(u-2,y+i,6,2,foliage);
          }
        }
      }
    }
    // Vertical paint loss, brick scars and dangling conduits.
    for(let k=0;k<w*min(520,h)*.004;k++){
      const u=x+I(0,w-2),v=I(y,base-4);
      rect(u,v,I(1,3),I(2,10),oneIn(3)?wash:shade);
    }
    if(oneIn(2)){
      const j=y+I(0,55);
      rect(x-3,j,3,I(30,170),shade);
      sag(x-3,j,x-30,j+42,31,c,2);
    }
  }
  function shaft(x,y,size,col,fan=true){
    const cut=mix(col,near,.61),rim=mix(col,far,.35);
    oval(x,y,size+7,size+7,col);oval(x,y,size,size,cut);
    ring(x,y,size+4,rim,2);ring(x,y,size-2,rim);
    for(let n=0;n<12;n++){
      const a=n*TAU/12;
      rect(x+cos(a)*(size+3),y+sin(a)*(size+3),3,3,cut);
    }
    if(fan){
      const a0=random();
      for(let n=0;n<7;n++){
        const a=n*TAU/7+a0;
        for(let k=3;k<size-4;k++){
          const b=a+k*.004;
          line(x+k*cos(b),y+k*sin(b),x+k*cos(b+.31),y+k*sin(b+.31),rim,2);
        }
      }
      oval(x,y,size*.2,size*.2,col);ring(x,y,size*.09,cut,2);
    }
    for(let v=-size+6;v<size;v+=fan?21:9){
      const dx=sqrt(size*size-v*v);
      rect(x-dx,y+v,dx*2,fan?2:4,col);
    }
  }
  function scraps(y0,amp,c,reverse=false){
    let d=I(0,amp);
    const side=reverse?-1:1;
    for(let x=-8;x<W;x+=4){
      d=max(1,min(amp,d+I(-9,9)));
      const y=y0-side*d;
      if(reverse)rect(x,0,6,y,c);else rect(x,y,6,H-y,c);
      if(oneIn(3)){
        rect(x,y-4,I(2,16),9,c);
        line(x,y,x+I(-10,16),y-side*I(0,25),c,2);
      }
      if(oneIn(13)){
        const k=I(8,35);
        ring(x,y,k,c,3);line(x-k,y,x+k,y+I(-14,14),c,3);
      }
    }
  }

  // Long pressure pipes use the same side light on straight runs, mitres
  // and elbow joints. Solid rivets on the larger flanges catch broken light.
  function conduit(pts,w,c){
    const dark=mix(c,near,.58),etched=mix(c,far2,.26);
    const tube=(width,offset,col)=>{
      for(let i=0;i<pts.length;i++){
        const [x,y]=pts[i];
        oval(x+offset,y+offset,width,width,col);
        if(!i)continue;
        const [x0,y0]=pts[i-1];
        if(x===x0)rect(x-width+offset,min(y,y0)+offset,width*2+1,abs(y-y0),col);
        else rect(min(x,x0)+offset,y-width+offset,abs(x-x0),width*2+1,col);
      }
    };
    tube(w,0,dark);tube(w-2,0,c);tube(round(w*.77),-2,etched);tube(round(w*.67),0,c);
    for(let k=1;k<pts.length;k++){
      const [x0,y0]=pts[k-1],[x,y]=pts[k],vertical=x===x0;
      const length=abs(x-x0)+abs(y-y0);
      for(let t=w+7;t<length-w-6;t+=89){
        const u=round(x0+(x-x0)*t/length),v=round(y0+(y-y0)*t/length);
        for(let off of [0,6]){
          if(vertical){
            rect(u-w-3,v+off,w*2+6,4,dark);rect(u-w-2,v+off,w*2,1,etched);
          }else{
            rect(u+off,v-w-3,4,w*2+6,dark);rect(u+off,v-w-2,1,w*2,etched);
          }
        }
      }
    }
  }
  function mesh(x,y,w,h,c){
    const twill=mix(c,far,.65);
    for(let i=-h;i<w;i+=11){
      const a=max(0,-i),b=min(h,w-i);
      line(x+i+a,y+a,x+i+b,y+b,twill);line(x+i+a,y+h-a,x+i+b,y+h-b,twill);
    }
    rect(x,y,w,2,c);rect(x,y+h,w,2,c);
    for(let i=x;i<=x+w;i+=81)rect(i,y-5,3,h+9,c);
  }
  function linkChain(x1,y1,x2,y2,depth,c){
    const segments=round((abs(x2-x1)+depth*.38)/9);
    for(let s=0;s<=segments;s++){
      const t=s/segments, x=x1+(x2-x1)*t, y=y1+(y2-y1)*t+depth*4*t*(1-t);
      const a=Math.atan2(y2-y1+depth*4*(1-2*t),x2-x1);
      const u=cos(a),v=sin(a);
      if(s%2===0){
        line(x-u*6,y-v*6,x+u*6,y+v*6,c,3);
      }else{
        for(let k=0;k<28;k++){
          const d=k*TAU/28,dx=cos(d)*6,dy=sin(d)*2.6;
          rect(x+u*dx-v*dy,y+v*dx+u*dy,2,2,c);
        }
      }
      if(oneIn(3))rect(x,y+2,1,I(3,11),c);
    }
  }
  function reed(x,y,h,c,light){
    const phase=random()*5,dx=I(-12,12);
    let u=x;
    for(let j=1;j<h;j++){
      const offset=round((sin(j*.07+phase)*3+sin(j*.21+phase)*2)*(j/h)+dx*j/h);
      const width=2-j/h;
      line(u,y-j+1,x+offset,y-j,c,round(width));
      if(oneIn(4))dot(x+offset+1,y-j,light);
      if(oneIn(8))line(x+offset,y-j,x+offset+I(-4,4),y-j-I(2,9),c);
      u=x+offset;
    }
    oval(u,y-h,1,4,light);
  }
  const lights=[];
  function illumination(x,y,w,h,c,amount=.5){
    lights.push({x,y,w,h,c,amount});
  }
  // Large iron gussets at corners and junctions in the machine exterior.
  function girder(x,y,w,h,c){
    const vertical=w<h, edge=mix(c,near,.56),shine=mix(c,light,.24);
    rect(x,y,w,h,edge);rect(x+3,y+3,w-6,h-6,c);
    rect(x+4,y+4,w-8,2,shine);rect(x+4,y+4,2,h-8,shine);
    const size=vertical?w:h;
    for(let n=0;n+size<=(vertical?h:w);n+=size){
      const u=x+(vertical?0:n),v=y+(vertical?n:0),k=size-3;
      line(u+4,v+4,u+k,v+k,edge,2);line(u+4,v+k,u+k,v+4,edge,2);
      for(const ix of [4,k-3])for(const iy of [4,k-3])rect(u+ix,v+iy,2,2,shine);
    }
  }

  // Flat undersides of immense concrete caissons. Brackets, catwalks,
  // exposed support rails and dangling umbilicals establish scale.
  function slab(x,y,w,h,c,ruined=true){
    const low=mix(c,near,.29),lit=mix(c,light,.15),edge=y+h;
    rect(x,y,w,h,c);
    for(let u=x;u<x+w-8;){
      const b=min(x+w-u,I(29,76)),d=I(0,min(h-3,22));
      rect(u,y,b-2,h,oneIn(3)?c:low);rect(u+3,y+1,b-9,h-d-4,c);
      if(oneIn(3))rect(u+4,y+3,2,h-12,lit);
      for(let j=max(0,y+5);j<edge-d-8;j+=17){
        rect(u+6,j,b-13,2,low);
        if(oneIn(3))for(let k=12;k<b-7;k+=6)rect(u+k,j-5,3,2,oneIn(5)?lit:low);
      }
      for(let j=0;j<b*.25;j++)rect(I(u,u+b),edge-I(3,h),I(1,3),I(3,28),oneIn(4)?lit:low);
      rect(u,edge-5,b,6,low);
      if(ruined){
        const length=I(1,37);
        rect(u+2,edge,I(4,10),length,low);
        for(let k=0;k<b/2;k++)rect(I(u,u+b),edge-4,I(1,5),I(4,14),low);
        if(oneIn(2))sag(u,edge+1,u+b,edge+I(0,8),I(21,71),low,I(1,3),3);
        if(oneIn(3))rect(u+5,edge+4,1,I(67,209),low);
      }
      u+=b;
    }
    for(let j=max(y+7,6);j<edge-15;j+=44){
      rect(x-4,j,w+8,4,low);rect(x,j,w,1,lit);
      if(oneIn(3))rail(x-3,j,w+7,c,5,true);
    }
  }
  function pilot(x,y,c=lamp,size=41){
    rect(x-2,y-1,5,3,c);rect(x-1,y,3,1,white);
    illumination(x,y,size,round(size*.82),c,.59);
  }
  // Groups of razor-thin aerials are deliberately kept behind the
  // climbable poles. No bright caps are painted on scenery.
  function aerial(x,y,h,w,c){
    girder(x-w/2,y,w,h,c);
    mast(x,y,I(39,88),c,1);
    for(let t=y+19;t<y+h;t+=102){
      rect(x-w,t,2*w,5,c);rail(x-w,t,2*w,c,8,true);
      rect(x-w*.83,t+3,4,23,c);
      if(oneIn(2))sag(x-w,t+2,x+w,t+5,32,c,2,2);
    }
  }
  function wheel(x,y,r,c,spokes){
    const face=mix(c,far,.34);
    for(const d of [r-19,r-5,r])ring(x,y,d,c,3);
    for(let i=0;i<spokes;i++){
      const a=i*TAU/spokes,dx=cos(a),dy=sin(a);
      line(x,y,x+dx*r,y+dy*r,c,4);
      line(x+dx*r,y+dy*r,x+cos(a+1.1)*(r-18),y+sin(a+1.1)*(r-18),c,2);
      rect(x+dx*(r-10),y+dy*(r-10),5,4,face);
    }
    oval(x,y,12,12,c);ring(x,y,17,c,2);
  }
  // Compose the larger machines around the nearest open patch of sky.
  function focus(cx,cy){
    let score=Infinity,best=[cx,cy];
    for(let x=171;x<=789;x+=26)for(let y=104;y<=366;y+=26){
      let penalty=.037*((x-cx)**2+(y-cy)**2);
      for(const b of room.platforms){
        if(!b.solid)continue;
        const w=min(x+101,b.x+b.w)-max(x-101,b.x);
        const h=min(y+84,b.y+b.h)-max(y-84,b.y);
        if(w>0&&h>0)penalty+=w*h;
      }
      if(penalty<score){score=penalty;best=[x,y];}
    }
    return best;
  }
  function district(){
    const metal=mix(mid,near,.39),cx=I(332,634),cy=I(169,262);
    const [x,y]=['core','lens','rotor','pump','cistern','drain','dish','bell','kiln'].includes(feature)
      ?focus(cx,cy):[cx,cy];
    // Receding scenery ties the side branches to their district.
    if([0,2,10,12].includes(r)){
      for(let u=14;u<W;u+=I(84,163)){
        const v=I(177,367),w=I(45,105);
        tower(u,v,w,far,1);rect(u+w*.36,v-21,w*.28,28,far);
        if(r===10)oval(u+w/2,v,w/2,25,far);
      }
    }else if([1,4,14,15].includes(r)){
      for(let u=53;u<W;u+=I(103,230)){
        duct(u,-10,I(37,84),568,far);duct(u-21,-9,13,565,mid2);
        mesh(u+75,63,199,179,far);
      }
      bridge(-40,I(110,415),1050,21,far);
    }else if([3,6,8,13,16].includes(r)){
      for(let j=0;j<12;j++)cloud(I(0,W),I(315,485),I(88,183),j%2?far2:light);
      if(r!==8)for(let u=45;u<W;u+=I(96,173)){
        const top=I(268,385);
        tower(u,top,31,far,2,r===3?top+63:H);mast(u+15,top,I(51,169),far);
      }
      else {
        const u=oneIn(2)?12:710;
        for(let j=0;j<3;j++)girder(u+j*80,-72,57,674,mid2);
        for(let j=0;j<3;j++)sag(u+104,-60,W-u-104,-39,I(118,371),far,4,5);
      }
    }else if(r===5){
      scraps(413,145,far);scraps(471,129,mid2);
      for(let u=33;u<W;u+=I(46,169))wheel(u,I(273,357),I(24,72),mid2,I(4,8));
    }else if(r===7||r===17){
      for(let u=-12;u<W;u+=112){
        rect(u,0,43,H,mid2);rect(u+5,0,2,H,far);
        for(let j=47;j<H;j+=119){
          rect(u-4,j,51,17,mid);rect(u-8,j+5,59,4,mid2);
          for(let f=0;f<4;f++)rect(u+11+f*7,j+33,3,77,mid);
        }
        linkChain(u,36,u+112,21,47,mid2);
      }
    }else if(r===9||r===18){
      for(let u=-40;u<W;u+=107)for(let v=-60;v<H;v+=92){
        rect(u,v,105,89,mid2);rect(u+4,v+4,97,81,far2);
        for(let j=0;j<6;j++){
          const a=u+I(14,71),b=v+I(18,71);
          line(a,b,u+6,b,mid2);line(a,b,a+9,b-9,mid);rect(a+8,b-10,3,4,j===1?lamp:mid);
        }
      }
    }else if(r===11||r===19){
      scraps(87,77,far,true);scraps(506,92,mid2);
      if(section%2===0)for(let u=20;u<W;u+=132)shaft(u,336,60,far,false);
      else for(let u=-7;u<W;u+=154){
        duct(u+31,87,33,H,far);girder(u+71,73,27,H,far);
        rect(u-17,176,177,8,far);sag(u+84,114,u+241,132,85,mid2,2,6);
      }
      for(let j=0;j<3;j++)duct(0,37+j*24,W,20,mid2,false);
    }
    // A nearby landmark gives each junction a recognisable profile.
    switch(feature){
      case 'span':case 'rig':case 'belt':{
        const a=I(143,317),b=I(652,858),tilt=feature==='belt'?I(139,268):0;
        for(const u of [a,b]){
          aerial(u,y+(u===a?tilt:0)-56,485,I(35,73),metal);
          if(feature==='rig')bridge(u-142,68,284,16,mid);
        }
        if(tilt){
          for(let u=-27;u<W;u+=47){
            const v=y+tilt*(1-(u-a)/(b-a));
            wheel(u,v,27,mid,6);
            rect(u-1,v,3,H,mid);
          }
          for(const d of [-33,29])line(-11,y+tilt*(1+(a+11)/(b-a))+d,W,y+tilt*(1-(W-a)/(b-a))+d,metal,8);
        }else{
          bridge(-52,y,1049,I(27,55),metal);
          for(let j=0;j<3;j++)linkChain(a,y-54+j*8,b,y-99+j*9,I(71,152),mid);
          if(feature==='rig'){
            line(a,y+21,b,525,mid,7);line(a,510,b,y+32,mid,7);
            bridge(0,383,W,16,mid);mesh(a,316,b-a,67,mid);
          }else for(let u=a;u<b;u+=26)line(u,y,u,y-115+sin((u-a)*Math.PI/(b-a))*74,mid);
        }
        break;
      }
      case 'arcade':case 'sluice':{
        const stride=feature==='arcade'?224:361, rise=I(80,152);
        for(let u=-88;u<W;u+=stride){
          slab(u,y-rise-59,stride,61,mid,false);
          rect(u,y-rise,46,H,mid);
          for(let t=0;t<=stride-46;t++){
            const h=round(rise*(1-sqrt(1-(t*2/(stride-46)-1)**2)));
            rect(u+t+46,y-rise,1,h+22,mid);
            rect(u+t+46,y-rise+h+14,1,7,metal);
          }
          for(let i=0;i<4;i++)rect(u+7+i*9,y-21,5,H,metal);
          rect(u-10,y,66,13,metal);rect(u-7,y+4,60,2,mid2);
          if(feature==='sluice'){
            // Water spilling below a partially closed radial gate.
            const gate=y+I(-14,65);
            for(let v=gate-32;v<H;v++){
              const f=(v-gate)/H;
              const c=mix(far2,mid2,max(0,f));
              const w=round(abs(f)*39);
              rect(u+79-w,v,stride-121+w*2,1,c);
              for(let j=0;j<2;j++)dot(u+I(78,stride-40),v,far);
            }
            for(let j=0;j<43;j++){
              const a=I(u+73,u+stride-37),k=I(gate-8,445);
              rect(a,k,I(1,4),I(17,122),oneIn(5)?light:far);
            }
            slab(u+46,y-rise+34,stride-46,gate-(y-rise+34),mid2,false);
            girder(u+47,gate-16,stride-47,23,metal);
            for(let j=0;j<4;j++)duct(u+69+j*70,y-rise+23,14,gate-y+rise-16,mid);
            illumination(u+193,gate+112,126,173,far2,.31);
          }
          else sag(u+43,y+5,u+stride,y+5,58,mid,2,5);
        }
        break;
      }
      case 'coils':case 'lift':case 'crane':{
        const a=I(108,291),b=I(687,843);
        for(const u of [a,b]){
          aerial(u,62,H,52,mid);
          const v=feature==='coils'?161:49;
          wheel(u,v,I(48,78),metal,12);
          if(feature==='coils'&&u===a){
            for(let j=0;j<9;j++)sag(a,138+j*5,b,147+j*4,34+j*27,oneIn(2)?mid:metal,I(1,4),3);
          }
        }
        if(feature==='coils')break;
        bridge(a-123,59,b-a+282,29,metal);
        const v=feature==='lift'?y+54:y;
        for(let i=-1;i<=1;i+=2){
          const u=x+i*(feature==='lift'?86:32);
          rect(u,72,3,v-72,metal);
          line(u,78,i===1?b:a,39,metal,2);
        }
        if(feature==='lift'){
          slab(x-95,v-12,190,91,mid);
          mesh(x-86,v-47,172,35,metal);pilot(x+75,v+4);
        }else{
          line(x-32,v,x,v+33,metal,4);line(x+32,v,x,v+33,metal,4);
          wheel(x,v+49,24,metal,6);rect(x-9,v+67,18,19,metal);
          for(let i=0;i<46;i++){
            const a=i*.118;
            rect(x-3+cos(a)*31,v+113+sin(a)*31,8,7,metal);
          }
        }
        break;
      }
      case 'rotor':case 'fans':case 'drums':{
        const n=feature==='rotor'?1:feature==='fans'?3:4;
        for(let i=0;i<n;i++){
          const u=n===1?x:(i+.5)*W/n,v=y+(i%2)*115;
          if(feature==='drums'){
            tower(u-81,-50,162,mid2,1);
            for(let d=0;d<2;d++)shaft(u,v+d*157-79,72,mid,false);
          }else{
            for(let j=-1;j<=1;j+=2)line(u,v,u+131*j,H,mid,11);
            shaft(u,v,n===1?194:126,mid,true);
            ring(u,v,n===1?220:143,metal,6);
          }
        }
        if(feature==='rotor')illumination(x,y,360,352,light,.27);
        break;
      }
      case 'stack':case 'fins':case 'mast':case 'beacon':{
        const slim=feature==='fins',tall=feature==='mast'||feature==='beacon';
        const stride=slim?77:tall?257:166;
        for(let u=67;u<W;u+=stride){
          const v=slim?round(y+114*sin(u*.005)):I(58,201);
          if(tall){
            aerial(u,v,H,27,mid);
            for(let j=0;j<4;j++)sag(u,v+10*j,u+stride,v+56+j*9,59,mid2,j===1?3:1,2);
          }else{
            const w=slim?44:I(72,126);
            tower(u-w*.5,v,w,mid,slim?0:1);
            rect(u-w*.5-3,v,w+6,11,metal);
            duct(u+9,v-41,14,H,metal);
            if(slim)line(u-w/2,v,u+w/2,v-44,mid,4);
          }
        }
        if(feature==='beacon'){
          tower(x-53,117,106,metal,1);rail(x-69,116,138,metal);
          mast(x,103,119,metal,1);rect(x-77,107,154,14,metal);
          rect(x-29,52,58,55,metal);rect(x-38,46,76,9,metal);
          for(let u=x-24;u<x+24;u+=9)rect(u,62,6,27,lamp);
          pilot(x,77,lamp,141);
        }
        break;
      }
      case 'dish':case 'lens':case 'core':{
        const size=feature==='dish'?132:I(124,195);
        if(feature==='dish'){
          aerial(x,y+97,341,49,metal);
          for(let i=-size;i<=size;i++){
            const v=y+108-round(.005*i*i);
            rect(x+i,v,1,8,metal);
            if(i%17===0)line(x+i,v,x,y-33,mid,2);
          }
          rect(x-8,y-39,16,16,metal);pilot(x,y-32);
          break;
        }
        for(let j=0;j<24;j++){
          const a=j*TAU/24;
          line(x+cos(a)*size,y+sin(a)*size,x+cos(a)*593,y+sin(a)*593,mid2,j%3?2:9);
        }
        if(feature==='core')shaft(x,y,size-10,mid,false);
        wheel(x,y,size,metal,16);
        for(const d of [size+27,size-35,39,28])ring(x,y,d,metal,4);
        for(let j=0;j<12;j++){
          const a=j*TAU/12;
          const u=round(x+cos(a)*(size-29)),v=round(y+sin(a)*(size-29));
          if(feature==='lens')ring(u,v,25,mid,3);
          if(j%3===0)pilot(u,v,lamp,73);
        }
        oval(x,y,15,15,lamp);illumination(x,y,149,166,lamp,.56);
        break;
      }
      case 'freight':case 'bunker':case 'works':{
        const w=feature==='freight'?205:125,h=feature==='works'?112:89;
        for(let v=feature==='bunker'?21:y-119;v<H;v+=h+23){
          for(let u=-50;u<W;u+=w){
            if(feature==='works'&&oneIn(3))continue;
            slab(u,v,w-9,h,mid,false);
            for(let j=0;j<w-24;j+=27){
              rect(u+9+j,v+22,21,37,metal);
              rect(u+12+j,v+26,15,29,oneIn(5)?far:mid2);
            }
            if(feature==='freight'){
              for(const k of [21,w-35])wheel(u+k,v+h+6,24,metal,6);
            }else if(oneIn(4))pilot(u+10,v+14,lamp,31);
          }
          bridge(-28,v+h+13,1042,14,metal);
        }
        if(feature==='works'){
          for(let u=81;u<W;u+=197){
            girder(u,-61,39,622,metal);
            shaft(u+19,I(120,347),49,metal);
          }
        }
        break;
      }
      case 'ducts':case 'pump':case 'drain':case 'cistern':{
        const size=feature==='pump'?49:feature==='cistern'?23:I(27,38);
        if(feature==='cistern'||feature==='drain'){
          shaft(x,y+36,207,mid,false);
          if(feature==='drain'){
            for(let u=x-235;u<x+240;u+=31)rect(u,0,8,H,metal);
          }else{
            ring(x,y+36,225,metal,5);
            for(let j=0;j<6;j++)rect(x+I(-131,118),0,I(2,7),H,mid2);
            illumination(x,y+145,266,151,accent,.33);
          }
        }
        for(let u=feature==='ducts'?126:89;u<W;u+=feature==='ducts'?227:701){
          const v=I(96,374),bend=u<W/2?1:-1;
          conduit([[u,-63],[u,v],[u+108*bend,v],[u+108*bend,H+65]],size,mid);
          if(feature!=='drain')shaft(u,v,size+24,metal,feature==='pump');
        }
        if(feature==='pump'){
          conduit([[-41,77],[x,77],[x,361],[W,361]],48,mid);
          shaft(x,y,92,metal);pilot(x-32,y+89);
        }
        break;
      }
      case 'roots':case 'cave':{
        scraps(88,72,mid2,true);scraps(493,106,mid);
        for(let u=22;u<W;u+=I(49,124)){
          const length=I(73,398);
          for(let j=0;j<6;j++){
            const v=I(3,91),z=u+I(-52,42);
            sag(z,34,u+I(-22,21),v+length,27,j===0?mid2:mid,I(1,6),7);
          }
          if(feature==='roots')reed(u,493,I(104,322),metal,accent);
          else if(oneIn(2))pilot(u,length+72,lamp,66);
        }
        if(feature==='roots'){
          for(const sign of [-1,1]){
            const base=sign>0?131:842;
            for(let j=0;j<4;j++){
              const span=I(183,377),length=I(188,390);
              let a=base+I(-65,65);
              for(let v=0;v<length;v++){
                const t=v/length,diam=round(1+15*(1-t)**3);
                const b=base+sign*round(t*t*span+18*sin(v*.053+j)*t);
                line(a,462-v,b,461-v,metal,diam);
                if(oneIn(13))sag(b,462-v,b+I(-31,29),472-v+I(20,109),17,metal,2,4);
                a=b;
              }
              const top=462-length;
              oval(a,top,3,6,accent);illumination(a,top,33,58,accent,.43);
            }
          }
        }
        illumination(x,344,166,213,accent,.46);
        break;
      }
      case 'ballast':case 'bell':case 'float':case 'kiln':{
        const count=feature==='float'?4:feature==='ballast'?2:1;
        for(let j=0;j<count;j++){
          const u=count===1?x:round((j+.5)*W/count),v=feature==='bell'?y-92:feature==='kiln'?y-16:y+I(-84,32);
          if(feature!=='float'){
            for(const d of [-44,-13,12,44])rect(u+d,-10,5,v+27,metal);
            wheel(u,v-17,42,metal,8);
          }else mast(u,v,134,metal,1);
          if(feature==='bell'){
            for(let k=0;k<165;k++){
              const span=21+sqrt(k)*3+73*(k/164)**5;
              rect(u-span,v+k,2*span,1,metal);
              rect(u-span+13,v+k,7,1,mid);
            }
            rect(u-148,v+158,296,13,metal);oval(u,v+176,15,17,metal);
            illumination(u,v+223,227,123,lamp,.46);
          }else if(feature==='kiln'){
            for(const d of [-134,134])tower(u+d-42,-40,84,mid,1);
            slab(u-151,v-52,302,139,metal,false);
            for(let a=u-80;a<=u+80;a+=16)rect(a,v-5,7,43,lamp);
            illumination(u,v+26,279,208,rgb(255,132,63),.77);
          }else{
            slab(u-92,v,184,feature==='float'?67:157,mid);
            if(feature==='ballast')shaft(u,v+81,44,metal,false);
            if(j>0)linkChain(u-W/count+76,v,u-77,v+1,63,mid);
          }
        }
        break;
      }
    }
    if([0,2,5,10,12,17].includes(r)){
      const c=r===2?rgb(175,50,86):mix(mid,accent,.42);
      for(let u=67;u<W;u+=I(64,181)){
        const h=I(77,r===10?351:214);
        for(let k=0;k<4;k++)reed(u+I(-22,22),480,h*I(3,10)/10,c,accent);
      }
    }
  }

  if(!indoor){
    if([2,3,6,8,10,13,14,16].includes(r)){
      const cx=source+I(-74,74),cy=I(63,159),size=I(33,67);
      oval(cx,cy,size,size,mix(light,white,.49));
    }
    for(let i=0;i<12;i++){
      const y=I(30,275);
      cloud(I(0,W),y,I(72,170),mix(sky,bright,min(1,.18+sqrt(y/400))));
    }
  }
  // Distant machinery above cloud level. The lower edge dissolves
  // before the denser band of much closer towers is drawn.
  if(!indoor && (id===0 || r===8 || (id+r)%3===1)){
    const left=id===0||oneIn(2),width=I(464,794),x=left?-50:W-width+50;
    const y=id===0?83:I(69,202),pillar=left?x+width*.53:x+width*.18;
    const c=mix(far2,sky,.35),shadow=mix(c,far,.36);
    for(let j=0;j<4;j++){
      const u=pillar+I(-60,111),v=y+I(4,34);
      rect(u,v-47,I(28,64),H,shadow);
      for(let k=0;k<4;k++)rect(u+9*k,v-36,4,H,c);
      if(j%2===0)bridge(u-72,v+38,171,13,shadow,false);
    }
    for(let j=0;j<17;j++){
      const u=x+I(5,width-15);
      sag(u,y-26,u+I(-22,23),y+I(56,161),17,shadow,1);
    }
    slab(x,-88,width,y+52,shadow);
    slab(x+width*.11,y-51,width*.78,51,c);
    for(let j=0;j<4;j++)sag(pillar+34,y+61+j*6,left?W+23:-23,y-118,I(48,103),c);
    for(let j=y;j<H;j++){
      const a=.82*min(1,(j-y)/274);
      for(let u=max(0,round(pillar)-98);u<min(W,pillar+197);u++){
        const at=j*W+u;
        if(pixels[at]===(c>>>0)||pixels[at]===(shadow>>>0))pixels[at]=mix(pixels[at],light,a);
      }
    }
  }

  // Farthest skyline: alternating weathered high-rises separated by air.
  if(![0,2,5,6,9,12,32].includes(id)&&r!==7&&r!==9&&r!==11)
  for(let x=-65;x<W+20;){
    const w=I(31,117),low=(r===3||r===6||r===10);
    const y=I(low?240:42,low?422:324)-((x<184||x>805)&&!low?91:0);
    tower(x,y,w,mix(far2,light,random()*.3),oneIn(2)?1:0);
    if(oneIn(3))sag(x,y+21,x+192,y+I(-20,80),I(30,80),far2,2);
    x+=w+I(12,99);
  }
  if(!indoor&&r!==3&&r!==6&&![0,9,32].includes(id)){
    for(let x=-35;x<W;){
      const w=I(38,115);
      tower(x,I(230,411),w,far,oneIn(3)?2:0);
      x+=w+I(13,67);
    }
    bridge(0,I(290,385),W,14,far,false);
  }

  // District-specific infrastructure. Keep the middle of the frame less dense
  // than its edges so the bright clearing behind the main path remains visible.
  if(feature) district();
  else switch(r){
    case 0:{
      if(section===0){
        // The garden opens onto an unobstructed bank of weathered tanks.
        // Thin lookout columns echo the much closer climbable perches.
        for(let x=58;x<W-20;x+=I(55,111)){
          const w=I(34,84),y=I(265,438),c=oneIn(2)?far2:mix(far2,far,.34);
          tower(x,y,w,c,1);
        }
        for(const [x,y] of [[175,257],[357,286],[462,160],[691,198],[826,303]]){
          rect(x-2,y,5,H-y,far);rect(x-28,y-24,56,54,far);
          rect(x-22,y-17,42,38,mix(far,mid,.24));
          splinters(x-27,y-27,56,26,far,.68);
        }
        for(const [x,y] of [[-8,76],[89,130],[794,132],[896,72]]){
          tower(x,y,91,mid,1);
          for(let i=0;i<5;i++)reed(x+I(0,66),y,I(17,76),mid2,mid);
        }
        linkChain(65,87,414,-40,56,mid);
        linkChain(684,-22,926,34,83,mid2);
        for(let x=118;x<845;x+=I(34,72))tower(x,I(380,472),I(32,76),mid2,1);
        for(const [x,h] of [[177,111],[276,125],[358,272],[433,163],[474,362],[566,207],[687,141],[790,172]]){
          const tint=mix(mid,rgb(73,172,107),.72);
          reed(x,480,h,tint,rgb(136,220,147));
          reed(x+I(5,19),480,h*.7,mix(tint,far,.27),rgb(158,221,192));
        }
        break;
      }
      if(section===2){
        mesh(0,137,W,115,mid2);
        for(let x=72;x<W;x+=201)shaft(x,245,80,mid2,false);
        conduit([[-25,32],[493,32],[493,292],[214,292],[214,H]],42,mid);
        conduit([[W,102],[679,102],[679,316],[W,316]],37,mid);
        for(let i=0;i<3;i++)linkChain(-4,57+i*18,635,0,95+i*31,i?mid:near2);
        break;
      }
      if(section===3){
        for(let x=10;x<W;x+=168){
          const y=I(106,267);
          tower(x,y,74,mid2,2);mast(x+37,y,I(64,201),mid2,1);
          if(x>16)linkChain(x-146,y-67,x+27,y-10,45,mid2);
        }
        mast(464,489,456,mid,1);bridge(380,128,239,29,mid);
        mesh(0,307,W,81,mid);
        break;
      }
      const a=I(92,204),b=I(702,820),y=I(55,172),z=I(37,144);
      for(let k=0;k<3;k++){
        const dy=k*20;
        sag(a,y+dy,b,z+dy,I(44,113),k===0?mid:mid2,k===0?3:1,k===0?6:2);
      }
      tower(a-55,y,116,mid,1);
      tower(b-36,z,87,mid,0);
      const level=I(201,282);
      bridge(-15,level,a+210,20,mid);
      bridge(b-112,level-45,W-b+120,15,mid);
      linkChain(a+193,level,b-100,level-45,70,mid);
      mesh(0,97,W,69,mid2);
      for(let x=89;x<W;x+=239)shaft(x,399,83,mid2,false);
      for(let x of [a+132,b-72]){
        rect(x,level-42,9,H,mid);
        rect(x+17,level-42,3,H,mid);
        for(let i=0;i<8;i++)line(x,level+i*36,x+17,level+i*36+17,mid,2);
      }
      duct(a+14,level+105,b-a,15,mid,false);
      for(let x=-50;x<W;x+=I(46,108))tower(x,I(347,473),I(35,77),mid2,oneIn(2)?0:1);
      break;
    }
    case 1:{
      if(section===1){
        const metal=mix(near2,mid,.45);
        for(let x=-67;x<W;x+=155)tower(x,I(-231,64),111,far,1);
        mesh(96,164,733,103,mid2);
        for(let x=88;x<W;x+=114)shaft(x,194,I(16,47),mid2,false);
        for(let i=0;i<3;i++)linkChain(-6,0+i*13,680,-114+i*21,158+11*i,mid);
        for(let x=348;x<480;x+=100)girder(x,-29,40,H+80,metal);
        for(const [x,y,radius] of [[365,47,41],[367,178,37],[467,295,64],[470,421,39]])shaft(x,y,radius,metal,false);
        conduit([[990,113],[685,113],[685,310],[582,310],[582,580]],52,metal);
        shaft(688,248,56,metal,true);
        conduit([[872,580],[872,341],[684,341]],22,mid);
        illumination(295,37,283,353,white,.82);
        break;
      }
      if(section===2){
        for(let u=0;u<5;u++){
          const x=24+188*u, y=u%2?133:291;
          conduit([[x,-80],[x,y],[x+99,y],[x+99,H+50]],38,mid2);
          shaft(x,y,51,mid);
          illumination(x+47,y,112,136,lamp,.24);
          girder(x-62,0,25,566,mid);
        }
        linkChain(159,-24,795,44,116,near2);
        break;
      }
      if(section===3){
        for(let i=0;i<7;i++){
          const x=53+i*139,y=I(31,164),c=i%2?mid2:mid;
          tower(x,y,78,c,1);duct(x+52,y-26,18,363,c);
          if(i>0)linkChain(x-91,167,x+34,127,I(29,102),mid);
          if(i%2===1)mast(x+7,y+37,193,mid,1);
        }
        mesh(0,302,W,66,mid);
        break;
      }
      const h=I(163,223),a=I(231,335),b=I(635,733);
      for(let k=0;k<4;k++)sag(a,k*18,b+65,52+k*24,I(47,139),mid2,k%3+1,k?0:3);
      for(const x of [a-125,b]){
        tower(x,-21,126,mid2);duct(x+99,-2,16,H,mid);
        tower(x+8,h+32,143,mid);
        mast(x+61,h+30,154,mid,1);
      }
      bridge(-10,h,1020,19,mid);
      bridge(13,h+96,943,26,mid2);
      for(let x=86;x<980;x+=155)tower(x,h+142,I(98,153),mid);
      for(let z=0;z<2;z++)duct(0,h+53+z*18,W,11,mid2,false);
      break;
    }
    case 2:{
      if(section===1){
        for(const [x,y] of [[92,142],[325,100],[548,73],[803,119]]){
          tower(x,y,104,mid,1);
          splinters(x-3,y,99,51,near2,.88);
          rail(x-4,y+79,112,near2,24,true);
          if(x>144)linkChain(x-159,y+21,x+12,y+66,46,mid);
        }
        const red=mix(mid,rgb(209,19,97),.78);
        for(const x of [162,319,592,631,796])reed(x,491,I(232,415),red,rgb(213,33,103));
        mesh(0,312,W,51,mid);
        break;
      }
      if(section===2){
        tower(389,-52,181,mid2,1);
        for(const x of [235,638]){
          girder(x,-32,39,612,mid);
          for(let i=0;i<3;i++)shaft(x+20,76+i*156,22,near2,false);
        }
        bridge(94,154,790,19,mid);
        for(let i=0;i<3;i++)linkChain(260,149+i*2,668,117+i*20,106+17*i,mid);
        for(const x of [35,921])conduit([[x,0],[x,H]],22,near2);
        break;
      }
      let prev;
      const count=section===3?11:6;
      for(let i=0;i<count;i++){
        const x=I(16,40)+round(i*W/count),y=I(29,221),w=section===3?I(19,42):I(34,84),c=i%3?mid2:mid;
        tower(x,y,w,c,1);
        if(section===3){
          oval(x+w*.5,y-13,w*.5,20,c);rect(x,y-13,w,13,c);
          rect(x+w*.5-1,y-60,2,39,c);
          if(i%3===1)reed(x,492,I(200,322),rgb(127,39,76),rgb(221,81,115));
        }
        const cap=w*.45;
        rect(x+w*.5-cap*.5,y-28,cap,31,c);
        rect(x+w*.5-cap*.5-4,y-27,cap+8,4,c);
        rect(x-12,y+69,w+24,6,c);rail(x-12,y+70,w+24,c);
        if(prev){
          sag(prev.x,prev.y+67,x,y+67,45,c,2,4);
          sag(prev.x,prev.y+70,x,y+85,55,c);
        }
        prev={x:x+w,y};
      }
      if(section===0)bridge(-30,I(300,384),1100,24,mid);
      else mesh(0,254,W,73,mid);
      break;
    }
    case 3:{
      for(let i=0;i<14;i++)cloud(I(0,W),I(302,525),I(41,197),oneIn(3)?far2:light);
      if(section===0){
        girder(242,257,54,353,mid2);girder(659,257,54,353,mid2);
        mesh(244,269,464,64,far);
        for(let j=0;j<2;j++)linkChain(242,241+j*8,728,234+j*8,88+9*j,mid);
        for(const x of [101,769])mast(x,215,96,mid,1);
        illumination(359,94,291,166,lamp,.45);
        break;
      }
      if(section===2){
        for(let i=0;i<4;i++){
          const x=153+222*i; mast(x,447,398-i%2*71,mid2,1);
          girder(x-18,242,36,341,mid);
          if(i)linkChain(x-211,200,x,201,76,mid);
          illumination(x,49+i%2*71,35,41,lamp,.78);
        }
        break;
      }
      if(section===3){
        bridge(-43,206,369,43,mid);bridge(624,206,399,43,mid);
        girder(217,170,34,397,mid);girder(678,170,34,397,mid);
        for(let i=0;i<7;i++){
          const side=i%2===1?-1:1,x=side>0?322:625;
          sag(x-13*side,212,x+side*I(24,93),I(279,423),66,mid2,2,2);
        }
        break;
      }
      let prev;
      for(let i=0;i<4;i++){
        const x=i*291+I(-13,95),y=I(130,320),w=I(82,145),c=i===1||i===2?mid2:mid;
        if(prev){
          sag(prev.x,prev.y,x,y,73,c,2);
          sag(prev.x,prev.y+12,x,y+6,94,c);
        }
        tower(x,y,w,c,0,y+53);mast(x+w/2,y,I(71,160),c,1);
        for(let f=0;f<8;f++){
          const xx=x+I(0,w-7);
          rect(xx,y+52,I(3,9),I(5,40),c);
          if(oneIn(2))rect(xx+2,y+53,1,I(40,164),c);
        }
        prev={x:x+w,y};
      }
      break;
    }
    case 4:{
      if(section===0){
        for(let u=0;u<3;u++){
          const left=62+u*311;
          conduit([[left,-45],[left,355],[left+188,355],[left+188,-45]],59,mid2);
          mesh(left+48,76,92,235,mid);
          shaft(left+89,250,63,mid);
          illumination(left+96,250,178,190,lamp,.24);
        }
        conduit([[0,415],[W,415]],16,mid);break;
      }
      if(section===1){
        shaft(475,234,186,mid2,false);
        for(const x of [65,239,657,827]){
          girder(x,-70,57,H+191,mid2);
          duct(x+43,-9,26,H+20,mid);
        }
        for(let i=0;i<3;i++)linkChain(101,I(-133,22),817,I(-109,29),I(102,263),near2);
        break;
      }
      if(section===2){
        for(let x=11;x<W;x+=141){
          duct(x,-14,66,H+64,mid2);duct(x+75,-3,19,H+6,mid);
          for(let y=I(23,132);y<H;y+=173)shaft(x+34,y,37,mid,true);
        }
        break;
      }
      for(let x=-94;x<W;x+=242)shaft(x+100,245,I(66,93),mid2,oneIn(2));
      for(let i=0;i<4;i++)duct(-3,42*i-16,W+6,I(22,36),mid,false);
      for(const x of [105,770]){
        duct(x,-3,66,H+3,mid);
        duct(x-29,-8,19,H+12,mid2);
        duct(x+79,110,15,H,mid);
      }
      bridge(-1,341,W+2,21,mid);
      duct(0,376,W,42,mid2,false);
      break;
    }
    case 5:{
      scraps(411,166,mid2);scraps(457,77,mid);
      if(section===1){
        for(let x=0;x<W;x+=12)rect(x,0,8,257,mid2);
        for(let x=30;x<W;x+=226){
          girder(x,0,26,H,mid);shaft(x+84,80,45,mid2);
          linkChain(x+22,52,x+226,58,I(54,149),mid);
        }
        bridge(0,140,W,17,mid);
        break;
      }
      if(section===2){
        for(let y=125;y<405;y+=106){
          bridge(0,y,W,19,mid);
          mesh(73,y-34,801,34,mid2);
        }
        for(const x of [213,651])girder(x,33,55,H,mid);
        break;
      }
      if(section===3){
        for(let x=0;x<W;x+=76){
          const y=I(235,371);
          for(let i=0;i<4;i++){
            const k=I(16,54);
            ring(x+i*5,y,k,mid2,3);line(x-k,y,x+k,y+I(-14,14),mid,3);
          }
          if(oneIn(2))reed(x,412,I(177,259),mid,accent);
        }
        break;
      }
      for(const x of [I(120,205),I(720,845)]){
        const s=x>500?-1:1,y=I(123,245);
        mast(x,394,405-y,mid,1);
        bridge(min(x-s*57,x+s*215),y,272,13,mid);
        line(x-s*57,y,x,y-68,mid,2);line(x,y-68,x+s*215,y,mid,2);
        rect(x-20,y-8,41,37,mid);
        rect(x+s*174,y+3,1,116,mid);
        ring(x+s*174,y+118,9,mid,2);
        rect(x+7,y,6,324,mid);
      }
      break;
    }
    case 6:{
      if(section===0){
        for(let x=25;x<W;x+=116)tower(x,I(207,313),I(31,67),far2,2);
        for(let j=0;j<2;j++){
          const sign=j===0?-1:1;
          for(let k=-2;k<=2;k++)line(468,81,468+sign*416,100+k*7,mix(sky,white,.54),2);
        }
        illumination(465,82,173,109,lamp,.82);
        break;
      }
      if(section===2){
        for(let x=94;x<W;x+=228){
          tower(x,118,93,mid2,1);mast(x+26,185,117,mid,1);
          if(x>181)linkChain(x-155,150,x,127,60,mid);
          shaft(x+45,313,62,mid);
        }
        bridge(0,194,W,17,mid);break;
      }
      if(section===3){
        for(let x=15;x<W;x+=242){
          shaft(x+121,238,117,mid2,false);
          duct(x,0,20,H,mid);
          linkChain(x,101,x+224,84,78,mid);
        }
        break;
      }
      let prev;
      for(let x=I(0,93);x<W;x+=I(128,217)){
        const y=I(216,335);
        tower(x,y,I(27,55),mid2,2);
        if(prev)sag(prev.x,prev.y,x,y,62,mid2,2);
        prev={x,y};
      }
      const ox=oneIn(2)?0:595;
      bridge(ox,201,365,17,mid);tower(ox+57,67,64,mid,1);tower(ox+275,186,49,mid,2);
      for(let k=0;k<7;k++)line(ox+85,68,ox+122+k*31,201,mid,1);
      break;
    }
    case 7:{
      if(section===2){
        for(let x=64;x<W;x+=146){
          const c=x%3?mid2:mid;
          rect(x,0,46,H,c);rect(x+6,0,4,H,far);rect(x+34,0,3,H,far);
          for(let j=0;j<4;j++)rect(x-10,54+j*168,66,13,c);
        }
        for(let x=128;x<W;x+=171){
          const y=I(126,273);
          rect(x,-10,3,y+30,near2);
          oval(x,y+49,5,7,mid);
          for(let i=0;i<48;i++){
            const d=8+sqrt(i)+26*(i/48)**4;
            rect(x-d,y+i,2*d,1,mid);
            dot(x-d+4,y+i,far);
          }
          rect(x-39,y+44,81,5,near2);rect(x-32,y+43,67,2,far);
          illumination(x,y+56,86,119,lamp,.35);
        }
        break;
      }
      if(section===3){
        for(let x=-5;x<W;x+=97){
          const y=I(34,134);
          tower(x,y,93,mid,0);
          for(let j=y+5;j<H;j+=55){
            rect(x+4,j,83,48,near2);rect(x+8,j+3,76,42,mid);
            for(let u=0;u<7;u++)rect(x+13+u*10,j+7,4,34,mid2);
            if(oneIn(4)){
              rect(x+9,j+13,3,16,lamp);
              illumination(x+10,j+20,44,48,lamp,.36);
            }
          }
          if(x>64)linkChain(x-91,0,x+82,11,I(36,88),near);
        }
        break;
      }
      const y=I(87,153);
      for(let x=-200;x<W;x+=240){
        rect(x,-1,242,y,mid2);rect(x,y-3,30,H,mid2);
        for(let i=0;i<=205;i++){
          const f=(i-102.5)/102.5;
          rect(x+30+i,y-1,1,132-134*sqrt(1-f*f)+3,mid2);
        }
        rect(x-15,y+116,60,14,mid2);
        for(let k=0;k<3;k++){
          const xx=x+7+k*9;
          rect(xx,y-81,3,59,mid);rect(xx,y-54,2,I(6,26),lamp);
          rect(xx,y+120,2,322,mid);
        }
        sag(x+30,y+120,x+240,y+125,55,mid2,2,7);
        mast(x+12,y,75,mid);
      }
      for(let x=-60;x<W;x+=I(54,102)){
        const y=I(276,411);
        tower(x,y,54,mid,0);
        rect(x+9,y-33,31,36,mid);rect(x+18,y-46,13,20,mid);
        for(let j=0;j<3;j++)rect(x+15+j*8,y-26,2,I(9,17),lamp);
      }
      if(section===1){
        for(const x of [211,385,571,747]){
          for(let i=0;i<3;i++)rect(x-18+i*13,109,6,118,far2);
          illumination(x,168,85,213,lamp,.63);
        }
      }else for(let x=69;x<W;x+=131)shaft(x,378,64,mid2,false);
      break;
    }
    case 8:{
      if(section===0){
        // The exterior wall has a rectangular frame with thin ribs, tie
        // plates and riveted collars aligned to the exposed access wells.
        for(const x of [8,217,385,644,838]){
          girder(x,-32,41,H+64,mid2);
          for(let y=0;y<H;y+=142){
            rect(x-7,y,55,24,mid);rect(x-6,y+2,53,3,far);
            for(let i=0;i<5;i++)rect(x+10*i,y+14,3,3,near2);
          }
        }
        for(const y of [43,171,297,389])girder(43,y,716,28,mid2);
        rect(77,291,248,193,far);duct(226,54,32,H,mid);
        for(let x=95;x<317;x+=32)for(let y=327;y<467;y+=32){
          rect(x,y,27,27,mid2);rect(x+3,y+3,3,3,mid);
        }
        break;
      }
      if(section===1){
        for(const x of [140,298,488,646,808]){
          const y=I(117,291);
          mast(x,y+115,182,mid,1);
          for(let j=0;j<7;j++){
            const a=j*.36+.59;
            line(x,y,x+cos(a)*66,y+sin(a)*56,mid,2);
          }
          for(let i=0;i<109;i++)rect(x-54+i,y+56-(i-54)**2*.006,2,4,mid);
          rect(x-5,y-4,11,8,mid);illumination(x,y,47,42,lamp,.8);
        }
        break;
      }
      if(section===3){
        for(let x=199;x<W-208;x+=143){
          duct(x,0,69,H,mid2);girder(x+79,-23,43,H+51,mid);
          for(let y=55;y<H;y+=145)shaft(x+81,y,36,mid,false);
        }
        linkChain(199,48,747,-17,243,near2);
        break;
      }
      for(let i=0;i<7;i++)cloud(I(0,W),I(303,531),I(54,162),far2);
      const side=oneIn(2)?0:627;
      for(let i=0;i<4;i++)tower(side+i*88,-10,86,i%2?mid:mid2,1);
      for(let i=0;i<5;i++){
        const xx=I(60,203),yy=I(-175,25);
        if(i===2||i===4)linkChain(xx,yy,xx+750,yy+112,I(250,433),near2);
        else sag(xx,yy,xx+750,yy+112,I(80,328),i%2?mid:mid2,I(2,7),6);
      }
      for(let y=65;y<500;y+=153)bridge(side-90,y,468,21,mid);
      break;
    }
    case 9:{
      for(let y=-70;y<H;y+=116)for(let x=-75;x<W;x+=144){
        const c=oneIn(3)?far:mid2;
        rect(x,y,138,109,c);rect(x+4,y+4,130,101,far2);
        for(let j=0;j<9;j++){
          const v=y+I(6,103),u=x+I(18,120);
          rect(u,v,7,3,c);line(u,v,u-I(3,16),v-8,c);
          rect(x+5,v-8,u-x-11,1,c);
        }
      }
      if(section<3){
        if(section===0){
          for(let i=0;i<5;i++){
            const y=68+83*i;
            girder(12,y,933,32,mid2);rect(40,y+15,880,4,mid);
            for(let x=51;x<W-43;x+=89)rect(x,y+15,34,2,lamp);
          }
        }else if(section===1){
          for(const x of [207,753]){
            duct(x-32,0,63,H,mid2);
            shaft(x,267,97,mid,true);illumination(x,267,172,157,lamp,.37);
          }
        }else{
          for(let x=131;x<W;x+=116)for(let y=75;y<481;y+=111){
            rect(x-3,y,7,118,mid2);rect(x-8,y-8,17,17,mid);
            rect(x-2,y-2,5,5,lamp);
            illumination(x,y,51,57,lamp,.4);
          }
        }
        break;
      }
      const x=480,y=242;
      oval(x,y,141,141,mid2);
      for(let j=0;j<7;j++)ring(x,y,36+j*18,j%2?far:mid,3);
      for(let j=0;j<49;j++){
        const a=j*TAU/49;
        line(x+cos(a)*94,y+sin(a)*94,x+cos(a)*136,y+sin(a)*136,j%4?mid:lamp,2);
      }
      shaft(x,y,68,mid,false);
      illumination(x,y,192,160,white,.7);
      for(const sx of [82,808]){
        tower(sx,-8,72,mid2);duct(sx,-5,15,H+12,mid);
        for(let i=0;i<21;i++)rect(sx+24,I(1,512),I(4,27),2,lamp);
      }
      break;
    }
    case 10:{
      if(section===1){
        for(let i=0;i<7;i++){
          const x=76+127*i,y=I(127,222);
          tower(x,y,108,mid2,1);oval(x+54,y,54,27,mid2);
          rect(x+49,66,9,y-66,mid2);duct(x+75,81,23,435,mid);
        }
        bridge(24,56,918,21,mid);girder(143,46,47,H,mid);
        girder(755,46,53,H,mid);break;
      }
      if(section===2){
        scraps(81,72,mid2,true);scraps(521,111,mid);
        for(let x=15;x<W;x+=I(21,39)){
          const h=I(49,307);
          for(let j=0;j<3;j++){
            const dx=I(-38,42);
            sag(x,15,x+dx,h+I(-31,37),18,oneIn(2)?mid2:mid,I(1,4),4);
          }
        }
        illumination(329,118,156,249,lamp,.6);
        break;
      }
      let prev;
      for(let x=-32;x<W+70;x+=I(123,202)){
        const y=I(124,263);
        mast(x,463,463-y,mid,1);
        rect(x-3,y+5,7,399,mid);
        for(let j=0;j<2;j++){
          rect(x-36,y+20*j,72,4,mid);
          for(let k=-2;k<=2;k++)rect(x+14*k,y+20*j-5,4,8,mid);
        }
        if(prev)for(let j=0;j<3;j++)sag(prev.x,prev.y+j*10,x,y+j*10,28+j*2,mid,j===0?2:1);
        if(oneIn(2)){
          const by=y-65;rect(x-2,by,5,79,mid);
          for(let j=0;j<5;j++){
            const a=TAU*j/5+(y%4);
            line(x,by,x+cos(a)*52,by+sin(a)*52,mid,3);
            line(x+cos(a+.18)*23,by+sin(a+.18)*23,x+cos(a)*52,by+sin(a)*52,mid,4);
          }
          ring(x,by,42,mid);
        }
        prev={x,y};
      }
      for(let i=0;i<5;i++)splinters(0,443+i*24,W,500,mid2,4+i*2);
      if(section===3){
        for(let x=147;x<701;x+=56){
          const y=283-round((x-147)*.21);
          rect(x,y,19,198,mid);shaft(x+7,y,28,mid,false);
        }
        line(71,264,651,142,mid,11);line(88,304,680,180,mid,7);
        for(let x=50;x<W;x+=I(18,45))reed(x,465,I(82,198),mid2,accent);
      }
      break;
    }
    case 11:{
      if(section===1){
        // Recessed carriage shells behind the two traversable catwalks.
        for(const [x0,y] of [[41,136],[259,263]]){
          for(let x=x0;x<x0+634;x+=213){
            rect(x,y,203,106,near2);rect(x+2,y+3,199,88,mid2);
            for(let k=0;k<6;k++){
              rect(x+9+31*k,y+41,26,33,mid);rect(x+12+31*k,y+44,20,26,k===2?far:near2);
            }
            rect(x+9,y+78,182,3,far);
            for(const dx of [21,167])shaft(x+dx,y+108,14,mid,false);
          }
          illumination(x0+275,y+52,300,81,lamp,.19);
        }
        for(let x=74;x<W;x+=224)linkChain(x,14,x+223,20,81,mid);
        bridge(0,406,W,26,mid);break;
      }
      if(section===2){
        for(let i=0;i<5;i++){
          const x=96+i*192;conduit([[x,-5],[x,222],[x-66,222],[x-66,563]],48,mid2);
          shaft(x,210,71,mid,false);mesh(x-84,334,157,148,mid2);
        }
        break;
      }
      if(section===3){
        for(const x of [82,241,696,843]){
          rect(x,0,51,H,mid2);rect(x-17,66,89,24,mid);
          for(let i=0;i<4;i++)rect(x+6+11*i,92,4,361,mid);
        }
        for(let r=56;r<=202;r+=22)ring(480,348,r,mid2,3);
        for(let i=0;i<120;i++){
          const x=I(43,917),y=I(34,470);rect(x,y,1,I(2,7),lamp);
        }
        illumination(480,357,239,196,white,.95);break;
      }
      for(let x=-106;x<W;x+=314){
        shaft(x+94,266,137,mid2,false);
        duct(x-55,0,29,H,mid);
      }
      scraps(109,94,mid2,true);
      for(let i=0;i<3;i++)duct(0,98+i*21,W,14,mid,false);
      for(let x=28;x<W;x+=126){
        const y=I(159,230);
        rect(x,119,1,y-119,mid);
        rect(x-8,y,17,5,mid);
        rect(x-5,y+5,11,3,lamp);
      }
      bridge(0,381,W,15,mid);
      scraps(533,93,mid);
      break;
    }
  }
  // A second frame of supporting ribs, sometimes low enough to swallow
  // the skyline. The solid playable edges are always drawn on top.
  if(boxed||((indoor||id%3!==2)&&![3,6].includes(r))){
    const left=source>480,metal=mix(mid,near,.68);
    const reach=boxed?I(240,440):I(134,322),start=left?-11:W-reach;
    const lip=I(41,115);
    slab(start,-53,reach+16,lip+53,metal);
    if(boxed||id%4===2)slab(left?W-231:-21,-68,252,I(112,221),near2);
    const u=left?reach-46:W-reach+46;
    const end=left?W+44:-42;
    if(id%3!==1){
      linkChain(u,lip-11,end,-102,I(110,195),metal);
      sag(u+11,lip-23,end,-117,I(117,263),metal,2,5);
    }
    if(id===0||boxed||id%4===1){
      const a=left?reach-112:W-reach+59;
      girder(a,lip-9,54,H,metal);
      for(let t=0;t<3;t++)duct(a+8+16*t,lip-7,I(6,13),H,metal);
      for(let j=lip+52;j<H;j+=145){
        rect(a-11,j,79,12,metal);rect(a-9,j,73,2,mid);
        rail(a-11,j,79,metal,7,true);
        if(oneIn(3))pilot(a+59,j-2,mix(lamp,rgb(247,94,61),.68),27);
      }
    }
  }
  if(room.hidden){
    for(let i=0;i<23;i++){
      const x=I(127,857),y=I(44,424);
      dot(x,y,lamp);rect(x-1,y+1,2,I(1,4),accent);
      if(i%3===0)illumination(x,y,22,29,accent,.36);
    }
    illumination(source,369,304,212,accent,.28);
  }

  for(const end of [-1,1]){
    const x=end<0?I(-94,-82):I(892,938);
    if(![3,6,10].includes(r)){
      tower(x,I(-158,66),122,near2,1);
      duct(x+50,-8,21,H+13,near);
      const px=end<0?x+123:x,py=I(0,225);
      for(let i=0;i<4;i++){
        const off=I(7,57)*-end;
        sag(px,py+i*7,px+off,py+72,I(16,156),near2,I(1,3),2);
        rect(px+off,py-60,1,135,near2);
      }
    }
  }
  // Weather damage on newly exposed surfaces, below the haze. Break up
  // flat industrial shapes without making the open sky look grainy.
  if(r!==9)for(let n=0;n<3600;n++){
    const x=I(4,W-9),y=I(4,H-33),at=y*W+x,c=pixels[at];
    if((c&255)+(c>>8&255)+(c>>16&255)>498)continue;
    const k=oneIn(5)?mix(c,light,.11):mix(c,deep,.12);
    const h=I(1,5),w=I(1,4);
    rect(x,y,w,h,k);
    if(oneIn(8)){
      rect(x+1,y+1,1,I(7,32),k);
      rect(x-3,y-1,w+4,2,k);
    }
  }
  // The brightest strip is a break in the cloud cover. Vertical sheets
  // of mist and a low band of haze separate it from the silhouettes.
  const slope=I(-23,28)*.01,rays=new Float32Array(W+650);
  const axis=new Float32Array(rays.length),shade=new Float32Array(W);
  const depth=room.hidden?.48:indoor?.37:.28;
  for(let i=0;i<51;i++){
    const start=source+320+I(-306,305),width=I(3,72);
    const power=random()*(indoor?.07:.105);
    for(let j=-width;j<=width;j++)rays[start+j]+=power*(1-abs(j)/width);
  }
  const frost=mix(bright,rgb(202,219,232),room.hidden?.15:.32);
  const night=mix(deep,rgb(30,44,61),.51);
  const mistBand=I(288,395);
  for(let i=0;i<axis.length;i++){
    const distance=(i-320-source)/(indoor?324:446);
    axis[i]=1/(1+2.1*distance*distance);
  }
  for(let i=0;i<W;i++)shade[i]=depth*(1-axis[i+320])+.095*abs(i-W*.5)/480;
  const nr=night&255,ng=night>>8&255,nb=night>>16&255;
  const fr=frost&255,fg=frost>>8&255,fb=frost>>16&255;
  for(let y=0;y<H;y++){
    const offset=320+round(y*slope),falloff=1-.67*y/H;
    const q=(y-mistBand)/101,mist=.14/(1+q*q);
    const shadow=.22*max(0,(y-351)/189)+.14*max(0,1-y/171);
    for(let x=0;x<W;x++){
      const idx=y*W+x,u=x+offset;
      const c=pixels[idx],weight=axis[u];
      const fog=.024+mist*(.31+.69*weight)+falloff*(weight*.11+rays[u]);
      const b=min(.55,fog),a=(shade[x]+shadow)*(1-b),q=1-a-b;
      pixels[idx]=rgb((c&255)*q+nr*a+fr*b,(c>>8&255)*q+ng*a+fg*b,(c>>16&255)*q+nb*a+fb*b);
    }
  }
  // Diffuse light pools are baked once, beneath all collision geometry.
  for(const {x,y,w,h,c,amount} of lights){
    for(let v=max(0,y-h);v<min(H,y+h);v++){
      const dy=(v-y)/h,t=1-dy*dy;
      for(let u=max(0,x-w);u<min(W,x+w);u++){
        const dx=(u-x)/w,a=t-dx*dx;
        if(a<=0)continue;
        const pos=u+v*W;
        pixels[pos]=mix(pixels[pos],c,a*a*amount);
      }
    }
  }
  for(let j=0;j<37000;j++){
    const i=I(0,W*H-1);
    pixels[i]=mix(pixels[i],j&1?bright:mid,.062);
  }
  finish();
}

// Occlusion around overhangs belongs in the foreground texture. The
// distant sky can parallax behind these shadows as the player moves.
function occlusion(blocks,pixels,dark,strength,W,H){
  const side=26;
  const darken=(p,opacity)=>{
    if((pixels[p]>>>24)<opacity)pixels[p]=(dark&0xffffff)|(opacity<<24);
  };
  for(const b of blocks){
    const w=round(b.x+b.w),end=round(b.y+b.h),x=round(b.x),y=round(b.y);
    const below=min(81,22+round(b.w*.24));
    const start=max(0,x),finish=min(W,w);
    for(let v=max(y,0);v<min(H,end+below);v++){
      const dy=v<end?0:(v-end)/below,f=1-dy*dy;
      const fade=.45+.55*max(0,min(1,(v-end)/13));
      const a=255*strength*fade*min(1,(v-y)/28),row=v*W;
      // Skip all the opaque interiors.
      if(v>=end){
        const alpha=a*f*f;
        for(let p=start+row;p<finish+row;p++)darken(p,alpha);
      }
      for(let d=0;d<side;d++){
        const k=f-d*d/(side*side);
        if(k<=0)break;
        const alpha=a*k*k;
        if(x>d&&x-d-1<W)darken(row+x-d-1,alpha);
        if(w+d>=0&&w+d<W)darken(row+w+d,alpha);
      }
    }
  }
}

// The software rasterizer addresses pixels directly, so shift the terrain
// once when baking the room. The simulation keeps its original floor datum.
export function drawTerrain(ctx,room){
  const W=room.width||960,H=room.height||540,dy=-(room.top||0)
  if(dy){
    const poles=room.poles.map(p=>({...p,top:p.top+dy,bottom:p.bottom+dy}))
    room={...room,poles,water:(room.water??541)+dy,
      exits:room.exits.map(e=>e.pole?{...e,pole:poles[room.poles.indexOf(e.pole)]}:e),
      platforms:room.platforms.map(p=>({...p,y:p.y+dy}))}
  }
  const {I,oneIn,random,pixels,rect,dot,line,oval,ring,sag,rail,splinters,finish}=layer(ctx,room,997,W,H);
  const [light,sky,far,mid,near,deep,hi,accent]=colors(room);
  const r=room.region,id=room.id,dark=mix(deep,black,.51),iron=mix(deep,hi,.31),edge=mix(hi,near,.27);
  const rim=mix(hi,light,.33),shine=mix(hi,light,.61);
  const tarnish=mix(iron,hi,.50);
  const moss=mix(hi,accent,.22),stem=mix(deep,accent,.34);
  const lush=[0,5,10,12,17].includes(r), sterile=[9,14,15,16,18].includes(r);
  const spans=room.platforms.filter(p=>p.w>0);
  const blocks=spans.filter(p=>p.solid);
  const railings=spans.filter(p=>!p.solid);
  const water=room.water??H+1;
  function ivy(x,y,length,c){
    const phase=random()*TAU;
    for(let v=0;v<length;v++){
      const u=x+sin(v*.23+phase)*1.54;
      rect(u,y+v,v<length*.3?2:1,1,c);
      if(oneIn(3)){
        const side=oneIn(2)?1:-1;
        line(u,y+v,u+side*I(1,4),y+v+I(1,4),oneIn(3)?tarnish:c);
      }
    }
  }
  function fern(x,y,h,c){
    const dx=I(-h*.45,h*.45),curl=oneIn(2)?1:-1;
    let u=x,v=y;
    for(let i=1;i<=h;i++){
      const t=i/h,xx=x+dx*t*t+sin(t*6)*1.5,yy=y-i;
      line(u,v,xx,yy,c);
      if(i%4===0 && i<h-4){
        const side=i%8===0?1:-1,w=round((1-t)*6);
        line(xx,yy,xx+w*side,yy-3,c);
        line(xx,yy-1,xx+w*side,yy-3,stem);
      }
      u=xx;v=yy;
    }
    for(let i=0;i<24;i++){
      const a=i*.229,b=(24-i)*.175;
      dot(u+curl*(4-b*cos(a)),v-b*sin(a),c);
    }
  }
  occlusion(blocks,pixels,dark,room.hidden?.42:.32,W,H);
  // Distant struts disappear behind each platform. Their open trusses and
  // desaturated values keep them visually separate from the usable poles.
  const support=faint(mix(near,iron,.41),.62),brace=faint(mix(near,iron,.23),.58);
  for(const p of spans){
    if(p.h>84||p.y>368||p.w<77||(!p.solid&&oneIn(2))||id===0)continue;
    const end=p.x+p.w,y=p.y+p.h-8;
    const endSide=p.x<56?-1:end>W-55?1:0;
    if(endSide){
      const x=endSide<0?p.x:p.x+p.w,dx=endSide>0?W:0;
      rect(min(x,dx),p.y+4,abs(x-dx),9,support);
      for(let k of [59,67])line(x-k*endSide,y,dx,y+54,brace,4);
      rect(dx+(dx?-19:6),p.y+4,13,111,support);
      sag(x-77*endSide,y,dx,y+72,52,support,3);
    }else if(!oneIn(r===3?2:4)){
      const x=round(p.x+p.w*(oneIn(2)?.25:.75));
      const floor=spans.filter(q=>q.y>y&&q.x<=x&&q.x+q.w>=x).sort((a,b)=>a.y-b.y)[0];
      if(!floor||floor.y-y<43)continue;
      const bottom=floor.y+1,w=I(9,15);
      for(let i=-1;i<=1;i+=2){
        rect(x+i*w-1,y,4,bottom-y,support);
        line(x+38*i,y,x+i*w,y+28,support,4);
      }
      for(let v=y;v<bottom-24;v+=25){
        line(x-w,v,x+w,v+24,brace,2);
        line(x+w,v,x-w,v+24,brace,2);
        rect(x-w-3,v,2*w+8,3,support);
      }
      if(oneIn(2)){
        const u=x+(w+15)*(oneIn(2)?1:-1);
        rect(u,y,7,bottom-y,brace);rect(u,y,2,bottom-y,tarnish);
        for(let v=y+I(12,29);v<bottom-3;v+=34)rect(u-2,v,11,5,brace);
        sag(u,y,u-22,y+39,34,support,2);
      }
    }
  }
  // Bundled cables are deliberately muted so they are distinct from climbable rods.
  for(let i=0;i<spans.length;i++){
    const a=spans[i];
    if(a.w<52||a.y>451||oneIn(3)||id===0)continue;
    const b=spans.filter(p=>p.x>=a.x+a.w+16&&p.x<a.x+a.w+333&&abs(p.y-a.y)<114)
      .sort((u,v)=>u.x-v.x)[0];
    if(!b)continue;
    const x=a.x+a.w-9,y=a.y+min(14,a.h-1),x1=b.x+8,y1=b.y+min(14,b.h-1);
    const depth=I(28,64);
    sag(x,y,x1,y1,depth,faint(iron,.77),2,sterile?0:I(1,4));
    if(oneIn(2))sag(x,y+4,x1,y1+3,depth+I(6,19),faint(iron,.70),1);
    if(oneIn(4)){
      const n=round((x1-x)/7);
      for(let j=0;j<n;j++){
        const t=j/n;
        ring(x+(x1-x)*t,y+(y1-y)*t+4*depth*t*(1-t),3,faint(iron,.82));
      }
    }
  }
  // Solid geometry gets a full masonry or metal face. Ledges are a separate
  // pass so the openings in the grating always reveal what lies behind them.
  for(const p of blocks){
    const x=round(p.x),y=round(p.y),w=round(p.w),h=max(3,round(p.h));
    const end=x+w,base=y+h;
    const deepSlab=h>49;
    // Braces, trailing roots and cut lengths of steel behind the fascia.
    if(base<H&&h>9){
      if(oneIn(3)){
        const xx=I(x,x+w*.41);
        sag(xx,base-3,xx+w*.46,base-5,I(9,37),iron,2);
      }
      for(let u=x+7;u<end-5;u+=I(18,54)){
        if(oneIn(2))rect(u,base-3,I(1,3),I(7,29),iron);
        if(!sterile&&oneIn(lush?2:4))ivy(u,base-2,I(9,lush?40:23),iron);
        if(oneIn(4))line(u,base-2,u+I(-11,14),base+I(9,27),iron,2);
      }
    }
    if(h<15){
      rect(x,y,w,h,dark);
      rect(x,y+2,w,max(1,h-5),tarnish);
      rect(x,y+4,w,max(1,h-7),deep);
      for(let u=x+4;u<end-6;u+=I(23,55)){
        rect(u,y-1,4,h+3,iron);rect(u+1,y,1,h+1,edge);
      }
    }else{
      // Cracked masonry and exposed plates; never erode a colliding edge.
      rect(x,y,w,h,deep);
      for(let u=x;u<end;u+=4){
        const d=I(-3,4)+(sterile?0:round(3*sin(u*.09)+2*sin(u*.037)));
        rect(u,base-6,min(end-u,4),max(1,6+d),deep);
        if(!sterile&&oneIn(4))rect(u,base-5,2,I(6,14),iron);
      }
      const bricks=!sterile&&(r===2||r===7||r===11||r===19||oneIn(2));
      if(bricks){
        for(let v=y+5;v<min(H,base-6);v+=9){
          for(let u=x+I(0,8);u<end-10;){
            const sw=I(11,25);
            if(oneIn(4)){u+=sw;continue;}
            rect(u,v,min(sw-1,end-u),7,oneIn(3)?dark:iron);
            rect(u+1,v+1,min(sw-3,end-u),5,deep);
            u+=sw;
          }
        }
      }
      for(let u=x+7;u<end-20;u+=I(35,83)){
        const sw=min(I(21,55),end-u),sh=min(h-I(6,12),I(13,56));
        if(sh<7)continue;
        const v=y+5;
        if(oneIn(3)){
          rect(u,v,sw,sh,iron);
          rect(u+2,v+2,sw-4,sh-4,dark);
          for(let j=u+3;j<u+sw-4;j+=5)rect(j,v+2,2,sh-4,tarnish);
        }else if(!bricks){
          rect(u,v,sw,sh,iron);
          rect(u+1,v+1,sw-2,sh-2,deep);
          line(u+1,v+sh-2,u+sw-3,v+2,iron,2);
          if(oneIn(2))line(u+3,v+2,u+sw-3,v+sh-2,iron,2);
          for(const j of [u+2,u+sw-4])rect(j,v+2,2,2,tarnish);
        }
      }
      if(deepSlab){
        for(let u=x+I(1,32);u<end-13;u+=I(35,98)){
          const sw=I(5,11),v=y+I(9,39);
          rect(u,v,sw,base-v,iron);rect(u+1,v,2,base-v,tarnish);
          rect(u+sw-3,v,2,base-v,dark);
          for(let j=v+7;j<base-4;j+=27){
            rect(u-2,j,sw+4,5,dark);rect(u-2,j,sw+4,2,tarnish);
          }
        }
        if(w>=80&&h>=83&&oneIn(2)){
          const cx=I(x+27,end-27),cy=y+I(37,68);
          oval(cx,cy,22,22,dark);
          ring(cx,cy,23,iron,3);ring(cx,cy,23,tarnish);ring(cx,cy,19,iron);
          for(let z=-14;z<=17;z+=6){
            const f=sqrt(360-z*z);
            rect(cx-f,cy+z,f*2,2,iron);
          }
        }
        // Preserve the reflected light from vertical wells along the sides
        // of taller blocks. Interior masonry falls away into darkness.
        for(let v=y+39;v<min(H,base-1);v++){
          const a=min(.82,(v-y-39)*.010);
          for(let u=max(0,x);u<min(end,W);u++){
            const shade=min(a,.15+.016*min(end-u,u-x));
            pixels[u+v*W]=mix(pixels[u+v*W],dark,shade);
          }
        }
      }
      if(!sterile){
        for(let j=0;j<w*min(h,78)*.036;j++){
          const u=I(x,end-2),v=I(y+1,min(base-5,y+63));
          rect(u,v,I(1,3),I(1,4),oneIn(2)?dark:oneIn(3)?tarnish:iron);
        }
      }
      rect(x,y,w,5,iron);rect(x,y+1,w,1,edge);
      for(let u=x+2;u<end-7;u+=I(21,47)){
        rect(u,y,6,6,deep);rect(u,y,1,5,tarnish);rect(u+2,y+2,2,2,edge);
      }
    }
    rect(x,y,w,1,rim);
    // Moss grows in clumps, leaving clean sections of the wet upper edge.
    for(let u=x;u<end-1;u+=I(2,6)){
      if(oneIn(4))rect(u,y,I(2,9),1,shine);
      if(sterile)continue;
      const strength=.5+.28*sin(u*.137+y)+.23*cos(u*.061+y*.2);
      if(random()>strength*(lush?1.2:.73))continue;
      const hh=I(1,lush?5:3);
      rect(u,y-hh,I(2,5),hh+2,iron);
      rect(u,y-hh-1,I(1,4),2,oneIn(2)?moss:edge);
      if(oneIn(2))line(u,y,u+I(-6,6),y-I(2,9),tarnish);
      if(oneIn(4))ivy(u,y,I(5,16),tarnish);
      if(oneIn(lush?10:25)){
        for(let j=0;j<I(3,7);j++){
          const dx=I(-10,10),dy=I(7,19);
          line(u,y,u+dx,y-dy,oneIn(2)?iron:stem);
          if(oneIn(2))line(u+1,y,u+dx,y-dy,iron);
        }
      }
      if(oneIn(lush?33:82))fern(u,y,I(20,34),mix(stem,accent,random()*.72));
    }
    if(r>=12&&w>=36&&h>=10){
      const band=mix(iron,accent,.46);
      if(r===13||r===16){
        // Salt rind and drift ice over the girders. The bright line remains
        // at collision height. Fractures, melt channels and runnels sit below.
        const ice=mix(edge,light,r===16?.60:.38);
        for(let u=x;u<end-3;u+=I(2,5)){
          const depth=round(2+sin(u*.078)+sin(u*.129))+I(1,2);
          rect(u,y,min(end-u,5),depth,mix(iron,ice,.63));rect(u,y,3,1,ice);
          if(oneIn(4))line(u,y+1,u+2,y+I(4,8),band);
          if(r===16&&base<H&&oneIn(3)){
            const length=I(3,17);
            rect(u,base-2,2,length,mix(edge,ice,.5));
            rect(u+1,base-1,1,length+2,rim);
          }
        }
      }else if(r===14||r===18){
        // Insulated maglev fins or luminous alternating data contacts.
        const step=r===14?33:17;
        for(let u=x+7;u<end-12;u+=step){
          rect(u-1,y+3,11,5,deep);
          rect(u,y+4,9,1,iron);
          if(r===14)for(let i=0;i<2;i++)line(u+i*4,y+6,u+2+i*4,y+3,band,2);
          else if(oneIn(2))rect(u,y+5,I(2,8),1,oneIn(4)?accent:band);
        }
      }else if(r===15){
        // Refractory lining. Heat escapes from seams in the cast metal.
        for(let u=x+6;u<end-9;u+=I(29,55)){
          rect(u,y+4,4,min(h-5,12),deep);
          line(u+1,y+5,u+3,y+min(h-2,14),band,2);
          if(oneIn(2))rect(u+1,y+6,1,3,accent);
        }
      }else if(r===19&&h>=20){
        for(let u=x+8;u<end-18;u+=I(31,49)){
          for(let k=0;k<3;k++){
            const i=u+k*5,v=y+5+k;
            line(i,v,i+3,v+4,edge,2);line(i+3,v+4,i+1,v+7,edge);
            dot(i,v,band);
          }
        }
      }
    }
    if(h>13&&!sterile&&w>=96){
      if(oneIn(4))rail(x+15,y,min(55,w*.38),iron,9,true);
      const xx=oneIn(2)?x+3:end-22;
      splinters(xx,y,18,I(4,11),iron,.68);
    }
    if(!sterile&&w>75){
      for(let j=0;j<w*(lush?.009:.004);j++){
        const u=I(x+4,end-17),f=I(10,48);
        const col=mix(deep,near,.48);
        for(let k=u;k<min(end,u+f);k++){
          const ht=round(3+sin((k-u)*Math.PI/f)*I(1,6));
          const trail=I(1,7)+round(3*sin(k*.42));
          rect(k,y-ht,1,ht+trail,oneIn(4)?col:iron);
          if(oneIn(2))rect(k,y-ht,I(1,3),1,oneIn(2)?stem:edge);
          if(oneIn(7))line(k,y-ht,k+I(-6,5),y-ht-I(1,6),col);
        }
        if(lush&&oneIn(2))fern(min(end-7,u+10),y,I(18,35),mix(stem,accent,.66));
      }
      if(h>20&&base<H)for(let k=0;k<3;k++){
        const u=I(x+3,end-17),len=I(7,21);
        for(let j=0;j<min(end-u,len);j++){
          const d=round(sin(j*Math.PI/len)*I(6,17));
          rect(u+j,base-5,1,d+4,j%5?deep:iron);
        }
        if(oneIn(3))ivy(u+7,base+3,I(17,38),iron);
      }
    }
  }
  // Face the vertical walls after all adjacent blocks have been drawn. Retain
  // a continuous reflected edge at narrow jumps. Only deep walls get panels.
  for(const {x,y,w,h} of blocks){
    if(h<23)continue;
    for(const u of [x,x+w-1]){
      const inside=u===x?1:-1;
      rect(u,y+3,1,h-4,edge);
      rect(u+inside,y+3,1,h-4,iron);
      for(let v=y+6;v<y+h-7;v+=I(13,32)){
        rect(u,v,1,I(2,8),oneIn(3)?tarnish:rim);
        rect(u+2*inside,v+1,1,2,edge);
      }
    }
    if(w<22||h<100)continue;
    for(let u=x+4;u<x+w-13;u+=64){
      const dw=min(56,x+w-4-u);
      for(let v=y+66;v<min(y+h-24,H);v+=76){
        const dh=min(69,y+h-4-v);
        if(dw<12||dh<14)continue;
        rect(u,v,dw,1,iron);rect(u,v+1,dw,1,dark);
        rect(u+1,v+1,1,dh-1,iron);rect(u+dw-1,v+1,1,dh-1,dark);
        for(let i=0;i<2;i++)for(let j=0;j<2;j++){
          rect(u+3+i*(dw-8),v+3+j*(dh-8),2,2,tarnish);
        }
        if(sterile){
          const v0=v+I(7,dh-8);
          rect(u+4,v0,dw-8,2,iron);
          rect(u+5,v0,I(2,6),1,mix(edge,accent,.58));
        }else if(dw>28&&dh>40&&oneIn(2)){
          const n=min(14,floor((dh-14)*.25));
          for(let j=0;j<n;j++){
            rect(u+7,v+7+4*j,dw-14,2,dark);
            rect(u+7,v+9+4*j,dw-14,1,j%4===2?tarnish:iron);
          }
        }
      }
    }
  }
  // Weathered paint is confined to broad wall faces, well below each route.
  // The marks resemble broken reeds, towers and arches under the viaduct.
  function paint(x,y,tint){
    const faded=mix(iron,tint,.61);
    function mark(a,b,u,v){
      const n=max(abs(a-u),abs(b-v));
      for(let i=0;i<=n;i++){
        const xx=x+a+(u-a)*i/n,yy=y+b+(v-b)*i/n;
        if(!oneIn(5))rect(xx,yy,I(1,2),I(1,3),oneIn(4)?faded:tint);
        if(oneIn(5))rect(xx+I(-2,2),yy+2,1,I(1,8),faded);
      }
    }
    mark(-34,14,-24,-8);mark(-24,-8,-17,11);mark(-32,9,-12,9);
    mark(-13,-10,-10,11);mark(-6,-3,-4,8);mark(-1,8,5,-16);
    mark(5,-16,8,10);mark(15,12,24,-6);mark(24,-6,30,9);
    mark(17,5,35,2);mark(-39,13,35,12);
  }
  if(id===1)paint(177,242,rgb(89,160,136));
  if(id===4)paint(572,231,rgb(117,143,162));
  if(id===11)paint(889,200,rgb(79,140,173));
  // Submerged walls leave a mineral band near the surface. Thin kelp
  // grows from the bed instead of tall land plants covering swim routes.
  if(water<H){
    const lichen=mix(edge,accent,.35);
    for(const {x,y,w,h} of blocks){
      if(y+8<water&&y+h>water+4){
        for(let u=x+1;u<x+w-3;u+=I(1,4)){
          const v=water+round(sin(u*.09)*2);
          rect(u,v-3,I(1,3),I(2,6),oneIn(2)?moss:tarnish);
          rect(u,v+3,1,I(1,7),iron);
        }
      }
      if(y<water+43||w<65||r===11)continue;
      for(let x0=x+12;x0<x+w-9;x0+=I(58,127)){
        for(let i=0;i<I(1,3);i++){
          const height=I(28,min(86,y-water-14)),offset=I(0,22);
          for(let j=1;j<height;j++){
            const u=x0+offset+sin(j*.11+offset)*2;
            rect(u,y-j,j<height*.6?2:1,1,j<height-4?iron:lichen);
            if(j%9===0)line(u,y-j,u+I(-6,6),y-j-6,oneIn(3)?lichen:edge);
          }
        }
      }
    }
  }
  // Overlap tests on the physical rectangles keep vines, wire, supports and
  // loose rubble from hiding a crawlspace. Bolt plates are recessed into its
  // rear wall, leaving both mouths open. Gaps wider than the player stay open.
  const passages=[];
  for(const a of blocks)for(const b of blocks){
    const left=max(0,a.x,b.x),right=min(W,a.x+a.w,b.x+b.w);
    const top=max(0,a.y,b.y),bottom=min(H,a.y+a.h,b.y+b.h);
    const gapX=b.x-a.x-a.w,gapY=b.y-a.y-a.h;
    if(gapX>=14&&gapX<=47&&bottom-top>16)
      passages.push({x:a.x+a.w,y:top,w:gapX,h:bottom-top,side:true});
    if(gapY>=18&&gapY<=52&&right-left>14)
      passages.push({x:left,y:a.y+a.h,w:right-left,h:gapY,side:false});
  }
  if(passages.length){
    const occupied=new Uint8Array(W*H);
    for(const a of blocks){
      const x0=max(0,a.x),x1=min(W,a.x+a.w);
      for(let j=max(0,a.y);j<min(H,a.y+a.h);j++)occupied.fill(1,j*W+x0,j*W+x1);
    }
    for(const {x,y,w,h,side} of passages){
      const low=!side&&h<=30;
      const plate=mix(hi,far,.31),lip=mix(hi,light,.43);
      const border=side?0:6;
      for(let j=y;j<y+h;j++){
        const d=side?0:min(j-y,y+h-j-1);
        const shade=mix(plate,iron,.47*max(0,1-d/9));
        for(let u=max(0,x-border);u<min(W,x+w+border);u++){
          const pos=u+j*W;
          if(occupied[pos])continue;
          const xLocal=u-x,ends=min(xLocal,w-1-xLocal);
          if(!low||ends<0){
            if((pixels[pos]>>>24)>40)pixels[pos]=faint(iron,.15);
          }else{
            const seam=xLocal%32;
            let c=seam===0?edge:seam===1?tarnish:shade;
            if((seam===3||seam===29)&&(d===3||d===4))c=edge;
            if(ends<3)c=d<5?tarnish:lip;
            if(d===0)c=edge;
            if(d===1&&seam>6&&seam<18)c=lip;
            if(ends<8&&ends>2&&d===2)c=shine;
            pixels[pos]=c;
          }
        }
      }
    }
  }
  // Open grating means the character may jump through it or drop below.
  // There is no opaque fill and no tall growth obscuring the drop-through.
  // Scuffed brass on pass-through gratings, paired jade bindings on
  // handholds. Both keep their silhouettes in the darkest palettes.
  const tread=mix(shine,rgb(252,191,117),.68),binding=mix(accent,rgb(123,242,208),.78);
  for(const {x,y,w,h} of railings){
    const hBeam=min(max(h,6),15),end=x+w;
    if(h>=25){
      // Tall perch housings are hollow, with a grated cap instead of the
      // unbroken rim used on solid retaining walls.
      rect(x,y+2,w,h-2,dark);rect(x+2,y+3,w-4,h-5,iron);
      rect(x+5,y+5,w-10,h-10,deep);
      for(let u=x+5;u<end-2;u+=4){
        if(!sterile&&oneIn(4))rect(u,y+h-5,3,I(5,11),iron);
        if(!sterile&&oneIn(2))splinters(u,y,3,3,oneIn(2)?tarnish:iron,.9);
      }
      for(const u of [x+3,end-5])for(const v of [y+3,y+h-6])rect(u,v,2,2,edge);
    }
    rect(x,y,w,3,deep);rect(x,y,w,1,shine);
    rect(x,y+hBeam-2,w,2,dark);
    for(let u=x;u<end-4;u+=11){
      rect(u,y+1,2,hBeam-1,iron);
      line(u+1,y+hBeam-3,min(end-2,u+9),y+2,iron,2);
      rect(u+3,y+1,min(6,end-u-3),1,edge);
    }
    for(let u=x+4;u<end-8;u+=41){
      rect(u,y,5,hBeam,iron);rect(u,y+1,5,1,rim);
      rect(u+2,y+3,1,2,edge);
    }
    for(const u of [x,end-4]){
      rect(u,y-1,4,hBeam+3,dark);rect(u+1,y,2,hBeam,tarnish);
      rect(u+1,y,2,2,tread);
    }
    for(let u=x+7;u<end-8;u+=16)rect(u,y,min(7,end-u-4),2,tread);
    if(!sterile&&w>80&&oneIn(2))ivy(I(x+8,end-8),y+hBeam-1,I(6,18),iron);
  }
  for(const pole of room.poles){
    const x=round(pole.x),y=round(pole.top),h=round(pole.bottom-pole.top);
    rect(x-2,y,5,h,dark);
    rect(x-1,y,3,h,iron);rect(x-1,y,1,h,rim);
    for(let v=y+10;v<y+h-6;v+=27){
      rect(x-3,v,7,3,deep);rect(x-3,v,6,1,edge);
      rect(x-1,v+4,1,5,shine);
      if((v-y-10)%54===0){
        rect(x-2,v,5,1,binding);rect(x-2,v+2,5,1,mix(rim,binding,.48));
      }
    }
    for(const v of [y,y+h-5]){
      if(room.exits?.some(e=>e.edge&&e.pole===pole&&e.dir===(v===y?'up':'down')))continue;
      rect(x-4,v,9,5,dark);rect(x-3,v+1,7,2,binding);dot(x-2,v+1,white);
    }
  }
  finish();
}
