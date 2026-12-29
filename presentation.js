import * as T from 'three'

// Lightweight screen-space effects. Skip all canvas uploads on ordinary laps.
export function visor(detail){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0'
 canvas.hidden=true
 document.body.prepend(canvas)
 // The renderer uses a negative z-index. Keep this layer immediately after it.
 canvas.style.zIndex='-1'
 document.querySelector('body>canvas:not([hidden])')?.after(canvas)
 const seeds=Array.from({length:120},()=>[Math.random(),Math.random(),Math.random()])
 return {dispose:()=>canvas.remove(),draw(t,rain,boost,win){
  this.count=0
  canvas.hidden=!(rain||boost||win)
  if(canvas.hidden)return
  const w=Math.min(innerWidth,1280),h=Math.round(w*innerHeight/innerWidth)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g.clearRect(0,0,w,h)
  for(let i=0;i<24*(detail+1);i++){
   const [a,b,c]=seeds[i]
   if(rain&&c<rain){this.count++
    const x=w*a,y=h*((b+t*(.018+c*.08))%1),size=1+4*c
    g.beginPath();g.ellipse(x,y,size,size*1.35,0,0,Math.PI*2)
    g.fillStyle='rgba(130,169,210,.22)';g.fill()
    g.beginPath();g.arc(x,y,size,.2,2.5)
    g.strokeStyle='rgba(255,255,255,.55)';g.stroke()
   }
   if(boost){this.count++
    const radius=.34+((t*1.9+b)%1)*.44,theta=a*Math.PI*2
    const x=Math.cos(theta)*w,y=Math.sin(theta)*h
    g.beginPath();g.moveTo(w/2+x*radius,h/2+y*radius)
    g.lineTo(w/2+x*(radius+.11),h/2+y*(radius+.11))
    g.strokeStyle='rgba(174,234,255,.23)';g.stroke()
   }
   if(win){this.count++
    const k=i%4,age=(t*.77+k*.34)%1,theta=a*Math.PI*2
    const dx=Math.cos(theta)*h*.21,dy=Math.sin(theta)*h*.21
    const x=w*(.18+k*.21)+dx*age,y=h*(.16+.11*(k%2)+.14*age*age)+dy*age
    g.globalAlpha=1-age;g.strokeStyle=['#ffc248','#ff596d','#66faff','#ffe6b2'][k]
    g.beginPath();g.moveTo(x,y);g.lineTo(x-dx*.095,y-dy*.095);g.stroke();g.globalAlpha=1
   }
  }
 }}
}

// One mesh for spray, brake smoke and gravel dust across the field.
export function plumes(scene,track,race,detail){
 const n=6+detail*5,pose=new T.Object3D(),color=new T.Color()
 const pool=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
  new T.MeshBasicMaterial({transparent:true,opacity:.16,depthWrite:false}),race.cars.length*n)
 pool.frustumCulled=false;scene.add(pool)
 return function trails(t,origin,frame){
  pool.count=0
  for(const c of frame.cars){
   const q=c.b.position,s=Math.abs(c.b.velocity.z)
   if(s<7||Math.abs(race.gap(q.z-origin))>60+detail*25)continue
   const u=(q.z%track.L+track.L)%track.L
   const dust=Math.abs(q.x)>8.86&&!(q.x>8&&u>65&&u<195)
   const spray=frame.wetness>.08
   if(!dust&&!spray&&!(c.braking&&c.az< -13)&&Math.abs(c.b.velocity.x)<9)continue
   color.set(dust?0xc69562:spray?0xc8def0:0xf3f1ef)
   const amount=spray&&!dust?frame.wetness:1
   for(let j=0;j<n*amount;j++){
    const age=(t*2.1+j/n)%1
    track.pos(q.z-1.7-age*s*.21,q.x+(j%2?1:-1)*(.94+age*.83),.18+age*age*1.4,pose.position)
    pose.scale.setScalar((.095+age*.67)*Math.min(1,s/32))
    pose.updateMatrix()
    pool.setMatrixAt(pool.count,pose.matrix);pool.setColorAt(pool.count++,color)
   }
  }
  trails.count=pool.count;pool.visible=pool.count>0
  if(pool.visible){pool.instanceMatrix.needsUpdate=true;pool.instanceColor.needsUpdate=true}
 }
}

export function podium(scene,track){
 const stage=new T.Group()
 scene.add(stage)
 const box=new T.BoxGeometry(),dark=new T.MeshStandardMaterial({color:0x172233})
 const gold=new T.MeshStandardMaterial({color:0xffc143,metalness:.55})
 for(let i=-1;i<=1;i++){
  const height=i===0?.75:i<0?.47:.32
  for(const trim of [false,true]){
   const base=new T.Mesh(box,trim?gold:dark)
   base.scale.set(3,trim?.06:height,5.6)
   base.position.set(3*i,trim?height:height/2,0)
   stage.add(base)
  }
 }
 const cloth=new T.PlaneGeometry(2.4,1.4,24,10)
 const flag=new T.Mesh(cloth,new T.ShaderMaterial({
  side:T.DoubleSide,
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 coord;void main(){vec2 p=floor(coord*vec2(10.,6.));gl_FragColor=vec4(vec3(mod(p.x+p.y,2.)),1.);}'
 }))
 flag.position.set(-2.8,3.7,0);stage.add(flag)
 const pole=new T.Mesh(box,gold);pole.position.set(-4,2,0);pole.scale.set(.04,4.5,.04);stage.add(pole)
 return (finish,win,t,d,x)=>{
  stage.visible=finish
  if(!finish)return
  stage.position.copy(track.pos(d,x))
  const dir=track.dir(d)
  stage.rotation.y=Math.atan2(dir.x,dir.z)
  for(const child of stage.children)child.visible=win||child===flag||child===pole
  const p=cloth.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,.16*(p.getX(i)+1.2)*Math.sin(p.getX(i)*4-t*8+p.getY(i)))
  p.needsUpdate=true
 }
}
