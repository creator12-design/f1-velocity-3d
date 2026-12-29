import {spec} from './fleet.js'
import {World,Body,Box,Vec3} from 'cannon-es'
import {MASS,CG,G,DT,clamp,setupVehicle,contacts,drive,barriers,surfaceHeight} from './vehicle.js'
import {driver,racingLine,plan,controls} from './opponents.js'
import {solveContacts} from './incidents.js'
import {timing,validate,flags,classify} from './rules.js'
export {clamp}
export function wetness(weather,t){
 if(weather==='Dynamic'){
  const phase=t%90
  const f=clamp(Math.min((phase-8)/20,(78-phase)/23),0,1)
  return f*f*(3-2*f)
 }
 return weather==='Storm'?1:0
}
export class Race{
 constructor(config,length,bend,gears,height=surfaceHeight){
  this.height=height;this.accumulator=0
  Object.assign(this,{config,length,bend,gears,time:0,best:Infinity,last:0,lap:1,rank:1,done:false})
  this.rank=['Practice','Time Trial'].includes(config.mode)?1:11
  this.world=new World({gravity:new Vec3(0,-G,0)})
  this.tick=0;this.wetness=wetness(config.weather,0);this.flash=false
  if(this.rank>1)this.line=racingLine(length,bend,config.weather==='Storm')
  if(this.line&&config.weather==='Dynamic'){
   const dry=this.line,rain=racingLine(length,bend,true)
   this.line=d=>{
    const point=dry(d)
    return {lane:point.lane,speed:point.speed+(rain(d).speed-point.speed)*this.wetness}
   }
  }
  this.cars=Array.from({length:['Practice','Time Trial'].includes(config.mode)?1:11},(_,i)=>{
   const b=new Body({mass:MASS,collisionFilterMask:0,shape:new Box(new Vec3(1.14,.285,2.22)),linearDamping:0,fixedRotation:true})
   b.position.set(i%2?2:-2,0,i*8)
   this.world.addBody(b)
   let c={b,i,limit:false,braking:false,car:spec(config.team,i),gear:1,energy:100,fuel:100,tyre:100,damage:0,steer:0,hit:0,stop:0,serviced:0,safeZ:i*8}
   setupVehicle(c,this.height)
   timing(c)
   if(i)c.driver=driver(i,config.level)
   return c
  })
  this.order=[...this.cars].reverse()
  this.p=this.cars[0]
  this.burst=0
  this.depleted=false
 }
 tapBoost(){
  if(!this.p.stop&&this.p.energy>1&&!this.depleted)this.burst=.55
 }
 advance(elapsed,keys){
  this.accumulator+=Math.min(.2,elapsed)
  while(this.accumulator>=DT-1e-10){
   this.step(DT,keys)
   this.accumulator-=DT
  }
 }
 recover(c=this.p){
  const b=c.b
  let z=Number.isFinite(b.position.z)?Math.min(b.position.z,c.safeZ):c.safeZ
  // Avoid the path of approaching traffic as well as occupied slots.
  let x=0
  // A tightly packed field can occupy every projected safe gap. In that
  // case select the best physically empty slot instead of falling through.
  let fallback,clearance=-Infinity
  search:for(let i=0;i<=this.cars.length;i++,z-=6){
   for(const lane of [0,-4,4]){
    let margin=Infinity
    for(const a of this.cars){
     if(a===c||Math.abs(a.b.position.x-lane)>=3)continue
     const gap=this.gap(z-a.b.position.z)
     if(Math.abs(gap)<6){margin=-Infinity;break}
     if(gap>0)margin=Math.min(margin,(gap-6)/Math.max(1,a.b.velocity.z))
    }
    if(margin>clearance){fallback={x:lane,z};clearance=margin}
    if(margin>=.65)break search
   }
  }
  if(fallback){x=fallback.x;z=fallback.z}
  b.position.set(x,CG,z);b.velocity.setZero();b.force.setZero()
  b.angularVelocity.setZero();b.quaternion.set(0,0,0,1);b.aabbNeedsUpdate=true
  c.stop=0;c.gear=1;c.safeZ=z;c.hit=0;c.limit=false
  setupVehicle(c,this.height)
  c.incident=2;c.incidentZ=z
  if(c.driver)c.driver=driver(c.i,this.config.level)
  if(c===this.p)this.burst=0
 }
 gap(distance){
  return distance-this.length*Math.round(distance/this.length)
 }
 step(dt,k){
  if(this.done)return
  this.time+=dt
  this.wetness=wetness(this.config.weather,this.time)
  this.flash=this.wetness>.68&&this.time%14>12&&this.time%14<12.16

  const {config:o,length:L,bend,p}=this
  for(const c of this.cars){
   const b=c.b
   if(!Number.isFinite(b.position.x+b.position.y+b.position.z+b.velocity.lengthSquared())||
      Math.abs(b.position.x)>15||b.position.y<this.height(b.position.z,b.position.x)-.5||
      Math.abs(b.quaternion.w)<.71||Math.abs(c.roll)>1)this.recover(c)
  }
  flags(this,dt)
  for(const c of this.cars)if(c.driver){
   // Never reduce contact, rules or control rates. Skip alternate plans
   // only for distant, isolated cars on open straights.
   if(this.tick&&(this.tick+c.i)%6)continue
   const z=c.b.position.z
   if(this.tick&&(this.tick+c.i)%12&&Math.abs(this.gap(z-p.b.position.z))>250&&
      !c.driver.pitting&&!c.yellow&&!c.driver.pass&&Math.abs(bend(z+35))<.001&&
      !this.cars.some(a=>a!==c&&Math.abs(this.gap(a.b.position.z-z))<140))continue
   plan(this,c)
  }
  this.tick++
  for(const c of this.cars){
   const b=c.b
   c.wallTimer=Math.max(0,c.wallTimer-dt)
   barriers(c)
   contacts(c,this.height,0)
   const {position:q,velocity:v}=c.b,s=Math.max(0,v.z),d=q.z,x=q.x,u=(d%L+L)%L
   c.oldZ=d;c.oldX=x
   const ai=c.i>0,curve=bend(d+4),wet=this.wetness>.35
   let brake=k.KeyS||k.ArrowDown,gas=k.KeyW||k.ArrowUp||o.autoGas&&!brake
   let turn=Number(!!(k.KeyD||k.ArrowRight))-Number(!!(k.KeyA||k.ArrowLeft))
   if(!ai&&!turn&&o.tilt)turn=clamp(k.tilt||0,-1,1)
   const ahead=this.cars.find(a=>{
    const gap=this.gap(a.b.position.z-d)
    return a!==c&&gap>0&&gap<24&&Math.abs(a.b.position.x-x)<2.6
   })
   const pit=u>65&&u<195&&x>8&&x<=11
   if(ai){
    ({turn,gas,brake}=controls(c))
    // Leave tyre grip for cornering when torque would saturate the rear axle.
    const margin=wet?4.5:7
    if(!c.driver.pitting&&(Math.abs(x+v.x*.6)>margin||Math.abs(x)>7)&&s>11)gas=false
    if(Math.abs(curve)*s*s>(wet?6:12)*(.58+.0042*c.tyre))gas=false
   }
   if(c.penalty>0){
    if(s<=80/3.6)c.penalty=Math.max(0,c.penalty-dt)
    if(s>21.8){gas=false;brake=true}
   }
   c.hit=Math.max(0,c.hit-dt)
   if(pit&&(!ai||c.driver.pitting&&u>=c.driver.box&&s<10)&&c.grounded===4&&s<23&&!c.serviced&&!c.stop)c.stop=2.4
   if(u>220)c.serviced=0
   if(c.stop){c.throttle=0;c.vertical=0;c.baseY=q.y;c.boost=false;if(!ai)this.burst=0;c.stop=Math.max(0,c.stop-dt);v.setZero();b.force.y=MASS*G;if(!c.stop)Object.assign(c,{tyre:100,damage:0,fuel:100,serviced:1,noseDent:0,tailDent:0,sideDent:0,strike:null});continue}
   c.steer+=(turn-c.steer)*(1-Math.exp(-dt*(turn?9:13)))
   c.drs=!c.yellow&&!c.penalty&&!!(ai?ahead:k.KeyE)&&!wet&&!brake&&Math.abs(curve)<.003&&s>30
   if(ai)c.boost=!c.yellow&&!c.penalty&&Math.abs(curve)<.003&&!!c.driver.pass&&c.energy>1&&gas
   else{
    if(!k.Space)this.depleted=false
    if(brake||c.energy<=1)this.burst=0
    if(k.Space&&c.energy<=1)this.depleted=true
    c.boost=!c.penalty&&!!(k.Space||this.burst>0)&&!brake&&!this.depleted&&c.energy>1
    this.burst=Math.max(0,this.burst-dt)
    gas=gas||c.boost
   }
   c.energy=clamp(c.energy+dt*(c.boost?-21:brake?16:2),0,100)
   if(ai||!o.manual)c.gear=clamp(this.gears.findIndex(g=>g>s+.1)===-1?8:this.gears.findIndex(g=>g>s+.1),1,8)
   c.throttle=Number(!!gas&&!brake)
   drive(c,dt,gas,brake,curve,this.wetness,!!ahead,o,this.gears,ai,pit)
   c.vertical=v.y+dt*(b.force.y/MASS-G)
   c.baseY=q.y
   c.tyre=Math.max(0,c.tyre-dt*s*(.008+.004*Math.abs(c.steer)))
   c.fuel=Math.max(0,c.fuel-dt*s*.006)
  }
  // Cannon integrates forces. Periodic planar contacts are handled once below.
  for(const c of this.cars){
   const b=c.b
   b.position.y=c.grounded?CG:c.baseY;b.velocity.y=0;b.aabbNeedsUpdate=true
  }
  this.world.step(dt)
  solveContacts(this)
  for(const c of this.cars){
   const {position:q,velocity:v}=c.b
   // Keep collision impulses in the road plane. Suspension alone controls height.
   v.y=c.vertical;q.y=c.baseY+v.y*dt
   const floor=this.height(q.z,q.x)+CG-.061
   if(q.y<floor){q.y=floor;v.y=Math.max(0,v.y)}
   v.z=clamp(v.z,-10,c.car.speed/3.6)
   v.x=clamp(v.x,-19,19)
   barriers(c)
   contacts(c,this.height,dt)
   validate(this,c,dt)
   if(Math.abs(q.x)<7&&c.grounded===4)c.safeZ=q.z
  }
  classify(this)
 }
}
