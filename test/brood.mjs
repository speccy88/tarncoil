import {test} from 'node:test'
import assert from 'node:assert/strict'
import {drawCubs,names} from '../dist/brood.js'

test('The cubs run onto both dry banks, settle independently and stay separate from pet gliders',()=>{
 assert.deepEqual(names,['Pip','Mica','Lume'])
 for(const side of [-1,1]){
  const origin=480+side*116,bank=side<0?295:317
  const pose=t=>{
   const positions=[]
   let depth=0,pixels=0
   const c={save(){depth++},restore(){depth--},translate(x,y){positions.push((x-origin)*side);assert.equal(y,bank)},
    scale(x,y){assert(x===y&&x>.5&&x<.8)},fillRect(...args){assert(args.every(Number.isFinite));pixels++}}
   drawCubs(c,origin,bank,side,t)
   assert.equal(depth,0);assert(pixels>0)
   assert.equal(positions.length,3)
   assert(positions[0]>-10&&positions[2]<140)
   assert(positions[1]-positions[0]>=35&&positions[2]-positions[1]>=35)
   return positions
  }
  const start=pose(0),middle=pose(.63),rest=pose(3)
  assert(start.every((x,i)=>x>middle[i]&&middle[i]>=rest[i]))
  assert.deepEqual(rest,pose(5))
 }
})
