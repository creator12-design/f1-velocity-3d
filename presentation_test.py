"""Static Pages presentation checks. Seed race state only inside the test tab."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from browser_checks import wait_until

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
    p=browser.new_page(viewport=dict(width=844,height=490))
    p.set_default_timeout(90000)
    errors=[]
    p.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.add_init_script("""window.lines=[];window.spatial=[]
    const assign=Object.assign
    Object.assign=function(dst,...args){
      if(args[0]?.config && args[0]?.gears && args[0]?.bend)window.r=dst
      return assign(dst,...args)
    }
    const pan=AudioContext.prototype.createPanner
    AudioContext.prototype.createPanner=function(){
      window.ac=this
      const node=pan.call(this);spatial.push(node);return node
    }
    const play=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(){window.music=this;return play.call(this)}
    // Verify event delivery even on a CI machine with no speech packs.
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{localService:true,lang:'en-US'}],cancel(){},speak(line){lines.push(line.text)}
    }})
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text}}})
    """)
    p.goto(f'http://127.0.0.1:{server.server_port}/pages-test/')
    p.click('#settings')
    p.select_option('#quality','2')
    p.select_option('#particleDetail','2')
    p.select_option('#scale','.6')
    p.uncheck('#shake')
    p.check('#background')
    p.eval_on_selector('#opponentVol','el=>el.value=42')
    p.click('#close')
    p.reload()
    p.wait_for_selector('.pick')
    assert p.input_value('#opponentVol')=='42' and not p.is_checked('#shake')
    def pick(value):p.click(f'.pick[data-value="{value}"]')
    pick('Quick Race')
    p.click('#choose')
    for choice in ['Alpine Ring','1','3','Dynamic','Night']:pick(choice)
    p.click('#start')
    p.keyboard.down('w')
    wait_until(p,"r.time>.1 && lines.length>0")
    assert p.evaluate("music.loop && spatial.length===7 && spatial.slice(0,6).some(v=>Math.abs(v.positionZ.value)>2)")
    p.keyboard.down('Space')
    wait_until(p,"r.p.boost && document.querySelectorAll('body>canvas:not([hidden])').length===2")
    p.keyboard.up('Space')
    p.keyboard.press('c')
    p.evaluate('r.time=39.95')
    wait_until(p,"r.wetness>.95 && r.time>40.5")
    p.screenshot(path='dist/visor.png')
    p.keyboard.up('w')
    p.keyboard.press('Escape')
    wait_until(p,"ac.state==='suspended' && music.paused")
    p.click('#close')
    wait_until(p,"ac.state==='running'")
    p.evaluate("""()=>{
      r.time=82;r.lap=2;r.p.laps=1;r.p.gate=16
      r.p.b.position.set(-2,.31,2*r.length-.1);r.p.b.velocity.set(0,0,45)
    }""")
    wait_until(p,"r.lap===3&&r.wetness===0&&lines.some(l=>l.includes('Final lap'))")
    p.evaluate("""()=>{
      r.p.gate=24;r.p.b.position.set(-2,.31,3*r.length-.1);r.p.b.velocity.set(0,0,45)
    }""")
    wait_until(p,"r.done && lines.some(l=>l.includes('win')) && !music.loop")
    p.wait_for_timeout(1100)
    p.screenshot(path='dist/podium.png')
    p.click('#replay')
    p.wait_for_selector('#endReplay')
    p.wait_for_timeout(400)
    p.click('#endReplay')
    assert p.evaluate('r.done && r.rank===1')
    p.click('#close')
    p.wait_for_selector('.pick')
    # Leaving the race disposes its visor, keeping just the showroom renderer.
    assert p.evaluate("document.querySelectorAll('body>canvas').length===1")
    assert not errors,errors
    print('Settings, spatial graph, boost overlay, dynamic weather, pause, commentary triggers and victory passed')
    browser.close()
server.shutdown()
