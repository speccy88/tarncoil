// Local sections use an authored profile per room. All coordinates are foot
// positions, including the two ends of each duct. Most connecting beams are
// one-way grates so the underside of a run can also be explored.
const L=(x,y)=>[x,y,'left'], R=(x,y)=>[x,y,'right'], U=(x,y)=>[x,y,'up'], D=(x,y)=>[x,y,'down']
const floor=(y,x=0,w=960)=>[x,y,w,540-y]
const pipe=(a,b,y)=>[a,[a[0],y],[b[0],y],b]
const plan=(solid,ledges,poles,exits,cache,food,pipes,water)=>({solid,ledges,poles,exits,cache,food,pipes,water})

// Service elevator. Force a transfer over the middle crossbeam and a
// crouch through the gap beneath the counterweight. A return duct is hidden
// inside one wall of the lift shaft.
function lift(x,a,b,w){
 const f=468,y=114
 return plan([floor(f),[0,b,x-64,49],[x+70,a,890-x,57],[0,y,197,81],
  [x+94,a+57,76,f-a-81],[0,0,96,34],[960-w,y,w,73],[909,0,51,114]],
 [[x-64,b,140,8],[x-80,a,150,8],[197,y,x-235,8],[x+39,y,921-x-w,8]],
 [[x-24,b-18,f],[x+28,a-18,b],[233,y-18,b],[873-w,y-18,a]],
 [D(91,f),U(109,y),R(858,a),L(55,b),D(x+246,f)],
 D(960-w+58,y),[x-130,b],[pipe(D(860,f),D(x+246,a),507)])
}
// Detached compression pylons. Each extends down to a genuine crawl route
// except the widest, where an underpass is tall enough to stand in.
function columns(a,b,c,d,g){
 const f=476
 return plan([floor(f),[0,a,146,64],[234,b,113,f-b-24],[426,c,128,f-c-g],[642,d,103,f-d-24],[821,154,139,73],
  [0,0,75,81],[915,0,45,71]],
 [[163,b,71,8],[745,d,73,9],[350,351,66,8],[561,344,74,8]],
 [[187,Math.min(a,b)-21,f],[385,Math.min(b,c)-21,f],[597,Math.min(c,d)-21,f],[776,Math.min(154,d)-18,f]],
 [L(61,a),R(903,154),D(484,c),D(66,f),D(687,d)],D(900,f),[284,b],
 [pipe(D(176,f),D(782,f),513)])
}
// Cantilevered shaft. Side galleries alternate between capped climbing
// poles. The high landing projects into the void under an overhanging roof.
function spine(x,w,a,b,h){
 const f=471,y=119
 return plan([floor(f),[0,b,x,48],[x+w,a,960-x-w,45],[0,y,x+64,47],
 [x-127,b+48,95,f-b-72],[x+w+75,a+45,94,f-a-69],[0,0,52,119],[901,0,59,h]],
 [[x,b,w-44,8],[x+86,a,w-86,8],[x+64,y,w+43,9],[x+w+105,y,127,11]],
 [[x+43,b-22,f],[x+w-46,a-21,b],[x+95,y-18,a]],
 [R(849,f),U(162,y),R(890,a),L(65,b),D(48,f)],
 D(x+w+180,y),[x+w+93,a],[pipe(D(98,f),D(x-72,b),501)])
}
// Suspended clamps and exposed pole caps over the lower cable trough.
function hang(a,b,c,h,l){
 const f=489
 return plan([floor(f),[0,a,179,71],[806,b,154,58],[255,c,90,51],[564,h,141,67],
 [0,0,110,a-64],[899,0,61,b-73],[377,0,140,l]],
 [[172,400,141,9],[402,308,120,8],[670,386,145,12]],
 [[210,Math.min(a,c)-18,f],[367,c-17,f],[461,l+51,308],[543,h-21,f],[739,Math.min(b,h)-19,f]],
 [L(66,a),R(896,b),D(299,c),D(617,h),D(841,f)],D(455,308),[235,400],
 [pipe(D(72,f),D(759,f),518)])
}
// Central rail splits into two climbing galleries. The glass maintenance
// runs connect the side galleries; the high bridge is entirely optional.
function cage(x,w,a,b,y){
 const f=466
 return plan([floor(f),[x,a,w,59],[x+41,a+59,w-82,f-a-82],[0,b,x-84,59],
  [x+w+93,b,867-x-w,55],[x-20,y,w+40,42],[0,0,120,76],[838,0,122,91]],
 [[x-84,b,84,10],[x+w,b,93,10],[x-173,y,153,10],[x+w+20,y,139,10]],
 [[x-51,y-18,f],[x+w+53,y-18,f]],
 [L(67,b),R(897,b),U(x+w/2,y),D(94,f),D(883,f)],D(x+w/2,a),[x-143,y],
 [pipe(D(x-135,f),D(x+w+132,f),510)])
}
// The old tram bed. Crawl through broken pillars between the two lanes or
// use the ducts to surface in one of the upper observation booths.
function crypt(x,y,w,h){
 const f=470
 return plan([floor(f),[0,y,277,64],[366,y,208,52],[668,y,292,64],
 [132,y+64,102,f-y-88],[757,y+64,87,f-y-88],[x,y+52,w,f-y-76],
 [0,0,120,h],[830,0,130,h-31],[257,0,134,h-63],[603,0,138,h-51]],
 [[277,y,89,11],[574,y,94,11],[400,y-88,187,9]],
 [[315,y-21,f],[624,y-21,f],[460,y-110,y]],
 [L(58,f),R(910,f),L(58,y),R(903,y),U(495,y-88)],D(699,f),[529,y],
 [pipe(D(264,f),D(202,y),509),pipe(D(607,f),D(775,y),502)])
}
// Narrow passages through bulkheads, with a grate above and a low tunnel
// between their feet. The low gallery is dry even in the flooded regions.
function filter(x,w,y,h){
 const f=465
 return plan([floor(f),[0,300,x,58],[x+w,300,960-x-w,56],
 [x-131,358,90,83],[x+w+42,356,120,85],[0,0,130,h],[836,0,124,h],
 [x+65,y,w-132,75],[x+121,y+75,w-245,f-y-99]],
 [[x,300,65,11],[x+w-67,300,67,11],[165,y,x-100,9],[x+w-67,y,856-x-w,9]],
 [[x+28,y-18,f],[x+w-29,y-18,f],[181,y-18,300],[790,y-18,300]],
 [L(60,300),R(895,f),L(53,f),R(897,300),U(x+w/2,y)],D(229,y),[727,y],
 [pipe(D(x+24,f),D(x+w-14,f),506)])
}
// Two paths fork from a cistern. Deep water undercuts the central masonry;
// slippery grates lead onto the dry banks.
function bay(a,b,x,y,water){
 const f=507
 return plan([floor(f),[0,a,174,57],[794,b,166,56],[x,y,187,84],[0,0,93,86],
 [871,0,89,61],[x+50,0,70,y-76]],
 [[174,a,78,10],[715,b,79,10],[x-79,y,79,10],[x+187,y,70,10],[260,water-42,111,7],[588,water-53,128,8]],
 [[213,a-18,f],[x-39,y-19,f],[x+222,y-18,f],[757,b-18,f]],
 [L(54,a),R(902,b),U(x+83,y),D(280,f),D(710,f)],
 D(319,water-42),[646,water-53],[pipe(D(118,f),D(868,f),527)],water)
}
// The breached sea wall. Its casings provide narrow air pockets over
// channels. At high tide, every drop still has a pole to the upper shore.
function wharf(x,y,a,b,water){
 const f=496
 return plan([floor(f),[0,a,226,44],[740,b,220,44],[x,y,163,54],
 [0,0,71,85],[873,0,87,78],[382,0,152,y-69],[54,a+44,87,53],[796,b+44,62,43]],
 [[226,a,78,7],[654,b,86,8],[x-65,y,65,10],[x+163,y,65,10],[356,water-48,222,8]],
 [[269,a-21,f],[x-31,y-20,f],[x+193,y-20,f],[696,b-24,f]],
 [L(79,a),R(915,b),U(x+76,y),D(203,f),D(741,f)],D(458,water-48),[166,a],
 [pipe(D(363,f),D(608,f),517)],water)
}
// Descending wells. Offset, overlapping galleries make jumping back up
// possible on both flanks. Their centres are connected by a return pipe.
function well(x,w,a,b){
 const f=488
 return plan([floor(f),[0,106,x,55],[x+w,106,960-x-w,60],
 [124,a,x-38,46],[x+w-78,b,960-x-w-23,52],[x+66,377,w-116,59],
 [0,0,43,106],[902,0,58,106]],
 [[53,a,71,8],[859,b,82,8],[x,106,70,8],[x+w-75,106,75,8],[x-85,377,151,8],[x+w-50,377,133,8]],
 [[78,a-18,f],[892,b-18,f],[x+34,88,a],[x+w-36,88,b],[x-37,390,f],[x+w+39,390,f]],
 [U(128,106),D(480,f),R(783,b),L(179,a),U(830,106)],D(483,377),[292,a],
 [pipe(D(148,f),D(211,106),511)])
}
// Relay aerials. Shelves only connect to the lattice at the top. Thread
// through the hanging aerials or run across the canted rail at their feet.
function antenna(a,b,c,d,e){
 const f=492
 return plan([floor(f),[0,a,152,75],[822,b,138,58],[396,c,162,43],[244,d,79,54],[657,e,89,41],
  [0,0,64,86],[876,0,84,71],[431,c+43,92,92]],
 [[178,391,155,8],[612,381,181,7],[370,299,208,9]],
 [[183,Math.min(a,d)-18,f],[351,Math.min(c,d)-18,f],[601,Math.min(c,e)-18,f],[782,Math.min(e,b)-18,f]],
 [D(77,f),U(474,c),L(64,a),R(893,b),D(893,f)],D(278,d),[701,e],
 [pipe(D(202,f),D(754,f),518)])
}
// Processor racks. The four small crawl-through cabinets create a pair
// of overlapping square circuits with short returns behind the boards.
function racks(x,y,w,gap){
 const f=480,b=309,t=135
 return plan([floor(f),[0,b,x,57],[x+gap,b,960-x-gap,43],
 [x-111,b+57,68,90],[x+gap+65,b+43,71,104],
 [0,t,w,39],[960-w,t,w,41],[401,y,158,54],
 [w-147,t+39,84,111],[1012-w,t+41,95,109]],
 [[x,b,gap,8],[w,t,401-w,8],[559,t,401-w,8]],
 [[x+43,b-19,f],[x+gap-42,b-19,f],[w+35,t-18,b],[930-w,t-18,b]],
 [D(85,f),U(867,t),L(65,t),R(902,b),D(881,f)],D(463,y),[134,b],
 [pipe(D(x+13,f),D(164,t),518),pipe(D(756,t),D(x+gap+21,f),527)])
}
// Two broken circuit loops flank a vertical transfer bay. Use the low
// returns under the two plinths or the pole and grating through the centre.
function loop(x,y,b,h){
 const f=467
 return plan([floor(f),[0,b,335,52],[620,b,340,52],[x,y,163,h],
 [149,b+52,101,f-b-76],[697,b+52,94,f-b-76],[0,0,101,83],[848,0,112,76],
 [0,137,183,60],[777,137,183,60]],
 [[335,b,285,11],[183,137,113,7],[665,137,112,7],[x-73,y,73,7],[x+163,y,68,7]],
 [[360,y-19,f],[595,y-19,f],[235,116,b],[715,116,b]],
 [L(49,137),R(903,b),D(71,f),D(873,f),U(x+83,y)],D(859,137),[194,b],
 [pipe(D(294,f),D(110,b),505),pipe(D(640,f),D(824,b),511)])
}
// A broken spiral of fins on alternating sides of a heavy spine.
function fins(x,w,a,b,c){
 const f=487
 return plan([floor(f),[x,a,w,47],[x+30,a+47,w-66,f-a-71],[0,b,x-78,61],[x+w+81,c,879-x-w,59],
 [0,0,91,58],[869,0,91,47],[0,119,143,52],[802,105,158,76]],
 [[x-78,b,78,8],[x+w,c,81,8],[142,119,152,8],[671,105,131,8],[x-71,a,71,9],[x+w,a,75,9]],
 [[x-43,a-23,f],[x+w+41,a-18,f],[205,99,b],[743,84,c]],
 [D(107,f),U(849,105),L(55,b),R(899,c),D(866,f)],
 D(79,119),[x+w/2,a],[pipe(D(312,f),D(640,f),512)])
}
// Tunnels descend through a dense masonry cap into the lower service vault.
function vault(a,b,x,h){
 const f=483,y=107
 return plan([floor(f),[0,y,x,56],[x+113,y,847-x,54],[0,a,246,54],[713,b,247,44],
 [125,163,84,a-187],[802,161,76,b-185],[340,h,284,46],[430,h+46,110,f-h-70]],
 [[x,y,113,8],[246,a,91,9],[624,b,89,9]],
 [[290,211,f],[680,208,f],[x+58,y-18,h],[97,211,a],[913,211,b]],
 [L(71,y),D(791,f),U(907,y),L(68,a),R(913,b)],
 D(453,h),[611,y],[pipe(D(178,f),D(313,y),516),pipe(D(594,h),D(738,y),h+25)])
}
// Profiles, ordered along each subregion's axis. The optional flag
// mirrors the whole route, including pipe lips.
const rooms={
 hoist:[
 ['Anchor Pits',columns,[368,234,149,305,88]],
 ['Hoist Cabin',lift,[402,242,362,204]],
 ['Rising Flange',spine,[281,317,253,359,148]],
 ['Forked Brace',fins,[337,285,148,267,342],1],
 ['Compression Joint',cage,[339,247,255,341,121]],
 ['Tendon Shaft',spine,[338,234,253,365,88],1],
 ['Hanging Landing',hang,[318,180,245,154,164]],
 ['Service Hoist',lift,[540,222,352,216],1]],
 rigging:[
 ['Suspension Clamps',hang,[193,282,174,275,98]],
 ['Maintenance Cage',cage,[367,212,257,330,104]],
 ['Lateral Truss',antenna,[245,199,144,302,215],1],
 ['Drain Bearings',filter,[275,374,157,241]],
 ['Inverted Bridge',crypt,[424,213,98,142],1],
 ['Missing Span',hang,[143,217,329,139,176],1],
 ['Sway Brackets',columns,[176,264,119,211,52]],
 ['Counterstays',hang,[292,154,162,281,100]]],
 ridge:[
 ['Lower Ramparts',fins,[318,296,151,352,276]],
 ['Windbreak Cell',spine,[317,278,234,372,102],1],
 ['Abandoned Winch',lift,[443,219,332,147]],
 ['Rain Line',columns,[282,154,283,159,77],1],
 ['Cladding Gap',spine,[234,395,242,361,141]],
 ['Condenser Fins',fins,[365,202,125,260,343],1],
 ['Upper Parapet',lift,[357,232,354,216],1],
 ['Cloud Observatory',antenna,[234,120,105,206,293]]],
 cloister:[
 ['Processional Hall',crypt,[407,305,137,202]],
 ['Watch Vault',vault,[301,301,404,316]],
 ['Tomb Rail',crypt,[420,290,108,235],1],
 ['Shuttered Cloister',filter,[290,370,121,225],1],
 ['Collapsed Nave',columns,[273,227,189,326,124]],
 ['Storage Arcade',crypt,[387,258,149,177]],
 ['Quiet Trench',filter,[313,335,176,225]],
 ['Black Ossuary',vault,[278,337,452,264],1]],
 charcoal:[
 ['Drain Screens',filter,[284,387,139,230]],
 ['Valve Refuge',crypt,[403,224,121,152]],
 ['Settlement Basin',bay,[291,214,388,133,391]],
 ['Carbon Beds',filter,[269,422,187,225],1],
 ['Sediment Racks',racks,[289,117,308,378]],
 ['Return Channel',wharf,[412,143,265,274,366],1],
 ['Backwash Pipes',crypt,[438,338,113,246],1],
 ['Clarifier',cage,[307,339,247,351,93]]],
 wells:[
 ['Descending Well',well,[326,309,233,282]],
 ['Stone Vestibule',vault,[317,287,388,280],1],
 ['Amber Columns',columns,[121,201,167,318,102],1],
 ['Buried Arch',well,[296,344,301,241],1],
 ['Flooded Shrine',bay,[197,287,349,166,372]],
 ['Sinking Gallery',vault,[345,273,472,338]],
 ['Pump Descent',well,[357,261,251,305]],
 ['Ochre Reliquary',crypt,[408,254,137,191]]],
 aerial:[
 ['Feeder Mast',antenna,[293,272,113,171,266]],
 ['Relay Cabin',lift,[494,235,352,203],1],
 ['Dish Support',spine,[295,370,245,366,110]],
 ['Insulator Row',columns,[167,326,224,289,68]],
 ['Crossed Signals',hang,[209,238,123,171,118],1],
 ['Lightning Ground',antenna,[127,267,148,297,171],1],
 ['Beacon Platform',fins,[308,327,117,281,356]],
 ['Far Receiver',antenna,[198,283,106,271,246]]],
 lagoon:[
 ['Sunken Pier',wharf,[391,162,272,313,387]],
 ['Lighthouse Cell',lift,[420,226,371,221]],
 ['Submerged Port',bay,[231,272,371,144,378],1],
 ['Fractured Hull',wharf,[364,119,303,202,373],1],
 ['Intake Bay',bay,[223,317,415,127,394]],
 ['Service Locks',racks,[317,126,302,347],1],
 ['Witness Chamber',loop,[396,135,324,49]],
 ['Tidal Archive',wharf,[400,178,184,300,374]]],
 corrosion:[
 ['Ruptured Conduit',loop,[386,221,353,54],1],
 ['Isolation Booth',racks,[311,179,317,356]],
 ['Frayed Supports',hang,[229,301,277,166,131]],
 ['Blighted Lattice',cage,[314,297,248,304,127],1],
 ['Stranded Spindles',columns,[188,154,327,210,79]],
 ['Excision Lift',spine,[323,287,245,364,142],1],
 ['Sealed Junction',filter,[302,366,146,180]],
 ['Decay Chamber',well,[292,370,241,272]]],
 prisms:[
 ['Entrance Prism',loop,[395,142,303,68],1],
 ['Feedback Cell',cage,[344,285,241,351,102]],
 ['Mirrored Shaft',lift,[450,242,342,231]],
 ['Nested Frames',racks,[304,205,301,348],1],
 ['Inversion Axis',fins,[342,241,125,330,280]],
 ['Return Lattice',loop,[420,154,347,72]],
 ['Projection Grid',racks,[278,131,323,413]],
 ['Return Prism',loop,[371,201,314,57],1]],
 ferrite:[
 ['Index Loop',racks,[305,147,296,371]],
 ['Insulated Bank',vault,[264,295,385,293]],
 ['Coil Junction',cage,[340,238,232,329,133]],
 ['Capacitor Cells',racks,[321,212,307,331],1],
 ['Write Heads',columns,[159,237,168,271,88],1],
 ['Transfer Sleeve',lift,[495,226,343,158]],
 ['Deep Register',well,[276,377,259,285],1],
 ['Dormant Core',cage,[300,331,249,305,105],1]],
 switchboard:[
 ['Routing Chamber',racks,[279,116,301,395],1],
 ['Standby Node',loop,[409,164,315,39]],
 ['Selector Gates',filter,[293,373,169,198],1],
 ['Pin Array',antenna,[276,154,135,175,278]],
 ['Central Trunk',spine,[273,334,212,323,92]],
 ['Signal Splitter',loop,[388,187,354,71],1],
 ['Processor Bridge',racks,[292,170,313,378]],
 ['End Terminal',fins,[341,252,152,294,349],1]]
}
export function subRoom(s,i,degree){
 const [name,build,args,flip]=rooms[s.id][i]
 const p=build(...args)
 sections(p,s.id,i)
 p.name=name
 p.exits.length=degree
 if(i===1)p.shelter=p.cache
 if(i===7)p.pearl=p.cache
 if(i===6&&s.id==='wells')p.relic=p.cache
 p.fruits=[0,2,3,5,7].includes(i)?[p.food]:[]
 delete p.cache
 delete p.food
 if(flip){
  for(const span of [...p.solid,...p.ledges])span[0]=960-span[0]-span[2]
  for(const pole of p.poles)pole[0]=960-pole[0]
  for(const pt of [...p.exits,...p.fruits,...p.pipes.flat(),p.shelter,p.pearl,p.relic]){
   if(!pt)continue
   pt[0]=960-pt[0]
   if(pt[2]==='left')pt[2]='right'
   else if(pt[2]==='right')pt[2]='left'
  }
 }
 return p
}

