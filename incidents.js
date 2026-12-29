import {impact,clamp,LIMIT,barriers} from './vehicle.js'

// Track coordinates are periodic in z. Use the same planar contact solver
// for adjacent cars and lapped traffic. Never apply an impulse to suspension.
function pair(r,a,b,sweep){
 const p=a.b.position,q=b.b.position
 const dz=r.gap(p.z-q.z),dx=p.x-q.x
 if(Math.abs(dz)>9||Math.abs(dx)>4||Math.abs(a.baseY-b.baseY)>.85)return false
 const sx=2.28-Math.abs(dx),sz=4.44-Math.abs(dz)
 let lateral=sx<sz
 if(sweep){
  const x=a.oldX-b.oldX,z=r.gap(a.oldZ-b.oldZ)
  // Entry and exit times on both axes catch glancing corner contacts.
  const vx=dx-x,vz=dz-z
  if(Math.abs(x)>=2.28||Math.abs(z)>=4.44){
   if(!vx&&Math.abs(x)>=2.28||!vz&&Math.abs(z)>=4.44)return false
   const tx=vx?(-Math.sign(vx)*2.28-x)/vx:-Infinity
   const tz=vz?(-Math.sign(vz)*4.44-z)/vz:-Infinity
   const exit=Math.min(vx?tx+4.56/Math.abs(vx):Infinity,vz?tz+8.88/Math.abs(vz):Infinity)
   const entry=Math.max(tx,tz)
   if(entry<0||entry>Math.min(exit,1))return false
   lateral=tx>tz
  }else if(sx<=0||sz<=0)return false
 }else if(sx<=.00001||sz<=.00001)return false
 const axis=lateral?'x':'z',tangent=lateral?'z':'x',sign=Math.sign(lateral?dx:dz)||1
 const depth=lateral?sx:sz
 const wa=a.stop?0:b.stop?1:.5,wb=1-wa
 const shift=depth*sign
 if(lateral){
  const ax=clamp(p.x+shift*wa,-LIMIT,LIMIT)
  q.x=clamp(q.x-shift+ax-p.x,-LIMIT,LIMIT)
  p.x=clamp(q.x+2.28*sign,-LIMIT,LIMIT)
 }else{p.z+=shift*wa;q.z-=shift*wb}
 const v=a.b.velocity,w=b.b.velocity
 const closing=(w[axis]-v[axis])*sign
 if(closing>0){
  const impulse=closing*1.055
  const friction=clamp(w[tangent]-v[tangent],-.24*impulse,.24*impulse)
  v[axis]+=sign*wa*impulse;w[axis]-=sign*wb*impulse
  v[tangent]+=wa*friction;w[tangent]-=wb*friction
  impact(a,closing,-sign,axis);impact(b,closing,sign,axis)
 }
 return true
}
export function solveContacts(r){
 for(const c of r.cars)barriers(c)
 // Chains of touching cars converge more slowly than an isolated pair.
 // On clear track, the first pass exits without running the extra iterations.
 if(r.cars.length<2)return
 // Test the cheap lateral bound before wrapping longitudinal distance.
 // Recheck pairs on every correction pass to include chain reactions.
 const maxPasses=Math.min(128,Math.max(12,r.cars.length**2))
 for(let iteration=0;iteration<maxPasses;iteration++){
  let corrected=false
  for(let i=1;i<r.cars.length;i++)for(let j=0;j<i;j++){
   const a=r.cars[i],b=r.cars[j]
   if(Math.abs(a.b.position.x-b.b.position.x)>4)continue
   if(pair(r,a,b,iteration===0))corrected=true
  }
  if(!corrected)break
 }
}
