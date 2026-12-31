import {subregion} from './subregions.js'
// Region IDs stay constant across languages and the three shelters in each region.
const scenes=['willow', 'flywheel', 'viaduct', 'moorings', 'sluice', 'tinbogs', 'saltwind', 'abbey', 'scaffold', 'helix', 'saffron', 'basalt']
export function dream(region,index,hero){
 if(['glider','stoat','otter','galago'].includes(hero)){
  // The four habitats are moss, foundry, water and high-elevation ruins.
  const habitat=[0,1,1,3,2,0,2,3,3,1,0,2,0,2,1,1,3,0,2,3][region]??0
  return 'assets/dreams/'+hero+'-'+habitat+'.webp'
 }
 if(region>=12)return 'assets/frontier/dream'+(region-12)+'.webp'
 return 'assets/dreams/'+(subregion(region,index)?.id||scenes[region]||scenes[0])+'.webp'
}
let cached
export function prepareDream(region,index,hero){
 const url=dream(region,index,hero)
 if(cached?.getAttribute('src')!==url){
  cached=new Image()
  cached.decoding='async'
  cached.src=url
 }
 return url
}
