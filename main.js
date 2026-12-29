import {readSave,normalizeSave,restore} from './saves.js'
import {replayBuffer} from './replay.js'
import './mobile.css'
import {fleet,spec} from './fleet.js'
import {mix,audioMode} from './sound.js'
import {Race} from './race.js'
import {profile,suggest,governor,dashboard} from './performance.js'
import {steering,setupMobile,tiltEnabled} from './mobile.js'
import {build,circuit,loadCar,showroom} from './view.js'
import {cue,startAudio} from './sound.js'
const $=id=>document.getElementById(id)
const preview=new URLSearchParams(location.search).get('mobile')==='1'
const mobile=preview||matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0
$('preview').hidden=preview||window!==window.top
document.body.classList.toggle('mobile',mobile)
const panel=dashboard($('metrics'))
let adapt=governor(mobile),cachedTrack,prepared,installEvent
setupMobile()
$('quality').onchange=()=>{
 const preset=profile($('quality').value)
 $('scale').value=String(preset.scale).replace(/^0/,'')
 $('particleDetail').value=String(Math.min(3,preset.detail))
}
$('dashboard').onchange=()=>{$('metrics').hidden=!$('dashboard').checked}
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault();installEvent=e;$('install').hidden=false
})
$('install').onclick=async()=>{
 if(!installEvent)return
 await installEvent.prompt();installEvent=null;$('install').hidden=true
}
async function cacheGame(){
 if(import.meta.env.MODE!=='pages'||!('serviceWorker' in navigator))return
 try{
  const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
  $('offline').textContent='Preparing offline play'
  const worker=reg.installing
  worker?.addEventListener('statechange',()=>{
   if(worker.state==='redundant')$('offline').textContent='Offline download failed. Reload to retry.'
   if(worker.state==='installed'&&reg.active)$('offline').textContent='Update ready. Close game tabs to apply.'
  })
  await navigator.serviceWorker.ready
  $('offline').textContent=reg.waiting?'Update ready. Close game tabs to apply.':'Offline ready'
 }catch{$('offline').textContent='Online only'}
}
const fingers=new Map()
function touchUI(active){
 document.body.classList.toggle('driving',active)
 tiltEnabled(active&&o?.tilt&&!$('tilt').disabled)
 $('touch').hidden=!mobile||!active
 $('shift').hidden=!o?.manual
 fingers.clear()
 for(const button of document.querySelectorAll('#touch .held'))button.classList.remove('held')
}
function release(e){
 const button=fingers.get(e.pointerId)
 if(!button)return
 fingers.delete(e.pointerId)
 if(![...fingers.values()].includes(button)){
  delete keys[button.dataset.hold]
  button.classList.remove('held')
 }
}
for(const button of document.querySelectorAll('[data-hold]')){
 button.onpointerdown=e=>{
  if(phase!=='race')return
  e.preventDefault()
  button.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,button)
  button.classList.add('held')
  keys[button.dataset.hold]=true
  if(button.dataset.hold==='Space'&&!count)race.tapBoost()
 }
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=release
}
for(const button of document.querySelectorAll('[data-action]')){
 button.onclick=()=>{if(phase==='race')action(button.dataset.action)}
}
$('touch').oncontextmenu=e=>e.preventDefault()
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pause();if(phase==='finish'||phase==='replay')audioMode('pause')}
 else last=performance.now()
})
$('team').replaceChildren(...fleet.map(v=>new Option(v.name,v.color)))
const fields=[...document.querySelectorAll('input,select')]
let replay
let state={settings:{},cup:{stage:0,points:0},board:[],stats:{}},data,tracks,race,view,track,o,keys={},phase='menu',count=0,cam=0,time=0
const fmt=t=>Number.isFinite(t)?Math.floor(Math.round(t*1000)/60000)+':'+((Math.round(t*1000)%60000)/1000).toFixed(3).padStart(6,'0'):'—'
async function api(path,method='GET',body){
 if(path==='settings'&&!preview)try{
  localStorage.setItem('velocity:preferences',JSON.stringify(body))
 }catch(e){warn(e)}
 if(import.meta.env.MODE==='pages'){
  const key='f1-velocity-3d:save'
  const save=normalizeSave(readSave(key),tracks)
  if(method==='GET'){
   const track=new URLSearchParams(path.split('?')[1]).get('track')
   return {...save,board:save.boards[track]||[]}
  }
  if(path==='settings')save.settings=body
  if(path==='results'){
   save.stats.races++
   if(body.rank===1&&body.mode!=='Time Trial')save.stats.wins++
   save.boards[body.track]=[...(save.boards[body.track]||[]),body].sort((a,b)=>a.best-b.best).slice(0,10)
   if(body.mode==='Championship'){
    if(save.cup.stage===3)save.cup={stage:0,points:0}
    save.cup.stage++
    save.cup.points+=[25,18,15,12,10,8,6,4,2,1,0][body.rank-1]
   }
  }
  localStorage.setItem(key,JSON.stringify(save))
  return {}
 }
 const r=await fetch('/api/'+path,{method,body:JSON.stringify(body),headers:{'Content-Type':'application/json'}})
 if(!r.ok)throw Error('Save service returned '+r.status)
 return r.json()
}
function warn(e){$('notice').textContent='Local progress unavailable • '+e.message}
async function sync(){try{state=await api('state?track='+encodeURIComponent($('track').value));$('notice').textContent=''}catch(e){warn(e)}}
function config(){
 const cup=$('mode').value==='Championship'
 $('track').disabled=cup
 if(cup)$('track').value=tracks[state.cup.stage%3]
 $('laps').disabled=['Time Trial','Practice'].includes($('mode').value)
 $('level').disabled=$('laps').disabled
 const options=Object.fromEntries(fields.map(f=>[f.id,f.type==='checkbox'?f.checked:f.value]))
 options.laps=options.mode==='Time Trial'?1:+options.laps
 options.sensitivity=+options.sensitivity
 return options
}
function reset(prepare=false){
 o=config()
 if(!prepare){
  $('metrics').hidden=true
  if(!view||race){race=null;prepared=null;replay=null;view=showroom(o,spec(o.team))}
  else view.switchCar({...spec(o.team),color:o.color})
  return
 }
 const key=JSON.stringify(o)
 if(prepared===key&&race?.time===0&&!count)return
 if(cachedTrack!==o.track){cachedTrack=o.track;track=circuit(data.tracks[o.track])}
 prepared=key
 race=new Race(o,track.L,track.bend,data.gears,track.height)
 view=build(track,race,data)
 $('progress').textContent=(track.L/1000).toFixed(2)+' km  /  '+(o.mode==='Championship'?'Round '+(state.cup.stage%3+1)+' of 3  •  '+state.cup.points+' pts':race.cars.length+' driver'+(race.cars.length>1?'s':'')+'  •  '+(o.manual?'Manual':'Automatic'))
}
let step=0,sequence=[],garageItem
const titles={mode:'Choose a mode',track:'Choose a circuit',level:'AI difficulty',laps:'Race distance',weather:'Track conditions',light:'Time of day',review:'Ready to race'}
const hints={'Quick Race':'Race ten rivals','Time Trial':'Set your fastest solo lap',Championship:'Three rounds for the title',Practice:'Unlimited solo laps',Twilight:'Sunset under floodlights',Cycle:'Day to night',Clear:'Dry asphalt',Storm:'Rain and reduced grip'}
function screen(index){
 const cfg=config()
 sequence=['mode','garage',...($('track').disabled?[]:['track']),...($('level').disabled?[]:['level','laps']), 'weather','light','review']
 step=index
 const id=sequence[step]
 $('studio').hidden=id!=='garage'
 $('menu').hidden=id==='garage'
 if(id==='garage'){
  garageItem=[$('team').value,$('color').value]
  if(race)reset()
  phase='garage';displayCar();return
 }
 phase='menu'
 $('title').textContent=titles[id]
 $('steps').textContent=step===0?'RACE WEEKEND   /   SESSION':'RACE WEEKEND   /   '+String(step+1).padStart(2,'0')+' OF '+String(sequence.length).padStart(2,'0')
 $('back').hidden=step===0
 $('start').hidden=$('progress').hidden=id!=='review'
 const box=$('choices')
 box.replaceChildren()
 if(id==='review'){
  reset(true)
  for(const key of sequence.slice(0,-1)){
   const button=document.createElement('button')
   button.textContent=(key==='garage'?spec(cfg.team).name:key==='laps'?cfg.laps+' laps':$(key).selectedOptions[0].text)+'   ›'
   button.onclick=()=>screen(sequence.indexOf(key))
   box.append(button)
  }
  if(cfg.mode==='Championship')$('progress').prepend(cfg.track+' / ')
 }else{
  for(const opt of $(id).options){
   const button=document.createElement('button')
   button.dataset.value=opt.value
   button.className='pick'
   const info=id==='track'?(circuit(data.tracks[opt.value]).L/1000).toFixed(2)+' km'+(opt.value==='Harbour Sprint'?' · Marina skyline':''):hints[opt.value]
   const label=document.createElement('strong')
   label.textContent=id==='laps'?opt.text+(opt.value==='1'?' lap':' laps'):opt.text
   button.append(label)
   if(info){const hint=document.createElement('small');hint.textContent=info;button.append(hint)}
   button.onclick=()=>{
    $(id).value=opt.value

    screen(step+1)
   }
   box.append(button)
  }
 }
 box.classList.toggle('review',id==='review')
 box.animate([{opacity:0,transform:'translateX(-20px)'},{opacity:1,transform:'none'}],{duration:220})
 window.scrollTo(0,0)
}
$('back').onclick=()=>screen(step-1)
$('leave').onclick=()=>{
 ;[$('team').value,$('color').value]=garageItem
 reset();screen(0)
}
function show(title,html,close='Back'){
 $('heading').textContent=title;$('content').innerHTML=html
 $('options').hidden=title!=='Settings';$('close').textContent=close
 $('panel').classList.toggle('result',phase==='finish')
 $('panel').showModal()
}
function menu(){
 touchUI(false)
 audioMode('menu');phase='menu';count=0;$('panel').close();$('hud').hidden=true;$('menu').hidden=false;reset();screen(0)
}
function start(){
 $('panel').close();$('menu').hidden=true;$('hud').hidden=false
 replay=replayBuffer();reset(true);$('dashboard').onchange();prepared=null;panel.reset();adapt=governor(mobile);frames=clock=0;cam=0;keys={};count=5;phase='race';startAudio(o)
 touchUI(true)
 if(!preview)api('settings','PUT',o).catch(warn)
}
function pause(){
 if(phase!=='race')return
 audioMode('pause');phase='pause';keys={}
 race.burst=0
 touchUI(false)
 show('Paused','<button id="recover">Recover car</button><button id="restart">Restart race</button><button id="exit">Return to garage</button>','Resume')
 $('recover').onclick=()=>{race.recover();close()}
 $('restart').onclick=start;$('exit').onclick=menu
}
function close(){
 $('panel').close()
 if(phase==='pause'){audioMode('race');phase='race';touchUI(true)}
 else if(phase==='finish')menu()
 else if($('heading').textContent==='Settings'){
  reset();screen(step)
  if(!preview)api('settings','PUT',o).catch(warn)
 }
}
$('panel').oncancel=e=>{e.preventDefault();close()}
$('close').onclick=close;$('start').onclick=start
$('settings').onclick=()=>show('Settings','')
$('help').onclick=()=>show('Controls','Hold brake after stopping to reverse. Press V or use Pause to recover.<br>'+(mobile?'Hold GAS and steer with the arrows. Hold BRAKE to slow down. Hold BOOST or DRS to activate. Tap CAM to switch view, PIT for the limiter and II to pause. Rotate your phone for a wider view.<br><br>':'')+'WASD or arrows · accelerate, brake and steer<br>Space · ERS boost &nbsp; / &nbsp; Hold E · DRS<br>C · camera &nbsp; / &nbsp; P · pit limiter<br>Q / X · shift down / up in manual mode<br>R · restart &nbsp; / &nbsp; Esc · pause &nbsp; / &nbsp; F · fullscreen<p>Follow the racing line with assisted steering. Hold the inside through bends. For service, enter the right shoulder alongside the garages at under 83 km/h between 65 and 195 m after the line.</p>')
$('records').onclick=async()=>{
 await sync()
 show('Leaderboard','')
 const root=$('content'),summary=document.createElement('p')
 root.textContent='Fastest laps / '+$('track').value
 summary.textContent=(state.stats.races||0)+' finishes / '+(state.stats.wins||0)+' wins / '+state.cup.points+' cup pts'
 root.append(summary)
 if(!state.board.length){root.append('Finish a timed session to set a record.');return}
 const table=document.createElement('table')
 state.board.forEach((r,i)=>{
  const row=table.insertRow()
  for(const value of [i+1,r.mode,fmt(r.best)])row.insertCell().textContent=value
 })
 root.append(table)
}
document.addEventListener('change',e=>{
 if(e.target.id==='color'){view.switchCar({...spec($('team').value),color:e.target.value});return}
 if(!$('panel').open)reset()
})
document.addEventListener('click',e=>{if(e.target.closest('button'))cue()})
window.onkeydown=e=>{
 if($('panel').open)return
 if(phase==='replay'&&e.code==='Escape'){endReplay();return}
 if(phase==='menu'&&e.code==='Escape'&&step){$('back').click();return}
 if(e.code==='KeyF'){$('full').click();return}
 if(phase==='garage'){
  if(e.code==='ArrowRight')cycle(1)
  if(e.code==='ArrowLeft')cycle(-1)
  if(e.code==='Escape')$('leave').click()
  if(e.code==='Enter'&&!e.target.closest('button,input')){e.preventDefault();$('choose').click()}
  return
 }
 if(phase!=='race')return
 e.preventDefault();keys[e.code]=true
 if(e.repeat)return
 action(e.code)
}
function action(code){
 const p=race.p
 switch(code){
 case 'Space':if(!count)race.tapBoost();break
 case 'Escape':pause();break
 case 'KeyC':cam=(cam+1)%10;break
 case 'KeyP':p.limit=!p.limit;break
 case 'KeyV':if(!count)race.recover();break
 case 'KeyR':start();break
 case 'KeyX':if(o.manual)p.gear=Math.min(8,p.gear+1);break
 case 'KeyQ':if(o.manual)p.gear=Math.max(1,p.gear-1);break
 }
}
window.onkeyup=e=>delete keys[e.code]
window.onblur=()=>{keys={};pause()}
function endReplay(){
 phase='finish';$('endReplay').hidden=true;$('panel').showModal()
}
$('endReplay').onclick=endReplay
async function finish(){
 replay.record(race)
 touchUI(false)
 phase='finish';$('hud').hidden=true
 const win=race.rank===1
 audioMode(win?'win':'finish')
 const summary='<p>'+o.track+' · P'+race.rank+' / '+race.cars.length+'<br>Total '+fmt(race.time)+'<br>Best lap '+fmt(race.best)+'</p>'
 show(win?(o.mode==='Time Trial'?'Time recorded':'🏆 Victory'):'Race over',summary+'<div id="save">Saving…</div>','Return to garage')
 if(replay.ready){
  const button=document.createElement('button')
  button.textContent='Watch finish replay';button.id='replay'
  $('content').append(button)
  button.onclick=()=>{
   replay.begin();phase='replay';$('panel').close();$('endReplay').hidden=false
  }
 }
 try{
 await api('results','POST',{track:o.track,mode:o.mode,laps:o.laps,rank:race.rank,best:race.best,total:race.time})
 await sync()
 if($('save'))$('save').textContent=o.mode==='Championship'?(state.cup.stage===3?'Series complete':'Round '+state.cup.stage)+' · '+state.cup.points+' points':'Result saved'
 }catch(e){warn(e);if($('save'))$('save').textContent='Result could not be saved.'}
}
const ctx=$('map').getContext('2d')
function hud(p,rpm){
 if(mobile)document.querySelector('[data-action="KeyP"]').setAttribute('aria-pressed',String(p.limit))
 const order=race.order
 const message=p.penalty>0?'PENALTY  /  SLOW TO 80 KM/H  '+p.penalty.toFixed(1)+'s':p.yellow?'YELLOW FLAG  /  CAUTION':p.warning?'TRACK LIMITS':''
 $('steward').hidden=!message
 $('steward').textContent=message
 const rows=order.length===1?'':order.map((c,i)=>'<div class="'+(c===p?'player':'')+'" style="border-color:'+(c===p?o.color:c.car.color)+'">'+(i+1)+' &nbsp; '+(c===p?'YOU':c.car.name.toUpperCase())+'</div>').join('')
 if($('tower').dataset.order!==rows){$('tower').dataset.order=rows;$('tower').innerHTML=rows}
 $('timing').innerHTML='<b>P'+race.rank+'</b> / '+race.cars.length+' &nbsp; LAP '+race.lap+'/'+(o.mode==='Practice'?'∞':o.laps)+'<br>'+fmt(race.time-race.last)+'<br>BEST '+fmt(race.best)+'<br>'+['Chase','Cockpit','Nose','Rear','Orbit','Broadcast','Side','Stadium','Director','Halo'][cam]+' / '+fps+' FPS'
 $('dash').innerHTML=(p.stop?'SERVICE '+p.stop.toFixed(1):p.limit?'PIT LIMITER':p.boost?'ERS BOOST':p.drs?'DRS OPEN':'GEAR '+(p.b.velocity.z<-.1?'R':p.gear))+' &nbsp; <b>'+Math.round(Math.abs(p.b.velocity.z)*3.6)+'</b> KM/H<i style="width:'+Math.min(100,rpm*100)+'%"></i>'+Math.round(15000*rpm)+' RPM · ERS '+Math.floor(p.energy)+'%<br>FUEL '+Math.ceil(p.fuel)+' · TYRE '+Math.ceil(p.tyre)+' · DMG '+Math.ceil(p.damage)
 $('lights').textContent=count>3?'':count>0?'●'.repeat(6-Math.ceil(count/.6)):race.time<.8?'GO':''
 ctx.clearRect(0,0,220,180);ctx.beginPath()
 const xy=v=>[110+(v.x-210)*.18,90-(v.z-120)*.18]
 for(let i=0;i<track.samples.length;i+=10)ctx.lineTo(...xy(track.samples[i]))
 ctx.closePath();ctx.lineWidth=4;ctx.strokeStyle='#ffffffbb';ctx.stroke()
 for(let c of [...race.cars].reverse()){
 ctx.beginPath();ctx.arc(...xy(track.pos(c.b.position.z)),c.i?3:5,0,7);ctx.fillStyle=c.i?'#111522':'#ff2139';ctx.fill()
 }
}
let lastHUD=0,lastMenu=0
let last=performance.now(),frames=0,fps=0,clock=0
function tick(now){
 if(document.hidden||phase==='pause'){last=now;requestAnimationFrame(tick);return}
 if(phase==='menu'&&now-lastMenu<33){requestAnimationFrame(tick);return}
 lastMenu=now
 const elapsed=(now-last)/1000,dt=Math.min(.1,elapsed);last=now
 clock+=elapsed;frames++
 if(clock>1){fps=Math.round(frames/clock);frames=clock=0;if(phase==='race'&&!count&&o.adaptive){const direction=adapt(fps);if(direction)view.adjust(direction)}}
 if(phase!=='pause'){
 time+=dt
 if(phase==='race'){
 keys.tilt=steering()
 if(count>0){
 const prev=count;count=Math.max(0,count-dt)
 if(!count)race.advance(dt-prev,keys)
 if(count<3&&Math.ceil(prev/.6)!==Math.ceil(count/.6))cue(count?540:1000,.2)
 }else{
 race.advance(elapsed,keys)
 if(race.done)finish()
 }

 }
 if(phase==='race'&&!count)replay.record(race)
 if(phase==='replay'){
  const frame=replay.next(dt)
  if(frame)view.draw(dt,time,phase,6,0,frame)
  else endReplay()
 }else view.draw(dt,time,phase,cam,count)
 }
 if(!race){requestAnimationFrame(tick);return}
 const p=race.p,rpm=Math.min(1,.13+.87*Math.abs(p.b.velocity.z)/data.gears[p.gear])
 mix(race,phase,view,rpm,count)
 if(phase==='race'){
  if(!count)panel.sample(elapsed,view,race,fps)
  if(now-lastHUD>=50||count){hud(p,rpm);lastHUD=now}
 }
 requestAnimationFrame(tick)
}
function displayCar(){
 const v=spec($('team').value)
 $('specs').innerHTML='<div class="eyebrow">GARAGE &nbsp; / &nbsp; '+String(v.id+1).padStart(2,'0')+' OF 11</div><h2>'+v.name+'</h2><b>'+v.speed+' km/h</b><p>Top speed</p>'+
 [['Acceleration',v.accel],['Braking',v.brakes],['Handling',v.grip]].map(([name,r])=>name+' &middot; '+r+'/100<i style="width:'+r+'%;background:'+v.color+'"></i>').join('')+'<p>Drag to rotate &middot; use arrows to browse</p>'
}
function cycle(step){
 const v=fleet[($('team').selectedIndex+step+fleet.length)%fleet.length]
 $('team').value=$('color').value=v.color
 view.switchCar(v);displayCar()
}
$('prev').onclick=()=>cycle(-1);$('next').onclick=()=>cycle(1)
$('choose').onclick=()=>{
 reset();screen(step+1)
}
let dragX
$('drag').onpointerdown=e=>{dragX=e.clientX;$('drag').setPointerCapture(e.pointerId)}
$('drag').onpointermove=e=>{if($('drag').hasPointerCapture(e.pointerId)){view.rotate((e.clientX-dragX)*.012);dragX=e.clientX}}
async function init(){
 const progress=message=>{$('loading').value++;$('loadMessage').textContent=message}
 const json=async name=>{
  const response=await fetch('./'+name+'.json')
  if(!response.ok)throw Error('Could not load '+name)
  const value=await response.json()
  progress(name==='world'?'Circuit data ready':'Stadium ready')
  return value
 }
 const [world,stadium]=await Promise.all([json('world'),json('stadium'),loadCar().then(()=>progress('Car ready'))])
 data=world;data.stadium=stadium;tracks=Object.keys(data.tracks)
 for(const name of tracks)$('track').add(new Option(name,name))
 await sync()
 let preferences={}
 try{preferences=readSave('velocity:preferences')}catch(e){warn(e)}
 const quality=preferences?.quality??state.settings?.quality
 if(![...$('quality').options].some(opt=>opt.value===String(quality))){
  $('quality').value=String(suggest(mobile));$('quality').onchange()
 }
 restore(fields,state.settings)
 restore(fields,preferences)
 if($('tilt').disabled)$('tilt').checked=false
 $('dashboard').onchange()
 reset();screen(0);progress('Ready');$('boot').hidden=true;panel.ready()
 setTimeout(cacheGame,800)
 $('start').disabled=false;$('start').textContent='Start race   →'
 if(preview&&location.hash==='#drive'){
  $('mode').value='Practice'
  $('manual').checked=false
  start()
  count=0
 }
 requestAnimationFrame(tick)
}
$('retry').onclick=()=>location.reload()
$('share').onclick=async()=>{
 const url=document.querySelector('link[rel=canonical]').href
 try{
  if(navigator.share){await navigator.share({title:document.title,url});return}
  await navigator.clipboard.writeText(url)
  $('shared').textContent='Game link copied'
 }catch(error){
  if(error.name!=='AbortError')window.prompt('Copy the game link',url)
 }
}
init().catch(e=>{console.error(e);$('loadMessage').textContent='Unable to load game resources.';$('retry').hidden=false;$('start').textContent='Load failed • reload page'})
