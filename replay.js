// Keep only the last few seconds of render data. No Cannon objects, DOM nodes
// or audio sources are retained. Playback never writes to the live race.
export function replayBuffer(rate=30,seconds=6){
 const frames=new Array(rate*seconds)
 let head=0,size=0,last=-Infinity,index=0,clock=0
 function record(race){
  if(race.time-last<1/rate-1e-6)return
  const frame=frames[head]??={cars:race.cars.map(()=>({
   b:{position:{},velocity:{}},wheels:[{},{},{},{}]
  }))}
  frame.p=frame.cars[0]
  frame.wetness=race.wetness;frame.flash=race.flash
  frame.rank=race.rank;frame.lap=race.lap;frame.time=race.time
  for(const c of race.cars){
   const out=frame.cars[c.i]
   Object.assign(out.b.position,c.b.position)
   Object.assign(out.b.velocity,c.b.velocity)
   for(const k of keys)out[k]=c[k]
   for(let j=0;j<4;j++){
    const w=c.wheels[j],b=out.wheels[j]
    b.x=w.x;b.y=w.y;b.angle=w.angle
   }
  }
  last=race.time
  head=(head+1)%frames.length;size=Math.min(size+1,frames.length)
 }
 function begin(){
  index=(head+frames.length-size)%frames.length
  clock=frames[index].time
 }
 function next(dt){
  clock+=dt
  if(clock>last)return null
  while(frames[index].time<clock&&frames[index].time<last)index=(index+1)%frames.length
  return frames[index]
 }
 return {record,begin,next,get ready(){return size>1}}
}
const keys=['i','damage','noseDent','sideDent','tailDent','hit','strike','yaw','roll','pitch','grade','bank',
 'az','boost','drs','braking','steerAngle','steer','throttle']
