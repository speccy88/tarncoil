import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {denIndices,makeDen,regions} from '../dist/world.js'
import {subregion} from '../dist/subregions.js'
import {dream} from '../dist/dreams.js'

test('All 72 shelters use their own region or subregion illustration',()=>{
 const files=new Map(),ids=new Set()
 for(const [region,{name}] of regions.entries()){
  const base=dream(region)
  for(const room of denIndices(region)){
   const area=subregion(region,room)
   const den=makeDen(region,room)
   ids.add(den.id)
   assert.equal(den.subregion?.id,area?.id)
   const path=dream(den.region,den.index)
   if(area){
    assert.notEqual(path,base,area.name)
    assert.equal(path,dream(region,area.start))
   }else assert.equal(path,base,name)
   if(!files.has(path)){
    const file=readFileSync(new URL('../dist/'+path,import.meta.url))
    assert.equal(file.toString('ascii',8,12),'WEBP')
    files.set(path,createHash('sha256').update(file).digest('hex'))
   }
  }
 }
 assert.equal(ids.size,72)
 assert.equal(files.size,32)
 assert.equal(new Set(files.values()).size,32)
})

test('Each new species has four distinct sleeping scenes and every shelter can resolve one',()=>{
 const hashes=new Set()
 for(const id of ['galago','glider','stoat','otter']){
  const paths=new Set(regions.flatMap((_,r)=>denIndices(r).map(i=>dream(r,i,id))))
  assert.equal(paths.size,4)
  for(const file of paths){
   assert(file.includes(id))
   const data=readFileSync(new URL('../dist/'+file,import.meta.url))
   assert.equal(data.toString('ascii',8,12),'WEBP')
   hashes.add(createHash('sha256').update(data).digest('hex'))
  }
 }
 assert.equal(hashes.size,16)
})
