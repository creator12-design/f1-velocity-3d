// SI units. Track x points right, model x points left. z is distance along the lap.
export const DT=1/60, MASS=800, G=9.81, CG=.31, RADIUS=.37, HALF_TRACK=.92
export const AXLES=[-1.38,1.44], LIMIT=10.86
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const K=104000, AERO=1.42
const D=6300, REACH=.105, wheelbase=AXLES[1]-AXLES[0]
export function impact(c,speed,side=1,axis="z"){
 if(speed<1.5||c.hit>0)return
 c.damage=Math.min(85,c.damage+(speed-1.5)*.32)
 c.hit=.32
 c.strike={speed,side,axis,x:c.b.position.x,z:c.b.position.z}
 // Preserve the direction of accumulated deformation until pit repairs.
 const severity=Math.min(1,(speed-1.5)/36)
 if(axis==='x')c.sideDent=clamp((c.sideDent||0)+side*severity,-1,1)
 else if(side>0)c.noseDent=Math.min(1,(c.noseDent||0)+severity)
 else c.tailDent=Math.min(1,(c.tailDent||0)+severity)
 if(speed>=8){c.incident=3.5;c.incidentZ=c.b.position.z}
}
export function surfaceHeight(d,x){
 const a=Math.abs(x)
 return .05*clamp(Math.min((a-8)/.18,(8.86-a)/.18),0,1)
}
export function setupVehicle(c,height){
 Object.assign(c,{pitch:0,roll:0,pitchRate:0,rollRate:0,yaw:0,steer:0,reverseDelay:0,
  ax:0,az:0,throttle:0,grounded:4,boost:false,drs:false,braking:false,wallTimer:0,steerAngle:0})
 c.wheels=[]
 for(const side of [-1,1])for(const z of AXLES){
  const load=MASS*G*Math.abs(z>0?AXLES[0]:AXLES[1])/wheelbase/2
  c.wheels.push({x:side*HALF_TRACK,z,load,rest:load/K,angle:0})
 }
 c.b.position.y=CG+height(c.b.position.z,c.b.position.x)
 contacts(c,height,0)
}
// Analytic vertical rays against a single-valued road avoid traversing the scene mesh.
export function contacts(c,height,dt){
 const {position:q,velocity:v}=c.b
 let normal=0,front=0,left=0,frontLoad=0
 c.grounded=0
 c.grade=height.grade?.(q.z,q.x)||0
 c.bank=height.bank?.(q.z)||0
 const roadRate=c.grade*v.z+c.bank*v.x
 const cos=Math.cos(c.yaw),sin=Math.sin(c.yaw)
 for(const w of c.wheels){
  const x=q.x-w.x*cos-w.z*sin,d=q.z+w.z*cos-w.x*sin
  const ground=height(d,x)
  const mount=q.y-CG+c.roll*w.x-c.pitch*w.z
  const travel=mount-ground
  w.contact=travel<=REACH
  w.y=RADIUS+Math.max(ground,mount-REACH)
  w.compression=clamp(w.rest-travel,0,.12)
  if(w.contact)c.grounded++
  const rate=v.y-roadRate+c.rollRate*w.x-c.pitchRate*w.z
  w.load=w.contact?clamp(K*w.compression-D*rate,0,18000):0
  if(w.contact&&dt)w.angle=(w.angle+v.z*dt/RADIUS)%(2*Math.PI)
  normal+=w.load
  if(w.z>0)frontLoad+=w.load
  front+=w.load*w.z
  left+=w.load*w.x
 }
 c.support=normal
 c.frontShare=normal>0?frontLoad/normal:.49
 c.frontMoment=front
 c.sideMoment=left
}
export function suspension(c,dt){
 const b=c.b
 const aero=AERO*b.velocity.z**2*(c.drs?.82:1)*c.grounded/4
 b.force.y=c.support-aero
 // Inertia about transverse/longitudinal axes. Ground reactions oppose load transfer.
 const fraction=c.grounded/4
 c.pitchRate+=dt*(-c.frontMoment-MASS*CG*c.az*fraction)/1420
 c.rollRate+=dt*(c.sideMoment-MASS*CG*c.ax*fraction)/690
 c.pitch=clamp(c.pitch+c.pitchRate*dt,-.07,.07)
 c.roll=clamp(c.roll+c.rollRate*dt,-.085,.085)
 c.pitchRate=clamp(c.pitchRate,-1,1)
 c.rollRate=clamp(c.rollRate,-1,1)
}
export function drive(c,dt,gas,brake,curve,wet,slipstream,o,gears,ai,pit){
 const b=c.b,v=b.velocity,s=Math.abs(v.z),x=Math.abs(b.position.x)
 const grass=x>8.86&&!pit,kerb=x>8&&!grass&&!pit
 if(!ai&&brake&&!gas&&v.z<=.03)c.reverseDelay+=dt
 else c.reverseDelay=0
 const reverse=c.reverseDelay>=.42
 const stopping=brake&&!reverse||gas&&v.z<0
 c.braking=!!stopping||c.limit&&s>22
 const ratio=s/gears[c.gear]
 const torque=(15-.56*c.gear)*(1-.115*(1-Math.min(1,ratio))**2)
 const power=c.car.accel/91*(gas&&!brake&&ratio<1?(c.fuel>0?torque:s<15?6:0):0)*(1-c.damage*.007)
 const drag=((10.52*c.car.accel/91-1.4)/(c.car.speed/3.6)**2)*s*s*(c.drs?.72:1)*(slipstream?.78:1)
 const grip=c.car.grip/91*(1-.29*wet)*(grass?.47:kerb?.82:1)*(.58+.0042*c.tyre)
 const normal=clamp(c.support/MASS,0,G+AERO*s*s/MASS)
 const traction=normal*grip*2.08
 const rolling=.24+1.16*Math.min(1,ratio*ratio)+(grass?s*.68:kerb?s*.04:0)
 const slow=stopping?29*c.car.brakes/90:c.limit&&s>22?35:0
 const request=reverse?-6:slow?-Math.sign(v.z)*slow:power+(c.boost?6:0)
 const longitudinal=clamp(request,-traction,traction)
 let az=longitudinal-Math.sign(v.z)*(drag+rolling*c.grounded/4)
 if(!reverse&&v.z>=0)az=Math.max(az,-v.z/dt)
 if(v.z<0&&!reverse)az=Math.min(az,-v.z/dt)
 if(reverse&&v.z>0)az=-v.z/dt
 // Combined-slip budget with a small reserve for steering under hard braking.
 const use=Math.abs(longitudinal)/Math.max(.1,traction)
 const lateral=traction*Math.sqrt(1-.75*use*use)
 const turnDemand=curve*s*s
 const under=clamp(c.frontShare/.49,.65,1)/(1+.38*(turnDemand/Math.max(6,lateral))**2)
 const over=clamp((use-.52)*.46+Math.max(0,c.frontShare-.51)*.6,0,.22)
 const maxAngle=.43/(1+.00065*s*s)
 c.steerAngle=c.steer*maxAngle*(ai?1:o.sensitivity)*under
 const desired=Math.sign(v.z)*Math.min(s*.7,15)*c.steer*(ai?1:o.sensitivity)*under*(1+over)/(1+.00009*s*s)
 const demand=(desired-v.x)*6
 const assist=ai?1:.58
 const force=clamp(demand+turnDemand*assist,-lateral,lateral)
 // The moving road frame accounts for centripetal acceleration.
 const ax=force-turnDemand-G*c.bank*c.grounded/4
 const yawTarget=-Math.atan2(v.x,s+8)-c.steer*over*.25
 c.yaw+=(clamp(yawTarget,-.22,.22)-c.yaw)*Math.min(1,dt*10)
 if(s>.5)az-=G*c.grade*c.grounded/4
 c.ax=force;c.az=az
 b.force.set(MASS*ax,0,MASS*az)
 suspension(c,dt)
}
export function barriers(c){
 const {position:q,velocity:v}=c.b
 const side=Math.sign(q.x)
 if(Math.abs(q.x)<=LIMIT)return
 const speed=Math.max((Math.abs(q.x)-LIMIT)/DT,v.x*side)
 q.x=side*LIMIT
 v.x=-side*Math.min(2,speed*.12)
 if(c.wallTimer<=0&&speed>.1){
  impact(c,speed,side,'x')
  c.damage=Math.min(85,c.damage+1+speed*.16)
  c.hit=.28;c.wallTimer=.45
  v.z*=1-Math.min(.45,.08+speed*.02)
 }
}
