import {clamp} from './vehicle.js'

// Sample once per race. Work backwards from each apex so the braking
// distance is consistent across the start line and through linked corners.
export function racingLine(length,bend,wet){
 const curvature=d=>bend((d%length+length)%length)
 const n=Math.ceil(length/4),step=length/n,points=[]
 for(let i=0;i<n;i++){
  const d=i*step
  const k=curvature(d+4)
  const apex=(curvature(d-10)+2*k+curvature(d+18))/4
  const lane=clamp(235*apex-118*curvature(d+59)-75*curvature(d-49),-3.8,3.8)
  const speed=Math.min(98,Math.sqrt((wet?9.8:14.5)/Math.max(.0001,Math.abs(k)-(wet?.0013:.002))))
  points.push({lane,speed})
 }
 for(let i=2*n-1;i>=0;i--){
  const p=points[i%n],next=points[(i+1)%n]
  p.speed=Math.min(p.speed,Math.sqrt(next.speed**2+2*(wet?10:15)*step))
 }
 return d=>points[(Math.floor(d/step)%n+n)%n]
}

export function driver(i,level){
 const skill=clamp(Number(level??1),0,3)
 const aggression=[.38,.86,.56,.7][i%4]
 return {style:['patient','attacker','balanced','defender'][i%4],aggression,skill,
  pace:[.64,.77,.89,1][skill]*(1-(i*7%11)*.006),
  seed:7919*i+13,nextError:14+i*3,errorUntil:0,offset:0,
  box:72+11*(i-1),lane:i%2?2:-2,target:0,pass:null,defendUntil:0,cooldown:0,pitting:false}
}
function random(a){
 a.seed=(Math.imul(a.seed,1664525)+1013904223)>>>0
 return a.seed/4294967296
}

// Check the lane over the next second, including a rival approaching
// from behind or steering across the planned pass.
function clearLane(r,c,lead,option,gap){
 const v=c.b.velocity,q=c.b.position
 for(const other of r.cars){
  if(other===c||other===lead)continue
  const z=r.gap(other.b.position.z-q.z),dz=other.b.velocity.z-v.z
  if(Math.max(z,z+dz)<-8||Math.min(z,z+dz)>gap+9)continue
  const x=other.b.position.x,end=x+other.b.velocity.x*.45
  if(Math.min(x,end)<option+2.85&&Math.max(x,end)>option-2.85)return false
 }
 return true
}

