import test from 'node:test'
import assert from 'node:assert/strict'

test('Deferred portrait draws retain five independent sprites even after game rendering',async()=>{
 const {forms}=await import('../dist/forms.js')
 globalThis.document={createElement(){
  const canvas={getContext(){return {canvas,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(image){canvas.pixels=image.data}}}}
  return canvas
 }}
 try{
  const {createPlayer,drawPlayer}=await import('../dist/player.js?portrait')
  function paint(id,i){
   const ctx={save(){},restore(){},drawImage(source){this.source=source}}
   const p=createPlayer(57,54)
   Object.assign(p,{hero:id,grounded:true,facing:1,stride:i*.5})
   drawPlayer(ctx,p,1.2+i)
   return {ctx,snapshot:ctx.source.pixels.slice()}
  }
  const cards=Object.keys(forms).map(paint)
  paint('wanderer',7)
  assert.equal(new Set(cards.map(a=>a.ctx.source)).size,5)
  for(const {ctx,snapshot} of cards)assert.deepEqual(ctx.source.pixels,snapshot)
 }finally{delete globalThis.document}
})
