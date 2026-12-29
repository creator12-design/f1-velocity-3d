// Absolute checkpoint indices survive reversing over the finish line.
const gates=8
export function timing(c){
 Object.assign(c,{gate:1,laps:0,finish:Infinity,cut:0,warning:0,penalty:0,yellow:false,
  incident:0,progress:c.b.position.z,lapStart:0})
}
export function flags(r,dt){
 for(const c of r.cars){
  c.incident=Math.max(0,c.incident-dt)
  c.warning=Math.max(0,c.warning-dt)
  c.yellow=false
  for(const o of r.cars){
   if(!o.incident)continue
   const gap=r.gap(o.incidentZ-c.b.position.z)
   if(o===c||gap>=-12&&gap<125){c.yellow=true;break}
  }
 }
}
export function validate(r,c,dt){
 if(Number.isFinite(c.finish))return
 const L=r.length,{x,z}=c.b.position,u=(z%L+L)%L
 const pit=x>8&&u>=65&&u<=195
 // The Frenet road prevents bypassing geometry. Crossing a bend on the
 // inside runoff at racing speed is still a track-limits violation.
 if(!pit&&Math.abs(x)>8.86&&x*r.bend(z)>.035&&c.b.velocity.z>16){
  c.cut+=dt
  if(c.cut>=.35&&!c.warning){c.warning=4;c.penalty=3}
 }else c.cut=0
 const next=c.gate*L/gates
 if(z>=next){
  if(c.oldZ>=next||z-c.oldZ>4){
   c.safeZ=Math.min(c.safeZ,next-3)
   r.recover(c);c.warning=4;c.penalty=3
  }else{
   if(c.gate%gates===0){
    const at=r.time-dt*(z-next)/(z-c.oldZ)
    c.laps++
    if(c===r.p){
     r.best=Math.min(r.best,at-c.lapStart+c.penalty)
     r.last=at
    }
    c.lapStart=at
    if(r.config.mode!=='Practice'&&c.laps>=r.config.laps){
     c.finish=at+c.penalty
    }
   }
   c.gate++
  }
 }
 c.progress=Math.min(c.b.position.z,c.gate*L/gates)
}
export function classify(r){
 r.order.sort((a,b)=>a.finish-b.finish||b.progress-a.progress||b.i-a.i)
 r.rank=r.order.indexOf(r.p)+1
 r.lap=Number.isFinite(r.p.finish)?r.p.laps:r.p.laps+1
 if(r.time>=r.p.finish){r.time=r.p.finish;r.done=true}
}