// The repeated structures above are assembled differently at each site.
// x,y,w,h are measured in the unmirrored room. Insets block the lower
// route at selected seams. An absent slab turns a crosswalk into a jump.
function sections(p,id,i){
 const roof=(x,w,h)=>p.solid.push([x,0,w,h])
 const pier=(x,w,y)=>p.solid.push([x,y,w,p.solid[0][1]-y])
 const grate=(x,y,w)=>p.ledges.push([x,y,w,8])
 const breakFloor=(a,b)=>{
  const y=p.solid[0][1]
  p.solid[0]=floor(y,0,a)
  p.solid.push(floor(y,b,960-b))
 }
 switch(id+i){
  case 'hoist0': pier(441,88,388);break
  case 'hoist1': roof(287,62,90);grate(57,286,141);break
  case 'hoist2': pier(409,99,342);grate(108,261,113);break
  case 'hoist3': roof(383,138,95);grate(65,181,132);break
  case 'hoist4': pier(21,34,147);pier(905,45,193);break
  case 'hoist5': roof(71,160,52);grate(39,252,182);break
  case 'hoist6': breakFloor(394,512);grate(114,224,113);break
  case 'hoist7': roof(273,77,92);grate(301,228,151);break
  case 'rigging0': breakFloor(407,497);roof(637,90,158);break
  case 'rigging1': grate(42,241,82);grate(743,246,138);break
  case 'rigging2': roof(102,171,128);roof(658,96,90);breakFloor(398,570);break
  case 'rigging3': roof(367,83,107);grate(311,381,64);break
  case 'rigging4': pier(470,37,252);break
  case 'rigging5': roof(137,29,51);break
  case 'rigging6': pier(433,58,383);grate(23,341,143);break
  case 'rigging7': roof(260,104,87);roof(685,129,68);breakFloor(391,528);break
  case 'ridge0': grate(74,238,119);grate(820,220,140);break
  case 'ridge1': pier(475,55,324);grate(821,354,108);break
  case 'ridge2': roof(312,54,79);grate(679,349,182);break
  case 'ridge3': roof(113,57,188);grate(786,353,161);break
  case 'ridge4': roof(94,91,51);grate(402,192,141);break
  case 'ridge5': pier(422,112,302);grate(812,254,108);break
  case 'ridge6': roof(240,77,43);grate(126,279,104);break
  case 'ridge7': breakFloor(252,332);grate(749,222,150);break
  case 'cloister0': roof(134,37,281);roof(703,41,281);break
  case 'cloister1': roof(237,52,80);roof(739,68,57);break
  case 'cloister2': roof(145,40,266);roof(716,26,266);break
  case 'cloister3': roof(373,48,97);roof(551,47,97);break
  case 'cloister4': roof(239,93,165);roof(439,70,141);roof(649,70,249);break
  case 'cloister5': roof(138,44,234);pier(447,48,310);break
  case 'cloister6': roof(243,154,92);roof(538,126,98);break
  case 'cloister7': roof(227,132,60);pier(449,47,310);break
  case 'charcoal0': roof(379,68,115);roof(523,44,115);break
  case 'charcoal1': roof(155,77,172);grate(303,340,61);grate(581,340,76);break
  case 'charcoal2': p.solid.push([421,217,111,123]);break
  case 'charcoal3': pier(426,79,289);grate(60,405,62);break
  case 'charcoal4': roof(61,229,58);roof(664,223,58);break
  case 'charcoal5': p.solid.push([429,198,55,137],[513,198,55,137]);break
  case 'charcoal6': roof(158,29,314);break
  case 'charcoal7': pier(397,142,308);grate(78,193,125);break
  case 'wells0': grate(244,190,121);grate(604,190,125);break
  case 'wells1': roof(151,92,52);pier(363,56,324);break
  case 'wells2': roof(162,35,62);roof(455,66,92);roof(623,104,155);break
  case 'wells3': pier(578,73,319);grate(397,264,119);break
  case 'wells4': roof(97,118,93);roof(618,177,83);grate(382,438,159);break
  case 'wells5': pier(376,44,384);pier(534,50,384);grate(50,264,176);break
  case 'wells6': roof(418,120,214);grate(396,314,115);break
  case 'wells7': roof(155,88,193);roof(760,49,188);grate(300,366,65);break
  case 'aerial0': pier(449,62,361);grate(409,384,137);break
  case 'aerial1': grate(700,352,122);roof(322,58,61);break
  case 'aerial2': grate(647,114,160);grate(623,363,98);break
  case 'aerial3': breakFloor(451,545);grate(43,316,126);break
  case 'aerial4': breakFloor(391,513);grate(154,338,86);break
  case 'aerial5': pier(456,37,306);grate(41,313,147);break
  case 'aerial6': roof(356,222,48);grate(739,183,129);break
  case 'aerial7': grate(35,342,108);grate(365,384,93);grate(506,384,97);break
  case 'lagoon0': roof(131,189,177);grate(355,259,197);break
  case 'lagoon1': roof(321,89,90);grate(697,371,219);break
  case 'lagoon2': p.solid.push([431,228,86,101]);grate(36,337,137);break
  case 'lagoon3': grate(369,393,197);grate(816,344,121);break
  case 'lagoon4': roof(669,38,187);p.solid.push([410,238,98,38]);break
  case 'lagoon5': pier(437,68,267);roof(300,101,57);break
  case 'lagoon6': roof(139,72,56);grate(425,226,108);break
  case 'lagoon7': p.solid.push([413,232,92,51]);roof(640,42,226);break
  case 'corrosion0': roof(258,47,198);roof(667,49,62);break
  case 'corrosion1': roof(67,73,55);roof(490,84,120);break
  case 'corrosion2': breakFloor(235,354);roof(154,122,148);break
  case 'corrosion3': pier(411,103,307);grate(723,209,146);break
  case 'corrosion4': roof(629,111,114);roof(14,116,98);pier(298,28,408);break
  case 'corrosion5': roof(481,65,166);grate(50,240,152);break
  case 'corrosion6': roof(457,60,74);pier(425,42,222);break
  case 'corrosion7': roof(440,63,257);grate(360,349,156);break
  case 'prisms0': pier(488,63,304);grate(411,224,142);break
  case 'prisms1': roof(365,220,47);grate(51,237,105);grate(803,237,104);break
  case 'prisms2': roof(260,60,90);roof(686,57,51);grate(288,202,107);break
  case 'prisms3': pier(443,67,297);roof(431,102,98);break
  case 'prisms4': pier(385,116,225);roof(66,89,61);break
  case 'prisms5': roof(277,64,199);roof(625,46,202);break
  case 'prisms6': grate(424,232,110);grate(432,391,90);break
  case 'prisms7': roof(239,63,35);roof(714,59,39);grate(373,411,230);break
  case 'ferrite0': roof(42,91,70);roof(204,70,70);roof(375,92,70);break
  case 'ferrite1': roof(278,157,52);pier(348,48,339);break
  case 'ferrite2': pier(501,46,291);grate(43,204,157);break
  case 'ferrite3': roof(410,142,124);grate(418,374,119);break
  case 'ferrite4': roof(247,79,161);roof(461,68,98);roof(672,69,189);break
  case 'ferrite5': roof(437,69,43);grate(798,342,146);break
  case 'ferrite6': pier(382,43,437);grate(392,197,159);break
  case 'ferrite7': roof(167,73,64);roof(715,70,64);grate(132,204,105);break
  case 'switchboard0': roof(431,91,53);grate(382,228,183);break
  case 'switchboard1': pier(421,87,311);grate(411,236,97);break
  case 'switchboard2': roof(341,75,145);roof(565,47,145);break
  case 'switchboard3': pier(426,100,353);grate(415,392,123);break
  case 'switchboard4': grate(93,243,119);grate(802,364,118);break
  case 'switchboard5': roof(224,96,62);roof(642,77,62);grate(452,291,121);break
  case 'switchboard6': roof(390,181,81);pier(458,52,314);break
  case 'switchboard7': roof(701,72,51);grate(51,226,167);break
 }
}
