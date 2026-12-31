import {french} from './locale.js'
// Each shrine occupies a dead-end chamber. Its relic is permanent and
// doesn't use a hand, a currency or a shelter inventory slot.
export const abilities=[
 ['leap',14,15,852,229,'#ffcb59','↟','Double saut','Double jump','Saute à nouveau en l’air.','Jump again in midair.'],
 ['gill',13,15,102,316,'#66e4ff','≈','Branchies','Gills','Nage et respire sous l’eau.','Swim faster and breathe underwater.'],
 ['rush',6,15,878,165,'#ff8862','»','Élan','Momentum','Cours sans changer de direction.','Keep running in one direction.'],
 ['hook',15,15,108,172,'#8affb2','⤴','Grappin','Grapple','En saut, maintiens Haut près d’une perche.','Hold Up near a pole in midair.'],
 ['light',16,14,345,232,'#fff9bc','✧','Prisme','Prism','Éclaire les salles et révèle les passages cachés.','Light dark rooms and reveal hidden paths.'],
 ['veil',17,15,854,260,'#dd9bff','◈','Voile','Veil','Accroupis-toi pour passer inaperçu.','Crouch to hide in the open.']
].map(([id,region,room,x,y,color,icon,fr,en,f,e])=>({id,region,room,x,y,color,icon,name:french?fr:en,skill:french?f:e}))
export const statue=r=>!r||r.den?null:abilities.find(a=>a.region===r.region&&a.room===r.index)??null
const byId=Object.fromEntries(abilities.map(a=>[a.id,a]))
// Every outward crossing into a new district has a matching return.
// Branches rejoin only after the earlier of their relics has been found.
const seals={
 '0/12':'leap','4/13':'leap','2/15':'rush','3/16':'hook',
 '7/17':'light','9/18':'veil','11/19':'veil','12/13':'gill','13/14':'gill',
 '15/16':'light','17/18':'veil','13/19':'veil',
 '0/1':'leap','0/4':'leap','1/2':'rush','1/5':'gill','1/7':'light',
 '2/3':'hook','2/8':'light','3/10':'hook','4/5':'gill','4/11':'veil',
 '5/6':'gill','6/7':'light','6/11':'veil','7/8':'light','8/9':'veil','10/11':'veil'
}
export function chamber(r,e){
 return e&&r.region===e.to?abilities.find(a=>a.region===e.to&&a.room===e.room):undefined
}
export function locked(state,r,e){
 if(!e||!r||r.den||state?.god||state?.visited?.includes(e.dest))return null
 const vault=chamber(r,e)
 if(vault){
  const i=abilities.indexOf(vault)
  return abilities.slice(0,i).find(x=>!state?.abilities?.includes(x.id))||null
 }
 const a=r.region,b=e.to
 let id
 if(a!==b)id=seals[a<b?a+'/'+b:b+'/'+a]
 else if(a===0&&e.room===12)id='leap'
 else if(e.room===14||e.room===15||e.room>=16&&e.room%8===7)
  id=abilities[(a+e.room)%abilities.length].id
 return !id||state?.abilities?.includes(id)?null:byId[id]
}
export function nextAbility(state){
 return abilities.find(a=>!state.abilities?.includes(a.id))
}

export const sealPath={
  '↟':'M-5-2 0-7 5-2M-5 3 0-2 5 3M0-6V7',
  '≈':'M-7-2Q-4-5 0-3T7-4M-7 4Q-4 1 0 3T7 2',
  '»':'M-6-5-1 0-6 5M1-5 6 0 1 5',
  '⤴':'M-7 5H-2Q3 5 3-1V-6M-2-1 3-6 7-1',
  '✧':'M0-8Q1-1 8 0Q1 1 0 8Q-1 1-8 0Q-1-1 0-8Z',
  '◈':'M0-7 7 0 0 7-7 0ZM0-2 2 0 0 2-2 0Z'
}
