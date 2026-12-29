import {spec} from './fleet.js'
import {World,Body,Box,Vec3} from 'cannon-es'
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export class Race{
 constructor(config,length,bend,gears){
  Object.assign(this,{config,length,bend,gears,time:0,best:Infinity,last:0,lap:1,rank:1,done:false})
  this.rank=['Practice','Time Trial'].includes(config.mode)?1:11
  this.world=new World()
  this.cars=Array.from({length:['Practice','Time Trial'].includes(config.mode)?1:11},(_,i)=>{
   const b=new Body({mass:800,shape:new Box(new Vec3(1,.45,2.25)),linearDamping:0,fixedRotation:true})
   b.position.set(i%2?2:-2,0,i*8)
   this.world.addBody(b)
   let c={b,i,limit:false,braking:false,car:spec(config.team,i),gear:1,energy:100,fuel:100,tyre:100,damage:0,steer:0,hit:0,stop:0,serviced:0,heave:0,spring:0,pitch:0}
   b.addEventListener('collide',e=>{c.damage=Math.min(85,c.damage+Math.abs(e.contact.getImpactVelocityAlongNormal())*.45);c.hit=.32})
   return c
  })
  this.p=this.cars[0]
  this.burst=0
  this.depleted=false
 }
 tapBoost(){
  if(!this.p.stop&&this.p.energy>1&&!this.depleted)this.burst=.55
 }
 step(dt,k){
  if(this.done)return
  this.time+=dt
  const {config:o,length:L,bend,p}=this
  for(const c of this.cars){
   const {position:q,velocity:v}=c.b,s=Math.max(0,v.z),d=q.z,x=q.x,u=(d%L+L)%L
   const ai=c.i>0,curve=bend(d+4),wet=o.weather==='Storm',off=Math.abs(x)>8
   let gas=k.KeyW||k.ArrowUp,brake=k.KeyS||k.ArrowDown
   let turn=Number(!!(k.KeyD||k.ArrowRight))-Number(!!(k.KeyA||k.ArrowLeft))
   const ahead=this.cars.find(a=>a!==c&&a.b.position.z>d&&a.b.position.z<d+24&&Math.abs(a.b.position.x-x)<2.6)
   const pit=u>65&&u<195&&x>8&&x<=11
   if(ai){
    let corner=Math.max(...[0,25,55,90].map(t=>Math.abs(bend(d+t))))
    let target=Math.min(88,Math.sqrt(27/(corner+.0004)))*([.61,.76,.89,1][o.level])*(1-c.i*.009)*(wet?.82:1)
    let lane=clamp(bend(d+40)*175,-3,3)+Math.sin(c.i*4)*1.6
    if(ahead)lane=ahead.b.position.x>0?-4:4
    else if(d>p.b.position.z&&d-p.b.position.z<20)lane=p.b.position.x*.45
    if(this.lap>1&&c.tyre<70+c.i*2&&u>20&&u<165&&!c.serviced){lane=10;target=19}
    turn=clamp((lane-x)*.45-v.x*.12,-1,1)
    gas=s<target;brake=s>target+2
   }
   c.hit=Math.max(0,c.hit-dt)
   if(pit&&s<23&&!c.serviced&&!c.stop)c.stop=2.4
   if(u>220)c.serviced=0
   if(c.stop){c.boost=false;if(!ai)this.burst=0;c.stop=Math.max(0,c.stop-dt);v.setZero();if(!c.stop)Object.assign(c,{tyre:100,damage:0,fuel:100,serviced:1});continue}
   c.steer+=(turn-c.steer)*dt*8
   c.drs=!!(ai?ahead:k.KeyE)&&!wet&&!brake&&Math.abs(curve)<.003&&s>30
   if(ai)c.boost=!!ahead&&c.energy>1&&gas
   else{
    if(!k.Space)this.depleted=false
    if(brake||c.energy<=1)this.burst=0
    if(k.Space&&c.energy<=1)this.depleted=true
    c.boost=!!(k.Space||this.burst>0)&&!brake&&!this.depleted&&c.energy>1
    this.burst=Math.max(0,this.burst-dt)
    gas=gas||c.boost
   }
   c.energy=clamp(c.energy+dt*(c.boost?-21:brake?16:2),0,100)
   if(ai||!o.manual)c.gear=clamp(this.gears.findIndex(g=>g>s+.1)===-1?8:this.gears.findIndex(g=>g>s+.1),1,8)
   c.braking=!!brake||c.limit&&s>22
   const power=c.car.accel/91*(gas&&s<this.gears[c.gear]?(c.fuel>0?15-c.gear*.56:s<15?6:0):0)*(1-c.damage*.007)
   const drag=((10.52*c.car.accel/91-1.4)/(c.car.speed/3.6)**2)*s*s*(c.drs?.72:1)*(ahead?.78:1)
   const a=power+(c.boost?6:0)-drag-1.4-(brake?29*c.car.brakes/90:0)-(off&&!pit?s*.85:0)-(c.limit&&s>22?35:0)
   const grip=c.car.grip/91*(wet?.69:1)*(off&&!pit?.55:1)*(.55+.0045*c.tyre)*(18+.004*s*s)*(brake?.88:1)
   const drift=ai?0:curve*s*s*.48
   const desired=c.steer*Math.min(s*.68,14)*(ai?1:o.sensitivity)
   // Damped chassis heave under aerodynamic load and braking weight transfer.
   const compression=-.000004*s*s+(off?.025*Math.sin(d*2):0)
   c.spring+=dt*(380*(compression-c.heave)-26*c.spring)
   c.heave+=dt*c.spring
   c.pitch+=dt*10*(clamp(-a*.001,-.022,.034)-c.pitch)
   c.b.force.set(800*(clamp((desired-v.x)*6,-grip,grip)-drift),0,800*a)
   c.tyre=Math.max(0,c.tyre-dt*s*(.008+.004*Math.abs(c.steer)))
   c.fuel=Math.max(0,c.fuel-dt*s*.006)
   if(Math.abs(x)>11){q.x=Math.sign(x)*10.98;v.x=-Math.sign(x)*4;v.z*=.72;c.damage=Math.min(85,c.damage+3);c.hit=.3}
  }
  this.world.step(dt)
  for(const c of this.cars)c.b.velocity.z=clamp(c.b.velocity.z,0,c.car.speed/3.6)
  this.rank=1+this.cars.filter(c=>c.b.position.z>p.b.position.z).length
  if(p.b.position.z>=this.lap*L){
   this.best=Math.min(this.best,this.time-this.last);this.last=this.time
   if(o.mode!=='Practice'&&this.lap>=o.laps)this.done=true
   else this.lap++
  }
 }
}
