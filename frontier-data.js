// English name, French name, code, accent, palette, landscape, portal region, required ability
export const frontierData=[["Orchard Spillway","Déversoir des vergers","OS","9df2a4","ebf9c8 9fde91 63937c 3a6762 264143 0b151e 427561 9df2a4","overgrown greenhouse dam, lush vines and cascades",0,"leap"],
 ["Glass Coast","Côte de verre","GC","7cdfee","fdffed 94e4ee 5a9ac0 365396 16294c 081224 3d638d 89effd","sea glass cliffs, waves, marine caves and siphons",4,"leap"],
 ["Magnetic Rail","Voie magnétique","MR","ffb178","ffeaca f8ad87 bd7965 804253 472d39 170f19 8c5156 ffb178","sunset desert train yard, magnetic suspended trains",10,null],
 ["Hollow Foundry","Fonderie creuse","HF","fc8666","ffcea1 ff8d52 a95d50 753343 392533 120f1d 7e4257 ff8965","magma, bronze casting towers, fiery cauldrons",2,"rush"],
 ["Aurora Spires","Flèches boréales","AS","95d7ff","ecffff a7dcff 889ed1 3d4885 282342 100d27 64669b 95d7ff","high glacier spires, aurora, blizzards, windy shafts",3,"hook"],
 ["Mirror Marsh","Marais des reflets","MM","c8b0ff","ffe9f7 d89ecc 987cb6 504071 302552 100e20 71568a dac1ff","misty violet mushroom forest, jellyfish lights above the bog",7,"light"],
 ["Signal Abyss","Abîme du signal","SA","80ffe7","c3f7f4 56e8e7 318eac 294679 202944 070b21 385489 80ffe7","dark abandoned submarine computer, luminous cybernetic ruins",9,"veil"],
 ["Ivory Catacombs","Catacombes d’ivoire","IC","ffdfa5","fffad6 e4ccad b39987 745a69 493947 19121d 8e7176 ffdfa5","enormous bone caverns, fossils and ancient sculpted tombs",11,"veil"]]

import {chamberNames} from './frontier-names.js'
export const additions=frontierData.map(([name,fr,code,col,palette],j)=>({
 name,fr,code,color:'#'+col,palette:palette.split(' ').map(c=>'#'+c),
 names:chamberNames[j].map(pair=>pair[0])
}))

// Four linked districts per province. Some passages lead into spurs
// branching off the main route. The two vaults are accessed through pipes.
export const extensions=additions.map((def,j)=>{
 const axis=j%3===0, dir=j===3||j===7?-1:1
 const rowOffset=[[0,1,0,-1],[0,-1,0,1],[0,0,1,1],[0,1,1,0],[0,-1,-1,-2],[0,0,-1,0],[0,1,2,2],[0,-1,-1,0]][j]
 const xy=def.names.map((_,n)=>{
  const y=n>>2,x=(n%4)+rowOffset[y]
  return axis?[y*dir,x]:[x*dir,y*(j%2?-1:1)]
 })
 const links=[]
 for(let k=0;k<16;k+=4)links.push([k,k+1],[k+1,k+2])
 for(let k=0;k<12;k+=4)links.push([k+2,k+3])
 for(let k=0;k<12;k+=4){
  const across=[]
  for(let a=k;a<k+4;a++)for(let b=k+4;b<Math.min(14,k+8);b++){
   if(Math.abs(xy[a][0]-xy[b][0])+Math.abs(xy[a][1]-xy[b][1])===1)across.push([a,b])
  }
  links.push(across[0])
  if(across.length>1)links.push(across.at(-1))
 }
 links.push([10,15])
 return {xy,links}
})
export const passages=[[12,4,13,4],[13,8,14,4],[15,4,16,4],[17,4,18,4],[13,12,19,4]]
// Old-room endpoints use the existing floor height, after any expansion.
export const entries=[[650,211],[863,243],[370,359],[1200,128],[707,249],[574,108],[223,140],[840,460]]
