import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Race} from './race.js'
import {circuit} from './circuit.js'
import {plan,racingLine} from './opponents.js'
import {solveContacts} from './incidents.js'
import {CG,DT,LIMIT} from './vehicle.js'
const data=JSON.parse(fs.readFileSync('public/world.json'))
const grid=(level=1,bend=()=>0)=>new Race({mode:'Quick Race',level,laps:3,sensitivity:1},2000,bend,data.gears)

test('braking profile anticipates corners across the lap seam and accounts for rain',()=>{
 const bend=d=>d>=20&&d<50?.022:0
 const line=racingLine(2000,bend,false),wet=racingLine(2000,bend,true)
 assert.ok(line(1900).speed<line(1700).speed)
 assert.ok(wet(1900).speed<line(1900).speed)
 assert.ok(line(30).lane>0&&line(1976).lane<0)
})
test('difficulty increases pace without altering vehicle limits',()=>{
 let speed=0
 for(let i=0;i<4;i++){
  const r=grid(i),a=r.cars[10]
  plan(r,a)
  assert.ok(a.driver.target>speed&&a.driver.target<=a.car.speed/3.6)
  speed=a.driver.target
  assert.equal(new Set(r.cars.slice(1).map(c=>c.driver.style)).size,4)
 }
})
test('passes a slower car on the free side and defends once against a closing rival',()=>{
 const r=grid(),a=r.cars[10],lead=r.cars[9],other=r.cars[8]
 a.b.velocity.z=37
 lead.b.position.set(-2,CG,96);lead.b.velocity.z=25
 other.b.position.set(1.7,CG,85)
 plan(r,a)
 assert.equal(a.driver.pass,lead)
 assert.ok(a.driver.lane< -4)
 a.driver.pass=null
 lead.b.position.set(-2,CG,69);lead.b.velocity.z=41
 other.b.position.z=40
 plan(r,a)
 assert.ok(a.driver.defendUntil>0)
 const until=a.driver.defendUntil
 r.time=.5;plan(r,a)
 assert.equal(a.driver.defendUntil,until)
})
test('worn tyres lead to service and repair',()=>{
 const r=grid(),a=r.cars[1]
 a.tyre=28;a.damage=33
 let stopped=false
 for(let i=0;i<1800&&!a.serviced;i++){
  r.step(DT,{})
  if(a.stop){stopped=true;assert.equal(a.b.velocity.z,0)}
 }
 assert.ok(stopped&&a.serviced&&a.tyre===100&&!a.damage)
})
test('a missed gate cannot count a lap and repeated line crossings cannot double count',()=>{
 const r=grid()
 r.p.b.position.z=1999
 r.p.b.velocity.z=90
 r.step(DT,{})
 assert.equal(r.p.gate,1)
 assert.ok(r.p.penalty&&r.p.b.position.z<250)
 const t=new Race({mode:'Practice',sensitivity:1},2000,()=>0,data.gears)
 while(t.lap===1&&t.time<60)t.step(DT,{KeyW:true})
 assert.equal(t.lap,2)
 t.p.b.position.z=1999;t.p.b.velocity.z=90
 t.step(DT,{})
 assert.equal(t.lap,2)
})
test('inside runoff incurs a slowdown while a pit entry does not',()=>{
 const r=grid(1,()=>.006)
 r.p.b.position.set(9.5,CG,205);r.p.b.velocity.z=34
 for(let i=0;i<24;i++)r.step(DT,{KeyW:true,KeyD:true})
 assert.ok(r.p.penalty>0)
 for(let i=0;i<300;i++)r.step(DT,{})
 assert.equal(r.p.penalty,0)
 const pit=grid(1,()=>.006)
 pit.p.b.position.set(9.5,CG,100);pit.p.b.velocity.z=30
 for(let i=0;i<24;i++)pit.step(DT,{KeyW:true})
 assert.equal(pit.p.penalty,0)
})
test('side scrape against wall separates cars, dissipates sliding speed and triggers local yellow',()=>{
 const r=grid(),a=r.p,b=r.cars[1]
 a.b.position.set(LIMIT,CG,96);b.b.position.set(LIMIT-2.35,CG,96)
 b.b.velocity.set(15,0,22)
 r.step(DT,{})
 assert.ok(a.b.position.x<=LIMIT&&a.b.position.x-b.b.position.x>=2.279)
 assert.ok(a.strike&&b.strike&&b.b.velocity.z<21)
 r.step(DT,{})
 assert.ok(r.cars[10].yellow&&!r.cars[10].drs)
 assert.ok(a.grounded===4&&b.grounded===4)
})
test('swept corner contact is detected even if final boxes no longer overlap',()=>{
 const r=grid(),a=r.p,b=r.cars[1]
 for(const c of r.cars){c.oldZ=c.b.position.z;c.oldX=c.b.position.x;c.baseY=CG}
 a.oldX=0;a.oldZ=100;b.oldX=2.05;b.oldZ=105
 a.b.position.set(0,CG,101.6);a.b.velocity.z=96
 b.b.position.set(2.35,CG,105);b.b.velocity.x=18
 solveContacts(r)
 assert.ok(a.damage&&b.damage&&a.b.velocity.z<60)
})
test('recovery avoids approaching cars and never moves a driver forward',()=>{
 const r=grid(),a=r.cars[8]
 a.b.position.set(0,CG,-18);a.b.velocity.z=70
 r.recover()
 assert.ok(r.p.b.position.z<=0&&Math.abs(r.p.b.position.x)>=3)
})
for(const [name,points] of Object.entries(data.tracks)){
 test(name+' ten opponents finish three laps past stationary traffic',()=>{
  const t=circuit(points)
  const r=new Race({mode:'Quick Race',level:2,laps:3,sensitivity:1,weather:'Storm'},t.L,t.bend,data.gears,t.height)
  const field=r.cars.slice(1)
  for(let i=0;i<60*360&&!field.every(c=>isFinite(c.finish));i++){
   r.step(DT,{})
   for(const c of field){
    assert.ok(c.b.velocity.z<=c.car.speed/3.6)
    assert.ok(c.b.position.z-c.oldZ<2.5)
    assert.ok(Math.abs(c.b.position.x)<=LIMIT)
   }
  }
  assert.ok(field.every(c=>c.laps===3&&Number.isFinite(c.finish)))
  assert.equal(r.rank,11)
 })
}

