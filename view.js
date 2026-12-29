import {profile} from './performance.js'
import {visor,plumes,podium} from './presentation.js'
import {atmosphere,trackside} from './environment.js'
import {CG,RADIUS,AXLES,HALF_TRACK,surfaceHeight} from './vehicle.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {stadium} from './stadium.js'
import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=T.Vector3,pi=Math.PI
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
renderer.info.autoReset=false
document.body.prepend(renderer.domElement)
const camera=new T.PerspectiveCamera(65,1,.055,1600)
const pmrem=new T.PMREMGenerator(renderer),lightingRoom=new RoomEnvironment()
const env=pmrem.fromScene(lightingRoom).texture
lightingRoom.dispose();pmrem.dispose()
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,10)
const mat=(color,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness})
const black=mat(0x111217),white=mat(0xffffff),red=mat(0xf52537),carbon=mat(0xffffff)
const loader=new T.TextureLoader()
let activeProfile=profile(1)
function texture(file,n,m){
 const path=file==='carbon'?'carbon.png':file+(activeProfile.detail<2?'-small':'')+'.webp'
 let t=loader.load('./'+path,undefined,undefined,()=>{
  const pixel=document.createElement('canvas');pixel.width=pixel.height=2
  const g=pixel.getContext('2d');g.fillStyle=({road:'#55565a',grass:'#567738',gravel:'#ab9775',clouds:'#777',carbon:'#23242a'})[file]
  g.fillRect(0,0,2,2);t.image=pixel;t.needsUpdate=true
 });t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(n,m);t.colorSpace=T.SRGBColorSpace;return t
}
carbon.map=texture('carbon',2,1)
function mesh(parent,g,m,x=0,y=0,z=0,w=1,h=1,l=1){
 const a=new T.Mesh(g,m);a.position.set(x,y,z);a.scale.set(w,h,l);parent.add(a);a.castShadow=true;return a
}
let chassis
export async function loadCar(){
 try{const glb=await new GLTFLoader().loadAsync('./car.glb')
 glb.scene.traverse(o=>{if(o.isMesh){chassis=o.geometry;chassis.computeVertexNormals()}})}
 catch(e){console.warn('Using procedural body',e)}
}
function car(color,detailed,spec){
 const trim=mat(spec.trim,.45,.29),id=spec.id,style=id%4
 const root=new T.Group(),body=new T.Group(),paint=mat(color,.56,.23)
 root.add(body)
 const box=(...args)=>mesh(body,cube,...args)
 if(chassis)mesh(body,chassis,paint)
 else mesh(body,ball,paint,0,.41,0,.47,.34,2.15)
 box(carbon,0,.12,-.33,1.65,.09,3.13)
 mesh(body,ball,black,0,.67,.04,.38,.14,.52)
 mesh(body,ball,white,0,.84,-.08,.227,.26,.23)
 mesh(body,ball,black,0,.87,.045,.23,.102,.17)
 box(paint,0,1,-.62,.32+.024*style,.29,.47)
 box(trim,0,1.15,-.68,.21,.036,.4)
 box(trim,0,.57,1.14,.072+.025*style,.028,1.91).rotation.x=.178
 box(trim,0,.26,2.23,2,.04,.08)
 for(let j=0;j<1+id%3;j++)box(carbon,0,.28+j*.05,1.95-j*.065,1.84,.03,.12)
 box(black,0,1.03,-.37,.24,.16,.03)
 const wing=box(carbon,0,.19,2.1,2.04,.095,.45)
 box(paint,0,.29,2,1.96,.07,.2)
 box(carbon,0,.98,-1.92,1.89,.1,.36)
 const flap=box(trim,0,1.15,-1.98,1.82,.065,.25+.025*style)
 const wheel=box(black,0,.73,.49,.39,.17,.08)
 const brake=box(new T.MeshBasicMaterial({color:0x650407}),0,.39,-2.04,.16,.2,.05)
 const glow=new T.PointLight(0xff1604,0,2);glow.position.set(0,.38,-2.27)
 const flames=[]
 if(detailed){
  body.add(glow)
  for(const side of [-1,1]){
   const x=side*.32
   mesh(body,new T.CylinderGeometry(.12,.12,.42,16),carbon,x,.48,-1.92).rotation.x=pi/2
   const jet=new T.Group()
   jet.position.set(x,.48,-2.12);jet.visible=false;body.add(jet);flames.push(jet)
   for(const [radius,length,color,opacity] of [[.16,1.65,0xff4305,.8],[.115,1.15,0xffac14,.95],[.075,.74,0xfff8d6,1]]){
    const fire=new T.MeshBasicMaterial({color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
    const cone=mesh(jet,new T.ConeGeometry(radius,length,12,1,true),fire,0,0,-length/2)
    cone.rotation.x=-pi/2;cone.castShadow=false
   }
  }
  const halo=new T.CatmullRomCurve3([new V(-.35,.79,-.34),new V(-.39,1,.14),new V(0,.96,.59),new V(.39,1,.14),new V(.35,.79,-.34)])
  mesh(body,new T.TubeGeometry(halo,24,.031,6),carbon)
  box(carbon,0,.8,.56,.045,.32,.055)
  for(let i=0;i<5;i++)box(carbon,(i-2)*.265,.19,-1.92,.028,.165,.49)
 }
 const discs=new T.MeshBasicMaterial({color:0x281917})
 const tyres=[]
 const contact=new T.MeshBasicMaterial({color:0x05060a,transparent:true,opacity:.58})
 for(const side of [-1,1]){
  mesh(body,ball,paint,side*.5,.4,-.34,.38+style*.013,.27+.012*(id%5),1.03+style*.05)
  mesh(body,ball,trim,side*.51,.45,-.38,.392+style*.013,.235+.012*(id%5),.83+style*.055)
  box(trim,side*.79,.19,-.34,.11,.055,2.12)
  for(let k=0;k<id%3+1;k++)box(paint,side*.90,.45,-.42+k*.18,.045,.28,.09).rotation.x=.45
  box(trim,side*.92,1.19,-1.94,.067,.09,.5)
  box(black,side*.58,.44,.69,.47,.22,.08)
  box(paint,side*.96,.27,2.12,.06,.33,.57)
  box(carbon,side*.91,.93,-1.92,.06,.55,.5)
  box(carbon,side*.27,.71,-1.87,.065,.66,.12)
  if(detailed){
   box(paint,side*.56,.76,.41,.17,.09,.15)
   box(trim,side*.72,.57,-.47,.11,.05,1.27)
   box(carbon,side*.32,.94,.14,.045,.055,.78)
  }
  for(const z of AXLES){
   const pivot=new T.Group();root.add(pivot);pivot.position.set(side*HALF_TRACK,RADIUS,z)
   const spin=new T.Group();pivot.add(spin)
   if(detailed)mesh(pivot,ball,contact,0,-.357,0,.29,.009,.32).castShadow=false
   const width=z<0?.47:.36
   mesh(spin,new T.CylinderGeometry(RADIUS,RADIUS,width,detailed?48:24),black).rotation.z=pi/2
   mesh(spin,new T.CylinderGeometry(.215,.215,width+.02,16),carbon).rotation.z=pi/2
   mesh(pivot,new T.TorusGeometry(.17,.017,4,16),discs,side*(width*.5+.014)).rotation.y=pi/2
   if(detailed){
    mesh(spin,new T.TorusGeometry(.287,.013,5,32),red,side*(width/2+.005)).rotation.y=pi/2
    for(let j=0;j<5;j++)mesh(spin,cube,mat(0x69717a,.65),side*width*.54,0,0,.02,.035,.41).rotation.x=j*pi/5
   }
   const arms=[-1,1].map(dy=>box(carbon,side*.59,.39+dy*.1,z,.75,.043,.086))
   if(Math.abs(pivot.position.y-spin.children[0].geometry.parameters.radius)>1e-6)throw Error('Wheel height mismatch')
   tyres.push({pivot,spin,z,arms,side})
  }
 }
 const shadow=mesh(root,ball,new T.MeshBasicMaterial({color:0x080913,transparent:true,opacity:.48}),0,.036,0,1.17,.012,2.29)
 shadow.castShadow=false
 batchRigid(body,new Set([wing,flap,wheel,brake,...tyres.flatMap(w=>w.arms)]))
 return Object.assign(root,{discs,heat:0,wing,paint,shadow,body,flap,wheel,tyres,brake,glow,flames})
}
export {circuit} from './circuit.js'
let cleanup=()=>{}
export function showroom(o,initial){
 cleanup()
 renderer.shadowMap.enabled=false
 const room=createGarage(o,initial)
 function resize(){
  renderer.setPixelRatio(Math.min(.85,+o.scale));renderer.setSize(innerWidth,innerHeight)
 }
 resize();window.onresize=resize
 cleanup=()=>room.dispose()
 return {switchCar:room.switchCar,rotate:room.rotate,draw(dt){renderer.info.reset();room.draw(dt)}}
}
// Merge rigid parts once per car. Moving wings and suspension remain independent.
function batchRigid(body,exclude){
 const groups=new Map()
 for(const obj of body.children){
  if(!obj.isMesh||obj.geometry===chassis||exclude.has(obj)||obj.material.transparent)continue
  if(!groups.has(obj.material))groups.set(obj.material,[])
  groups.get(obj.material).push(obj)
 }
 for(const [m,parts] of groups){
  if(parts.length<2)continue
  const geometries=parts.map(obj=>{
   obj.updateMatrix()
   const g=obj.geometry.clone().applyMatrix4(obj.matrix)
   return g
  })
  if(geometries.every(g=>!!g.index===!!geometries[0].index)){
   const merged=mergeGeometries(geometries)
   if(merged){body.remove(...parts);mesh(body,merged,m)}
  }
  geometries.forEach(g=>g.dispose())
 }
}
export function build(track,race,data){
 cleanup()
 const scene=new T.Scene(),{pos,dir,L}=track,o=race.config,quality=+o.quality,wet=o.weather==='Storm'||o.weather==='Dynamic'
 const preset=activeProfile=profile(quality)
 const detail=Math.max(0,Math.min(quality,+o.particleDetail)),overlay=visor(detail),stage=podium(scene,track)
 const trails=o.particles?plumes(scene,track,race,detail):null
 scene.environment=env;scene.environmentIntensity=.55
 scene.background=new T.Color();scene.fog=new T.Fog(scene.background,70,wet?330:710)
 const sun=new T.DirectionalLight(0xfff4df,2),sky=new T.HemisphereLight(0xe7f5ff,0x735c48,1.5)
 scene.add(sun,sky,sun.target)
 renderer.shadowMap.enabled=quality>=2;renderer.shadowMap.autoUpdate=false;sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:150})
 sun.shadow.mapSize.setScalar(preset.shadow||512);sun.shadow.bias=-.0003
 let scale=+o.scale,composer,blur,pressure=0,frameIndex=0
 const baseScale=scale
 if(quality>=2){
  composer=new EffectComposer(renderer)
  composer.renderTarget1.samples=preset.samples;composer.renderTarget2.samples=preset.samples
  composer.addPass(new RenderPass(scene,camera))
  composer.addPass(new UnrealBloomPass(new T.Vector2(512,256),quality===3?.32:.18,.35,.92))
  blur=new ShaderPass({
   uniforms:{tDiffuse:{value:null},speed:{value:0},heat:{value:0},clock:{value:0},jet:{value:new T.Vector2()}},
   vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D tDiffuse; uniform float speed,heat,clock;uniform vec2 jet; varying vec2 vUv;
   void main(){
     vec2 delta=vUv-vec2(.5,.52);
     vec2 stepUV=delta*speed*smoothstep(.23,.61,length(delta));
     vec2 uv=vUv;
     if(heat>0.){
      vec2 offset=(uv-jet)*vec2(2.,1.);
      uv.x+=heat*sin(uv.y*300.+clock*29.)*exp(-130.*dot(offset,offset));
     }
     vec4 sum=vec4(0.);
     for(int j=0;j<6;j++)sum+=texture2D(tDiffuse,uv-stepUV*float(j));
     gl_FragColor=sum/6.;
   }`
  })
  composer.addPass(blur);composer.addPass(new OutputPass())
 }
 function resize(){
 renderer.setPixelRatio(scale);renderer.setSize(innerWidth,innerHeight)
 if(composer){composer.setPixelRatio(scale);composer.setSize(innerWidth,innerHeight)}
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize();window.onresize=resize
 const marina=o.track==='Harbour Sprint',dusk=o.light==='Twilight'
 const lawn=mat(marina?0xd3ac8a:0xffffff);lawn.map=texture('grass',240,240)
 const noise=texture('clouds',1,1);noise.colorSpace=T.NoColorSpace
 const skyUpdate=atmosphere(scene,noise,dusk,wet,marina)
 const gravel=mat(0xffffff);gravel.map=texture('gravel',1,L/4)
 const runoff=mat(marina?0x168ca4:0x118368)
 const lamps=new T.MeshBasicMaterial({color:0xfff9df})
 const steel=mat(0x808891,.52,.44)
 const night={value:0},damp={value:0},wetColor=new T.Color(0x899bad)
 mesh(scene,cube,lawn,200,-.56,120,2400,1,2400).receiveShadow=true
 const road=mat(wet?0x899bad:0xffffff,wet?.15:.02,wet?.36:.9)
 road.map=texture('road',2,L/8)
 road.map.anisotropy=preset.anisotropy
 road.bumpMap=road.map;road.bumpScale=quality>=2?.025:0
 if(quality<2)road.bumpMap=null
 // Work in physical road coordinates so rubber follows the bends and lamp pools stay put.
 road.onBeforeCompile=shader=>{
  shader.uniforms.night=night;shader.uniforms.damp=damp
  shader.vertexShader='varying vec2 roadUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n roadUV=uv;')
  shader.fragmentShader='varying vec2 roadUV; uniform float night,damp;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float d=roadUV.y*${L.toFixed(3)},x=(roadUV.x-.5)*16.;
   float line=x-2.5*sin(d*.017)-.36*sin(d*.064);
   float rubber=0.;
   for(int i=0;i<3;i++){
    float f=float(i);
    float offset=abs(abs(line+f*.32+.12*sin(d*.14+f*2.))-.92);
    rubber+=(1.-smoothstep(.03,.23,offset))*(.14+.09*cos(d*.17+f*3.));
   }
   diffuseColor.rgb*=1.-rubber-.13*exp(-.18*line*line);
   float pool=cos((d-212.)*.174533);
   diffuseColor.rgb*=1.+night*(.72+.48*pool);
  `)
  // Compress specular peaks on wet asphalt so floodlights cannot wash out grid lines.
  if(wet)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight=outgoingLight/(1.+outgoingLight*3.5*damp);
   #include <opaque_fragment>
  `)
 }

 function ribbon(a,b,h,m,start=0,end=L,step=2){
 let xyz=[],uv=[],idx=[]
 let count=Math.ceil((end-start)/step)
 for(let i=0;i<=count;i++){
 let d=start+i*(end-start)/count
 for(const x of [a,b])xyz.push(...pos(d,x,Math.abs(x)===29?-track.level(d,x)-.12:h).toArray())
 uv.push(0,d/L,1,d/L)
 let j=i*2;if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 m.side=T.DoubleSide;let r=mesh(scene,g,m);r.receiveShadow=true;r.castShadow=false;return g
 }
 const pavement=ribbon(-8,8,0,road,0,L,1)
 let mirror
 if(wet&&quality>=2){
  const size=preset.reflection,shader=Reflector.ReflectorShader
  // A planar reflection is valid only along the level pit straight.
  const flat=pavement.clone().rotateX(pi/2)
  flat.setDrawRange(0,Math.floor(203*Math.ceil(L)/L)*6)
  mirror=new Reflector(flat,{
   textureWidth:size,textureHeight:size,multisample:0,clipBias:.00007,color:0x808695,
   shader:{...shader,fragmentShader:shader.fragmentShader.replace('color ), 1.0','color ), 0.27')}
  })
  mirror.rotation.x=-pi/2;mirror.position.y=.004
  mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.material.side=T.DoubleSide
  scene.add(mirror)
 }
 const batches=new Map(),stamp=new T.Object3D()
 function block(m,d,x,y,w,h,l,g=cube){
  // Compact spatial batches allow whole track sectors to be culled.
  const sector=g===cube?Math.floor(d/300):0
  const key=m.id+'-'+g.id+'-'+sector
  if(!batches.has(key))batches.set(key,{m,g,transforms:[]})
  const f=dir(d)
  pos(d,x,y,stamp.position);stamp.scale.set(w,h,l)
  stamp.rotation.y=Math.atan2(f.x,f.z);stamp.updateMatrix()
  const matrix=stamp.matrix.clone()
  batches.get(key).transforms.push(matrix)
  return matrix
 }
 const glass=mat(0x34465b),stone=mat(0x758392)
 for(let s of [-1,1]){
 ribbon(s*7.85,s*8,.002,white)
 if(s===1)ribbon(8.86,12,0,road,65,195,1)
 // Extend the embankment down to the surrounding terrain.
 const verge=mat(0xe3e8cc)
 verge.map=lawn.map
 for(const [start,end] of (s===1?[[0,65],[195,L]]:[[0,L]])){
  ribbon(s*8.86,s*9.65,0,runoff,start,end,1)
  ribbon(s*9.65,s*12.2,0,marina?runoff:gravel,start,end,1)
  ribbon(s*9.6,s*9.72,.006,white,start,end,1)
 }
 ribbon(s*12,s*17,-.045,verge)
 ribbon(s*17,s*29,-.05,verge)
 const kerbs=[[],[]]

 for(let d=0;d<L;d++){
 const edge=[8,8.18,8.68,8.86]
 for(let n=0;n<3;n++){
  const corners=[]
  for(const z of [d,Math.min(d+1,L)])for(const x of edge.slice(n,n+2))
   corners.push(pos(z,s*x,surfaceHeight(z,x)))
  for(const idx of [0,1,2,2,1,3])kerbs[Math.floor(d/3)%2].push(...corners[idx].toArray())
 }
 if(d%4===0){
  block(white,d,s*12.4,.46,.68,1.25,4.45)
  block(d%32<16?red:glass,d,s*12.03,.64,.055,.52,4.45)
  if(quality>=0&&d>=200&&d%8===0){
   block(steel,d,s*12.5,1.7,.075,3.4,.075)
   block(steel,d,s*12.5,3.1,.05,.055,8.5)
  }
 }
 }
 kerbs.forEach((vertices,index)=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals()
  const paint=(index?white:red).clone();paint.side=T.DoubleSide
  mesh(scene,g,paint).castShadow=false
 })
 }
 if(marina){
  const neon=new T.MeshBasicMaterial({color:0x36e2ff}),purple=new T.MeshBasicMaterial({color:0xfd51b9})
  const water=mat(0x087596,.55,.18)
  mesh(scene,cube,water,-119,-.069,93,157,.09,360).castShadow=false
  for(let i=0;i<9;i++){
   const z=i*32-40,x=-58-20*(i%2)
   mesh(scene,ball,white,x,.3,z,5,2,13)
   mesh(scene,cube,glass,x,2.8,z-1,7,2,13)
   mesh(scene,cube,white,x,4,z-1,8,.4,15)
   mesh(scene,cube,white,x,7,z,.2,8,.2)
  }
  for(let i=0;i<38;i+=quality<1?2:1){
   const a=2*pi*i/38,h=28+85*Math.sin(i*23)**2
   const x=110+365*Math.sin(a),z=50+390*Math.cos(a)
   mesh(scene,cube,glass,x,h/2,z,22,h,24)
   mesh(scene,cube,i%2?neon:purple,x,h,z,23,1.4,25)
   mesh(scene,cube,white,x,h*.55,z-12.1,.95,h*.89,.5)
  }
  for(let d=220;d<L;d+=12){
   for(let s of [-1,1]){

    block(d%24===4?purple:neon,d,12.4*s,1.14,.6,.12,12.1)
   }
  }
 }
 const disposeTrackside=trackside(track,block,ribbon,{white,black,glass,steel,red,lamps},preset.rows)
 const animateStadium=stadium(scene,track,race,data.stadium,quality,block,stone,glass,white,black,red)
 for(let i=0;i<40;i+=4){
 let d=L*.58+i
 block(stone,d,0,7,28,1,4.4)
 for(let s of [-1,1])block(glass,d,s*13,3,1,7,4.5)
 }
 const sign=document.createElement('canvas');sign.width=1024;sign.height=128
 const ctx=sign.getContext('2d'),banner=new T.CanvasTexture(sign)
 for(let d of [60,L*.43,L*.83]){
 for(let s of [-1,1])block(black,d,s*13,3,1,7,1)
 const board=mesh(scene,cube,new T.MeshBasicMaterial({map:banner}),...pos(d,0,6).toArray(),27,3,.6)
 board.rotation.y=Math.atan2(dir(d).x,dir(d).z)+pi
 }
 const flags=new T.PlaneGeometry(3,1.4,10,1).translate(1.5,0,0)
 for(let d=12;d<200;d+=24){
  block(black,d,-13,5,.07,10,.07)
  const matrix=block(d%48===12?red:white,d,-13,9,1,1,1,flags)
  matrix.multiply(new T.Matrix4().makeRotationY(-pi/2))
 }
 const scenery=[]
 for(const {m,g,transforms} of batches.values()){
  const group=new T.InstancedMesh(g,m,transforms.length)
  transforms.forEach((matrix,i)=>group.setMatrixAt(i,matrix))
  group.computeBoundingSphere()
  group.castShadow=quality>1&&transforms.length<500
  scene.add(group);scenery.push(group)
 }
 batches.clear()
 const models=race.cars.map((c,i)=>{
 let a=car(i?c.car.color:o.color,!i,c.car)
 if(i){
   const lod=new T.LOD(),far=new T.Group()
   // Preserve open wheels, wing supports and airbox in the two-draw distant car.
   const paint=mat(c.car.color),tyre=new T.CylinderGeometry(1,1,1,10).rotateZ(pi/2)
   mesh(far,cube,paint,0,.42,-.28,1.47,.46,2.1)
   mesh(far,cube,paint,0,.56,-1.38,.55,.58,1.05)
   mesh(far,cube,paint,0,.85,-.63,.38,.52,.52)
   mesh(far,cube,paint,0,.35,1.29,.36,.23,1.8)
   mesh(far,cube,paint,0,.2,2,2,.085,.45)
   mesh(far,cube,black,0,.15,-.24,1.64,.1,3.27)
   mesh(far,cube,black,0,1.05,-1.92,1.96,.19,.41)
   mesh(far,cube,black,0,.8,.04,.45,.34,.47)
   for(const side of [-1,1]){
    mesh(far,cube,black,side*.87,.8,-1.93,.065,.57,.5)
    for(const z of AXLES)mesh(far,tyre,side*HALF_TRACK,RADIUS,z,z<0?.47:.36,RADIUS,RADIUS)
   }
   batchRigid(far,new Set())
   tyre.dispose()
   lod.addLevel(a,0);lod.addLevel(far,[12,18,29,44,60][quality+1]);scene.add(lod);a.anchor=lod
  }else{scene.add(a);a.anchor=a}
  return a
 })
 const drops=new Float32Array((wet&&o.particles?[75,155,305,570,880][Math.min(preset.detail,detail+1)]:0)*6)
 for(let i=0;i<drops.length;i++)drops[i]=Math.random()*50-25
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(drops,3))
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xcbe8ff,transparent:true,opacity:.32,depthWrite:false}));scene.add(rain);rain.visible=wet
 // One pooled draw for all nearby sparks and carbon fragments.
 const fragments=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),36+detail*28)
 const fragment=new T.Object3D(),ember=new T.Color(0xffbd43),chip=new T.Color(0x313342)
 fragments.frustumCulled=false
 scene.add(fragments)
 const sunOffset=new V(-35,65,56),focus=new V(),jet=new V(),lastOrigin=new V(),travel=new V()
 const offsets=models.map(()=>new V())
 let finishTime=null,mirrorAllowed=true,lastCamera=-1,transition=0
 const trophy=new T.Group(),gold=mat(0xffbd32,.88,.18)
 scene.add(trophy)
 mesh(trophy,new T.CylinderGeometry(.34,.12,.48,24),gold,0,.59)
 mesh(trophy,new T.CylinderGeometry(.07,.12,.3,18),gold,0,.23)
 mesh(trophy,cube,carbon,0,.05,0,.47,.13,.47)
 for(let s of [-1,1])mesh(trophy,new T.TorusGeometry(.16,.03,8,20),gold,.3*s,.61)
 const flood=new T.PointLight(0xe3f3ff,0,47)
 scene.add(flood)
 let first=true,previous=-1
 const release=()=>{if(composer){composer.passes.forEach(pass=>pass.dispose());composer.dispose()}}
 cleanup=()=>{
  disposeMeshes(scene)
  disposeTrackside();noise.dispose();gravel.map.dispose();mirror?.dispose();lawn.map.dispose();road.map.dispose();banner.dispose();sun.shadow.dispose()}
 const clearScene=cleanup
 cleanup=()=>{release();clearScene()}
 const audio=new V(),inverse=new T.Quaternion()
 const disposeScene=cleanup
 cleanup=()=>{overlay.dispose();disposeScene()}
 return {audio,offsets,
  stats(){
   const {calls,triangles}=renderer.info.render
   return {calls,triangles,scale,name:preset.name+(pressure?' adaptive':''),particles:
    (rain.visible?geo.drawRange.count/2:0)+fragments.count+(trails?.count||0)+(overlay.count||0)+(animateStadium.count||0)}
  },
  adjust(direction){
   const next=Math.max(0,Math.min(4,pressure-direction))
   if(next===pressure)return
   pressure=next;scale=Math.max(Math.min(.45,baseScale),baseScale-.1*pressure)
   mirrorAllowed=pressure<2
   renderer.shadowMap.enabled=quality>=2&&pressure<3
   resize()
  },
  draw(dt,t,mode,cam,count,frame=race){
 renderer.info.reset();frameIndex++
 if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=frameIndex%((quality===3?1:2)+pressure)===0||frameIndex===1
 const p=frame.p,d=p.b.position.z,x=p.b.position.x,s=p.b.velocity.z,origin=pos(d,x)
 if(cam===8)cam=[5,1,7,6,0,4][Math.floor(frame.time/4)%6]
 let light=dusk?.43:o.light==='Night'?.1:o.light==='Cycle'?.54+.46*Math.cos(t*.035):1
 const water=frame.wetness,finish=mode==='finish',win=finish&&frame.rank===1
 light*=1-.45*water
 damp.value=water
 scene.fog.far=710-380*water
 road.color.set(0xffffff).lerp(wetColor,water)
 road.roughness=.9-.54*water;road.metalness=.02+.13*water
 if(mirror)mirror.visible=mirrorAllowed&&water>.45&&Math.abs(race.gap(d-100))<230
 stage(finish,win,t,d,x)
 overlay.draw(t,o.particles&&(cam===1||cam===9)&&!finish?water:0,o.particles&&p.boost&&!finish,o.particles&&win)

 scene.background.set(0x9bc8ec).multiplyScalar(light);scene.fog.color.copy(scene.background)
 skyUpdate(origin,t,light,water)
 night.value=1-light
 scene.fog.color.set(dusk?0xd68e8a:water>.4?0x9cacbc:0xc3dfec).multiplyScalar(Math.max(.045,light))
 sun.color.set(dusk?0xffaf78:water>.4?0xd3e3f5:0xfff0d8)
 const range=preset.range*(1-pressure*.1)
 for(const group of scenery){
  const sphere=group.boundingSphere
  group.visible=origin.distanceToSquared(sphere.center)<(range+sphere.radius)**2
 }
 if(Math.abs(race.gap(d-100))<240&&frameIndex%(quality<1?3:1)===0){
  const attr=flags.attributes.position
  for(let i=0;i<attr.count;i++)attr.setZ(i,.12*attr.getX(i)*Math.sin(t*7+attr.getX(i)*3))
  attr.needsUpdate=true
 }
 trophy.visible=mode==='finish'&&frame.rank===1
 trophy.position.copy(pos(d,x+2.65,1.35+.1*Math.sin(t*3)));trophy.rotation.y=t*2
 flood.position.copy(pos(d+9,-3,11))
 flood.intensity=(1-light)*440*(d%L<205?1:.64)
 sun.position.copy(origin).add(sunOffset);sun.target.position.copy(origin)
 sun.intensity=frame.flash&&!finish?7:2*light;sky.intensity=.5+light
 if(previous!==Math.floor(t)){
 previous=Math.floor(t);ctx.fillStyle=['#111b35','#ffcc21','#b5123c','#064e55'][previous%4];ctx.fillRect(0,0,1024,128)
 ctx.fillStyle=previous%4===1?'#182035':'white';ctx.font='italic 900 82px Arial';ctx.textAlign='center';ctx.fillText(['P'+frame.rank+'   /   LAP '+frame.lap,'KYNEX   //   ENERGY','VOLTARA   SPORT','NORTHLINE   GT'][previous%4],512,94);banner.needsUpdate=true
 }
 fragments.count=0
 models.forEach((a,i)=>{
 let c=frame.cars[i],q=c.b.position,v=c.b.velocity,f=dir(q.z)
 pos(q.z,q.x,0,a.anchor.position);a.anchor.rotation.y=Math.atan2(f.x,f.z)+c.yaw
 a.anchor.visible=!i||origin.distanceToSquared(a.anchor.position)<range**2
 const scar=c.damage/85
 const dent=c.sideDent||0
 a.wing.rotation.z=dent*.11
 a.wing.rotation.x=(c.noseDent||0)*.27
 a.wing.position.z=2.1-(c.noseDent||0)*.13
 a.flap.rotation.z=(c.tailDent||0)*.16-dent*.06
 a.paint.roughness=.23+scar*.67
 const hit=c.strike
 if(o.particles&&hit&&hit.speed>4&&c.hit>0&&a.anchor.visible){
  const age=.32-c.hit
  const across=hit.axis==='x'?hit.side*1.1:0,along=hit.axis==='z'?hit.side*2.15:0
  for(let j=0;j<(9+detail*5)&&fragments.count<fragments.instanceMatrix.count;j++){
   const debris=j%4===0&&hit.speed>9
   const h=.19+age*(1+j%5)-4.9*age*age
   if(h<0)continue
   pos(hit.z+along+age*(j-5),hit.x+across+age*4*Math.sin(j*17),h,fragment.position)
   fragment.rotation.set(j+age*13,j*17,age*21)
   if(debris)fragment.scale.set(.12,.045,.09)
   else fragment.scale.set(.027,.027,.24*c.hit/.32)
   fragment.updateMatrix()
   fragments.setMatrixAt(fragments.count,fragment.matrix)
   fragments.setColorAt(fragments.count++,debris?chip:ember)
  }
 }
 if(win&&!i)a.anchor.position.y+=.75
 if(finish&&i&&Math.abs(race.gap(q.z-d))<10)a.anchor.visible=false
 if(!a.anchor.visible||i&&origin.distanceToSquared(a.anchor.position)>10000)return
 a.heat+=(Math.min(1,c.braking?Math.max(0,-c.az/23):0)-a.heat)*(1-Math.exp(-dt*(c.braking?4:1.5)))
 a.discs.color.setRGB(.025+1.8*a.heat,.012+.16*a.heat,.008)
 a.brake.material.color.set(c.braking?0xff260d:0x640208)
 const firing=!!c.boost&&(mode==='race'||mode==='replay')
 a.glow.color.set(firing?0xff630d:0xff1604)
 a.glow.intensity=firing?5+Math.sin(55*t):c.braking?3:0
 a.flames.forEach((jet,j)=>{
  jet.visible=firing
  if(!firing)return
  jet.scale.z=.93+.19*Math.sin(57*t+j*3)+.12*Math.sin(91*t+j)
  jet.rotation.x=.045*Math.sin(40*t+j)
  jet.rotation.y=.038*Math.sin(63*t+j)
 })
 a.body.rotation.z=c.roll
 a.shadow.rotation.set(-c.grade,0,-c.bank)
 a.body.position.y=q.y-CG-a.anchor.position.y+(win&&!i?.75:0)+(mode==='race'?.003*Math.sin(93*t+i)*Math.min(1,v.z/25):0)
 a.body.rotation.x=c.pitch
 a.flap.rotation.x+=((c.drs?1.18:.08)-a.flap.rotation.x)*(1-Math.exp(-dt*14));a.wheel.rotation.z=-c.steer
 for(let j=0;j<a.tyres.length;j++){
  const w=a.tyres[j],state=c.wheels[j]
  w.pivot.position.y=state.y-a.anchor.position.y+(win&&!i?.75:0)
  w.spin.rotation.x=state.angle
  if(w.z>0)w.pivot.rotation.y=-c.steerAngle
  const extension=w.pivot.position.y-RADIUS-a.body.position.y-c.roll*state.x+c.pitch*w.z
  for(let k=0;k<2;k++){
   const arm=w.arms[k]
   arm.position.y=.39+(k?1:-1)*.1+extension*.5
   arm.rotation.z=w.side*Math.atan2(extension+(k?-.12:.12),.72)
  }
 }
 })
 fragments.visible=fragments.count>0
 if(fragments.visible){
  fragments.instanceMatrix.needsUpdate=true
  fragments.instanceColor.needsUpdate=true
 }
 rain.position.copy(origin)
 rain.visible=water>.01&&drops.length>0
 if(rain.visible){
  const end=6*Math.floor(water*drops.length/(6+pressure*2))
  geo.setDrawRange(0,end/3)
  for(let i=0;i<end;i+=6){
   drops[i+1]=drops[i+1]<0?24:drops[i+1]-dt*28
   drops[i+3]=drops[i]+.035;drops[i+4]=drops[i+1]+.36;drops[i+5]=drops[i+2]+.01*s
  }
  geo.attributes.position.needsUpdate=true
 }
 trails?.(finish?0:t,d,frame)
 let eye=pos(d-(innerWidth<innerHeight?10:7),x,innerWidth<innerHeight?3.5:2.65),target=pos(d+12,x*.78,1)
 if(mode==='menu'||mode==='finish'||count>3){
 let [a,b,c,look]=count>3?data.stadium.intro[Math.min(150,Math.max(0,Math.floor((5-count)*75)))]:[5.9*Math.cos(t*.19),1.85,5.9*Math.sin(t*.19)]
 eye=pos(d+c,x+a,b);target=pos(d+(look||0),x,mode==='finish'?1.2:.59)
 }else if(cam===9){eye=pos(d-.54,x,1.45);target=pos(d+15,x,.8)}
 else if(cam===1){eye=pos(d+.29,x,1.11);target=pos(d+15,x,.72)}
 else if(cam===2)eye=pos(d+2.3,x,.52)
 else if(cam===3){eye=pos(d-2,x,1.3);target=pos(d-14,x,1)}
 else if(cam===4)eye=pos(d-5,x+5*Math.cos(t),3.5)
 else if(cam===5){eye=pos(Math.floor(d/60)*60+45,-11,6);target=pos(d,x,.5)}
 else if(cam===6){eye=pos(d,x>0?x-5:x+5,1.2);target=pos(d,x,.6)}
 else if(cam===7){eye=pos(d-18,11*Math.sin(t*.33),15);target=pos(d+7,x,.5)}
 if(finish){
  if(finishTime===null)finishTime=t
  const angle=.67+.26*(t-finishTime)
  eye=pos(d+7.6*Math.cos(angle),x+7.6*Math.sin(angle),3.05+.45*Math.sin(angle))
  target=pos(d,x,win?1.35:.65)
 }
 // Smooth camera changes in car space so high speed cannot pull the eye
 // backwards through the helmet or rear wing.
 travel.subVectors(origin,lastOrigin)
 if(!first&&!finish&&(mode==='race'||mode==='replay')&&cam!==5&&count<=3){
  camera.position.add(travel)
  focus.add(travel)
 }
 lastOrigin.copy(origin)
 if(o.shake&&(mode==='race'||mode==='replay')&&count===0)eye.y+=.032*(s/90)**2*Math.sin(t*78)
 if(o.shake&&p.hit&&!finish)eye.y+=Math.sin(t*96)*p.hit*.34
 const shot=finish?-2:count>3?-3:cam
 if(lastCamera!==shot){transition=.35;lastCamera=shot}
 transition=Math.max(0,transition-dt)
 const blend=first?1:1-Math.exp(-dt*(transition?10:32))
 focus.lerp(target,blend)
 camera.position.lerp(eye,blend);first=false
 if(finish&&innerWidth>=620)camera.setViewOffset(innerWidth,innerHeight,-Math.min(170,innerWidth*.145),0,innerWidth,innerHeight)
 else if(mode==='menu'&&innerWidth>800)camera.setViewOffset(innerWidth,innerHeight,-Math.min(260,innerWidth*.235),0,innerWidth,innerHeight)
 else if(camera.view?.enabled)camera.clearViewOffset()
 camera.lookAt(focus)
 animateStadium(t,mode,origin,range)
 let u=d%L;if(u>L/2)u-=L
 audio.copy(pos(Math.min(190,Math.max(0,u)),-17,5)).sub(camera.position).applyQuaternion(inverse.copy(camera.quaternion).invert())
 camera.updateMatrixWorld()
 for(let i=1;i<models.length;i++)offsets[i].copy(models[i].anchor.position).applyMatrix4(camera.matrixWorldInverse)
 if(composer&&pressure<4){
  const heat=mode==='race'&&cam===0&&s>20&&p.throttle
  blur.enabled=!!(o.motion&&s>38||heat)
  blur.uniforms.speed.value=o.motion&&mode==='race'?Math.max(0,s-38)*.00012:0
  blur.uniforms.clock.value=t;blur.uniforms.heat.value=heat?.0028:0
  jet.set(0,.45,-2.7).applyMatrix4(models[0].matrixWorld).project(camera)
  blur.uniforms.jet.value.set(.5+.5*jet.x,.5+.5*jet.y)
  composer.render(dt)
 }
 else renderer.render(scene,camera)
 }}
}


function createGarage(o,initial){
 const room=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.05,70),pool=new Map()
 room.background=new T.Color(0x10131c);room.environment=env
 room.add(new T.HemisphereLight(0xffffff,0x586286,1.3))
 const light=new T.DirectionalLight(0xfff6ee,3);light.position.set(4,8,6);room.add(light)
 const floor=mat(0x262b36,.48,.28)
 mesh(room,new T.CylinderGeometry(4.2,4.3,.25,96),floor,0,-.125,0)
 mesh(room,cube,mat(0x0b1019),0,-.35,0,70,.08,70)
 const halo=new T.MeshBasicMaterial({color:initial.color})
 for(const r of [3.26,3.36])mesh(room,new T.TorusGeometry(r,.014,6,96),halo,0,.005,0).rotation.x=Math.PI/2
 for(let j=0;j<40;j++){
  let a=j*Math.PI/20
  mesh(room,cube,mat(j%4?0x191f2c:0x30384d,.4),9*Math.cos(a),3,9*Math.sin(a),1.37,7,.2).rotation.y=Math.PI/2-a
  if(j%5===0)mesh(room,cube,new T.MeshBasicMaterial({color:0xe1edff}),8.8*Math.cos(a),2,8.8*Math.sin(a),.05,5,.05)
 }
 let active,angle=.9,transition=0,auto=true
 function switchCar(v){
  if(active)active.visible=false
  const key=v.id+v.color
  if(!pool.has(key)){
   const a=car(v.color,true,v);room.add(a);pool.set(key,a)
  }
  active=pool.get(key);active.visible=true;transition=1;halo.color.set(v.color)
 }
 return {switchCar,rotate(delta){auto=false;angle+=delta},
 draw(dt){
  if(!active)switchCar({...initial,color:o.color})
  if(auto)angle+=dt*.22
  transition=Math.max(0,transition-dt*2.6)
  active.position.x=transition**3*3.6
  active.rotation.y=angle
  cam.aspect=innerWidth/innerHeight
  const small=innerWidth<760 && innerHeight>innerWidth
  cam.position.set(0,small?3.3:2.45,Math.max(7,8/cam.aspect))
  cam.lookAt(0,small?1.55:.54,0)
  cam.setViewOffset(innerWidth,innerHeight,small?0:-innerWidth*.136,0,innerWidth,innerHeight)
  renderer.render(room,cam)
 },dispose(){
  disposeMeshes(room)
 }}
}

function disposeMeshes(root){
 const materials=new Set(),geometries=new Set()
 root.traverse(v=>{
  if(v.isInstancedMesh)v.dispose()
  if(v.geometry&&![cube,ball,chassis].includes(v.geometry))geometries.add(v.geometry)
  for(const m of [v.material].flat()){
   if(m?.isMaterial&&![black,white,red,carbon].includes(m))materials.add(m)
  }
 })
 for(const geometry of geometries)geometry.dispose()
 for(const material of materials)material.dispose()
}
