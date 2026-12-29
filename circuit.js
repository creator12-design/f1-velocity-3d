import {surfaceHeight,clamp} from './vehicle.js'
import {CatmullRomCurve3, Vector3 as V} from 'three'
export function circuit(points){
 const path=new CatmullRomCurve3(points.map(([x,z])=>new V(x,0,z)),true)
 path.arcLengthDivisions=4000
 const L=path.getLength(),n=Math.ceil(L),samples=path.getSpacedPoints(n)
 const at=i=>samples[(i%n+n)%n]
 const dirs=samples.map((_,i)=>at(i+1).clone().sub(at(i-1)).normalize())
 const dir=d=>dirs[(Math.floor(d*n/L)%n+n)%n]
 const bend=d=>{const a=dir(d-5),b=dir(d+5);return (a.z*b.x-a.x*b.z)/-10}
 // Keep the starting grid and pit complex level. Blend bank over ~100 metres.
 const crest=L>2600?10:L>1800?7:2.5
 const base=new Float64Array(n+1),bank=new Float64Array(n+1)
 for(let i=0;i<n;i++){
  const d=i*L/n,u=clamp((d-205)/(L-295),0,1)
  const envelope=Math.sin(Math.PI*u)**2
  base[i]=crest*envelope*(.72+.28*Math.cos(4*Math.PI*u))
  let curvature=0
  for(let k=-60;k<=60;k+=5)curvature+=bend(d+k)*(1+Math.cos(k*Math.PI/65))
  bank[i]=-Math.tanh(curvature*5)*.033*Math.min(1,envelope*6)
 }
 function level(d,x=0){
  const u=((d%L+L)%L)*n/L,i=Math.min(n-1,Math.floor(u)),t=u-i
  return base[i]+(base[i+1]-base[i])*t+clamp(x,-12,12)*(bank[i]+(bank[i+1]-bank[i])*t)
 }
 const height=(d,x)=>level(d,x)+surfaceHeight(d,x)
 height.grade=(d,x)=>(level(d+1,x)-level(d-1,x))*.5
 height.bank=d=>level(d,1)-level(d)
 const pos=(d,x=0,y=0,out=new V())=>{
  const u=d*n/L,i=Math.floor(u),t=u-i
  const v=out.copy(dir(d)).lerp(dirs[((i+1)%n+n)%n],t).normalize()
  const dx=-v.z*x,dz=v.x*x
  out.copy(at(i)).lerp(at(i+1),t)
  out.x+=dx;out.z+=dz;out.y=y+level(d,x)
  return out
 }
 return {L,pos,dir,bend,samples,level,height}
}