test('separating cars do not stick after a bumper contact',()=>{
 const r=grid(),a=r.p,b=r.cars[1]
 for(const c of r.cars){c.oldZ=c.b.position.z;c.oldX=c.b.position.x;c.baseY=CG}
 b.oldZ=4.44;b.oldX=a.oldX;b.b.position.set(a.oldX,CG,5)
 solveContacts(r)
 assert.equal(b.b.position.z,5)
 assert.equal(a.b.position.z,0)
})

test('eleven-car pileup settles within a tenth of a millimetre without launching cars',()=>{
 const r=grid(2)
 for(const c of r.cars)c.b.position.set(0,CG,4.445*c.i)
 r.p.b.velocity.z=95
 r.step(DT,{})
 assert.ok(r.p.noseDent>0&&r.cars[1].tailDent>0)
 for(let i=1;i<r.cars.length;i++){
  const a=r.cars[i],b=r.cars[i-1]
  assert.ok(a.b.position.z-b.b.position.z>4.4399)
  assert.equal(a.grounded,4)
 }
})
test('a moving driver leaves the yellow zone at the point of impact',()=>{
 const r=grid(),c=r.cars[1]
 c.incident=3;c.incidentZ=10
 c.b.position.z=210
 r.p.b.position.z=60
 r.step(DT,{})
 assert.equal(r.p.yellow,false)
 assert.equal(r.cars[2].yellow,true)
})
test('a pass is abandoned when fast traffic closes from behind in the passing lane',()=>{
 const r=grid(),a=r.cars[10],lead=r.cars[9],other=r.cars[8]
 a.b.velocity.z=37
 lead.b.position.set(-2,CG,96);lead.b.velocity.z=25
 plan(r,a)
 assert.equal(a.driver.pass,lead)
 const lane=a.driver.passLane
 other.b.position.set(lane,CG,65);other.b.velocity.z=65
 plan(r,a)
 assert.notEqual(a.driver.lane,lane)
})
test('an opponent reaching the chequered flag skips a stop beyond the finish',()=>{
 const r=grid(),c=r.cars[10]
 c.laps=2;c.tyre=29;c.b.position.z=5920
 plan(r,c)
 assert.equal(c.driver.pitting,false)
 c.laps=1;c.b.position.z=3920
 plan(r,c)
 assert.equal(c.driver.pitting,true)
})
test('pit repairs clear impact deformation',()=>{
 const r=grid()
 r.p.b.position.set(10.84,CG,120);r.p.b.velocity.set(12,0,24)
 r.step(DT,{})
 assert.ok(r.p.sideDent>0)
 for(let i=0;i<160;i++)r.step(DT,{})
 assert.equal(r.p.sideDent,0)
 assert.equal(r.p.strike,null)
})
