import {profile} from './performance.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function stadium(scene,track,race,data,quality,block,stone,glass,white,black,red){
 const {pos,dir,L}=track
 const cube=new T.BoxGeometry(),dummy=new T.Object3D()
 const basic=color=>new T.MeshBasicMaterial({color})
 const steel=new T.MeshStandardMaterial({color:0x717984,metalness:.65})
 const lamps=basic(0xe9faff),blue=basic(0x1994cb)
 const rows=profile(quality).rows,count=2*rows*180
 const uniforms={clock:{value:0},energy:{value:0},cars:{value:Array(11).fill(-999)}}
 const crowdMat=new T.MeshLambertMaterial({vertexColors:true})
 const parts=data.parts.map(([x,y,z,w,h,l,kind,motion])=>{
  const g=cube.clone().scale(w,h,l).translate(x,y,z),n=g.attributes.position.count
  const rgb=new T.Color([0xffffff,0xf3c394,0x27354a][kind]).toArray()
  g.setAttribute('color',new T.Float32BufferAttribute(Array(n).fill(rgb).flat(),3))
  g.setAttribute('motion',new T.Float32BufferAttribute(Array(n).fill(motion),1))
  g.setAttribute('shirt',new T.Float32BufferAttribute(Array(n).fill(kind===0?1:0),1))
  return g
 })
 const geometry=mergeGeometries(parts)
 const fans=new T.InstancedMesh(geometry,crowdMat,count)
 const seats=new T.InstancedMesh(cube,new T.MeshLambertMaterial({color:0x364d79}),count)
 const colors=[0xf12739,0xf7eada,0x2697ff,0xf4bb21,0x293142,0x06c2bb,0xfc7345]
 const seeds=[],shirts=[]
 crowdMat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='attribute float motion,shirt; attribute vec2 seed; attribute vec3 jersey; uniform float clock,energy,cars[11];\n'+shader.vertexShader
   .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb*=mix(vec3(1.),jersey,shirt);')
   .replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float dist=999.;
    for(int i=0;i<11;i++)dist=min(dist,abs(seed.x-cars[i]));
    float rush=1.-smoothstep(0.,52.,dist);
    float phase=clock*(3.+fract(seed.y)*3.)+seed.y;
    float activeFan=smoothstep(.55,1.,rush*.7+energy+.48*sin(seed.y+clock*.88));
    float lift=activeFan*(.31+.24*max(0.,sin(phase)));
    if(motion!=0.)transformed.y+=lift;
    else transformed.y+=lift*.42;
    if(motion==0.)transformed.z-=activeFan*position.z*.55;
    if(abs(motion)>1.5){
      float arm=(.92-position.y)*activeFan;
      transformed.y+=arm*(1.54+.31*sin(phase));
      transformed.x+=arm*(fract(seed.y)>.45?.54*sin(phase):-sign(motion)*(.37+.18*cos(phase*2.)));
      transformed.z+=arm*.62;
    }
   `)
 }
 let n=0
 const flags=[]
 for(const side of [-1,1]){
  const base=16,rise=side===1?6.1:0
  for(let j=0;j<rows;j++){
   for(let k=0;k<180;k++){
    const d=4+k*1.03,x=side*(base+j*1.02),y=rise+1.5+j*.66
    const f=dir(d)
    dummy.position.copy(pos(d,x,y));dummy.rotation.y=Math.atan2(f.x,f.z)+side*Math.PI/2
    dummy.scale.setScalar(.94);dummy.updateMatrix();fans.setMatrixAt(n,dummy.matrix)
    dummy.position.y+=.32;dummy.scale.set(.7,.14,.65);dummy.updateMatrix();seats.setMatrixAt(n,dummy.matrix)
    seeds.push(d,(n*73.3297)%93)
    shirts.push(...new T.Color(colors[(n*17+Math.floor(n/8))%colors.length]).toArray())
    if(n%103===0){
     flags.push({position:pos(d,x-side*.32,y+1.74),y,color:colors[n%colors.length]})
    }
    n++
   }
   for(let d=8;d<190;d+=8)block(stone,d,side*(base+j*1.02),rise+.97+j*.66,1.08,1,8.15)
  }
  const top=rise+rows*.66+5
  for(let d=8;d<190;d+=8){
   block(white,d,side*(base+rows*.46),top,rows+5,.36,8.2)
   block(black,d,side*(base+rows+1),top*.5,.34,top,.34)
   block(glass,d,side*(base+rows+2),top-2,3,3,8.1)
   block(blue,d,side*(base+rows+.42),top-2,.12,1.4,7.7)
   block(lamps,d,side*(base-1.8),top-.28,.28,.18,7.6)
   block(steel,d,side*(base-1.4),top-.76,.18,1.6,.18)
   block(steel,d,side*(base+rows*.45),top-.45,rows+4,.28,.16)
   block(black,d,side*(base-1.95),top,.19,.6,8.1)
   block(steel,d,side*12.7,2,.08,4,.09)
   for(let h=1.4;h<4;h+=.48)block(steel,d,side*12.7,h,.035,.035,8.15)
   if(d%40===8){
    block(steel,d,side*14,8,.22,16,.22)
    block(black,d,side*14,16,.6,2,5)
    for(let k=-2;k<=2;k++)block(lamps,d+k,side*13.65,16,.15,1.65,.82)
   }
  }
 }
 // Divide stands into 30-seat sections so only nearby fans need full limbs.
 const simple=mergeGeometries(parts.slice(0,2))
 const distant=new T.MeshLambertMaterial({vertexColors:true})
 distant.onBeforeCompile=shader=>{shader.vertexShader='attribute vec3 jersey;attribute float shirt;\n'+shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vColor.rgb*=mix(vec3(1.),jersey,shirt);')}
 const sections=[]
 for(let side=0;side<2;side++)for(let section=0;section<6;section++){
  const group=new T.LOD(),size=30*rows
  group.position.copy(pos(19+31*section,side?20:-20,side?10:5))
  const phases=[],palette=[],matrices=[]
  for(let row=0;row<rows;row++)for(let col=0;col<30;col++){
   const index=(side*rows+row)*180+section*30+col
   const matrix=new T.Matrix4()
   fans.getMatrixAt(index,matrix)
   matrix.elements[12]-=group.position.x
   matrix.elements[13]-=group.position.y
   matrix.elements[14]-=group.position.z
   matrices.push(matrix)
   phases.push(...seeds.slice(index*2,index*2+2))
   palette.push(...shirts.slice(index*3,index*3+3))
  }
  for(const [source,distance] of [[geometry,0],[simple,28+quality*7]]){
   const g=source.clone()
   g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(phases),2))
   g.setAttribute('jersey',new T.InstancedBufferAttribute(new Float32Array(palette),3))
   const batch=new T.InstancedMesh(g,distance?distant:crowdMat,size)
   matrices.forEach((m,i)=>batch.setMatrixAt(i,m))
   group.addLevel(batch,distance)
  }
  group.userData.distance=19+31*section;sections.push(group);scene.add(group)
 }
 scene.add(seats)
 const fanFlags=new T.InstancedMesh(cube,basic(0xffffff),flags.length)
 flags.forEach((f,i)=>fanFlags.setColorAt(i,new T.Color(f.color)))
 scene.add(fanFlags)
 const treePoints=[]
 for(let d=220;d<L;d+=quality<0?24:10)for(let side of [-1,1]){
  for(let layer=0;layer<(quality<=0?1:quality===1?2:3);layer++){
   const p=pos(d+layer*2,side*(23+layer*9+4*Math.sin(d)),0)
   p.y=5+p.y*Math.min(1,Math.max(0,(6-layer*9-4*Math.sin(d))/12))
   treePoints.push(p)
  }
  if(d%70===0){
   const x=side*(62+12*Math.sin(d)),h=15+9*Math.cos(d),base=-track.level(d,x)
   block(glass,d,x,base+h/2-.1,17,h,24)
   for(let y=3;y<h;y+=3)block(stone,d,x,base+y,17.2,.35,24.2)
  }
 }
 const crowns=[0,1,2].map(i=>new T.ConeGeometry(3.8-i*.77,7-i*.45,6).translate(0,i*2.4-2.4,0))
 crowns.push(new T.CylinderGeometry(.23,.38,5,6).translate(0,-6,0))
 const treeShape=mergeGeometries(crowns)
 const treeMaterial=new T.MeshLambertMaterial({color:0xffffff,flatShading:true})
 const breeze={value:0},groves=[]
 treeMaterial.onBeforeCompile=shader=>{
  shader.uniforms.windTime=breeze
  shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.019*(position.y+6.)*sin(windTime+instanceMatrix[3].x);')
 }
 const chunk=quality<1?48:96
 for(let start=0;start<treePoints.length;start+=chunk){
  const trees=new T.InstancedMesh(treeShape,treeMaterial,Math.min(chunk,treePoints.length-start))
  for(let i=0;i<trees.count;i++){
   const index=start+i
   trees.setColorAt(i,new T.Color([0x204834,0x275939,0x40663c,0x284738,0x325a49][index%5]))
   dummy.position.copy(treePoints[index]);dummy.rotation.set(0,index,0)
   dummy.scale.setScalar(1.14+.25*Math.cos(index));dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix)
  }
  trees.computeBoundingSphere();groves.push(trees);scene.add(trees)
 }
 const heli=new T.Group(),rotor=new T.Group(),balloons=[]
 scene.add(heli);heli.add(rotor);rotor.position.y=1.65
 function part(group,g,m,x,y,z,w,h,l){
  const obj=new T.Mesh(g,m);obj.position.set(x,y,z);obj.scale.set(w,h,l);group.add(obj);return obj
 }
 const oval=new T.SphereGeometry(1,14,9)
 part(heli,oval,black,0,0,0,1.4,1.35,3)
 part(heli,oval,glass,0,.15,1,1.37,1.18,2.15)
 part(heli,cube,red,0,.3,-4,.46,.57,5)
 part(heli,cube,red,0,1,-6,.22,2.2,1)
 for(let side of [-1,1])part(heli,cube,steel,side,-1.4,0,.12,.14,4)
 for(let i=0;i<2;i++)part(rotor,cube,black,0,0,0,.22,.07,12).rotation.y=i*Math.PI/2
 for(let i=0;i<4;i++){
  const b=new T.Group();scene.add(b);balloons.push(b)
  part(b,oval,[red,white,blue,red][i],0,0,0,7,9,7)
  part(b,oval,white,0,0,0,7.12,2,7.12)
  part(b,cube,black,0,-10,0,2,3,2)
 }
 const confetti=new T.InstancedMesh(cube,basic(0xffffff),500);scene.add(confetti)
 for(let i=0;i<500;i++)confetti.setColorAt(i,new T.Color(colors[i%7]))
 confetti.frustumCulled=false
 let rank=11,burst=0,wind=-1
 return function animate(t,mode,origin,range){
  for(const group of groves){const b=group.boundingSphere;group.visible=b.center.distanceToSquared(origin)<(range+b.radius)**2}
  const win=mode==='finish'&&race.rank===1
  if(race.rank<rank)burst=t+2
  rank=race.rank
  uniforms.clock.value=t
  uniforms.energy.value=win?2:(burst>t?.76:.13)+(race.lap===race.config.laps?.29:0)
  race.cars.forEach((c,i)=>{let d=c.b.position.z%L;uniforms.cars.value[i]=d>L-80?d-L:d})
  const near=uniforms.cars.value[0]
  seats.visible=near<380||near>L-240
  for(const group of sections)group.visible=seats.visible&&Math.abs(near-group.userData.distance)<155+quality*36
  breeze.value=t*2
  fanFlags.visible=seats.visible
  if(seats.visible&&Math.floor(t*20)!==wind){
   wind=Math.floor(t*20)
   dummy.scale.set(.08,.48,.78)
   flags.forEach(({position,y},i)=>{
    dummy.rotation.set(.55*Math.sin(t*5+y),0,0)
    dummy.position.copy(position);dummy.position.y+=.24*Math.sin(t*4+y)
    dummy.updateMatrix();fanFlags.setMatrixAt(i,dummy.matrix)
   })
   fanFlags.instanceMatrix.needsUpdate=true
  }
  heli.position.copy(pos(88+72*Math.sin(t*.18),32*Math.cos(t*.18),23+3*Math.sin(t)));rotor.rotation.y=t*38;heli.rotation.y=-t*.18
  balloons.forEach((b,i)=>b.position.copy(pos(190+i*70,110*Math.cos(i*4+t*.027),62+8*Math.sin(t*.3+i))))
  confetti.visible=win&&race.config.particles
  animate.count=confetti.visible?confetti.count=100*(quality+2):0
  if(confetti.visible){
   for(let i=0;i<confetti.count;i++){
    dummy.position.copy(pos(5*Math.sin(i*13),race.p.b.position.x+5*Math.cos(i*2.31),9-(t*2+i*.315)%9))
    dummy.rotation.set(i+t,t*6+i,i);dummy.scale.set(.065,.12,.013);dummy.updateMatrix();confetti.setMatrixAt(i,dummy.matrix)
   }
   confetti.instanceMatrix.needsUpdate=true
  }
 }
}
