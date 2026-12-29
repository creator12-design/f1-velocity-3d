import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normalizeSave,restore,readSave} from './saves.js'
import {Race} from './race.js'
import {fleet} from './fleet.js'
import {circuit} from './circuit.js'
const world=JSON.parse(readFileSync('public/world.json'))
const tracks=Object.keys(world.tracks)

test('corrupt JSON is recoverable without losing the original',()=>{
 const storage=new Map([['game','{invalid']])
 globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
 try{
  assert.equal(readSave('game'),null)
  assert.equal(storage.get('game:damaged'),'{invalid')
 }finally{delete globalThis.localStorage}
})
test('damaged records are isolated and valid lap data survives',()=>{
 const row={mode:'Time Trial',best:61}
 const save=normalizeSave({stats:{wins:-3},cup:{stage:9},boards:{[tracks[0]]:[null,row,{mode:'unknown',best:2}]}},tracks)
 assert.deepEqual(save.boards[tracks[0]],[row])
 assert.deepEqual(save.cup,{stage:0,points:0})
 assert.equal(save.stats.wins,0)
 const fields=[{id:'autoGas',type:'checkbox',checked:false},{id:'laps',options:[{value:'3'}],value:'1'}]
 restore(fields,{autoGas:'false',laps:3})
 assert.equal(fields[0].checked,false)
 assert.equal(fields[1].value,'3')
})
for(const car of fleet)test(car.name+' road contact, DRS, gear changes and reverse',()=>{
 const r=new Race({team:car.color,mode:'Practice',sensitivity:1,weather:'Clear'},4000,()=>0,world.gears)
 for(let i=0;i<600;i++)r.advance(1/60,{KeyW:true,KeyE:true})
 assert.equal(r.p.car.id,car.id)
 assert.ok(r.p.gear>1&&r.p.drs&&r.p.grounded===4)
 for(let i=0;i<600;i++)r.advance(1/60,{KeyS:true})
 assert.ok(r.p.b.velocity.z<0&&r.p.grounded===4)
})
test('15 simulated minutes with ten rivals, dynamic weather and changing grip',()=>{
 const t=circuit(world.tracks[tracks[0]])
 const r=new Race({team:fleet[0].color,mode:'Championship',level:3,laps:5,sensitivity:1,weather:'Dynamic'},t.L,t.bend,world.gears,t.height)
 for(let second=0;second<900;second++){
  for(let i=0;i<60;i++)r.advance(1/60,{})
  for(const car of r.cars)assert.ok(Number.isFinite(car.b.position.lengthSquared()))
 }
 assert.ok(r.cars.slice(1).every(c=>c.laps===5))
 assert.equal(r.rank,11)
})
