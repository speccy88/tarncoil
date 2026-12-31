// One upright sign on the entrance, hatch, maps and travel button.
// Flat polygons keep the roof and the light legible at map scale.
export const hatchSign=r=>({x:346+r.throat-15,y:283})
const rim=[
 ['#130f19',[-12,1, 0,-12, 5,-7, 5,-10, 10,-10, 10,-1, 13,2, 10,5, 10,11, -10,11, -10,5, -13,2]],
 ['#ffc06a',[6,-9,9,-9,9,0,6,-2]],
 ['#ffe1a3',[-12,2,0,-10,12,2,10,4,0,-6,-10,4]],
 ['#ffb857',[-8,2,0,-6,8,2,8,9,-8,9]]
]
const open=[...rim,
 ['#492325',[-6,3,0,-3,6,3,6,7,-6,7]],
 ['#ffcc65',[-2.5,1,2.5,1,2.5,7,-2.5,7]],
 ['#fff4b2',[-1.5,2,1.5,2,1.5,6,-1.5,6]]]
const saved=[...rim,
 ['#ffdc8b',[-8,2,0,-6,8,2,8,9,-8,9]],
 ['#391b20',[-6,3,-4,1,-1,4,4,-1,6,1,-1,8]]]
const shut=[...rim,
 ['#391b20',[-5,2,-3,2,-3,0,-1,-2,1,-2,3,0,3,2,5,2,5,8,-5,8]],
 ['#ffe9aa',[-1,2,-1,0,1,0,1,2]],
 ['#ffe9aa',[-1,4,1,4,1,6,-1,6]]]
export function cabinIcon(isSaved=false){
 return (isSaved?saved:open).map(([fill,p])=>'<polygon fill="'+fill+'" points="'+p.join(' ')+'"/>').join('')
}
export function cabin(c,x,y,size,isSaved=false,sealed=false){
 c.save();c.translate(x,y);c.scale(size/24,size/24)
 for(const [color,p] of sealed?shut:isSaved?saved:open){
  c.fillStyle=color
  c.beginPath();c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath();c.fill()
 }
 c.restore()
}
