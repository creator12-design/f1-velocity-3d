"""Run against the Pages build from npm run build -- --mode pages --base ./ --outDir dist/pages-test."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from browser_checks import wait_until
import sys

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
    cases=[('Alpine Ring','Day','Clear',1,1280,720),('Harbour Sprint','Night','Storm',0,844,390),('Summit GP','Twilight','Clear',2,960,540)]
    for track,light,weather,quality,w,h in cases:
        if len(sys.argv)>1 and str(quality) not in sys.argv[1:]: continue
        mobile=quality==0
        p=browser.new_page(viewport=dict(width=w,height=h),is_mobile=mobile,has_touch=mobile)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:700]) if m.type=='error' else None)
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        p.on('request',lambda r:errors.append(r.url) if '/api/' in r.url else None)
        p.goto(f'http://127.0.0.1:{server.server_port}/pages-test/')
        p.wait_for_selector('.pick')
        p.click('#settings')
        p.select_option('#quality',str(quality))
        p.select_option('#scale','.8')
        p.uncheck('#adaptive')
        p.click('#close')
        def pick(value):p.click(f'.pick[data-value="{value}"]')
        pick('Quick Race')
        p.click('#choose')
        for choice in [track,'1','1',weather,light]:pick(choice)
        p.click('#start')
        p.keyboard.down('w')
        wait_until(p,"parseInt(document.querySelector('#dash b').innerText)>5",timeout=90000)
        p.screenshot(path=f'dist/grid-{quality}.png')
        fps=p.evaluate("""()=>new Promise(resolve=>{
         const start=performance.now()
         let count=0
         function sample(t){count++;if(t-start>=6500)resolve(1000*count/(t-start));else requestAnimationFrame(sample)}
         requestAnimationFrame(sample)
        })""")
        p.keyboard.up('w')
        p.screenshot(path=f'dist/track-{quality}.png')
        print(track,light,weather,w,h,'80% scale',round(fps,1),'FPS',flush=True)
        if quality==1:
            # Deliberately leave the racing line after the timed sample.
            p.keyboard.down('w')
            p.keyboard.down('a')
            wait_until(p,"document.querySelector('#steward').innerText.includes('YELLOW')",timeout=15000)
            p.keyboard.up('a')
            p.keyboard.up('w')
            p.keyboard.press('v')
            wait_until(p,"parseInt(document.querySelector('#dash b').innerText)<5")
            print('Impact warning and recovery passed',flush=True)
        assert not errors,errors
        p.close()
    browser.close()
server.shutdown()
