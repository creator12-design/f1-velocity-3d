import test from 'node:test'
import assert from 'node:assert/strict'
import {profile,governor} from './performance.js'
import {Race} from './race.js'
import {tiltReading,steering} from './mobile.js'

test('presets increase distance and density without changing saved quality indexes',()=>{
 const tiers=[-1,0,1,2,3].map(profile)
 assert.deepEqual(tiers.map(t=>t.name),['Ultra Low','Low','Medium','High','Ultra'])
 for(let i=1;i<5;i++)for(const key of ['scale','range','rows'])assert.ok(tiers[i][key]>tiers[i-1][key])
})
test('adaptive graphics ignores spikes and holds each change during cooldown',()=>{
 const adapt=governor(false)
 assert.deepEqual([55,55,20,60,30,30].map(adapt),[0,0,0,0,0,-1])
 assert.deepEqual(Array(4).fill(25).map(adapt),[0,0,0,0])
 assert.equal(Array(8).fill(60).map(adapt).at(-1),1)
})
test('mobile steering recalibrates after rotation and handles dead zone',()=>{
 globalThis.screen={orientation:{angle:0}}
 tiltReading({beta:15,gamma:4})
 tiltReading({beta:15,gamma:5})
 assert.equal(Math.abs(steering()),0)
 tiltReading({beta:15,gamma:30})
 assert.equal(steering(),1)
 screen.orientation.angle=90
 tiltReading({beta:15,gamma:5})
 assert.equal(Math.abs(steering()),0)
 tiltReading({beta:41,gamma:5})
 assert.equal(steering(),-1)
 delete globalThis.screen
})
test('automatic gas yields to braking and steering buttons override tilt',()=>{
 const r=new Race({mode:'Practice',sensitivity:1,autoGas:true,tilt:true},2000,()=>0,[0,23,36,48,60,71,81,90,100])
 for(let i=0;i<70;i++)r.advance(1/60,{tilt:.1})
 assert.ok(r.p.b.velocity.z>10&&r.p.steer>0)
 const speed=r.p.b.velocity.z
 r.advance(.1,{KeyA:true,KeyS:true,tilt:1})
 assert.ok(r.p.steer<0&&r.p.b.velocity.z<speed&&r.p.throttle===0)
})
