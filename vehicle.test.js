import test from 'node:test'
import assert from 'node:assert/strict'
import {Race} from './race.js'
import {DT,CG,MASS,G,RADIUS,LIMIT,surfaceHeight,AERO,K} from './vehicle.js'
const make=(height,curve=0,weather='Clear')=>new Race({mode:'Practice',level:1,sensitivity:1,weather},4000,()=>curve,[0,23,36,48,60,71,81,90,100],height)
function run(r,n,k={}){
 for(let i=0;i<n;i++)r.advance(DT,k)
 return r.p
}
function near(a,b,e=.000001){assert.ok(Math.abs(a-b)<e,a+' vs '+b)}
test('parked car stays planted with balanced loads for 30 seconds',()=>{
 const c=run(make(),1800)
 near(c.b.position.y,CG);near(c.b.velocity.y,0);near(c.support,MASS*G)
 near(c.roll,0);near(c.pitch,0)
 for(const w of c.wheels){near(w.y,RADIUS);assert.ok(w.contact&&w.load>0)}
})
test('top speed compresses four springs without bottoming or flying',()=>{
 const r=make(),c=run(r,2400,{KeyW:true})
 assert.ok(c.b.velocity.z>92&&c.b.velocity.z<=c.car.speed/3.6)
 assert.ok(c.b.position.y<CG&&c.b.position.y>CG-.06)
 assert.equal(c.grounded,4);near(c.b.velocity.y,0,.003)
})
test('braking loads front tyres, stops before reverse and drives backwards',()=>{
 const r=make(),c=run(r,200,{KeyW:true})
 assert.ok(c.pitch<0)
 run(r,12,{KeyS:true});assert.ok(c.pitch>0&&c.wheels[1].load>c.wheels[0].load)
 for(let i=0;i<300&&c.b.velocity.z>0.001;i++)run(r,1,{KeyS:true})
 near(c.b.velocity.z,0,.002)
 run(r,60,{ArrowDown:true});assert.ok(c.b.velocity.z< -1)
 const a=c.wheels[0].angle;run(r,1,{ArrowDown:true});assert.ok(c.wheels[0].angle<a)
})
test('high speed steering is reduced and cornering roll remains bounded',()=>{
 const low=make(),fast=make(undefined,.012)
 low.p.b.velocity.z=10;fast.p.b.velocity.z=68
 run(low,12,{KeyD:true});run(fast,12,{KeyD:true})
 assert.ok(Math.abs(fast.p.steerAngle)<Math.abs(low.p.steerAngle))
 assert.ok(fast.p.roll<0)
 for(let i=0;i<180;i++){
  const c=run(fast,1,{KeyW:true,KeyD:true})
  assert.ok(Math.abs(c.roll)<.09&&Math.abs(c.yaw)<=.22&&Math.abs(c.b.position.x)<=LIMIT)
 }
})
test('kerb lifts only one side, grass slows the vehicle',()=>{
 const r=make();r.p.b.position.x=7.45
 const c=run(r,60)
 assert.ok(c.wheels[0].y>c.wheels[2].y+.04)
 assert.equal(c.grounded,4)
 for(const w of c.wheels)near(w.y-RADIUS,surfaceHeight(w.z,7.45-w.x))
 const grass=make(),road=make()
 grass.p.b.position.x=-10
 for(const v of [grass,road]){v.p.b.velocity.z=40;run(v,50)}
 assert.ok(grass.p.b.velocity.z<road.p.b.velocity.z*.75)
})
test('a crest allows flight, landing and settling',()=>{
 const height=d=>d<4?0:d<16?(d-4)*.08:d<22?.96:0
 const r=make(height);r.p.b.velocity.z=24
 let flight=false,fall=false
 for(let i=0;i<280;i++){
  const c=run(r,1)
  if(!c.grounded){flight=true;if(c.b.velocity.y<0)fall=true}
  assert.ok(c.b.position.y>=height(c.b.position.z)+CG-.062)
 }
 const expected=CG-AERO*r.p.b.velocity.z**2/(4*K)
 assert.ok(flight&&fall);near(r.p.b.position.y,expected,.0001);assert.equal(r.p.grounded,4)
})
test('barrier impacts preserve height and recovery restores upright contact',()=>{
 const r=make(),p=r.p
 p.b.position.x=10.82;p.b.velocity.set(16,0,80)
 run(r,1);assert.ok(p.damage>0&&p.b.position.x<=LIMIT);near(p.b.velocity.y,0,.3)
 p.b.position.x=24;run(r,1);near(p.b.position.x,0)
 p.b.quaternion.setFromAxisAngle({x:0,y:0,z:1},Math.PI)
 run(r,1);near(p.b.quaternion.w,1)
 p.b.position.y=-2;r.recover();near(p.b.position.y,CG);assert.equal(p.grounded,4)
})
test('same control sequence at 20, 30, 60, 120 and 144 FPS',()=>{
 const states=[20,30,60,120,144].map(f=>{
  const r=make()
  for(let i=0;i<4*f;i++)r.advance(1/f,{KeyW:true,KeyD:i<f,KeyA:i>=f&&i<2*f})
  return [r.time,...r.p.b.position.toArray(),...r.p.b.velocity.toArray(),r.p.wheels[0].angle]
 })
 for(const s of states)for(let i=0;i<s.length;i++)near(s[i],states[0][i])
})
test('wheel rotation tracks signed travel; full throttle does not move an airborne car forward',()=>{
 const r=make(),c=r.p
 run(r,12,{KeyW:true})
 near(c.wheels[0].angle,c.b.position.z/RADIUS)
 c.b.position.y=CG+1;c.b.velocity.setZero()
 run(r,1,{KeyW:true})
 assert.equal(c.grounded,0);near(c.b.velocity.z,0);near(c.b.velocity.y,-G*DT)
})
test('wet grip increases stopping distance',()=>{
 const distances=['Clear','Storm'].map(weather=>{
  const r=make(undefined,0,weather)
  r.p.b.velocity.z=70
  for(let i=0;i<400&&r.p.b.velocity.z>.01;i++)run(r,1,{KeyS:true})
  near(r.p.b.velocity.z,0,.01)
  return r.p.b.position.z
 })
 assert.ok(distances[1]>distances[0])
})
test('high closing speeds cannot tunnel or launch cars, including lapped traffic',()=>{
 for(const lap of [0,1]){
  const r=new Race({mode:'Quick Race',level:1,sensitivity:1,laps:3},4000,()=>0,[0,23,36,48,60,71,81,90,100])
  const lead=r.cars[1]
  lead.b.position.set(-2,CG,4000*lap+4.7)
  r.p.b.velocity.z=95
  run(r,1)
  assert.ok(r.gap(lead.b.position.z-r.p.b.position.z)>=4.439)
  assert.ok(r.p.damage>0&&lead.damage>0)
  for(const c of [lead,r.p])assert.ok(c.b.velocity.y<=0&&c.grounded===4)
 }
})

import {wetness} from './race.js'
test('dynamic weather transitions gradually, grip follows wetness and DRS closes',()=>{
 assert.deepEqual([0,8,18,28,55,78,90].map(t=>wetness('Dynamic',t)),[0,0,.5,1,1,0,0])
 const braking=[]
 for(const t of [0,18,35]){
  const r=make(undefined,0,'Dynamic')
  r.time=t
  r.p.b.velocity.z=45
  run(r,1,{KeyE:true})
  assert.equal(r.p.drs,t===0)
  run(r,1,{KeyS:true})
  braking.push(-r.p.az)
 }
 assert.ok(braking[0]>braking[1]&&braking[1]>braking[2])
})
test('throttle is available before lights out and resets on recovery',()=>{
 const r=make()
 assert.equal(r.p.throttle,0)
 run(r,1,{KeyW:true})
 assert.equal(r.p.throttle,1)
 r.recover()
 assert.equal(r.p.throttle,0)
})
