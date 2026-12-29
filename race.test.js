import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Race} from './race.js'
import fs from 'node:fs'
import {circuit} from './circuit.js'
const data=JSON.parse(fs.readFileSync('public/world.json'))
for(const [name,points] of Object.entries(data.tracks)){
 test(name+' continuous elevation and four-wheel contact at speed',()=>{
  const t=circuit(points)
  assert.equal(t.level(0),t.level(t.L))
  assert.equal(t.level(180,10),0)
  // Isolate vertical dynamics from cornering forces over a complete circuit.
  const r=new Race({mode:'Practice',sensitivity:1},t.L,()=>0,data.gears,t.height)
  const q=r.p.b.position
  let bank=0,peak=0
  for(let tick=0;tick<5000&&q.z<t.L;tick++){
   r.advance(1/60,{KeyW:true})
   bank=Math.max(bank,Math.abs(r.p.bank))
   peak=Math.max(peak,t.level(q.z))
   assert.equal(r.p.grounded,4,'lost contact at '+q.z)
   assert.ok(Math.abs(q.y-t.level(q.z,q.x)-.31)<.09)
   assert.equal(t.pos(q.z,q.x).y,t.height(q.z,q.x))
  }
  assert.ok(q.z>=t.L&&bank>.005&&peak>1)
 })
 test(name+' complete race with ten AI rivals',()=>{
  const t=circuit(points)
  assert.ok(t.pos(0).distanceTo(t.pos(t.L))<.01)
  const r=new Race({mode:'Quick Race',level:2,laps:1,sensitivity:1},t.L,t.bend,data.gears,t.height)
  for(let i=0;i<60*240&&!r.done;i++){
   const {position:q,velocity:v}=r.p.b
   const steer=t.bend(q.z+4)*v.z*v.z*.08-q.x*1.4
   const brake=Math.abs(t.bend(q.z+36))>.009&&v.z>39
   r.step(1/60,{KeyW:!brake,KeyS:brake,KeyD:steer>2,KeyA:steer< -2})
  }
  assert.equal(r.cars.length,11);assert.equal(new Set(r.cars.map(c=>c.car.id)).size,11)
  assert.ok(r.done&&r.cars.every(c=>Number.isFinite(c.b.position.x)&&c.b.position.z>100))
 })
}
const create=(mode='Time Trial')=>new Race({mode,laps:2,sensitivity:1,level:1},1000,()=>0,data.gears)
test('boost alone starts the car, respects braking and stops at depletion',()=>{
 const r=create(),p=r.p
 r.tapBoost()
 for(let i=0;i<30;i++)r.step(1/60,{})
 assert.ok(p.boost&&p.b.velocity.z>5&&p.energy<100)
 for(let i=0;i<30;i++)r.step(1/60,{})
 assert.equal(p.boost,false)
 r.step(1/60,{Space:true})
 assert.ok(p.boost)
 r.step(1/60,{Space:true,KeyS:true})
 assert.equal(p.boost,false)
 for(let i=0;i<500;i++)r.step(1/60,{Space:true})
 assert.ok(!p.boost&&r.depleted)
})
test('throttle, steering, braking, ERS and DRS',()=>{
 const r=create(),p=r.p
 for(let i=0;i<240;i++)r.step(1/60,{KeyW:true,KeyE:true})
 assert.ok(p.drs&&p.b.velocity.z>35&&p.gear>1)
 r.step(1/60,{KeyW:true,Space:true});assert.ok(p.energy<100)
 for(let i=0;i<30;i++)r.step(1/60,{KeyS:true,KeyD:true})
 assert.ok(p.b.velocity.z<42&&p.b.position.x>-2)
})
test('finish and timing',()=>{
 const r=create()
 for(let i=0;i<3600;i++)r.step(1/60,{KeyW:true})
 assert.ok(r.done&&r.best<r.time&&r.lap===2)
})
test('AI, contact and pit service',()=>{
 const r=create('Quick Race')
 for(let i=0;i<100;i++)r.step(1/60,{})
 assert.ok(r.cars[1].b.position.z>9)
 r.p.b.position.set(12,0,100);r.step(1/60,{})
 assert.ok(r.p.damage>0)
 for(let i=0;i<155;i++)r.step(1/60,{})
 assert.equal(r.p.damage,0)
})

import {fleet} from './fleet.js'
test('every constructor uses its rated limiter and releases the brake',()=>{
 for(const car of fleet){
  const race=new Race({mode:'Practice',team:car.color,sensitivity:1},5000,()=>0,data.gears)
  const p=race.p
  p.b.velocity.z=105
  race.step(1/60,{KeyW:true})
  assert.equal(p.b.velocity.z,car.speed/3.6)
  race.step(1/60,{KeyS:true})
  assert.ok(p.braking&&p.pitch>0)
  race.step(1/60,{})
  assert.equal(p.braking,false)
 }
})
test('collision causes damage and a change of position is counted',()=>{
 const race=create('Quick Race')
 race.p.b.velocity.z=40
 race.cars[1].b.position.set(-2,0,4)
 race.step(1/60,{})
 assert.ok(race.p.damage>0)
 race.p.b.position.z=100
 race.step(1/60,{})
 assert.equal(race.rank,1)
})

import {replayBuffer} from './replay.js'
test('finish replay wraps, copies wheel poses, stops and leaves the race unchanged',()=>{
 const r=create('Practice'),buffer=replayBuffer()
 for(let i=0;i<600;i++){
  r.advance(1/60,{KeyW:true})
  buffer.record(r)
 }
 const end=r.p.b.position.z
 buffer.begin()
 const first=buffer.next(0)
 assert.ok(first.time>3.9&&first.time<4.1)
 assert.ok(first.p.b.position.z<end)
 assert.notEqual(first.p.wheels[0].angle,r.p.wheels[0].angle)
 assert.ok(buffer.next(5.8))
 assert.equal(buffer.next(.3),null)
 assert.equal(r.p.b.position.z,end)
 buffer.begin()
 assert.equal(buffer.next(0).time,first.time)
})
