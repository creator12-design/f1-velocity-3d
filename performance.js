// Existing saved values 0..3 retain their meaning.
const profiles=[
 ['Ultra Low',.55,2,100,0,0,0,1,0],
 ['Low',.7,4,145,0,0,0,1,1],
 ['Medium',.8,7,215,0,0,0,2,2],
 ['High',1,10,295,1024,320,2,4,3],
 ['Ultra',1.25,13,375,2048,512,4,8,4]
]
export function profile(quality){
 const [name,scale,rows,range,shadow,reflection,samples,anisotropy,detail]=profiles[+quality+1]
 return {name,scale,rows,range,shadow,reflection,samples,anisotropy,detail}
}
export function suggest(mobile){
 const small=navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2
 return small?-1:mobile?0:1
}
export function governor(mobile){
 let low=0,high=0,cooldown=2
 return fps=>{
  if(cooldown>0){cooldown--;return 0}
  low=fps<(mobile?29:48)?low+1:0
  high=fps>(mobile?44:57)?high+1:0
  const direction=low>=2?-1:high>=8?1:0
  if(direction){low=high=0;cooldown=direction<0?4:10}
  return direction
 }
}
export function dashboard(el){
 let load=0,total=0,n=0,last=0
 return {
  ready(){load=performance.now()},
  reset(){n=total=last=0},
  sample(dt,view,race,fps){
   n++;total+=dt
   if(el.hidden||total-last<.35)return
   last=total
   const s=view.stats()
   const mem=performance.memory?.usedJSHeapSize
   el.textContent=[
    s.name+'  '+Math.round(s.scale*100)+'%',
    fps+' FPS   AVG '+(n/total).toFixed(1),
    (dt*1000).toFixed(1)+' ms/frame',
    s.calls+' draws   '+s.triangles.toLocaleString()+' tris',
    (race.cars.length-1)+' AI   '+s.particles+' particles',
    'Menu '+(load/1000).toFixed(2)+' s',
    mem?'JS heap '+(mem/1048576).toFixed(1)+' MB':'JS heap unavailable'
   ].join('\n')
  }
 }
}
