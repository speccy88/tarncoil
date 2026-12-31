import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const root=new URL('../dist/',import.meta.url)
const page=readFileSync(new URL('index.html',root),'utf8')
const manifest=JSON.parse(readFileSync(new URL('site.webmanifest',root),'utf8'))
const entries=[...page.matchAll(/(?:href|src)="([^"#]+)"/g)].map(m=>m[1])
function localUrl(path){
 const dst=new URL(path,root)
 assert(dst.href.startsWith(root.href),path)
 assert(existsSync(dst),path)
 return dst
}
test('Launch files, app icons and styles resolve within a project subdirectory',()=>{
 assert.equal(manifest.name,'Rust & Dusk')
 assert(page.includes('<title>'+manifest.name.replace("&","&amp;")+'</title>'))
 for(const path of [...entries,manifest.start_url,manifest.id,manifest.scope])localUrl(path)
 const icons=page.split('\n').filter(s=>s.includes('rel="apple-touch-icon"')).map(s=>({src:s.match(/href="([^"]+)"/)[1],sizes:s.match(/sizes="(\d+x\d+)"/)?.[1]||'180x180'}))
 assert.equal(icons.length,5)
 for(const {src,sizes} of [...icons,...manifest.icons]){
  const bytes=readFileSync(localUrl(src))
  assert.equal(bytes.toString('ascii',1,4),'PNG')
  assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),sizes)
 }
})
test('Launch page loads the bundled release and matching title and stylesheets',()=>{
 const files=entries.filter(v=>/^(play-|ui\.css|map\.css|title\.js)/.test(v))
 assert.equal(files.length,4)
 for(const path of files){
  const h=createHash('sha256').update(readFileSync(localUrl(path))).digest('hex').slice(0,12)
  assert(path.includes(h),path)
 }
})

test('The installed app and the nine outlined title glyphs match the launch screen',()=>{
 const logo=readFileSync(new URL('title.js',root),'utf8')
 assert.equal(manifest.short_name,manifest.name)
 assert(page.includes('apple-mobile-web-app-title" content="Rust &amp; Dusk"'))
 assert(page.includes('aria-label="Rust &amp; Dusk"'))
 assert(!logo.includes('<text'))
 const letters=[...logo.matchAll(/<path transform="translate\(([\d.]+) 155\) scale\(/g)]
 assert.equal(letters.length,9)
 const starts=letters.map(a=>Number(a[1]))
 assert(starts.every((x,i)=>x>=0&&x<680&&(!i||x>starts[i-1])))
})
