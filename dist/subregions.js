// Each section has a permanent ID range independent of its position on the atlas.
// A room in a section uses its parent region for travel and save slots.
// Coordinates are in the local grid, increasing east and down.
const rows=[
 ['hoist','Hoist Spine',8,16,'b3f6e8','d1f6f9 89b0b7 608c9d 496671 304451 0c121d 344553 9cffe8',
  [[7,5],[6,5],[7,4],[7,3],[8,3],[7,2],[7,1],[8,2]],'01 02 23 34 35 45 56 47'],
 ['rigging','Cable Pass',8,24,'e9b5ff','f5e8ff b194c6 86679e 635378 372b4b 140e21 52415f f98dde',
  [[7,0],[6,0],[5,0],[4,-1],[4,0],[3,0],[2,-1],[5,-1]],'01 12 24 34 45 56 27 37'],
 ['ridge','Windbreak Ridge',8,32,'ffd3aa','fff0cd efb092 d1847c a56566 644559 180f25 5d434d ffd4a4',
  [[-1,2],[-1,1],[-1,0],[-1,-1],[-1,-2],[0,-2],[1,-2],[0,-3]],'01 12 23 34 45 56 57'],
 ['cloister','Sunken Cloister',7,16,'aabaff','c1caee 7576b4 575f91 373b63 212840 090c1b 34324c 9dbfff',
  [[6,3],[6,4],[7,4],[8,4],[9,4],[10,4],[11,3],[9,5]],'01 12 23 34 45 56 47'],
 ['charcoal','Charcoal Beds',11,16,'cad880','ced69b 97945e 74724d 524e3b 36372b 101115 484338 d2e693',
  [[2,5],[1,5],[0,5],[-1,5],[-1,6],[0,6],[1,6],[-2,6]],'01 12 23 34 45 56 25 47'],
 ['wells','Amber Wells',11,24,'ffde7e','ffecad e4af54 b57832 794029 432626 110f18 50363c ffd871',
  [[2,6],[2,7],[3,7],[3,8],[3,9],[4,9],[4,10],[2,9]],'01 12 23 34 45 56 47'],
 ['aerial','Radio Crown',3,16,'f5bcdf','fff5d4 dfb1dd b390c7 8b649b 4d416e 141326 5c496e ffbf9c',
  [[3,-1],[2,-1],[3,-2],[3,-3],[4,-3],[3,-4],[3,-5],[4,-5]],'01 02 23 34 35 45 56 67'],
 ['lagoon','Tidal Laboratory',6,16,'8cefff','eaffff 97e0ed 76b8d0 4281a2 2c526e 0c1c2e 34617a 7afff6',
  [[6,2],[7,2],[8,2],[8,1],[9,1],[9,2],[10,2],[10,1]],'01 12 23 34 45 25 56 67'],
 ['corrosion','Corroded Lattice',9,16,'a9afff','ddddff 8584c3 55529b 393770 232252 0e0920 3a3359 959bff',
  [[5,4],[6,4],[6,3],[7,3],[7,2],[7,1],[6,1],[8,2]],'01 12 23 34 45 56 47'],
 ['prisms','Prism Stacks',9,24,'ffbe8e','ffe2bd de8667 c56655 8b3a45 66283c 190f23 613742 ffba76',
  [[0,4],[-1,4],[-2,4],[-2,3],[-2,2],[-2,1],[-1,1],[-3,2]],'01 12 23 34 45 56 47 13'],
 ['ferrite','Ferrite Archives',9,32,'88fadd','c4fff0 62d2bf 3eaaa2 346d76 204451 0b1424 305863 a2ffe5',
  [[4,1],[5,1],[6,0],[6,-1],[5,-1],[5,0],[4,0],[7,-1]],'01 15 52 23 34 45 56 37'],
 ['switchboard','Switchboard',9,40,'ff946a','ffd9aa f37859 bc4350 892837 521b32 180b1f 653645 ffa464',
  [[0,0],[0,-1],[1,-1],[2,-1],[3,-1],[3,-2],[2,-2],[4,-2]],'01 12 23 34 45 56 36 57']
]
export const subregions=rows.map(([id,name,region,start,color,palette,xy,edges],n)=>({
 id,name,region,start,count:8,color:'#'+color,palette:palette.split(' ').map(c=>'#'+c),xy,
 links:edges.split(' ').map(pair=>[+pair[0],+pair[1]]),firstId:192+n*8,denId:324+n
}))
export function subregion(region,index){
 return index>=16?subregions.find(s=>s.region===region&&index>=s.start&&index<s.start+s.count)||null:null
}
