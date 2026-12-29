const $=id=>document.getElementById(id)
let zero=null,axis=0,previousAngle
export function tiltReading(e){
 const angle=screen.orientation?.angle??window.orientation??0
 if(angle!==previousAngle){zero=null;previousAngle=angle}
 const value=angle===90?-e.beta:angle===270||angle===-90?e.beta:angle===180?-e.gamma:e.gamma
 if(e.beta==null||e.gamma==null||!Number.isFinite(value))return
 if(zero===null)zero=value
 const offset=value-zero
 axis=Math.sign(offset)*Math.min(1,Math.max(0,Math.abs(offset)-2)/22)
}
export function tiltEnabled(enabled){
 window.removeEventListener('deviceorientation',tiltReading)
 zero=null;axis=0
 if(enabled)window.addEventListener('deviceorientation',tiltReading)
}
export function steering(){return axis}
export function setupMobile(){
 const sensor=window.DeviceOrientationEvent
 $('tilt').disabled=!sensor||!window.isSecureContext
 $('tilt').onchange=async()=>{
  if(!$('tilt').checked||!sensor?.requestPermission)return
  try{if(await sensor.requestPermission()==='granted')return}catch{}
  $('tilt').checked=false
  $('tiltNote').textContent='Tilt permission denied. Use the steering buttons.'
 }
 const root=document.documentElement
 $('full').hidden=!(root.requestFullscreen||root.webkitRequestFullscreen)
 $('full').onclick=async()=>{
  try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
   else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
  }catch{$('notice').textContent='Fullscreen unavailable in this browser.'}
 }
 document.addEventListener('gesturestart',e=>{if(document.body.classList.contains('driving'))e.preventDefault()},{passive:false})
}