// Strategic decisions at 10 Hz. Steering, brakes and traction run at 60 Hz.
export function plan(r,c){
 const a=c.driver,{position:q,velocity:v}=c.b,s=Math.max(0,v.z)
 const d=q.z,u=(d%r.length+r.length)%r.length,t=r.time
 const line=r.line(d+3+s*.1),turn=r.line(d+8+s*.21)
 const wet=r.wetness>.35
 let lane=turn.lane,target=line.speed*a.pace*Math.sqrt(.58+.0042*c.tyre)
 let lead=null,gap=Infinity,rear=null,behind=Infinity
 const edge=wet?5.25:6.3
 let left=-edge,right=edge,blocked=null,nearest=90
 for(const other of r.cars){
  if(other===c)continue
  const dz=r.gap(other.b.position.z-d),dx=other.b.position.x-q.x
  if(dz>0&&dz<nearest&&other.b.velocity.z<4&&t>5){blocked=other;nearest=dz}
  if(Math.abs(dz)<6+Math.max(0,(s-other.b.velocity.z)*Math.sign(dz))*.32){
   if(dx>0)right=Math.min(right,other.b.position.x-2.85)
   else left=Math.max(left,other.b.position.x+2.85)
  }
  if(dz>0&&dz<gap&&Math.abs(dx)<2.85){lead=other;gap=dz}
  if(dz<0&&-dz<behind&&Math.abs(dx)<3.5){rear=other;behind=-dz}
 }
 if(t>a.nextError&&Math.abs(r.bend(d+25))>.004&&s>23&&!a.pass&&!c.yellow){
  a.nextError=t+18+10*a.skill+random(a)*35
  a.errorUntil=t+.55+random(a)*.65
  a.offset=(random(a)-.5)*(4-a.skill*.6)
 }
 if(t<a.errorUntil){lane+=a.offset;target*=.84}
 const needsService=c.tyre<50+12*(1-a.aggression)||c.fuel<32||c.damage>28
 const pitAhead=u>r.length-180&&c.laps+1<r.config.laps
 if(!c.serviced&&needsService&&(pitAhead||u<18))a.pitting=true
 if(c.serviced||u>=195&&u<r.length-180)a.pitting=false
 if(a.pass){
  const remaining=r.gap(a.pass.b.position.z-d)
  const unsafe=remaining>6&&!clearLane(r,c,a.pass,a.passLane,remaining)
  if(unsafe||remaining< -6||t>a.until||c.yellow||a.pitting)a.pass=null
 }
 if(!a.pass&&!a.pitting&&!c.yellow&&lead&&gap<16+15*a.aggression&&(s>6||t>5)&&
    (s>lead.b.velocity.z+.4||target>lead.b.velocity.z+2)){
  let best=-Infinity
  for(const sign of [-1,1]){
   const option=lead.b.position.x+sign*3.65
   if(option<left||option>right)continue
   if(!clearLane(r,c,lead,option,gap))continue
   const score=-Math.abs(option-lane)-.35*Math.abs(option-q.x)
   if(score>best){best=score;a.pass=lead;a.passLane=option;a.until=t+4}
  }
 }
 if(a.pass)lane=a.passLane
 else if(!c.yellow&&behind<19&&behind>7&&rear.b.velocity.z>s+1&&t>=a.cooldown&&s>25&&gap>20){
  a.defense=clamp(rear.b.position.x+Math.sign(r.bend(d+50))*1.2,-4,4)
  a.defendUntil=t+(a.style==='defender'?1.6:1)
  a.cooldown=t+5
 }
 if(!a.pass&&t<a.defendUntil&&behind>6&&!c.yellow)lane=a.defense
 if(a.pitting){
  const distance=u>195?r.length-u+a.box:Math.max(0,a.box-u)
  target=Math.min(target,Math.min(29,Math.sqrt(4**2+2*(wet?6:8)*distance)))
  lane=distance<24?9.95:5.25
  if(right===edge)right=9.95
  for(const o of r.cars)if(o!==c&&o.b.position.x>7&&Math.abs(r.gap(o.b.position.z-d))<7)right=6
 }
 if(a.pitting&&u<195){
  for(const o of r.cars){
   const gap=r.gap(o.b.position.z-d)
   if(o!==c&&gap>0&&gap<45&&o.b.position.x>4&&Math.abs(o.b.position.x-q.x)<3.3){
    target=Math.min(target,Math.max(0,o.b.velocity.z+(gap-8)*.85))
   }
  }
 }
 if(blocked&&!a.pitting){
  const ox=blocked.b.position.x
  const direction=ox+3.8>right?-1:ox-3.8<left?1:q.x>=ox?1:-1
  lane=ox+direction*3.8
  if(Math.abs(q.x-ox)>3.1)lane=q.x
 }
 if(lead&&gap<130){
  const closing=Math.max(0,s-lead.b.velocity.z)
  const space=5.6+s*(a.pass ? .045 : .11)+closing*.35
  const safe=Math.sqrt(lead.b.velocity.z**2+2*(wet?11:17)*Math.max(0,gap-space))
  target=Math.min(target,safe)
  if(lead.b.velocity.z>4)target=Math.min(target,Math.max(0,lead.b.velocity.z+(gap-space)*1.8))
  else if(gap<13&&Math.abs(lane-q.x)>.3)target=Math.max(target,Math.min(3,Math.max(0,(gap-4.6)*1.8)))
 }
 if(c.yellow)target=Math.min(target,35)
 // Do not squeeze alongside on a projected crossing path. Brake first.
 if(!a.pitting&&s>15){
  for(const o of r.cars){
   if(o===c)continue
   const dz=r.gap(o.b.position.z-d),closing=s-o.b.velocity.z
   if(dz<4.44||closing<=0||dz>7+closing*.65)continue
   const time=clamp((dz-4.44)/closing,0,.65)
   const lateral=o.b.position.x-q.x+(o.b.velocity.x-v.x)*time
   if(Math.abs(lateral)<2.4)target=Math.min(target,Math.max(0,o.b.velocity.z))
  }
 }
 if(Math.abs(q.x)>7&&!a.pitting)target=Math.min(target,34)
 const desired=left<=right?clamp(lane,left,right):q.x
 a.lane=a.pitting?desired:clamp(desired,-edge,edge)
 a.target=target
}

export function controls(c){
 const a=c.driver,v=c.b.velocity,x=c.b.position.x
 let turn=clamp((a.lane-x)*.29-v.x*.105,-1,1)
 if(!a.pitting&&Math.abs(x+v.x*.68)>6.25&&x*v.x>0)turn=-Math.sign(x)
 const brake=v.z>a.target+1||a.target<1&&v.z>.05
 const gas=v.z<a.target-.1&&!brake
 return {turn,gas,brake}
}
