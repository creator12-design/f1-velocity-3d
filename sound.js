  let ctx,master,motor,gain,hiss,noise,lastGear=1,hit=false
let crowd,pan,engineLevel,previousRank=11,cheerUntil=0
export function startAudio(volume,level){
 engineLevel=level/100
 if(!ctx){
 ctx=new AudioContext()
 master=ctx.createGain();master.connect(ctx.destination)
 crowd=ctx.createGain();crowd.gain.value=0
 pan=ctx.createPanner();pan.distanceModel='inverse';pan.refDistance=16;pan.rolloffFactor=1.2
 pan.connect(crowd).connect(master)
 fetch('./crowd.wav').then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a)).then(buffer=>{
   const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(pan);src.start()
 }).catch(console.error)
 motor=ctx.createOscillator();motor.type='sawtooth'
 gain=ctx.createGain();gain.gain.value=0;motor.connect(gain).connect(master);motor.start()
 noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 const src=ctx.createBufferSource();src.buffer=noise;src.loop=true
 hiss=ctx.createGain();hiss.gain.value=0;src.connect(hiss).connect(master);src.start()
 }
 ctx.resume();master.gain.value=volume/100;cue(95,.55)
}
export function cue(freq=660,duration=.09){
 if(!ctx)return
 const src=freq?ctx.createOscillator():ctx.createBufferSource(),g=ctx.createGain()
 if(freq)src.frequency.value=freq;else src.buffer=noise
 src.connect(g).connect(master);g.gain.value=.23;g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration)
 src.start();src.stop(ctx.currentTime+duration)
}
export function engine(p,rpm,run,wet){
 if(!ctx)return
 motor.frequency.setTargetAtTime(52+rpm*223,ctx.currentTime,.045)
 gain.gain.setTargetAtTime(run?.11*engineLevel:0,ctx.currentTime,.04)
 hiss.gain.setTargetAtTime(run?((wet?.055:0)+(Math.abs(p.b.velocity.x)>9?.13:0)):0,ctx.currentTime,.05)
 if(p.gear!==lastGear)cue(135)
 if(!hit&&p.hit)cue(0,.42)
 hit=p.hit>0;lastGear=p.gear
}
export function crowdSound(race,phase,audio){
 if(!ctx)return
 let t=ctx.currentTime
 if(race.rank<previousRank)cheerUntil=t+2
 previousRank=race.rank
 const win=phase==='finish'&&race.rank===1
 const amount=win?2:phase==='race'?.76+(t<cheerUntil?.45:0)+(race.lap===race.config.laps?.27:0):0
 const {x,y,z}=audio
 pan.positionX.setTargetAtTime(x,t,.08);pan.positionY.setTargetAtTime(y,t,.08);pan.positionZ.setTargetAtTime(z,t,.08)
 crowd.gain.setTargetAtTime(amount*race.config.crowdVol/100,t,.16)
}
