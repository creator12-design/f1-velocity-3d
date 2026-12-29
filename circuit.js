import {CatmullRomCurve3, Vector3 as V} from 'three'
export function circuit(points){
 const path=new CatmullRomCurve3(points.map(([x,z])=>new V(x,0,z)),true)
 path.arcLengthDivisions=4000
 const L=path.getLength(),n=Math.ceil(L),samples=path.getSpacedPoints(n)
 const at=i=>samples[(i%n+n)%n]
 const dirs=samples.map((_,i)=>at(i+1).clone().sub(at(i-1)).normalize())
 const dir=d=>dirs[(Math.floor(d*n/L)%n+n)%n]
 const pos=(d,x=0,y=0)=>{
 let u=d*n/L,i=Math.floor(u),v=dir(d)
 return at(i).clone().lerp(at(i+1),u-i).add(new V(-v.z*x,y,v.x*x))
 }
 const bend=d=>dir(d-5).clone().cross(dir(d+5)).y/-10
 return {L,pos,dir,bend,samples}
}

