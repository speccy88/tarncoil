import {french,t} from './locale.js'
import {nextAbility,sealPath} from './abilities.js'
import {task} from './signal.js'
import {roomName,roomId} from './world.js'
import {plateFor,puzzleAt,rubbed,solve,symbolName,symbols} from './engravings.js'

const local=(en,fr)=>french?fr:en
const tile=(d,x=0,y=0)=>'<path transform="translate('+x+' '+y+')" d="'+d+'"/>'
const svg=(w,body)=>'<svg aria-hidden="true" viewBox="'+[-w/2,-w/2,w,w].join(' ')+'" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>'
const pos=k=>[k%2?14:-14,k>1?14:-14]
function grid(q,trace=false){
 let body='<rect x="-27" y="-27" width="54" height="54" rx="5" fill="#0c1821" stroke-width=".7"/>'
 if(!trace)body+=[...q.corners].map((s,i)=>tile(symbols[s],...pos(i))).join('')
 else {
  // A numbered trail lets a path visit the same corner twice.
  const coords=[...q.order].map(pos)
  body+='<polyline opacity=".7" points="'+coords.join(' ')+'"/>'
  for(const k of '0123'){
   const [x,y]=pos(k),numbers=[]
   for(let i=0;i<q.order.length;i++)if(q.order[i]===k)numbers.push(i+1)
   body+='<circle cx="'+x+'" cy="'+y+'" r="10" fill="#142029" stroke-width=".7" opacity="'+(numbers.length?1:.28)+'"/>'
   body+='<text x="'+x+'" y="'+(y+3.5)+'" text-anchor="middle" stroke="none" fill="currentColor" font-family="sans-serif" font-size="'+(numbers.length>1?8:10)+'">'+numbers.join('·')+'</text>'
  }
 }
 return svg(56,body)
}
export function packPlate(g,d){
 const a=nextAbility(g.state)
 if(!a||g.god)return
 const q=plateFor(a),ready=rubbed(g.state,q)
 const found=g.state.visited.includes(roomId(q.region,q.room))
 const row=document.createElement('div')
 row.className='fieldEtching'
 row.style.setProperty('--metal',a.color)
 const job=task(g)
 const name=found?t(roomName(q.region,q.room)):local('Engraving','Gravure')
 row.innerHTML=(ready?grid(q):svg(32,tile(sealPath[q.previous?.icon||a.icon])))+
  '<div><strong>'+job.title+'</strong><span>'+job.text+'</span></div>'
 if(ready)row.setAttribute('aria-label',name+' · '+[...q.corners].map(k=>symbolName[k]).join(', '))
 d.append(row)
}
export function showDial(g,e,modal,back){
 const q=puzzleAt(g,e)
 if(!q)return back()
 const title=local('Chamber lock','Serrure de la chambre')
 const found=g.state.visited.includes(roomId(q.region,q.room))
 const label=found?t(roomName(q.region,q.room)):local('Engraving','Gravure')
 if(!rubbed(g.state,q)){
  modal(title,local('Missing engraving','Gravure manquante')+' · '+label+'. '+q.recall,[['Back',back]],back)
  return
 }
 const tip=local('Follow the numbers on the right. Choose the matching symbols on the left.','Suis les numéros à droite. Choisis les symboles aux mêmes endroits à gauche.')
 modal(title,'',[],back)
 const d=document.getElementById('dialog')
 d.classList.add('dial');d.style.setProperty('--metal',q.tool.color)
 d.innerHTML+='<div class="lockPair"><div>'+grid(q)+'<span>'+label+'</span></div><div>'+grid(q,true)+'<span>'+t(g.current.name)+'</span></div></div><div class="traceStatus" role="status">'+tip+'</div><div class="dialInput"></div><div class="dialKeys"></div>'
 const input=d.querySelector('.dialInput'),keys=d.querySelector('.dialKeys'),status=d.querySelector('.traceStatus')
 let answer=''
 function render(){
  input.innerHTML=[...q.order].map((_,i)=>svg(24,answer[i]?tile(symbols[answer[i]]):'<circle r="2" opacity=".6"/>')).join('')
 }
 function push(i){
  answer+=i;status.textContent=tip
  if(answer.length===q.order.length){
   if(solve(g,e,answer))return back()
   answer=''
   status.textContent=local('The latch held. Check the starting corner.','Le loquet résiste. Vérifie le coin de départ.')
   g.emit('sound','land')
  }else g.emit('sound','select')
  render()
 }
 function button(node,text,fn,cls){
  const b=document.createElement('button')
  b.className=cls;b.onclick=fn;b.textContent=text;node.appendChild(b)
  return b
 }
 for(const i of '0123'){
  const b=button(keys,'',()=>push(i),'stamp')
  b.setAttribute('aria-label',symbolName[i]);b.innerHTML=svg(24,tile(symbols[i]))
 }
 keys.onkeydown=ev=>{
  if(!['ArrowLeft','ArrowRight'].includes(ev.key))return
  ev.preventDefault()
  keys.children[([...keys.children].indexOf(ev.target)+(ev.key==='ArrowLeft'?3:1))%4].focus()
 }
 const bottom=document.createElement('div');bottom.className='lockNav';d.append(bottom)
 button(bottom,local('Clear','Effacer'),()=>{answer='';status.textContent=tip;render()},'btn')
 button(bottom,t('Back'),back,'btn')
 render()
 keys.firstChild.focus({preventScroll:true})
}
