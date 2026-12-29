import * as T from 'three'
import {fleet} from './fleet.js'

const TAU=Math.PI*2
export function atmosphere(scene,noise,dusk,wet,marina){
 const uniforms={noiseMap:{value:noise},day:{value:1},clock:{value:0},storm:{value:+wet},sunset:{value:+dusk}}
 const sky=new T.Mesh(new T.SphereGeometry(1150,32,18),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;
   uniform sampler2D noiseMap;
   uniform float day,clock,storm,sunset;
   void main(){
    vec3 dir=normalize(ray);
    float h=max(0.,dir.y);
    vec2 uv=dir.xz/(h+.12)*.095+vec2(clock*.002,0.);
    float n=texture2D(noiseMap,uv).r;
    float cover=smoothstep(.49-.31*storm,.69-.25*storm,n)*smoothstep(.005,.10,h);
    float sun=max(0.,dot(dir,normalize(vec3(-.44,.55,.71))));
    vec3 horizon=mix(vec3(.69,.83,.95),vec3(.99,.38,.16),sunset);
    vec3 zenith=mix(vec3(.045,.27,.61),vec3(.091,.048,.26),sunset);
    vec3 c=mix(horizon,zenith,pow(h,.49));
    c+=vec3(1.,.89,.65)*(.43*pow(sun,12.)+5.*pow(sun,850.));
    vec3 cloud=mix(vec3(.64,.74,.82),vec3(1.2,1.15,1.08),smoothstep(.48,.88,n));
    c=mix(c,cloud,cover*.93);
    c=mix(c,vec3(.19,.246,.32)*(.6+n),storm*.88);
    float stars=step(.9983,fract(sin(dot(floor(dir.xy*700.),vec2(127.1,311.7)))*43758.54));
    c=mix(vec3(.006,.012,.038)+stars*h*(1.-storm),c,smoothstep(.09,.94,day+sunset*.32));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=-10;scene.add(sky)
 // Layered ridges with irregular silhouettes instead of individual cones.
 for(let j=0;j<3;j++){
  const xyz=[],indices=[],colors=[]
  for(let i=0;i<=240;i++){
   const a=TAU*i/240,r=480+90*j+24*Math.cos(a*11)
   const peak=(marina?.4:1)*(60+32*j+29*Math.sin(a*6+j)+17*Math.cos(13*a)+9*Math.sin(37*a))
   for(let k=0;k<4;k++){
    const radius=r+k*25
    xyz.push(220+radius*Math.sin(a),k===0?-18:peak*k/3,140+radius*Math.cos(a))
    colors.push(...new T.Color(k===3&&peak>153?0xb8c5cd:[0x1e3930,0x315549,0x49645e,0x718582][k]).toArray())
    if(i&&k){const n=i*4+k;indices.push(n-5,n-1,n,n-5,n,n-4)}
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  scene.add(new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})))
 }
 return (origin,time,light,rain)=>{
  uniforms.storm.value=rain
  sky.position.copy(origin);uniforms.clock.value=time;uniforms.day.value=light
 }
}

export function trackside(track,block,ribbon,materials,rows){
 const {L,bend}=track
 const {white,black,glass,steel,red,lamps}=materials
 const yellow=new T.MeshLambertMaterial({color:0xffc22c})
 const signs=new Map()
 function label(text,bg,fg='#ffffff'){
  const key=text+bg
  if(signs.has(key))return signs.get(key)
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=text.length>5?96:256
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,canvas.height)
  ctx.fillStyle=fg;ctx.font='italic 1000 '+(text.length>5?62:196)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(text,256,canvas.height/2+4,472)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const m=new T.MeshBasicMaterial({map})
  signs.set(key,m);return m
 }
 // Local -Z faces approaching drivers.
 const face=new T.PlaneGeometry(1,1).rotateY(Math.PI)
 let last=-180
 for(let d=160;d<L;d+=5){
  if(Math.abs(bend(d))<.008||d-last<175)continue
  last=d
  const side=-Math.sign(bend(d))
  for(const distance of [150,100,50]){
   const z=d-distance
   block(steel,z,side*12.65,1.6,.11,3.2,.11)
   block(label(String(distance),'#f9f9ef','#121923'),z,side*12,2.9,2.1,1.06,1,face)
  }
 }
 for(let i=0;i<11;i++){
  const x=i%2?2:-2,d=i*8+2.5
  block(white,d,x,.006,2.95,.008,.12)
  block(yellow,d-.21,x,.008,.79,.01,.17)
  for(const side of [-1,1])block(white,d-.65,x+1.44*side,.006,.105,.009,1.4)
 }
 for(let row=0;row<3;row++)for(let j=0;j<40;j++)
  block((j+row)%2?white:black,-row*.4,j*.4-7.8,.005,.4,.008,.4)
 ribbon(8.94,9.07,.012,white,65,195)
 ribbon(11.58,11.78,.012,yellow,65,195)
 for(let d=68;d<194;d+=8)block(white,d,10.4,.01,.12,.012,3.2)
 for(let d=0;d<200;d+=10){
  const team=fleet[(d/10)%fleet.length]
  block(glass,d,20,3,12,6,9.8)
  block(black,d,13.9,2,.12,4,9)
  block(white,d,19,6,14,.48,10)
  block(lamps,d,13.6,3.8,.22,.13,8.6)
  block(steel,d+4.6,13.6,2.5,.45,5,.48)
  block(label(team.name.toUpperCase(),team.color),d,13.73,4.79,.16,1.38,9.1)
  for(let j=0;j<4;j++)block(steel,d,13.8,2.85+j*.19,.18,.065,8.6)
 }
 // Glass commentary suites, terrace rails, roof ribs and illuminated fascia.
 for(const side of [-1,1]){
  const x=side*21,y=(side===1?6.1:0)+rows*.66+5.18
  for(let d=20;d<188;d+=24){
   block(steel,d,x,y+.3,10,.55,23.9)
   block(glass,d,x,y+2.1,8.5,3.2,23.7)
   block(white,d,x,y+4,11,.38,24)
   block(red,d,x-side*5.4,y+3.7,.18,.32,24)
   block(lamps,d,x-side*4.4,y+3.38,.1,.1,23.6)
   for(let j=-10;j<=10;j+=4)block(black,d+j,x-side*4.33,y+2,.19,3.1,.15)
  }
 }
 for(let d=212;d<L;d+=36){
  const side=d%72===68?1:-1
  block(steel,d,side*13.2,6,.23,12,.23)
  block(steel,d,side*11.9,12,2.85,.2,.26)
  block(lamps,d,side*10.65,11.8,1.35,.29,2.5)
 }
 return ()=>{face.dispose();for(const m of signs.values())m.map.dispose()}
}
