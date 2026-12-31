// Run node bundle.mjs with esbuild 0.27.3 on PATH after changing dist/*.js.
// Keep source modules for direct testing. Serve one fingerprinted module so
// an installed game cannot mix cached physics and new controls on update.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,readdirSync,unlinkSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('dist/',import.meta.url)))
const hash=data=>createHash('sha256').update(data).digest('hex').slice(0,12)
const code=execFileSync(process.env.ESBUILD_BINARY_PATH||'esbuild',[
 'main.js','--bundle','--format=esm','--target=safari16,chrome110','--minify',
 '--charset=utf8','--log-level=warning'
],{maxBuffer:8*1024*1024})
const filename='play-'+hash(code)+'.js'
let html=readFileSync('index.html','utf8')
if(!html.includes('<script id="play"'))throw Error('Missing entry point')
html=html.replace(/(<script id="play"[^>]*src=")[^"]+"/,'$1'+filename+'"')
for(const f of ['ui.css','map.css','title.js']){
 html=html.replace(new RegExp('"'+f.replace('.','\\.')+'(?:\\?v=[\\da-f]+)?"'),'"'+f+'?v='+hash(readFileSync(f))+'"')
}
writeFileSync(filename,code)
writeFileSync('index.html',html)
for(const old of readdirSync('.'))if(/^play-[\da-f]{12}\.js$/.test(old)&&old!==filename)unlinkSync(old)
console.log(filename,code.length+' bytes')
