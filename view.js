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
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.prepend(renderer.domElement)
const camera=new T.PerspectiveCamera(65,1,.055,1600)
const env=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment()).texture
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,10)
const mat=(color,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness})
const black=mat(0x111217),white=mat(0xffffff),red=mat(0xf52537),carbon=mat(0xffffff)
const loader=new T.TextureLoader()
function texture(file,n,m){
 let t=loader.load('./'+file+'.png');t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(n,m);t.colorSpace=T.SRGBColorSpace;return t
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
 box(carbon,0,.19,2.1,2.04,.095,.45)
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
  for(const z of [-1.38,1.44]){
   const pivot=new T.Group();root.add(pivot);pivot.position.set(side*.92,.37,z)
   const spin=new T.Group();pivot.add(spin)
   if(detailed)mesh(pivot,ball,contact,0,-.357,0,.29,.009,.32).castShadow=false
   const width=z<0?.47:.36
   mesh(spin,new T.CylinderGeometry(.37,.37,width,detailed?48:24),black).rotation.z=pi/2
   mesh(spin,new T.CylinderGeometry(.215,.215,width+.02,16),carbon).rotation.z=pi/2
   if(detailed){
    mesh(spin,new T.TorusGeometry(.287,.013,5,32),red,side*(width/2+.005)).rotation.y=pi/2
    for(let j=0;j<5;j++)mesh(spin,cube,mat(0x69717a,.65),side*width*.54,0,0,.02,.035,.41).rotation.x=j*pi/5
   }
   for(let dy of [-1,1])box(carbon,side*.59,.39+dy*.1,z,.75,.043,.086).rotation.z=-side*dy*.18
   if(Math.abs(pivot.position.y-spin.children[0].geometry.parameters.radius)>1e-6)throw Error('Wheel height mismatch')
   tyres.push({pivot,spin,z})
  }
 }
 const shadow=mesh(root,ball,new T.MeshBasicMaterial({color:0x080913,transparent:true,opacity:.48}),0,.036,0,1.17,.012,2.29)
 shadow.castShadow=false
 return Object.assign(root,{body,flap,wheel,tyres,brake,glow,flames})
}
export {circuit} from './circuit.js'
let cleanup=()=>{}
export function build(track,race,data){
 cleanup()
 const scene=new T.Scene(),{pos,dir,L}=track,o=race.config,quality=+o.quality,wet=o.weather==='Storm'
 scene.environment=env;scene.environmentIntensity=.55
 scene.background=new T.Color();scene.fog=new T.Fog(scene.background,70,wet?330:710)
 const sun=new T.DirectionalLight(0xfff4df,2),sky=new T.HemisphereLight(0xe7f5ff,0x735c48,1.5)
 scene.add(sun,sky,sun.target)
 renderer.shadowMap.enabled=quality>=2;sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:150})
 sun.shadow.mapSize.setScalar(quality===3?2048:1024);sun.shadow.bias=-.0003
 let scale=+o.scale,composer,blur
 if(quality>=2){
  composer=new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene,camera))
  composer.addPass(new UnrealBloomPass(new T.Vector2(512,256),quality===3?.32:.18,.35,.92))
  blur=new ShaderPass({
   uniforms:{tDiffuse:{value:null},speed:{value:0}},
   vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D tDiffuse; uniform float speed; varying vec2 vUv;
   void main(){
     vec2 delta=vUv-vec2(.5,.52);
     vec2 stepUV=delta*speed*smoothstep(.23,.61,length(delta));
     vec4 sum=vec4(0.);
     for(int j=0;j<6;j++)sum+=texture2D(tDiffuse,vUv-stepUV*float(j));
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
 let dome
 if(dusk){
  dome=mesh(scene,new T.SphereGeometry(950,32,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying float h; void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying float h; void main(){
    vec3 c=mix(vec3(.98,.42,.22),vec3(.34,.18,.42),smoothstep(-.05,.18,h));
    gl_FragColor=vec4(mix(c,vec3(.018,.024,.14),smoothstep(.1,.5,h)),1.);
    #include <colorspace_fragment>
   }`
  }))
  dome.castShadow=false;dome.renderOrder=-5
 }
 mesh(scene,cube,lawn,200,-.56,120,2400,1,2400).receiveShadow=true
 const road=mat(wet?0x899bad:0xffffff,wet?.5:.02,wet?.14:.9)
 road.map=texture('road',3,L/6)
 function ribbon(a,b,h,m,start=0,end=L,step=2){
 let xyz=[],uv=[],idx=[]
 let count=Math.ceil((end-start)/step)
 for(let i=0;i<=count;i++){
 let d=start+i*(end-start)/count
 for(const x of [a,b])xyz.push(...pos(d,x,h).toArray())
 uv.push(0,i/count,1,i/count)
 let j=i*2;if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 m.side=T.DoubleSide;let r=mesh(scene,g,m);r.receiveShadow=true;r.castShadow=false;return g
 }
 const pavement=ribbon(-12,12,0,road)
 let mirror
 if(wet&&quality>=2){
  const size=quality===3?512:320,shader=Reflector.ReflectorShader
  mirror=new Reflector(pavement.clone().rotateX(pi/2),{
   textureWidth:size,textureHeight:size,multisample:0,clipBias:.00007,color:0x808695,
   shader:{...shader,fragmentShader:shader.fragmentShader.replace('color ), 1.0','color ), 0.27')}
  })
  mirror.rotation.x=-pi/2;mirror.position.y=.008
  mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.material.side=T.DoubleSide
  scene.add(mirror)
 }
 const batches=new Map()
 function block(m,d,x,y,w,h,l,g=cube){
 let a=g.clone(),f=dir(d)
 a.scale(w,h,l);a.rotateY(Math.atan2(f.x,f.z));a.translate(...pos(d,x,y).toArray())
 if(!batches.has(m))batches.set(m,[])
 batches.get(m).push(a)
 }
 const green=mat(0x184735),glass=mat(0x34465b),stone=mat(0x758392),pine=new T.ConeGeometry(3,12,7)
 for(let s of [-1,1]){
 ribbon(s*7.85,s*8,.024,white)
 for(let d=0;d<L;d+=4){
 block(d%8?white:red,d,s*8.43,.01,.84,.08,4.05)
 block(d%24<12?stone:white,d,s*12.4,.55,.68,1.1,4.35)
 
 }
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
  for(let i=0;i<38;i++){
   const a=2*pi*i/38,h=28+85*Math.sin(i*23)**2
   const x=110+365*Math.sin(a),z=50+390*Math.cos(a)
   mesh(scene,cube,glass,x,h/2,z,22,h,24)
   mesh(scene,cube,i%2?neon:purple,x,h,z,23,1.4,25)
   mesh(scene,cube,white,x,h*.55,z-12.1,.95,h*.89,.5)
  }
  for(let d=220;d<L;d+=12){
   for(let s of [-1,1]){
    block(neon,d,10*s,.012,3.6,.012,11.98)
    block(white,d,11*s,.023,.18,.01,11.98)
    block(d%24===4?purple:neon,d,12.4*s,1.14,.6,.12,12.1)
   }
  }
 }
 for(let i=0;i<(marina?0:80);i++){
 let a=i*pi/40
 mesh(scene,new T.ConeGeometry(120,data.hills[i],7),stone,230+680*Math.sin(a),0,150+680*Math.cos(a))
 }
 for(let d=0;d<200;d+=10){
 block(glass,d,20,3,12,6,9.8);block(white,d,19,6,14,.5,10)
 block(red,d,14,4,.3,.4,10)
 block(black,d,13.9,1.95,.1,3.85,8.6)
 block(white,d,13.75,4.6,.15,.26,8.6)
 }
 const animateStadium=stadium(scene,track,race,data.stadium,quality,block,stone,glass,white,black,red)
 for(let i=0;i<11;i++)block(white,i*8+2,i%2?2:-2,.035,3,.04,.15)
 for(let j=0;j<32;j++)block(j%2?white:black,0,j*.5-7.75,.035,.5,.04,.55)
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
 for(let [m,gs] of batches){
 let obj=mesh(scene,mergeGeometries(gs),m);obj.castShadow=quality>1
 gs.forEach(g=>g.dispose())
 }
 const flags=[]
 for(let d=12;d<200;d+=24){
  mesh(scene,cube,black,...pos(d,-13,5).toArray(),.07,10,.07)
  let flag=mesh(scene,new T.PlaneGeometry(3,1.4,10,1),d%48===12?red:white,...pos(d,-13,9).toArray())
  flag.geometry.translate(1.5,0,0);flag.rotation.y=-pi/2;flags.push(flag)
 }
 const clouds=new T.Group();scene.add(clouds)
 const mist=new T.MeshBasicMaterial({color:wet?0x8897a6:0xf6f9ff,transparent:true,opacity:.46})
 for(let j=0;j<18;j++)mesh(clouds,ball,mist,420*Math.sin(j*2.4),95+j%4*9,460*Math.cos(j*2.4),55+j,8,30)
 const models=race.cars.map((c,i)=>{
 let a=car(i?c.car.color:o.color,!i,c.car)
 if(i){
   const lod=new T.LOD(),far=new T.Group()
   mesh(far,cube,mat(c.car.color),0,.42,0,1.52,.59,3.75)
   mesh(far,cube,black,0,.93,-1.8,2,.21,.45)
   for(let z of [-1.38,1.44])mesh(far,cube,black,0,.36,z,2.23,.72,.68)
   lod.addLevel(a,0);lod.addLevel(far,55+quality*14);scene.add(lod);a.anchor=lod
  }else{scene.add(a);a.anchor=a}
  return a
 })
 const drops=new Float32Array((o.particles?300*(quality+1):0)*3)
 for(let i=0;i<drops.length;i++)drops[i]=Math.random()*50-25
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(drops,3))
 const rain=new T.Points(geo,new T.PointsMaterial({color:0xcbe8ff,size:.075}));scene.add(rain);rain.visible=wet
 const dust=new T.Group();scene.add(dust)
 const smoke=mat(0xdddddd);smoke.transparent=true;smoke.opacity=.34
 for(let i=0;i<24;i++)mesh(dust,ball,smoke)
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
 cleanup=()=>{scene.traverse(v=>{if(v.isInstancedMesh)v.dispose();if(v.geometry&&![cube,ball,chassis].includes(v.geometry))v.geometry.dispose();if(v.material&&! [black,white,red,carbon].includes(v.material))v.material.dispose()});mirror?.dispose();lawn.map.dispose();road.map.dispose();banner.dispose();sun.shadow.dispose()}
 const clearScene=cleanup
 cleanup=()=>{release();clearScene()}
 const audio=new V(),garage=createGarage(o,race.p.car)
 const disposeScene=cleanup
 cleanup=()=>{disposeScene();garage.dispose()}
 return {audio,rotate:garage.rotate,switchCar:garage.switchCar,reduce(){if(scale>.55){scale-=.1;resize()}else if(mirror){mirror.visible=false}},draw(dt,t,mode,cam,count){
 if(mode==='garage'){garage.draw(dt);return}
 const p=race.p,d=p.b.position.z,x=p.b.position.x,s=p.b.velocity.z,origin=pos(d,x)
 if(cam===8)cam=[5,1,7,6,0,4][Math.floor(race.time/4)%6]
 let light=dusk?.43:o.light==='Night'?.1:o.light==='Cycle'?.54+.46*Math.cos(t*.035):1
 if(wet)light*=.55
 scene.background.set(0x9bc8ec).multiplyScalar(light);scene.fog.color.copy(scene.background)
 if(dome){dome.position.copy(origin);scene.fog.color.set(0xe18c83);sun.color.set(0xffad78)}
 clouds.rotation.y=t*.006;mist.opacity=.46*light
 for(let flag of flags){
  const attr=flag.geometry.attributes.position
  for(let i=0;i<attr.count;i++)attr.setZ(i,.12*attr.getX(i)*Math.sin(t*7+attr.getX(i)*3))
  attr.needsUpdate=true
 }
 trophy.visible=mode==='finish'&&race.rank===1
 trophy.position.copy(pos(d,x,1.5+.1*Math.sin(t*3)));trophy.rotation.y=t*2
 flood.position.copy(pos(Math.round(d/40)*40,-6,13))
 flood.intensity=(1-light)*680*(d%L<205?1:.23)
 sun.position.copy(origin).add(new V(-35,65,-22));sun.target.position.copy(origin)
 sun.intensity=wet&&t%14<.12?7:2*light;sky.intensity=.5+light
 if(previous!==Math.floor(t)){
 previous=Math.floor(t);ctx.fillStyle=previous%2?'#ea1834':'#131522';ctx.fillRect(0,0,1024,128)
 ctx.fillStyle='white';ctx.font='italic 900 82px Arial';ctx.textAlign='center';ctx.fillText(previous%2?'VELOCITY   /   RACING':'P'+race.rank+'   /   LAP '+race.lap,512,94);banner.needsUpdate=true
 }
 models.forEach((a,i)=>{
 let c=race.cars[i],q=c.b.position,v=c.b.velocity,f=dir(q.z)
 a.anchor.position.copy(pos(q.z,q.x));a.anchor.rotation.y=Math.atan2(f.x,f.z)-Math.atan2(v.x,v.z+6)
 a.anchor.visible=!i||origin.distanceToSquared(a.anchor.position)<(130+quality*70)**2
 a.brake.material.color.set(c.braking?0xff260d:0x640208)
 const firing=!!c.boost&&mode==='race'
 a.glow.color.set(firing?0xff630d:0xff1604)
 a.glow.intensity=firing?5+Math.sin(55*t):c.braking?3:0
 a.flames.forEach((jet,j)=>{
  jet.visible=firing
  if(!firing)return
  jet.scale.z=.93+.19*Math.sin(57*t+j*3)+.12*Math.sin(91*t+j)
  jet.rotation.x=.045*Math.sin(40*t+j)
  jet.rotation.y=.038*Math.sin(63*t+j)
 })
 a.body.rotation.z=-c.steer*.045
 const surface=data.bounce[Math.floor(Math.abs(q.z)*5)%60]*(Math.abs(q.x)>8?1:.14)
 a.body.position.y=surface+c.heave
 a.body.rotation.x=c.pitch
 a.flap.rotation.x=c.drs?1.18:.08;a.wheel.rotation.z=-c.steer
 for(let w of a.tyres){w.spin.rotation.x+=dt*v.z/.37;if(w.z>0)w.pivot.rotation.y=-c.steer*.32}
 })
 rain.position.copy(origin)
 if(wet){for(let i=1;i<drops.length;i+=3)drops[i]=drops[i]<0?24:drops[i]-dt*28;geo.attributes.position.needsUpdate=true}
 dust.visible=o.particles&&(p.hit>0||s>6&&(wet||Math.abs(x)>8||Math.abs(p.b.velocity.x)>10))
 smoke.color.set(p.hit?0xff8800:wet?0xddeeff:0xc4ab86)
 dust.children.forEach((a,i)=>{let f=(i/24+t*2)%1;a.position.copy(pos(d-2-f*5,x+(i%2?1:-1)*(1+f),.32+f*Math.abs(Math.sin(i))));a.scale.setScalar((p.hit?.09:.31)*f)})
 let eye=pos(d-(innerWidth<innerHeight?10:7),x,innerWidth<innerHeight?3.5:2.65),target=pos(d+12,x*.78,1)
 if(mode==='menu'||mode==='finish'||count>3){
 let [a,b,c,look]=count>3?data.stadium.intro[Math.min(150,Math.max(0,Math.floor((5-count)*75)))]:[5.9*Math.cos(t*.19),1.85,5.9*Math.sin(t*.19)]
 eye=pos(d+c,x+a,b);target=pos(d+(look||0),x,mode==='finish'?1.2:.59)
 }else if(cam===1){eye=pos(d+.21,x,1.07);target=pos(d+15,x,1)}
 else if(cam===2)eye=pos(d+2.3,x,.52)
 else if(cam===3){eye=pos(d-2,x,1.3);target=pos(d-14,x,1)}
 else if(cam===4)eye=pos(d-5,x+5*Math.cos(t),3.5)
 else if(cam===5){eye=pos(Math.floor(d/60)*60+45,-11,6);target=pos(d,x,.5)}
 else if(cam===6){eye=pos(d,x>0?x-5:x+5,1.2);target=pos(d,x,.6)}
 else if(cam===7){eye=pos(d-18,11*Math.sin(t*.33),15);target=pos(d+7,x,.5)}
 if(mode==='race'&&count===0)eye.y+=.032*(s/90)**2*Math.sin(t*78)
 if(p.hit)eye.y+=Math.random()*.19
 camera.position.lerp(eye,first||cam===5?1:1-Math.exp(-dt*24));first=false
 if(mode==='menu'&&innerWidth>800)camera.setViewOffset(innerWidth,innerHeight,-Math.min(260,innerWidth*.235),0,innerWidth,innerHeight)
 else if(camera.view?.enabled)camera.clearViewOffset()
 camera.lookAt(target)
 animateStadium(t,mode)
 let u=d%L;if(u>L/2)u-=L
 audio.copy(pos(Math.min(190,Math.max(0,u)),-17,5)).sub(camera.position).applyQuaternion(camera.quaternion.clone().invert())
 if(composer){blur.uniforms.speed.value=mode==='race'?Math.max(0,s-38)*.00012:0;composer.render(dt)}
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
  room.traverse(v=>{if(v.geometry&&![cube,ball,chassis].includes(v.geometry))v.geometry.dispose()
   if(v.material&&![carbon,white,red,black].includes(v.material))v.material.dispose()})
 }}
}
