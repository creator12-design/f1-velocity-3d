// Persistent Web Audio graph. Only short transients allocate a source per event.
let ctx,master,noise,crowd,pan,player,wind,skid,rain,music,config
let previous={},voices=[],lastCall=-10,lastClap=0,lastFlash=-10
const set=(param,value,tau=.045)=>param.setTargetAtTime(value,ctx.currentTime,tau)
function gain(output){
 const g=ctx.createGain()
 g.gain.value=0;g.connect(output)
 return g
}
function band(type,hz,q){
 const filter=ctx.createBiquadFilter()
 filter.type=type;filter.frequency.value=hz;filter.Q.value=q
 return filter
}
function texture(type,hz,q){
 const filter=band(type,hz,q),level=gain(master)
 const src=ctx.createBufferSource()
 src.buffer=noise;src.loop=true
 src.connect(filter).connect(level);src.start()
 return {level,filter}
}
function motor(spatial){
 const position=spatial?ctx.createPanner():master
 if(spatial){
  position.refDistance=5;position.rolloffFactor=1.35;position.connect(master)
 }
 const level=gain(position),filter=band('lowpass',1400,.7)
 filter.connect(level)
 const fundamental=ctx.createOscillator(),harmonic=ctx.createOscillator()
 fundamental.type='sawtooth';harmonic.type='triangle'
 fundamental.connect(filter);harmonic.connect(filter)
 fundamental.start();harmonic.start()
 return {position,level,filter,fundamental,harmonic}
}
function tune(m,c,rpm,load,volume,doppler=1){
 const id=c.car.id
 const hz=(45+rpm*331)*(1+(id-5)*.007)*doppler
 set(m.fundamental.frequency,hz)
 set(m.harmonic.frequency,hz*(1.497+.501*(id%3)))
 set(m.filter.frequency,430+rpm*1250+load*(1500+id*106))
 set(m.level.gain,volume*(.52+.48*load))
}
function initialise(){
 ctx=new AudioContext()
 const limiter=ctx.createDynamicsCompressor();limiter.connect(ctx.destination)
 master=gain(limiter)
 noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 player=motor(false)
 voices=Array.from({length:6},()=>motor(true))
 wind=texture('lowpass',600,.5)
 skid=texture('bandpass',1900,3)
 rain=texture('highpass',1250,.6)
 crowd=gain(master)
 pan=ctx.createPanner();pan.refDistance=16;pan.rolloffFactor=1.2
 pan.connect(crowd)
 fetch('./crowd.wav').then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a)).then(buffer=>{
  const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(pan);src.start()
 }).catch(console.warn)
 music=new Audio('./victory.wav')
 music.preload='auto'
}
export function startAudio(o){
 if(!window.AudioContext)return
 if(!ctx)initialise()
 config=o
 previous={rank:11,lap:1,gear:1}
 lastCall=-10;lastFlash=-10;lastClap=0
 ctx.resume().catch(console.warn)
 master.gain.value=o.volume/100
 music.pause();music.currentTime=0;music.loop=o.background
 music.volume=o.volume*o.musicVol/10000*.22
 if(o.background&&music.volume)music.play().catch(()=>{})
 cue(95,.55)
}
export function audioMode(mode){
 if(!ctx)return
 if(mode==='pause'||mode==='menu'){
  ctx.suspend();music.pause()
  if(mode==='menu'){near.length=0;for(const m of voices)m.car=null}
  window.speechSynthesis?.cancel()
 }else if(mode==='race'){
  ctx.resume()
  if(config.background&&music.volume)music.play().catch(()=>{})
 }else if(mode==='win'||mode==='finish'){
  music.pause()
  if(mode==='win'){
   music.loop=false;music.currentTime=0;music.volume=config.volume*config.musicVol/10000
   if(music.volume)music.play().catch(()=>{})
  }
 }
}
export function cue(freq=660,duration=.09,volume=.18,end=freq,cutoff=0,output=master){
 if(!ctx||ctx.state==='suspended'||!volume)return
 const src=freq?ctx.createOscillator():ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime
 if(freq){src.frequency.value=freq;src.frequency.exponentialRampToValueAtTime(end,t+duration)}
 else src.buffer=noise
 if(cutoff)src.connect(band('lowpass',cutoff,1)).connect(g)
 else src.connect(g)
 g.connect(output);g.gain.value=volume;g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 src.onended=()=>{src.disconnect();g.disconnect()}
 src.start();src.stop(t+duration)
}
function announce(text,priority=false){
 const speech=window.speechSynthesis
 if(!speech||!window.SpeechSynthesisUtterance||!+config.commentaryVol||!+config.volume)return
 if(!priority&&ctx.currentTime-lastCall<3)return
 const voice=speech.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
 if(!voice)return
 speech.cancel()
 const line=new SpeechSynthesisUtterance(text)
 line.voice=voice;line.rate=1.07;line.volume=config.volume*config.commentaryVol/10000
 speech.speak(line);lastCall=ctx.currentTime
}
function locate(p,v){
 set(p.positionX,v.x);set(p.positionY,v.y);set(p.positionZ,v.z)
}
const near=[]
function opponents(r,offsets){
 const max=[1,2,3,5,6][+config.quality+1]
 near.length=0
 for(const c of r.cars)if(c.i&&offsets[c.i].lengthSq()<10000)near.push(c)
 near.sort((a,b)=>offsets[a.i].lengthSq()-offsets[b.i].lengthSq())
 near.length=Math.min(max,near.length)
 // Keep each oscillator with its driver across changes of order.
 for(const m of voices){
  if(!near.includes(m.car)){
   m.car=null;set(m.level.gain,0)
  }
 }
 for(const c of near){
  const m=voices.find(v=>v.car===c)||voices.find(v=>!v.car)
  m.car=c
  const delta=offsets[c.i]
  locate(m.position,delta)
  const dz=r.gap(c.b.position.z-r.p.b.position.z)
  const closing=(r.p.b.velocity.z-c.b.velocity.z)*dz/Math.hypot(3,dz)
  const rpm=.13+.87*Math.min(1,Math.abs(c.b.velocity.z)/r.gears[c.gear])
  tune(m,c,rpm,c.throttle,.078*config.opponentVol/100,343/(343-closing))
 }
}
export function mix(r,phase,view,rpm,count){
 if(!ctx||!['race','finish'].includes(phase))return
 const p=r.p,s=Math.abs(p.b.velocity.z),run=phase==='race',win=!run&&r.rank===1
 const t=ctx.currentTime,o=config,engine=o.engineVol/100
 const prior=previous
 if(run){
  tune(player,p,rpm,p.throttle,.135*engine)
  if(prior.gear!==p.gear)cue(155,.115,.16*engine,45)
  if(p.boost&&!prior.boost)cue(220,.45,.09*engine,1050)
  if(p.drs&&!prior.drs)cue(0,.2,.22*engine,3400)
  if(p.hit&&!prior.hit)cue(0,.42,.6,580)
  const spin=p.throttle&&s<17&&Math.abs(p.az)>8
  const slip=Math.max(0,(Math.abs(p.b.velocity.x)-5)/9)
  set(skid.level.gain,engine*Math.min(.45,slip*.38+(spin?.21:0)+(p.braking&&s>4?.17:0)))
  set(skid.filter.frequency,950+rpm*1600)
  set(wind.level.gain,.28*(s/100)**2*engine)
  set(rain.level.gain,r.wetness*.072*o.weatherVol/100)
  if(r.flash&&r.time-lastFlash>3){cue(0,1.85,1.1*o.weatherVol/100,175);lastFlash=r.time}
  if(t>=(prior.nextMix||0)){opponents(r,view.offsets);prior.nextMix=t+.03}
  if(!count&&!prior.started){announce('Lights out. We are racing!',true);prior.started=true}
  else if(r.lap>prior.lap&&r.lap===o.laps&&o.mode!=='Practice')announce('Final lap. Bring it home.',true)
  else if(r.rank<prior.rank&&r.time>1)announce('Move complete. Up to position '+r.rank)
 }else{
  for(const m of [player,...voices,wind,rain,skid])set(m.level.gain,0)
  if(!prior.finished)announce(win?'Chequered flag. You take the win!':'Across the line in position '+r.rank,true)
  prior.finished=true
 }
 if(r.rank<prior.rank)prior.cheer=t+2
 const excitement=win?2:run?.72+(t<prior.cheer?.5:0)+(r.lap===o.laps?.27:0):.5
 locate(pan,view.audio)
 set(crowd.gain,excitement*o.crowdVol/100,.16)
 if(t>lastClap&&(win||view.audio.lengthSq()<2400)){
  cue(0,.055,.26,300,4300,pan)
  lastClap=t+.04+Math.random()*.15/excitement
 }
 Object.assign(prior,{lap:r.lap,rank:r.rank,gear:p.gear,boost:p.boost,drs:p.drs,hit:p.hit})
}
